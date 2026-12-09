import { NextResponse, type NextRequest } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireUser } from '@/lib/api-auth';
import { getErrorMessage, isValidUuid, parseJsonBody } from '../shared';

async function sumGoalPoints(
  supabase: SupabaseClient,
  goalId: string,
  fromIso: string,
  toIso: string
) {
  const fromTs = new Date(fromIso).getTime();
  const toTs = new Date(toIso).getTime();
  if (!Number.isFinite(fromTs) || !Number.isFinite(toTs) || fromTs > toTs) {
    return 0;
  }

  const { data, error } = await supabase
    .from('daily_logs')
    .select('ai_score')
    .eq('goal_id', goalId)
    .gte('created_at', fromIso)
    .lte('created_at', toIso);

  if (error) {
    throw error;
  }

  return (data || []).reduce((sum: number, row: { ai_score: number | null }) => sum + (row.ai_score || 0), 0);
}

export async function POST(req: NextRequest) {
  try {
    const { data: body, errorResponse } = await parseJsonBody<{ goalId?: unknown }>(req);
    if (errorResponse) {
      return errorResponse;
    }

    const goalId = body?.goalId;
    if (!isValidUuid(goalId)) {
      return NextResponse.json({ error: 'Valid goalId is required' }, { status: 400 });
    }

    const auth = await requireUser(req);
    if (auth.error) {
      return auth.error;
    }
    const { supabase, user } = auth;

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

    const { data: participations, error: partError } = await supabase
      .from('challenge_participants')
      .select(
        'challenge_id, user_id, goal_id, role, display_name_snapshot, avatar_url_snapshot, goal_title_snapshot, joined_at, left_at'
      )
      .eq('goal_id', goalId)
      .eq('user_id', user.id)
      .is('left_at', null)
      .order('joined_at', { ascending: false });

    if (partError) {
      return NextResponse.json({ error: 'Failed to load participations' }, { status: 500 });
    }

    if (!participations || participations.length === 0) {
      return NextResponse.json({ data: [] });
    }

    const challengeIds = [...new Set(participations.map((p) => p.challenge_id))];

    const { data: rooms, error: roomsError } = await supabase
      .from('challenge_rooms')
      .select('id, invite_code, ended_at, created_at')
      .in('id', challengeIds)
      .not('ended_at', 'is', null)
      .order('ended_at', { ascending: false })
      .limit(20);

    if (roomsError) {
      return NextResponse.json({ error: 'Failed to load challenge rooms' }, { status: 500 });
    }

    if (!rooms || rooms.length === 0) {
      return NextResponse.json({ data: [] });
    }

    const roomIds = rooms.map((r) => r.id);
    const { data: allParticipants, error: allPartError } = await supabase
      .from('challenge_participants')
      .select(
        'challenge_id, user_id, goal_id, role, display_name_snapshot, avatar_url_snapshot, goal_title_snapshot, joined_at, left_at'
      )
      .in('challenge_id', roomIds)
      .is('left_at', null);

    if (allPartError) {
      return NextResponse.json({ error: 'Failed to load participants' }, { status: 500 });
    }

    const history = await Promise.all(
      rooms.map(async (room) => {
        const roomParticipants = (allParticipants || []).filter((p) => p.challenge_id === room.id);
        const me = roomParticipants.find((p) => p.user_id === user.id);
        const opponent = roomParticipants.find((p) => p.user_id !== user.id);

        const matchStartedAt =
          me && opponent
            ? new Date(
                Math.max(new Date(me.joined_at).getTime(), new Date(opponent.joined_at).getTime())
              ).toISOString()
            : me?.joined_at || room.created_at;

        const [meScore, opponentScore] = await Promise.all([
          me && room.ended_at
            ? sumGoalPoints(supabase, me.goal_id, matchStartedAt, room.ended_at)
            : Promise.resolve(0),
          opponent && room.ended_at
            ? sumGoalPoints(supabase, opponent.goal_id, matchStartedAt, room.ended_at)
            : Promise.resolve(0),
        ]);

        const winner: 'me' | 'opponent' | 'tie' =
          meScore > opponentScore ? 'me' : opponentScore > meScore ? 'opponent' : 'tie';

        return {
          challengeId: room.id,
          createdAt: room.created_at,
          endedAt: room.ended_at,
          me: me
            ? {
                displayName: me.display_name_snapshot,
                avatarUrl: me.avatar_url_snapshot,
                goalTitle: me.goal_title_snapshot,
              }
            : null,
          opponent: opponent
            ? {
                displayName: opponent.display_name_snapshot,
                avatarUrl: opponent.avatar_url_snapshot,
                goalTitle: opponent.goal_title_snapshot,
              }
            : null,
          meScore,
          opponentScore,
          winner,
        };
      })
    );

    return NextResponse.json({ data: history });
  } catch (error: unknown) {
    console.error('Challenge history API error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: getErrorMessage(error),
      },
      { status: 500 }
    );
  }
}
