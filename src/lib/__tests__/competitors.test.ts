import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCompetitorsLeaderboard,
  computeRemainingDays,
  initialsFromDisplayName,
  MASKED_GOAL_PLACEHOLDER,
  selectPrimaryGoal,
  type SafeDailyLogRow,
  type SafeGoalRow,
} from '@/app/api/competitors/competitors-service.ts';

test('initialsFromDisplayName handles single, multi-word, Arabic, and empty names', () => {
  assert.equal(initialsFromDisplayName('Ali Hassan'), 'AH');
  assert.equal(initialsFromDisplayName('Muntadhar'), 'MU');
  assert.equal(initialsFromDisplayName('  '), 'U');
  assert.equal(initialsFromDisplayName(null), 'U');
  assert.equal(initialsFromDisplayName('أحمد علي'), 'أع');
});

test('selectPrimaryGoal prefers active, then pinned, then highest points', () => {
  const goals: SafeGoalRow[] = [
    {
      id: 'g-completed',
      user_id: 'u1',
      domain: 'fitness',
      status: 'completed',
      current_points: 9000,
      total_days: 30,
      estimated_completion_date: '2026-12-20',
      is_pinned: true,
      created_at: '2026-11-01T00:00:00Z',
    },
    {
      id: 'g-active',
      user_id: 'u1',
      domain: 'career',
      status: 'active',
      current_points: 500,
      total_days: 60,
      estimated_completion_date: '2026-12-30',
      is_pinned: false,
      created_at: '2026-12-01T00:00:00Z',
    },
    {
      id: 'g-active-pinned',
      user_id: 'u1',
      domain: 'learning',
      status: 'active',
      current_points: 200,
      total_days: 45,
      estimated_completion_date: '2026-12-25',
      is_pinned: true,
      created_at: '2026-12-02T00:00:00Z',
    },
  ];

  assert.equal(selectPrimaryGoal(goals)?.id, 'g-active-pinned');
  assert.equal(selectPrimaryGoal([]), null);
});

test('computeRemainingDays calculates days until estimated_completion_date and falls back to total_days', () => {
  const now = new Date('2026-12-06T12:00:00Z');

  assert.equal(
    computeRemainingDays(
      {
        estimated_completion_date: '2026-12-16',
        total_days: 30,
        created_at: '2026-12-01T00:00:00Z',
      },
      now
    ),
    10
  );

  // Past due clamps to 0
  assert.equal(
    computeRemainingDays(
      {
        estimated_completion_date: '2026-12-01',
        total_days: 30,
        created_at: '2026-11-01T00:00:00Z',
      },
      now
    ),
    0
  );

  // Fallback to total_days - elapsed
  assert.equal(
    computeRemainingDays(
      {
        estimated_completion_date: null,
        total_days: 20,
        created_at: '2026-12-01T08:00:00Z',
      },
      now
    ),
    15
  );
});

test('buildCompetitorsLeaderboard returns all active goals per competitor, masks goals, and includes current user row', () => {
  const now = new Date('2026-12-06T15:00:00Z');
  const users = [
    {
      id: 'u1',
      email: 'ali@example.com',
      user_metadata: { full_name: 'Ali Hassan', avatar_url: 'https://cdn.example.com/ali.png' },
    },
    {
      id: 'u2',
      email: 'sara@example.com',
      user_metadata: { name: 'Sara' },
    },
    {
      id: 'u3',
      email: 'nogoal@example.com',
      user_metadata: { full_name: 'No Goal User' },
    },
  ];

  const goals: SafeGoalRow[] = [
    {
      id: 'g1',
      user_id: 'u1',
      domain: 'fitness',
      status: 'active',
      current_points: 120,
      total_days: 30,
      estimated_completion_date: '2026-12-20',
      is_pinned: true,
      created_at: '2026-12-01T00:00:00Z',
    },
    {
      id: 'g2',
      user_id: 'u2',
      domain: 'career',
      status: 'active',
      current_points: 350,
      total_days: 40,
      estimated_completion_date: '2026-12-26',
      is_pinned: false,
      created_at: '2026-11-25T00:00:00Z',
    },
    {
      id: 'g3',
      user_id: 'u2',
      domain: 'learning',
      status: 'active',
      current_points: 90,
      total_days: 15,
      estimated_completion_date: '2026-12-16',
      is_pinned: false,
      created_at: '2026-12-02T00:00:00Z',
    },
    {
      id: 'g4-completed',
      user_id: 'u2',
      domain: 'health',
      status: 'completed',
      current_points: 999,
      total_days: 10,
      estimated_completion_date: '2026-11-20',
      is_pinned: false,
      created_at: '2026-11-10T00:00:00Z',
    },
  ];

  const logs: SafeDailyLogRow[] = [
    // u1: 2 logs on same day + 1 log 2 days ago = 2 completedDays
    { goal_id: 'g1', ai_score: 40, created_at: '2026-12-06T09:00:00Z' },
    { goal_id: 'g1', ai_score: 30, created_at: '2026-12-06T14:00:00Z' },
    { goal_id: 'g1', ai_score: 50, created_at: '2026-12-04T10:00:00Z' },
    // u2 g2: 1 log 10 days ago (outside 7d recent window) + 1 log today
    { goal_id: 'g2', ai_score: 250, created_at: '2026-11-26T10:00:00Z' },
    { goal_id: 'g2', ai_score: 100, created_at: '2026-12-06T11:00:00Z' },
    // u2 g3: 1 log yesterday
    { goal_id: 'g3', ai_score: 90, created_at: '2026-12-05T11:00:00Z' },
  ];

  const result = buildCompetitorsLeaderboard({
    currentUser: users[0],
    users,
    goals,
    logs,
    now,
  });

  // 3 active goals total across u1 (1) and u2 (2); completed goal g4 is excluded
  assert.equal(result.totalCompetitors, 3);
  assert.equal(result.competitors.length, 3);

  // Rank 1: Sara goal #1 (350 pts)
  const first = result.competitors[0];
  assert.equal(first.id, 'u2:g2');
  assert.equal(first.userId, 'u2');
  assert.equal(first.goalIndex, 1);
  assert.equal(first.userGoalCount, 2);
  assert.equal(first.rank, 1);
  assert.equal(first.isCurrentUser, false);
  assert.equal(first.displayName, 'Sara');
  assert.equal(first.avatarUrl, null);
  assert.equal(first.initials, 'SA');
  assert.equal(first.hasGoal, true);
  assert.equal(first.goalDomain, 'career');
  assert.equal(first.maskedGoal, MASKED_GOAL_PLACEHOLDER);
  assert.equal(first.completedDays, 2);
  assert.equal(first.remainingDays, 20);
  assert.equal(first.todayPoints, 100);
  assert.equal(first.recentPoints, 100);
  assert.equal(first.totalPoints, 350);

  // Rank 2: Ali (120 pts)
  const second = result.competitors[1];
  assert.equal(second.id, 'u1:g1');
  assert.equal(second.userId, 'u1');
  assert.equal(second.goalIndex, 1);
  assert.equal(second.userGoalCount, 1);
  assert.equal(second.rank, 2);
  assert.equal(second.isCurrentUser, true);
  assert.equal(second.completedDays, 2);
  assert.equal(second.remainingDays, 14);
  assert.equal(second.todayPoints, 70);
  assert.equal(second.recentPoints, 120);
  assert.equal(second.totalPoints, 120);

  // Rank 3: Sara goal #2 (90 pts)
  const third = result.competitors[2];
  assert.equal(third.id, 'u2:g3');
  assert.equal(third.userId, 'u2');
  assert.equal(third.goalIndex, 2);
  assert.equal(third.userGoalCount, 2);
  assert.equal(third.rank, 3);
  assert.equal(third.goalDomain, 'learning');
  assert.equal(third.completedDays, 1);
  assert.equal(third.remainingDays, 10);
  assert.equal(third.recentPoints, 90);
  assert.equal(third.totalPoints, 90);

  // `me` matches Ali
  assert.equal(result.me.id, 'u1:g1');
  assert.equal(result.me.rank, 2);

  // User with no active goal still gets a valid `me` row
  const noGoalResult = buildCompetitorsLeaderboard({
    currentUser: users[2],
    users,
    goals,
    logs,
    now,
  });
  assert.equal(noGoalResult.me.id, 'u3:none');
  assert.equal(noGoalResult.me.userId, 'u3');
  assert.equal(noGoalResult.me.goalIndex, 0);
  assert.equal(noGoalResult.me.userGoalCount, 0);
  assert.equal(noGoalResult.me.rank, 0);
  assert.equal(noGoalResult.me.hasGoal, false);
  assert.equal(noGoalResult.me.maskedGoal, null);
  assert.equal(noGoalResult.me.totalPoints, 0);
});
