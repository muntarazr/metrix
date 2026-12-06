import { NextResponse, type NextRequest } from 'next/server';
import { createClient, type User } from '@supabase/supabase-js';
import { requireUser } from '@/lib/api-auth';
import { getErrorMessage } from '@/app/api/challenges/shared';
import {
  buildCompetitorsLeaderboard,
  type SafeDailyLogRow,
  type SafeGoalRow,
} from './competitors-service';

function createServiceRoleClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Server configuration is missing Supabase service credentials.');
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

async function listAllAuthUsers(adminClient: ReturnType<typeof createServiceRoleClient>): Promise<User[]> {
  const users: User[] = [];
  const perPage = 1000;
  let page = 1;

  while (true) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage });
    if (error) {
      throw error;
    }

    const batch = data?.users ?? [];
    users.push(...batch);

    if (batch.length < perPage) {
      break;
    }
    page += 1;
  }

  return users;
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if (auth.error) {
      return auth.error;
    }

    const { searchParams } = new URL(req.url);
    const localMidnightUtc = searchParams.get('localMidnightUtc');
    const rawLimit = Number(searchParams.get('limit'));
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 50;

    const adminClient = createServiceRoleClient();

    // Select only non-sensitive columns; never query goal title/ai_summary or log text.
    const [users, goalsResult, logsResult] = await Promise.all([
      listAllAuthUsers(adminClient),
      adminClient
        .from('goals')
        .select(
          'id, user_id, domain, status, current_points, total_days, estimated_completion_date, is_pinned, created_at'
        ),
      adminClient.from('daily_logs').select('goal_id, ai_score, created_at'),
    ]);

    if (goalsResult.error) {
      return NextResponse.json({ error: 'Failed to load competitors goals' }, { status: 500 });
    }

    if (logsResult.error) {
      return NextResponse.json({ error: 'Failed to load competitors progress' }, { status: 500 });
    }

    const data = buildCompetitorsLeaderboard({
      currentUser: auth.user,
      users,
      goals: (goalsResult.data ?? []) as SafeGoalRow[],
      logs: (logsResult.data ?? []) as SafeDailyLogRow[],
      localMidnightUtc,
      limit,
    });

    return NextResponse.json({ data });
  } catch (error: unknown) {
    console.error('Competitors API error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: getErrorMessage(error),
      },
      { status: 500 }
    );
  }
}
