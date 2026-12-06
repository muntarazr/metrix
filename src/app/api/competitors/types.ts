export interface CompetitorEntry {
  /** Unique key per user+goal entry (e.g. `${userId}:${goalId}` or `${userId}:none`). */
  id: string;
  userId: string;
  /** 1-based goal index for this user among their active goals (0 when hasGoal is false). */
  goalIndex: number;
  /** Total number of active goals this user has on the leaderboard. */
  userGoalCount: number;
  rank: number;
  isCurrentUser: boolean;
  displayName: string;
  avatarUrl: string | null;
  initials: string;
  hasGoal: boolean;
  goalDomain: string | null;
  /** Redacted placeholder when hasGoal is true; never contains the actual goal title. */
  maskedGoal: string | null;
  completedDays: number;
  remainingDays: number | null;
  /** Points earned in the last 7 days (including today). */
  recentPoints: number;
  /** Points earned today. */
  todayPoints: number;
  totalPoints: number;
}

export interface CompetitorsResponseData {
  me: CompetitorEntry;
  competitors: CompetitorEntry[];
  totalCompetitors: number;
  generatedAt: string;
}

export interface CompetitorsApiResponse {
  data: CompetitorsResponseData;
}
