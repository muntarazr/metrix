import { NextResponse, type NextRequest } from 'next/server';
import { requireUser } from '@/lib/api-auth';
import {
  getChallengeProfileSnapshot,
  getErrorMessage,
  isValidUuid,
  parseChallengeRpcError,
  parseJsonBody,
} from '../shared';

export async function POST(req: NextRequest) {
  try {
    const { data: body, errorResponse } = await parseJsonBody<{
      goalId?: unknown;
      inviteCode?: unknown;
    }>(req);
    if (errorResponse) {
      return errorResponse;
    }

    const goalId = body?.goalId;
    const rawInviteCode = body?.inviteCode;

    if (!isValidUuid(goalId)) {
      return NextResponse.json({ error: 'Valid goalId is required' }, { status: 400 });
    }

    const normalizedInviteCode =
      rawInviteCode !== null && rawInviteCode !== undefined
        ? String(rawInviteCode).trim().toUpperCase()
        : '';

    if (normalizedInviteCode.length === 0) {
      return NextResponse.json({ error: 'inviteCode is required' }, { status: 400 });
    }

    const auth = await requireUser(req);
    if (auth.error) {
      return auth.error;
    }
    const { supabase, user } = auth;

    const { displayName, avatarUrl } = getChallengeProfileSnapshot(user);

    const { data, error } = await supabase
      .rpc('join_goal_challenge', {
        p_invite_code: normalizedInviteCode,
        p_goal_id: goalId,
        p_display_name: displayName,
        p_avatar_url: avatarUrl,
      })
      .single();

    if (error) {
      const parsed = parseChallengeRpcError(error.message);
      return NextResponse.json({ error: parsed.message, code: parsed.code }, { status: parsed.status });
    }

    const row = data as { challenge_id: string; invite_code: string } | null;
    if (!row) {
      return NextResponse.json({ error: 'Challenge was not joined' }, { status: 500 });
    }

    return NextResponse.json({
      data: {
        challengeId: row.challenge_id,
        inviteCode: row.invite_code,
      },
    });
  } catch (error: unknown) {
    console.error('Join challenge API error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: getErrorMessage(error),
      },
      { status: 500 }
    );
  }
}
