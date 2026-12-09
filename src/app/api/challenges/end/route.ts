import { NextResponse, type NextRequest } from 'next/server';
import { requireUser } from '@/lib/api-auth';
import { getErrorMessage, isValidUuid, parseChallengeRpcError, parseJsonBody } from '../shared';

export async function POST(req: NextRequest) {
  try {
    const { data: body, errorResponse } = await parseJsonBody<{ challengeId?: unknown }>(req);
    if (errorResponse) {
      return errorResponse;
    }

    const challengeId = body?.challengeId;
    if (!isValidUuid(challengeId)) {
      return NextResponse.json({ error: 'Valid challengeId is required' }, { status: 400 });
    }

    const auth = await requireUser(req);
    if (auth.error) {
      return auth.error;
    }
    const { supabase } = auth;

    const { data, error } = await supabase.rpc('end_goal_challenge', {
      p_challenge_id: challengeId,
    });

    if (error) {
      const parsed = parseChallengeRpcError(error.message);
      return NextResponse.json({ error: parsed.message, code: parsed.code }, { status: parsed.status });
    }

    let endedAt: string | null = null;
    if (data && typeof data === 'object') {
      const row = Array.isArray(data) ? data[0] : data;
      if (row && typeof row === 'object' && 'ended_at' in row && typeof row.ended_at === 'string' && row.ended_at) {
        endedAt = row.ended_at;
      }
    }

    if (!endedAt) {
      const { data: room, error: roomError } = await supabase
        .from('challenge_rooms')
        .select('ended_at')
        .eq('id', challengeId)
        .maybeSingle();

      if (roomError) {
        return NextResponse.json({ error: 'Failed to load ended challenge' }, { status: 500 });
      }

      if (room?.ended_at) {
        endedAt = room.ended_at;
      }
    }

    if (!endedAt) {
      return NextResponse.json({ error: 'Challenge end timestamp was not recorded' }, { status: 500 });
    }

    return NextResponse.json({
      data: {
        challengeId,
        endedAt,
      },
    });
  } catch (error: unknown) {
    console.error('End challenge API error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: getErrorMessage(error),
      },
      { status: 500 }
    );
  }
}
