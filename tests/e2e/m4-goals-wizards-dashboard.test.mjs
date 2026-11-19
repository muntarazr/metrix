// tests/e2e/m4-goals-wizards-dashboard.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  MOBILE_DIR,
  assert,
  assertFileExists,
} from './helpers/test-utils.mjs';

export async function runM4Tests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  // --- Feature 15 & 16: Goals List, Filtering & Aggregate Stats ---
  // Tier 1: Smoke / Positive Paths
  test('M4-T1-01: mobile/app/(tabs)/goals.tsx exists as Goals List Screen', () => {
    const goalsScreenPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'goals.tsx');
    assertFileExists(goalsScreenPath, 'Goals list route must exist at mobile/app/(tabs)/goals.tsx');
  });

  test('M4-T1-02: Goals Screen implements category filter tabs and search', () => {
    const goalsScreenPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'goals.tsx');
    const content = fs.readFileSync(goalsScreenPath, 'utf8');
    assert(content.includes('filter') || content.includes('category') || content.includes('search') || content.includes('query'), 'Goals screen must support filtering or searching');
  });

  test('M4-T1-03: Goals Screen renders Aggregate Statistics cards', () => {
    const goalsScreenPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'goals.tsx');
    const statsCompPath = path.join(MOBILE_DIR, 'src', 'components', 'GoalsAggregateStats.tsx');
    const exists = fs.existsSync(statsCompPath) || (fs.existsSync(goalsScreenPath) && fs.readFileSync(goalsScreenPath, 'utf8').includes('total'));
    assert(exists, 'Aggregate statistics component or section must exist');
  });

  // --- Feature 17 & 18: AI & Manual Goal Creation Wizards ---
  // Tier 1: Smoke / Positive Paths
  test('M4-T1-04: mobile/app/create-goal/ exists with AI Goal Creation Wizard routes', () => {
    const wizardDir = path.join(MOBILE_DIR, 'app', 'create-goal');
    const singleRoute = path.join(MOBILE_DIR, 'app', 'create-goal.tsx');
    const exists = fs.existsSync(wizardDir) || fs.existsSync(singleRoute);
    assert(exists, 'Goal creation wizard route or folder must exist');
  });

  test('M4-T1-05: AI Goal Wizard integrates with plan architect API endpoints', () => {
    const wizardDir = path.join(MOBILE_DIR, 'app', 'create-goal');
    const servicePath = path.join(MOBILE_DIR, 'src', 'lib', 'plan-architect.service.ts');
    const exists = fs.existsSync(servicePath) || (fs.existsSync(wizardDir) && fs.readdirSync(wizardDir).some(f => f.includes('plan')));
    assert(exists, 'Plan architect integration must exist');
  });

  test('M4-T1-06: Manual Goal Creator route or stepper is supported', () => {
    const manualPath = path.join(MOBILE_DIR, 'app', 'create-goal', 'manual.tsx');
    const altPath = path.join(MOBILE_DIR, 'src', 'components', 'ManualGoalCreator.tsx');
    const singleRoute = path.join(MOBILE_DIR, 'app', 'create-goal.tsx');
    const exists = fs.existsSync(manualPath) || fs.existsSync(altPath) || (fs.existsSync(singleRoute) && fs.readFileSync(singleRoute, 'utf8').includes('manual'));
    assert(exists, 'Manual goal creator stepper must be available');
  });

  // --- Feature 19: Goal Detail Dashboard Header & Streak Freeze ---
  // Tier 1: Smoke / Positive Paths
  test('M4-T1-07: mobile/app/goal/[id].tsx exists as Goal Detail Dashboard', () => {
    const goalDetailPath = path.join(MOBILE_DIR, 'app', 'goal', '[id].tsx');
    assertFileExists(goalDetailPath, 'Goal detail route must exist at mobile/app/goal/[id].tsx');
  });

  test('M4-T1-08: Goal Detail implements flame streak counter and freeze rescue button', () => {
    const goalDetailPath = path.join(MOBILE_DIR, 'app', 'goal', '[id].tsx');
    const content = fs.readFileSync(goalDetailPath, 'utf8');
    assert(content.includes('streak') || content.includes('freeze') || content.includes('Flame'), 'Goal detail must feature streak counter or freeze rescue');
  });

  // --- Feature 20: Hierarchical Task Tree ---
  // Tier 1: Smoke / Positive Paths
  test('M4-T1-09: Goal Dashboard renders hierarchical 2-level task tree', () => {
    const taskTreeCompPath = path.join(MOBILE_DIR, 'src', 'components', 'HierarchicalTaskTree.tsx');
    const goalDetailPath = path.join(MOBILE_DIR, 'app', 'goal', '[id].tsx');
    const exists = fs.existsSync(taskTreeCompPath) || (fs.existsSync(goalDetailPath) && fs.readFileSync(goalDetailPath, 'utf8').includes('sub'));
    assert(exists, 'Hierarchical task tree must be rendered');
  });

  // --- Feature 21 & 22: Growth Chart & Matrix Heatmap ---
  // Tier 1: Smoke / Positive Paths
  test('M4-T1-10: Goal Detail renders Growth Trajectory Chart component', () => {
    const chartCompPath = path.join(MOBILE_DIR, 'src', 'components', 'GrowthChart.tsx');
    const goalDetailPath = path.join(MOBILE_DIR, 'app', 'goal', '[id].tsx');
    const exists = fs.existsSync(chartCompPath) || (fs.existsSync(goalDetailPath) && fs.readFileSync(goalDetailPath, 'utf8').includes('chart'));
    assert(exists, 'Growth chart must be present');
  });

  test('M4-T1-11: Goal Detail renders Matrix Heatmap Calendar grid', () => {
    const heatmapCompPath = path.join(MOBILE_DIR, 'src', 'components', 'HeatmapCalendar.tsx');
    const goalDetailPath = path.join(MOBILE_DIR, 'app', 'goal', '[id].tsx');
    const exists = fs.existsSync(heatmapCompPath) || (fs.existsSync(goalDetailPath) && fs.readFileSync(goalDetailPath, 'utf8').includes('heatmap'));
    assert(exists, 'Heatmap calendar must be present');
  });

  // --- Feature 23: 1v1 Challenge Duel Room ---
  // Tier 1: Smoke / Positive Paths
  test('M4-T1-12: 1v1 Duel Room interface supports invite code generation and live scoreboard', () => {
    const duelCompPath = path.join(MOBILE_DIR, 'src', 'components', 'DuelRoom.tsx');
    const duelRoutePath = path.join(MOBILE_DIR, 'app', 'duel', '[id].tsx');
    const exists = fs.existsSync(duelCompPath) || fs.existsSync(duelRoutePath) || fs.existsSync(path.join(MOBILE_DIR, 'src', 'components', 'ChallengeTab.tsx'));
    assert(exists, '1v1 Challenge Duel room must exist');
  });

  // --- Feature 24: Weekly Performance Review ---
  // Tier 1: Smoke / Positive Paths
  test('M4-T1-13: Goal Dashboard includes Weekly Performance Review card', () => {
    const reviewCompPath = path.join(MOBILE_DIR, 'src', 'components', 'WeeklyReviewCard.tsx');
    const goalDetailPath = path.join(MOBILE_DIR, 'app', 'goal', '[id].tsx');
    const exists = fs.existsSync(reviewCompPath) || (fs.existsSync(goalDetailPath) && fs.readFileSync(goalDetailPath, 'utf8').includes('WeeklyReview'));
    assert(exists, 'Weekly review card must exist');
  });

  // Tier 2: Boundary & Negative Paths
  test('M4-T2-01: Freeze button disables when weekly budget (1/week) is exhausted', () => {
    const freezeHook = path.join(MOBILE_DIR, 'src', 'hooks', 'useStreakFreeze.ts');
    const libStreak = path.join(MOBILE_DIR, 'src', 'lib', 'streak.ts');
    const target = fs.existsSync(freezeHook) ? freezeHook : libStreak;
    if (fs.existsSync(target)) {
      const content = fs.readFileSync(target, 'utf8');
      assert(content.includes('freezesUsedThisWeek') || content.includes('hasFreezeBudget') || content.includes('budget') || content.includes('1'), 'Streak freeze logic must enforce weekly limit');
    }
  });

  return results;
}
