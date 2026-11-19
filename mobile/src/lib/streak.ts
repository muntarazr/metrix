// mobile/src/lib/streak.ts
import { getLocalDateKey, getLocalWeekStartMonday } from './task-periods';

/**
 * How many rest days a user gets inside one Monday-start week.
 * Enforces maximum 1 streak freeze per week.
 */
export const FREEZES_PER_WEEK = 1;

/** Maximum lookback for calculating streak chains */
const MAX_STREAK_LOOKBACK_DAYS = 365;

/**
 * Parses raw JSON or DB column into valid date string array (YYYY-MM-DD).
 */
export function parseStreakFreezes(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (value): value is string =>
      typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value),
  );
}

function dateKeyDaysAgo(days: number, today = new Date()): string {
  const date = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - days,
  );
  return getLocalDateKey(date);
}

/**
 * Counts back from today. A day survives if it was logged or frozen;
 * today being empty is not yet a break.
 */
export function computeStreak(
  loggedDateKeys: Set<string>,
  freezes: string[] = [],
  today = new Date(),
): number {
  const frozen = new Set(freezes);
  let count = 0;

  for (let i = 0; i < MAX_STREAK_LOOKBACK_DAYS; i++) {
    const key = dateKeyDaysAgo(i, today);
    if (loggedDateKeys.has(key)) {
      count++;
    } else if (frozen.has(key)) {
      // A rest day holds the chain without incrementing points
      continue;
    } else if (i > 0) {
      break;
    }
  }

  return count;
}

/**
 * Number of freezes already spent in the Monday-start week containing `today`.
 */
export function freezesUsedThisWeek(freezes: string[], today = new Date()): number {
  const currentWeekStart = getLocalWeekStartMonday(today);
  return freezes.filter((key) => {
    try {
      const d = new Date(`${key}T00:00:00`);
      return getLocalWeekStartMonday(d) === currentWeekStart;
    } catch {
      return false;
    }
  }).length;
}

/**
 * Check whether user has remaining freeze budget for the current week.
 * Enforces strict limit of 1 freeze per week (freezesUsedThisWeek < 1).
 */
export function hasFreezeBudget(freezes: string[], today = new Date()): boolean {
  return freezesUsedThisWeek(freezes, today) < FREEZES_PER_WEEK;
}

/**
 * Returns the date that a streak freeze can rescue (usually yesterday when empty),
 * or null if no budget remains (freezesUsedThisWeek >= 1) or yesterday was already logged/frozen.
 */
export function getFreezableDate(
  loggedDateKeys: Set<string>,
  freezes: string[],
  today = new Date(),
): string | null {
  if (!hasFreezeBudget(freezes, today)) {
    return null;
  }

  const yesterday = dateKeyDaysAgo(1, today);
  if (loggedDateKeys.has(yesterday)) return null;
  if (freezes.includes(yesterday)) return null;

  // Only offer rescue if a streak existed prior to yesterday
  const dayBefore = dateKeyDaysAgo(2, today);
  const streakBehindGap = loggedDateKeys.has(dayBefore) || freezes.includes(dayBefore);
  if (!streakBehindGap) return null;

  return yesterday;
}
