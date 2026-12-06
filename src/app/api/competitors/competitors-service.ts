import type { User } from '@supabase/supabase-js';
import type { CompetitorEntry, CompetitorsResponseData } from './types';

export const MASKED_GOAL_PLACEHOLDER = '••••••••';

export interface SafeGoalRow {
  id: string;
  user_id: string;
  domain: string | null;
  status: string;
  current_points: number | null;
  total_days: number | null;
  estimated_completion_date: string | null;
  is_pinned: boolean | null;
  created_at: string;
}

export interface SafeDailyLogRow {
  goal_id: string;
  ai_score: number | null;
  created_at: string;
}

export interface MinimalAuthUser {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}

export function extractDisplayName(user: MinimalAuthUser | User): string {
  const meta = user.user_metadata ?? {};
  const fullName = typeof meta.full_name === 'string' ? meta.full_name.trim() : '';
  if (fullName) return fullName;

  const name = typeof meta.name === 'string' ? meta.name.trim() : '';
  if (name) return name;

  const emailPrefix = typeof user.email === 'string' ? user.email.split('@')[0]?.trim() : '';
  if (emailPrefix) return emailPrefix;

  return 'User';
}

export function extractAvatarUrl(user: MinimalAuthUser | User): string | null {
  const meta = user.user_metadata ?? {};
  if (typeof meta.avatar_url === 'string' && meta.avatar_url.trim()) {
    return meta.avatar_url.trim();
  }
  return null;
}

export function initialsFromDisplayName(value: string | null | undefined): string {
  const clean = value?.trim();
  if (!clean) return 'U';

  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return Array.from(parts[0]).slice(0, 2).join('').toUpperCase();
  }

  return parts
    .slice(0, 2)
    .map((part) => Array.from(part)[0] || '')
    .join('')
    .toUpperCase();
}

export function sortActiveGoals(goals: SafeGoalRow[]): SafeGoalRow[] {
  return goals
    .filter((goal) => goal.status === 'active')
    .sort((a, b) => {
      const aPinned = a.is_pinned ? 1 : 0;
      const bPinned = b.is_pinned ? 1 : 0;
      if (aPinned !== bPinned) return bPinned - aPinned;

      const aPoints = a.current_points ?? 0;
      const bPoints = b.current_points ?? 0;
      if (aPoints !== bPoints) return bPoints - aPoints;

      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });
}

export function selectPrimaryGoal(goals: SafeGoalRow[]): SafeGoalRow | null {
  const active = sortActiveGoals(goals);
  if (active.length > 0) return active[0];
  if (goals.length === 0) return null;

  const sorted = [...goals].sort((a, b) => {
    const aPinned = a.is_pinned ? 1 : 0;
    const bPinned = b.is_pinned ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;

    const aPoints = a.current_points ?? 0;
    const bPoints = b.current_points ?? 0;
    if (aPoints !== bPoints) return bPoints - aPoints;

    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return sorted[0] ?? null;
}

export function computeRemainingDays(
  goal: Pick<SafeGoalRow, 'estimated_completion_date' | 'total_days' | 'created_at'>,
  now: Date
): number | null {
  const todayUtcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  if (goal.estimated_completion_date) {
    const end = new Date(goal.estimated_completion_date);
    if (!Number.isNaN(end.getTime())) {
      const endUtcMs = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
      const diff = Math.round((endUtcMs - todayUtcMs) / 86_400_000);
      return Math.max(0, diff);
    }
  }

  if (typeof goal.total_days === 'number' && Number.isFinite(goal.total_days) && goal.total_days > 0) {
    const created = new Date(goal.created_at);
    if (!Number.isNaN(created.getTime())) {
      const createdUtcMs = Date.UTC(
        created.getUTCFullYear(),
        created.getUTCMonth(),
        created.getUTCDate()
      );
      const elapsed = Math.max(0, Math.floor((todayUtcMs - createdUtcMs) / 86_400_000));
      return Math.max(0, goal.total_days - elapsed);
    }
    return goal.total_days;
  }

  return null;
}

export function resolveTodayStart(now: Date, localMidnightUtc?: string | null): Date {
  if (localMidnightUtc) {
    const parsed = new Date(localMidnightUtc);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function toShiftedDateKey(isoString: string, tzOffsetMs: number): string | null {
  const ts = new Date(isoString).getTime();
  if (!Number.isFinite(ts)) return null;
  const shifted = new Date(ts - tzOffsetMs);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function buildCompetitorsLeaderboard(params: {
  currentUser: MinimalAuthUser | User;
  users: Array<MinimalAuthUser | User>;
  goals: SafeGoalRow[];
  logs: SafeDailyLogRow[];
  now?: Date;
  localMidnightUtc?: string | null;
  limit?: number;
}): CompetitorsResponseData {
  const {
    currentUser,
    users,
    goals,
    logs,
    now = new Date(),
    localMidnightUtc,
    limit = 50,
  } = params;

  const todayStart = resolveTodayStart(now, localMidnightUtc);
  const todayStartMs = todayStart.getTime();
  const tomorrowStartMs = todayStartMs + 86_400_000;
  const recentStartMs = todayStartMs - 6 * 86_400_000;

  // Offset between localMidnightUtc and UTC midnight on that same date, used to bucket completedDays.
  const utcMidnightMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const rawOffsetMs = todayStartMs - utcMidnightMs;
  const tzOffsetMs = Math.abs(rawOffsetMs) <= 14 * 3_600_000 ? rawOffsetMs : 0;

  const userMap = new Map<string, MinimalAuthUser | User>();
  for (const u of users) {
    userMap.set(u.id, u);
  }
  if (!userMap.has(currentUser.id)) {
    userMap.set(currentUser.id, currentUser);
  }

  const goalsByUser = new Map<string, SafeGoalRow[]>();
  for (const goal of goals) {
    const list = goalsByUser.get(goal.user_id) ?? [];
    list.push(goal);
    goalsByUser.set(goal.user_id, list);
  }

  const logsByGoal = new Map<string, SafeDailyLogRow[]>();
  for (const log of logs) {
    const list = logsByGoal.get(log.goal_id) ?? [];
    list.push(log);
    logsByGoal.set(log.goal_id, list);
  }

  const buildEmptyEntryForUser = (user: MinimalAuthUser | User): CompetitorEntry => {
    const displayName = extractDisplayName(user);
    return {
      id: `${user.id}:none`,
      userId: user.id,
      goalIndex: 0,
      userGoalCount: 0,
      rank: 0,
      isCurrentUser: user.id === currentUser.id,
      displayName,
      avatarUrl: extractAvatarUrl(user),
      initials: initialsFromDisplayName(displayName),
      hasGoal: false,
      goalDomain: null,
      maskedGoal: null,
      completedDays: 0,
      remainingDays: null,
      recentPoints: 0,
      todayPoints: 0,
      totalPoints: 0,
    };
  };

  const buildEntryForGoal = (
    user: MinimalAuthUser | User,
    goal: SafeGoalRow,
    goalIndex: number,
    userGoalCount: number
  ): CompetitorEntry => {
    const displayName = extractDisplayName(user);
    const avatarUrl = extractAvatarUrl(user);
    const initials = initialsFromDisplayName(displayName);
    const goalLogs = logsByGoal.get(goal.id) ?? [];
    const completedDayKeys = new Set<string>();
    let todayPoints = 0;
    let recentPoints = 0;
    let logsTotalPoints = 0;

    for (const log of goalLogs) {
      const score = log.ai_score ?? 0;
      logsTotalPoints += score;

      const ts = new Date(log.created_at).getTime();
      if (Number.isFinite(ts)) {
        if (ts >= todayStartMs && ts < tomorrowStartMs) {
          todayPoints += score;
        }
        if (ts >= recentStartMs && ts < tomorrowStartMs) {
          recentPoints += score;
        }
      }

      const dayKey = toShiftedDateKey(log.created_at, tzOffsetMs);
      if (dayKey) {
        completedDayKeys.add(dayKey);
      }
    }

    const totalPoints = Math.max(goal.current_points ?? 0, logsTotalPoints);

    return {
      id: `${user.id}:${goal.id}`,
      userId: user.id,
      goalIndex,
      userGoalCount,
      rank: 0,
      isCurrentUser: user.id === currentUser.id,
      displayName,
      avatarUrl,
      initials,
      hasGoal: true,
      goalDomain: goal.domain || 'other',
      maskedGoal: MASKED_GOAL_PLACEHOLDER,
      completedDays: completedDayKeys.size,
      remainingDays: computeRemainingDays(goal, now),
      recentPoints,
      todayPoints,
      totalPoints,
    };
  };

  // Every active goal of every competitor is returned as its own entry.
  const entries: CompetitorEntry[] = [];
  for (const [userId, userGoals] of goalsByUser.entries()) {
    const user = userMap.get(userId);
    if (!user) continue;

    const activeGoals = sortActiveGoals(userGoals);
    if (activeGoals.length === 0) continue;

    activeGoals.forEach((goal, idx) => {
      entries.push(buildEntryForGoal(user, goal, idx + 1, activeGoals.length));
    });
  }

  entries.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.recentPoints !== a.recentPoints) return b.recentPoints - a.recentPoints;
    if (b.completedDays !== a.completedDays) return b.completedDays - a.completedDays;
    const nameOrder = a.displayName.localeCompare(b.displayName);
    if (nameOrder !== 0) return nameOrder;
    return a.goalIndex - b.goalIndex;
  });

  const rankedEntries = entries.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));

  const meInList = rankedEntries.find((entry) => entry.isCurrentUser);
  const me: CompetitorEntry = meInList ?? buildEmptyEntryForUser(currentUser);

  const clampedLimit = Math.max(1, Math.min(100, limit));

  return {
    me,
    competitors: rankedEntries.slice(0, clampedLimit),
    totalCompetitors: rankedEntries.length,
    generatedAt: now.toISOString(),
  };
}
