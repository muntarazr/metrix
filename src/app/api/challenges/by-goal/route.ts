import { NextResponse, type NextRequest } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireUser } from '@/lib/api-auth';
import { getErrorMessage, isValidUuid, parseJsonBody } from '../shared';

interface ScoreSlice {
  today: number;
  last7Days: number;
  total: number;
}

interface ParticipantRow {
  challenge_id: string;
  user_id: string;
  goal_id: string;
  role: 'host' | 'guest';
  display_name_snapshot: string;
  avatar_url_snapshot: string | null;
  goal_title_snapshot: string;
  joined_at: string;
  left_at: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_LOCAL_MIDNIGHT_DRIFT_MS = 36 * 60 * 60 * 1000;

const ZERO_SCORE: ScoreSlice = {
  today: 0,
  last7Days: 0,
  total: 0,
};

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function maxIso(a: string, b: string) {
  return new Date(a).getTime() >= new Date(b).getTime() ? a : b;
}

function parseValidLocalMidnight(localMidnightUtc: unknown, anchorDate: Date): Date | null {
  if (typeof localMidnightUtc !== 'string' || !localMidnightUtc.trim()) {
    return null;
  }

  const parsed = new Date(localMidnightUtc);
  const parsedMs = parsed.getTime();
  if (!Number.isFinite(parsedMs)) {
    return null;
  }

  if (Math.abs(parsedMs - anchorDate.getTime()) > MAX_LOCAL_MIDNIGHT_DRIFT_MS) {
    return null;
  }

  return parsed;
}

function resolveDayStart(referenceDate: Date, validLocalMidnight: Date | null): Date {
  if (!validLocalMidnight) {
    return startOfUtcDay(referenceDate);
  }

  const localMidnightMs = validLocalMidnight.getTime();
  const daysDiff = Math.floor((referenceDate.getTime() - localMidnightMs) / DAY_MS);
  return new Date(localMidnightMs + daysDiff * DAY_MS);
}

async function sumGoalPoints(
  supabase: SupabaseClient,
  goalId: string,
  fromIso: string,
  toIso: string,
  endInclusive = false
) {
  const fromTs = new Date(fromIso).getTime();
  const toTs = new Date(toIso).getTime();
  if (!Number.isFinite(fromTs) || !Number.isFinite(toTs)) {
    return 0;
  }
  if (endInclusive ? fromTs > toTs : fromTs >= toTs) {
    return 0;
  }

  let query = supabase
    .from('daily_logs')
    .select('ai_score, created_at')
    .eq('goal_id', goalId)
    .gte('created_at', fromIso);

  query = endInclusive ? query.lte('created_at', toIso) : query.lt('created_at', toIso);

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data || []).reduce((sum: number, row: { ai_score: number | null }) => sum + (row.ai_score || 0), 0);
}

async function buildParticipantScore(params: {
  supabase: SupabaseClient;
  participant: ParticipantRow;
  matchStartedAt: string;
  nowIso: string;
  referenceDate: Date;
  challengeEndedAt: string | null;
  validLocalMidnight: Date | null;
}) {
  const {
    supabase,
    participant,
    matchStartedAt,
    nowIso,
    referenceDate,
    challengeEndedAt,
    validLocalMidnight,
  } = params;

  const todayStart = resolveDayStart(referenceDate, validLocalMidnight);
  const tomorrowStart = new Date(todayStart.getTime() + DAY_MS);
  const last7Start = new Date(todayStart.getTime() - 6 * DAY_MS);

  let periodUpperIso = tomorrowStart.toISOString();
  let periodEndInclusive = false;

  if (challengeEndedAt && new Date(challengeEndedAt).getTime() <= tomorrowStart.getTime()) {
    periodUpperIso = challengeEndedAt;
    periodEndInclusive = true;
  }

  const effectiveStart = maxIso(participant.joined_at, matchStartedAt);
  const totalEnd = challengeEndedAt || nowIso;

  const [today, last7Days, total] = await Promise.all([
    sumGoalPoints(
      supabase,
      participant.goal_id,
      maxIso(effectiveStart, todayStart.toISOString()),
      periodUpperIso,
      periodEndInclusive
    ),
    sumGoalPoints(
      supabase,
      participant.goal_id,
      maxIso(effectiveStart, last7Start.toISOString()),
      periodUpperIso,
      periodEndInclusive
    ),
    sumGoalPoints(supabase, participant.goal_id, effectiveStart, totalEnd, Boolean(challengeEndedAt)),
  ]);

  return {
    today,
    last7Days,
    total,
  } as ScoreSlice;
}

async function getRecentEvents(
  supabase: SupabaseClient,
  goalId: string,
  actor: 'me' | 'opponent',
  options?: {
    startAt?: string | null;
    endAt?: string | null;
  }
) {
  let query = supabase
    .from('daily_logs')
    .select('id, created_at, ai_score, breakdown')
    .eq('goal_id', goalId)
    .order('created_at', { ascending: false })
    .limit(30);

  if (options?.startAt) {
    query = query.gte('created_at', options.startAt);
  }
  if (options?.endAt) {
    query = query.lte('created_at', options.endAt);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data || []).map((row: { id: string; created_at: string; ai_score: number; breakdown: unknown }) => {
    let milestone: unknown;
    if (row.breakdown && typeof row.breakdown === 'object') {
      milestone = (row.breakdown as Record<string, unknown>).milestone;
    }
    return {
      logId: row.id,
      actor,
      points: row.ai_score || 0,
      createdAt: row.created_at,
      milestone,
    };
  });
}

function noneSnapshot(
  recentEvents: Array<{
    logId?: string;
    actor: 'me' | 'opponent';
    points: number;
    createdAt: string;
    milestone?: unknown;
  }> = []
) {
  return {
    status: 'none' as const,
    challengeId: null,
    inviteCode: null,
    me: null,
    opponent: null,
    scoreboard: {
      me: ZERO_SCORE,
      opponent: ZERO_SCORE,
    },
    recentEvents,
    endedAt: null,
  };
}

export async function POST(req: NextRequest) {
  try {
    const { data: body, errorResponse } = await parseJsonBody<{
      goalId?: unknown;
      localMidnightUtc?: unknown;
    }>(req);
    if (errorResponse) {
      return errorResponse;
    }

    const goalId = body?.goalId;
    const localMidnightUtc = body?.localMidnightUtc;

    if (!isValidUuid(goalId)) {
      return NextResponse.json({ error: 'Valid goalId is required' }, { status: 400 });
    }

    const auth = await requireUser(req);
    if (auth.error) {
      return auth.error;
    }
    const { supabase, user } = auth;

    const now = new Date();
    const nowIso = now.toISOString();

    const { data: ownedGoal, error: ownedGoalError } = await supabase
      .from('goals')
      .select('id')
      .eq('id', goalId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (ownedGoalError) {
      return NextResponse.json({ error: 'Failed to verify goal ownership' }, { status: 500 });
    }

    if (!ownedGoal) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
    }

    const { data: myParticipant, error: participantError } = await supabase
      .from('challenge_participants')
      .select(
        'challenge_id, user_id, goal_id, role, display_name_snapshot, avatar_url_snapshot, goal_title_snapshot, joined_at, left_at'
      )
      .eq('goal_id', goalId)
      .eq('user_id', user.id)
      .is('left_at', null)
      .order('joined_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (participantError) {
      return NextResponse.json({ error: 'Failed to load challenge participant' }, { status: 500 });
    }

    if (!myParticipant) {
      const myEvents = await getRecentEvents(supabase, goalId, 'me');
      return NextResponse.json({ data: noneSnapshot(myEvents) });
    }

    const { data: room, error: roomError } = await supabase
      .from('challenge_rooms')
      .select('id, invite_code, ended_at, created_at')
      .eq('id', myParticipant.challenge_id)
      .maybeSingle();

    if (roomError) {
      return NextResponse.json({ error: 'Failed to load challenge room' }, { status: 500 });
    }

    if (!room) {
      const myEvents = await getRecentEvents(supabase, goalId, 'me');
      return NextResponse.json({ data: noneSnapshot(myEvents) });
    }

    const { data: participants, error: participantsError } = await supabase
      .from('challenge_participants')
      .select(
        'challenge_id, user_id, goal_id, role, display_name_snapshot, avatar_url_snapshot, goal_title_snapshot, joined_at, left_at'
      )
      .eq('challenge_id', room.id)
      .is('left_at', null);

    if (participantsError) {
      return NextResponse.json({ error: 'Failed to load challenge participants' }, { status: 500 });
    }

    const me =
      ((participants || []) as ParticipantRow[]).find((p) => p.user_id === user.id) ||
      (myParticipant as ParticipantRow);

    const opponent =
      ((participants || []) as ParticipantRow[]).find((p) => p.user_id !== user.id) || null;

    const status = room.ended_at ? 'ended' : opponent ? 'active' : 'pending';
    const referenceDate = room.ended_at ? new Date(room.ended_at) : now;
    const validLocalMidnight = parseValidLocalMidnight(localMidnightUtc, now);
    const matchStartedAt = opponent
      ? new Date(
          Math.max(new Date(me.joined_at).getTime(), new Date(opponent.joined_at).getTime())
        ).toISOString()
      : me.joined_at;

    const [meScore, opponentScore, meEvents, opponentEvents] = await Promise.all([
      buildParticipantScore({
        supabase,
        participant: me,
        matchStartedAt,
        nowIso,
        referenceDate,
        challengeEndedAt: room.ended_at,
        validLocalMidnight,
      }),
      opponent
        ? buildParticipantScore({
            supabase,
            participant: opponent,
            matchStartedAt,
            nowIso,
            referenceDate,
            challengeEndedAt: room.ended_at,
            validLocalMidnight,
          })
        : Promise.resolve(ZERO_SCORE),
      getRecentEvents(supabase, me.goal_id, 'me', {
        startAt: matchStartedAt,
        endAt: room.ended_at,
      }),
      opponent
        ? getRecentEvents(supabase, opponent.goal_id, 'opponent', {
            startAt: matchStartedAt,
            endAt: room.ended_at,
          })
        : Promise.resolve([]),
    ]);

    const recentEvents = [...meEvents, ...opponentEvents]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 20);

    return NextResponse.json({
      data: {
        status,
        challengeId: room.id,
        inviteCode: room.invite_code,
        me: {
          userId: me.user_id,
          role: me.role,
          displayName: me.display_name_snapshot,
          avatarUrl: me.avatar_url_snapshot,
          goalTitle: me.goal_title_snapshot,
        },
        opponent: opponent
          ? {
              userId: opponent.user_id,
              role: opponent.role,
              displayName: opponent.display_name_snapshot,
              avatarUrl: opponent.avatar_url_snapshot,
              goalTitle: opponent.goal_title_snapshot,
            }
          : null,
        scoreboard: {
          me: meScore,
          opponent: opponentScore,
        },
        recentEvents,
        endedAt: room.ended_at,
      },
    });
  } catch (error: unknown) {
    console.error('Challenge by-goal API error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: getErrorMessage(error),
      },
      { status: 500 }
    );
  }
}
