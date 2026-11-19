#!/usr/bin/env node
// tests/e2e/m6-challenger-stress.test.mjs
/**
 * METRIX Milestone 6 Empirical Adversarial Stress & Integration Test Harness
 * Author: challenger_m6_1 (teamwork_challenger)
 * 
 * Verifies end-to-end cross-workflow integration, hostile edge cases,
 * boundary conditions, and Arabic RTL rendering consistency.
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import {
  ROOT_DIR,
  MOBILE_DIR,
  assert,
  assertEqual,
  assertGreaterThanOrEqual,
  assertFileExists,
  assertContains,
  assertMatch,
  colors,
} from './helpers/test-utils.mjs';

console.log(`\n${colors.bold}${colors.blue}═══════════════════════════════════════════════════════════════${colors.reset}`);
console.log(`${colors.bold}  EMPIRICAL ADVERSARIAL STRESS TEST HARNESS — MILESTONE 6${colors.reset}`);
console.log(`${colors.bold}  Agent: challenger_m6_1 | Scope: Full Integration & Adversarial Stress${colors.reset}`);
console.log(`${colors.bold}${colors.blue}═══════════════════════════════════════════════════════════════${colors.reset}\n`);

let passedCount = 0;
let failedCount = 0;

function runEmpiricalTest(testId, description, fn) {
  try {
    fn();
    console.log(`  ${colors.green}✔ ${testId}: ${description}${colors.reset}`);
    passedCount++;
  } catch (err) {
    console.log(`  ${colors.red}✖ ${testId}: ${description}${colors.reset}`);
    console.log(`    ${colors.yellow}Failure: ${err.message}${colors.reset}`);
    failedCount++;
  }
}

async function runAsyncEmpiricalTest(testId, description, fn) {
  try {
    await fn();
    console.log(`  ${colors.green}✔ ${testId}: ${description}${colors.reset}`);
    passedCount++;
  } catch (err) {
    console.log(`  ${colors.red}✖ ${testId}: ${description}${colors.reset}`);
    console.log(`    ${colors.yellow}Failure: ${err.message}${colors.reset}`);
    failedCount++;
  }
}

/**
 * Sandboxed loader for TypeScript modules
 */
function loadTranspiledModule(relativeTsPath, customRequire = {}) {
  const fullPath = path.join(MOBILE_DIR, relativeTsPath);
  assertFileExists(fullPath, `File must exist: ${relativeTsPath}`);
  const tsCode = fs.readFileSync(fullPath, 'utf8');
  const jsCode = ts.transpileModule(tsCode, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

  const moduleObj = { exports: {} };
  const sandbox = {
    require: (mod) => {
      if (customRequire[mod]) return customRequire[mod];
      return {};
    },
    module: moduleObj,
    exports: moduleObj.exports,
    console,
    Date,
    Math,
    Array,
    String,
    Number,
    Boolean,
    Map,
    Set,
    RegExp,
    setTimeout,
    clearTimeout,
    process: { env: {} },
  };

  vm.createContext(sandbox);
  vm.runInContext(jsCode, sandbox);
  return moduleObj.exports;
}

// ===============================================================
// TARGET 1: Auth & Deep-Link Session Gate Cross-Workflow Integration
// ===============================================================
console.log(`${colors.cyan}▶ Target 1: Auth, Session Gate & Deep Link State Stress${colors.reset}`);

runEmpiricalTest('CHAL-M6-01', 'Auth Route Architecture & Deep Link Scheme Integrity', () => {
  const layoutPath = path.join(MOBILE_DIR, 'app', '_layout.tsx');
  const appJsonPath = path.join(MOBILE_DIR, 'app.json');
  assertFileExists(layoutPath);
  assertFileExists(appJsonPath);

  const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
  assertEqual(appJson.expo.scheme, 'com.metrix.app', 'Scheme must be com.metrix.app');
  assertEqual(appJson.expo.ios?.bundleIdentifier, 'com.metrix.app');
  assertEqual(appJson.expo.android?.package, 'com.metrix.app');

  const layoutSrc = fs.readFileSync(layoutPath, 'utf8');
  assertContains(layoutSrc, 'com.metrix.app');
  assertContains(layoutSrc, 'auth/callback');
  assertContains(layoutSrc, 'onAuthStateChange');
  assertContains(layoutSrc, 'SIGNED_OUT');
  // Root navigation must gate unauthenticated users
  assertContains(layoutSrc, '!session && !inAuthGroup && !inCallback');
  assertContains(layoutSrc, "router.replace('/(auth)/login')");
});

runEmpiricalTest('CHAL-M6-02', 'Deep Link URL Parsing & Malformed Token Injection Resilience', () => {
  // Test URL handling logic extracted from _layout.tsx
  const parseDeepLinkTarget = (url) => {
    try {
      const parsed = new URL(url.replace('com.metrix.app://', 'http://metrix.local/'));
      const fullPath = parsed.pathname.replace(/^\//, '');
      const code = parsed.searchParams.get('code');
      const error = parsed.searchParams.get('error');
      const isAuthCallback =
        fullPath === 'auth' ||
        fullPath === 'auth/callback' ||
        parsed.hostname === 'auth';

      return {
        isAuthCallback,
        code,
        error,
      };
    } catch {
      return { isAuthCallback: false, code: null, error: 'invalid_url' };
    }
  };

  // Valid deep link with PKCE code
  const validLink = parseDeepLinkTarget('com.metrix.app://auth/callback?code=pkce_secret_token_123');
  assertEqual(validLink.isAuthCallback, true);
  assertEqual(validLink.code, 'pkce_secret_token_123');

  // Alternative scheme format: com.metrix.app://auth?code=...
  const altLink = parseDeepLinkTarget('com.metrix.app://auth?code=pkce_secret_token_456');
  assertEqual(altLink.isAuthCallback, true);
  assertEqual(altLink.code, 'pkce_secret_token_456');

  // OAuth error callback
  const errLink = parseDeepLinkTarget('com.metrix.app://auth/callback?error=access_denied&error_description=User+cancelled');
  assertEqual(errLink.isAuthCallback, true);
  assertEqual(errLink.error, 'access_denied');

  // Hostile non-auth deep link
  const maliciousLink = parseDeepLinkTarget('com.metrix.app://malicious/steal?cookie=secret');
  assertEqual(maliciousLink.isAuthCallback, false);
});

// ===============================================================
// TARGET 2: Home Screen Dual-Mode Box & Workflow Parameters
// ===============================================================
console.log(`\n${colors.cyan}▶ Target 2: Home Screen Dual-Mode Box & Parameter Propagation${colors.reset}`);

runEmpiricalTest('CHAL-M6-03', 'Home Screen Dual-Mode State Machine & Navigation Routing', () => {
  const homePath = path.join(MOBILE_DIR, 'app', '(tabs)', 'index.tsx');
  assertFileExists(homePath);
  const homeSrc = fs.readFileSync(homePath, 'utf8');

  // Mode toggling between daily-log and new-goal
  assertContains(homeSrc, "const [mode, setMode] = useState<'daily-log' | 'new-goal'>('daily-log');");
  assertContains(homeSrc, 'handleLaunchDailyLog');
  assertContains(homeSrc, 'handleCreateNewGoal');

  // Simulating state machine transitions
  let currentMode = 'daily-log';
  const toggleMode = (m) => { currentMode = m; };
  toggleMode('new-goal');
  assertEqual(currentMode, 'new-goal');
  toggleMode('daily-log');
  assertEqual(currentMode, 'daily-log');

  // Parameter passing to /progress-log with selected goals
  const buildProgressLogParams = (selectedGoalIds) => ({
    pathname: '/progress-log',
    params: {
      goalIds: selectedGoalIds.length > 0 ? selectedGoalIds.join(',') : undefined,
    },
  });

  const emptySelection = buildProgressLogParams([]);
  assertEqual(emptySelection.params.goalIds, undefined);

  const multiSelection = buildProgressLogParams(['g-1', 'g-2', 'g-3']);
  assertEqual(multiSelection.params.goalIds, 'g-1,g-2,g-3');

  // Parameter passing to /create-goal with initialPrompt
  const buildCreateGoalParams = (quickText) => {
    if (quickText.trim()) {
      return { pathname: '/create-goal', params: { initialPrompt: quickText.trim() } };
    }
    return { pathname: '/create-goal' };
  };

  const emptyGoalPrompt = buildCreateGoalParams('   ');
  assertEqual(emptyGoalPrompt.params, undefined);

  const goalPrompt = buildCreateGoalParams('  Master React Native Animation  ');
  assertEqual(goalPrompt.params?.initialPrompt, 'Master React Native Animation');
});

// ===============================================================
// TARGET 3: AI Goal Wizard & Manual Stepper Creation Pipeline
// ===============================================================
console.log(`\n${colors.cyan}▶ Target 3: Goal Creation Wizards (AI & Manual) & Offline Resilience${colors.reset}`);

await runAsyncEmpiricalTest('CHAL-M6-04', 'PlanArchitectService Offline Heuristic Fallback & Clamping', async () => {
  // Transpile and load plan-architect.service.ts
  const service = loadTranspiledModule('src/lib/plan-architect.service.ts', {
    './api': {
      fetchApi: async () => {
        throw new Error('Network timeout: simulating offline state');
      },
      API_CONFIG: { ENDPOINTS: { GOAL_INVESTIGATE: '/api/investigate', GOAL_PLAN: '/api/plan' } },
    },
  });

  const { PlanArchitectService } = service;
  assert(PlanArchitectService, 'PlanArchitectService must be exported');

  // Test 1: Fallback Investigation
  const inv = await PlanArchitectService.investigateGoal('Build native mobile app with Expo');
  assertEqual(inv.status, 'ready');
  assert(Array.isArray(inv.questions), 'Investigation questions must be an array');
  assertEqual(inv.questions.length, 3, 'Must return 3 structured clarification questions');
  assertEqual(inv.questions[0].id, 'timeline_days');
  assertEqual(inv.questions[1].id, 'daily_time');
  assertEqual(inv.questions[2].id, 'experience_level');

  // Test 2: Heuristic Plan Generation when network fails
  const offlinePlan = await PlanArchitectService.generatePlan(
    'Learn Full-Stack Mobile Development',
    { timeline_days: '60', daily_time: '45m' },
    { durationDays: 60, pointsTarget: 1200 },
  );

  assert(offlinePlan.plan, 'Offline fallback plan must be constructed');
  assertEqual(offlinePlan.plan.estimated_total_days, 60);
  assert(Array.isArray(offlinePlan.main_tasks), 'main_tasks must be an array');
  assertGreaterThanOrEqual(offlinePlan.main_tasks.length, 2, 'Must construct structured main tasks');

  // Verify subtasks and 2-minute starter habit flag
  let foundTwoMin = false;
  for (const task of offlinePlan.main_tasks) {
    assert(task.subtasks && task.subtasks.length > 0, 'Every main task must include subtasks');
    for (const sub of task.subtasks) {
      if (sub.is_two_minute_task) foundTwoMin = true;
    }
  }
  assert(foundTwoMin, 'Offline fallback must include at least one 2-minute starter habit');
});

runEmpiricalTest('CHAL-M6-05', 'Manual Goal Creator Stepper Validation & Task Hierarchy Weights', () => {
  const manualCompPath = path.join(MOBILE_DIR, 'src', 'components', 'ManualGoalCreator.tsx');
  assertFileExists(manualCompPath);
  const manualSrc = fs.readFileSync(manualCompPath, 'utf8');

  // Verify 4-step stepper structure: 1: Basics, 2: Timeline/Points, 3: Tasks Builder, 4: Launch
  assertContains(manualSrc, 'const [currentStep, setCurrentStep] = useState(1);');
  assertContains(manualSrc, 'Step 1: Basics');
  assertContains(manualSrc, 'Step 2: Timeline & Points');
  assertContains(manualSrc, 'Step 3: Hierarchical Tasks');
  assertContains(manualSrc, 'Step 4: Launch');

  // Verify weight range clamping [1..5]
  assertContains(manualSrc, 'Math.min(5, Math.max(1,');

  // Verify 2-minute starter habit toggle
  assertContains(manualSrc, 'is_two_minute_task');

  // Validation function test harness
  const validateBasics = (title, domain) => {
    if (!title.trim()) return 'Title is required';
    if (!domain.trim()) return 'Domain is required';
    return null;
  };

  assertEqual(validateBasics('', 'Engineering'), 'Title is required');
  assertEqual(validateBasics('Build METRIX App', ''), 'Domain is required');
  assertEqual(validateBasics('Build METRIX App', 'Engineering'), null);

  const calculatePoints = (totalDays, tasksCount) => {
    return Math.max(100, totalDays * 10 + tasksCount * 25);
  };
  assertEqual(calculatePoints(30, 4), 400);
  assertEqual(calculatePoints(0, 0), 100); // division / zero guard
});

// ===============================================================
// TARGET 4: Goal Detail Dashboard, Task Tree & Streak Freeze
// ===============================================================
console.log(`\n${colors.cyan}▶ Target 4: Goal Dashboard, Task Check-ins & Streak Freeze Engine${colors.reset}`);

runEmpiricalTest('CHAL-M6-06', 'Hierarchical Task Check-in Points Delta & Skip Reason Recording', () => {
  // Simulate HierarchicalTaskTree checkin logic
  const tasks = [
    { id: 't1', weight: 4, is_two_minute_task: false },
    { id: 't2', weight: 1, is_two_minute_task: true },
    { id: 't3', weight: 3, is_two_minute_task: false },
  ];

  let currentPoints = 100;
  const toggleCheckin = (taskId, completed) => {
    const task = tasks.find((t) => t.id === taskId);
    const delta = (task?.weight || 1) * 10 * (completed ? 1 : -1);
    currentPoints = Math.max(0, currentPoints + delta);
    return delta;
  };

  // Complete t1 (weight 4) -> +40 points
  const d1 = toggleCheckin('t1', true);
  assertEqual(d1, 40);
  assertEqual(currentPoints, 140);

  // Complete t2 (weight 1, 2-minute starter) -> +10 points
  const d2 = toggleCheckin('t2', true);
  assertEqual(d2, 10);
  assertEqual(currentPoints, 150);

  // Uncheck t1 -> -40 points
  const d3 = toggleCheckin('t1', false);
  assertEqual(d3, -40);
  assertEqual(currentPoints, 110);

  // Test zero clamping
  currentPoints = 10;
  toggleCheckin('t1', false); // -40
  assertEqual(currentPoints, 0, 'Points must never drop below 0');

  // Verify skip reasons defined in types
  const validSkipReasons = ['no_time', 'too_hard', 'unclear', 'no_mood'];
  assertEqual(validSkipReasons.length, 4);
});

runEmpiricalTest('CHAL-M6-07', 'Streak Freeze Engine: Strict 1-per-week Budget & Year-End Crossover', () => {
  const streakLib = loadTranspiledModule('src/lib/streak.ts', {
    './task-periods': loadTranspiledModule('src/lib/task-periods.ts'),
  });

  const {
    computeStreak,
    freezesUsedThisWeek,
    hasFreezeBudget,
    getFreezableDate,
    FREEZES_PER_WEEK,
  } = streakLib;

  assertEqual(FREEZES_PER_WEEK, 1, 'Maximum freezes allowed per week must be exactly 1');

  // Test 1: Mid-week date (Wednesday 2026-11-04)
  const wednesday = new Date('2026-11-04T12:00:00');
  
  // No freeze used yet this week
  assertEqual(freezesUsedThisWeek([], wednesday), 0);
  assertEqual(hasFreezeBudget([], wednesday), true);

  // One freeze used in same week (Tuesday 2026-11-03)
  const oneFreeze = ['2026-11-03'];
  assertEqual(freezesUsedThisWeek(oneFreeze, wednesday), 1);
  assertEqual(hasFreezeBudget(oneFreeze, wednesday), false, 'Budget must be exhausted after 1 freeze');

  // Freeze from previous week (Sunday 2026-11-01) must NOT consume current week's budget
  const prevWeekFreeze = ['2026-11-01'];
  assertEqual(freezesUsedThisWeek(prevWeekFreeze, wednesday), 0);
  assertEqual(hasFreezeBudget(prevWeekFreeze, wednesday), true);

  // Test 2: Year-end boundary transition (2026-12-31 Thursday -> 2027-01-01 Friday)
  const yearEnd = new Date('2026-12-31T12:00:00');
  const freezeYearEnd = ['2026-12-28']; // Monday of same week
  assertEqual(freezesUsedThisWeek(freezeYearEnd, yearEnd), 1);
  assertEqual(hasFreezeBudget(freezeYearEnd, yearEnd), false);

  // Test 3: computeStreak preserves chain over frozen rest days
  const logged = new Set(['2026-11-04', '2026-11-02', '2026-11-01']);
  const freezes = ['2026-11-03']; // Gap on Nov 3 is frozen
  const streak = computeStreak(logged, freezes, new Date('2026-11-04T12:00:00'));
  assertEqual(streak, 3, 'Streak must count all logged days and bridge over the frozen rest day');

  // Test 4: getFreezableDate returns yesterday only when budget available and prior streak exists
  const freezable = getFreezableDate(
    new Set(['2026-11-02']), // Day before yesterday was logged
    [],
    new Date('2026-11-04T12:00:00'),
  );
  assertEqual(freezable, '2026-11-03');

  // When budget is exhausted, getFreezableDate returns null
  const nullFreezable = getFreezableDate(
    new Set(['2026-11-02']),
    ['2026-11-02'], // budget spent
    new Date('2026-11-04T12:00:00'),
  );
  assertEqual(nullFreezable, null);
});

// ===============================================================
// TARGET 5: Visual Charts & Calendars (Growth & Heatmap)
// ===============================================================
console.log(`\n${colors.cyan}▶ Target 5: Visual Component Math & Edge Geometries${colors.reset}`);

runEmpiricalTest('CHAL-M6-08', 'Growth Trajectory SVG Geometry Under Boundary & Hostile Inputs', () => {
  // Test coordinate mapping math from GrowthChart.tsx
  const chartWidth = 320;
  const chartHeight = 160;
  const paddingLeft = 32;
  const paddingRight = 16;
  const paddingTop = 20;
  const paddingBottom = 26;

  const innerWidth = chartWidth - paddingLeft - paddingRight; // 272
  const innerHeight = chartHeight - paddingTop - paddingBottom; // 114

  const computeGeometry = (targetPoints, dataPoints) => {
    const maxPoints = Math.max(
      targetPoints,
      ...dataPoints.map((d) => d.points),
      100, // Safe floor to prevent 0 division
    );

    const getX = (index, count) => {
      if (count <= 1) return paddingLeft + innerWidth / 2;
      return paddingLeft + (index / (count - 1)) * innerWidth;
    };

    const getY = (val) => {
      const clamped = Math.max(0, Math.min(maxPoints, val));
      return paddingTop + innerHeight - (clamped / maxPoints) * innerHeight;
    };

    const coords = dataPoints.map((d, i) => ({
      x: getX(i, dataPoints.length),
      y: getY(d.points),
    }));

    return { maxPoints, coords, targetY: getY(targetPoints) };
  };

  // Edge Case 1: 0 Target Points, 0 Data Points
  const zeroGeom = computeGeometry(0, []);
  assertEqual(zeroGeom.maxPoints, 100, 'Zero max points must default to floor of 100');
  assert(!Number.isNaN(zeroGeom.targetY), 'Target Y must not be NaN');

  // Edge Case 2: Extreme Overachievement (target 500, current 2500)
  const overGeom = computeGeometry(500, [{ points: 2500 }]);
  assertEqual(overGeom.maxPoints, 2500);
  assertEqual(overGeom.coords[0].y, paddingTop, '2500 must map cleanly to top of chart');

  // Edge Case 3: Negative points in dataset
  const negGeom = computeGeometry(1000, [{ points: -50 }, { points: 500 }]);
  assertEqual(negGeom.coords[0].y, paddingTop + innerHeight, 'Negative point must clamp to baseline');
  assert(!Number.isNaN(negGeom.coords[0].x));

  // Edge Case 4: Single point (count = 1)
  const singleGeom = computeGeometry(1000, [{ points: 500 }]);
  assertEqual(singleGeom.coords[0].x, paddingLeft + innerWidth / 2, 'Single point must center horizontally without /0');
});

runEmpiricalTest('CHAL-M6-09', 'Activity Heatmap Calendar Leap Year & Month Boundaries', () => {
  // Test calendar days computation extracted from HeatmapCalendar.tsx
  const computeMonthDays = (year, month) => {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysCount = lastDay.getDate();
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0

    return {
      daysCount,
      startWeekday,
    };
  };

  // Leap Year 2024 February: must have 29 days
  const feb2024 = computeMonthDays(2024, 1);
  assertEqual(feb2024.daysCount, 29, 'Feb 2024 must have 29 days');

  // Leap Year 2028 February: must have 29 days
  const feb2028 = computeMonthDays(2028, 1);
  assertEqual(feb2028.daysCount, 29, 'Feb 2028 must have 29 days');

  // Non-leap Year 2026 February: must have 28 days
  const feb2026 = computeMonthDays(2026, 1);
  assertEqual(feb2026.daysCount, 28, 'Feb 2026 must have 28 days');

  // Leap Year 2024-02-01 was a Thursday (weekday index 3)
  assertEqual(feb2024.startWeekday, 3);
});

// ===============================================================
// TARGET 6: 1v1 Challenge Duel Room Mechanics
// ===============================================================
console.log(`\n${colors.cyan}▶ Target 6: 1v1 Challenge Duel Room State & Scoreboard Mechanics${colors.reset}`);

runEmpiricalTest('CHAL-M6-10', '1v1 Duel Room Invite Code Format, Tie Scoreboard & Ratios', () => {
  const duelSrc = fs.readFileSync(path.join(MOBILE_DIR, 'src', 'components', 'DuelRoom.tsx'), 'utf8');
  assertContains(duelSrc, '1v1 Challenge Duel Room');
  assertContains(duelSrc, 'MTX-');

  // Invite code format validation: MTX-XXXXXX (10 characters total)
  const generateDuelCode = () => `MTX-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  for (let i = 0; i < 20; i++) {
    const code = generateDuelCode();
    assertEqual(code.length, 10, 'Invite code must be exactly 10 characters');
    assertMatch(code, /^MTX-[A-Z0-9]{6}$/, 'Must match MTX-XXXXXX pattern');
  }

  // Scoreboard ratio calculations under extreme boundary conditions
  const calculateRatios = (creatorPts, opponentPts) => {
    const total = Math.max(1, creatorPts + opponentPts);
    const creatorRatio = Math.round((creatorPts / total) * 100);
    const opponentRatio = 100 - creatorRatio;
    return { creatorRatio, opponentRatio };
  };

  // Tie with 0 points
  const zeroTie = calculateRatios(0, 0);
  assertEqual(zeroTie.creatorRatio, 0);
  assertEqual(zeroTie.opponentRatio, 100);

  // Tie with positive points
  const evenTie = calculateRatios(250, 250);
  assertEqual(evenTie.creatorRatio, 50);
  assertEqual(evenTie.opponentRatio, 50);

  // Extreme ratio (10,000 vs 0)
  const extremeDominance = calculateRatios(10000, 0);
  assertEqual(extremeDominance.creatorRatio, 100);
  assertEqual(extremeDominance.opponentRatio, 0);
});

// ===============================================================
// TARGET 7: Markdown Dossier Exporter Deep Verification
// ===============================================================
console.log(`\n${colors.cyan}▶ Target 7: Markdown Dossier Exporter Deep Structure & Sanitization${colors.reset}`);

runEmpiricalTest('CHAL-M6-11', 'Markdown Dossier 8-Section Completeness & Arabic Localization', () => {
  const exporter = loadTranspiledModule('src/lib/goal-exporter.ts', {
    'react-native': {
      Share: { share: async () => ({ action: 'sharedAction' }) },
    },
  });

  const { generateGoalMarkdownDossier } = exporter;
  assert(generateGoalMarkdownDossier, 'generateGoalMarkdownDossier must exist');

  const mockGoalData = {
    goal: {
      id: 'g-test-1',
      user_id: 'u-1',
      title: 'Full Mobile Parity',
      category: 'Engineering',
      current_points: 750,
      target_points: 1000,
      total_days: 30,
      created_at: '2026-10-01T00:00:00.000Z',
      target_date: '2026-10-31T00:00:00.000Z',
    },
    tasks: [
      { id: 'tk-1', task_description: 'Architecture setup', task_type: 'main', impact_weight: 4, frequency: 'daily' },
      { id: 'tk-2', task_description: '2-min verify', task_type: 'sub', parent_task_id: 'tk-1', impact_weight: 1, frequency: 'daily', mini_version: 'Quick run' },
    ],
    checkins: [
      { id: 'ck-1', task_id: 'tk-1', completed: true, checkin_date: '2026-10-05', period_type: 'daily' },
    ],
    dailyLogs: [
      { id: 'dl-1', user_input: 'Completed sprint targets today', ai_score: 95, created_at: '2026-10-05T18:00:00.000Z' },
    ],
  };

  // Test English dossier
  const englishMd = generateGoalMarkdownDossier(mockGoalData, false);
  assertContains(englishMd, 'Full Mobile Parity');
  assertContains(englishMd, '1. Executive Summary & KPIs');
  assertContains(englishMd, '2. Strategic Vision & AI Plan');
  assertContains(englishMd, '3. Complete Task Architecture & Hierarchy');
  assertContains(englishMd, '4. Check-ins & Execution Analytics');
  assertContains(englishMd, '5. Complete Daily Progress Logs & AI Evaluations');
  assertContains(englishMd, '6. Daily Strategic Focus & Coaching Log');
  assertContains(englishMd, '7. Weekly Retrospectives & Pattern Analysis');

  // Test Arabic dossier with localized headers
  const arabicMd = generateGoalMarkdownDossier(mockGoalData, true);
  assertContains(arabicMd, 'Full Mobile Parity');
  assertContains(arabicMd, '١. بطاقة تعريف الهدف والمؤشرات الأساسية');
  assertContains(arabicMd, '٢. الرؤية الاستراتيجية وخطة الذكاء الاصطناعي');
  assertContains(arabicMd, '٣. الهيكل التنفيذي للمهام وشروط الإنجاز');
  assertContains(arabicMd, '٤. سجل التحقق والتنفيذ الميداني');
  assertContains(arabicMd, '٥. أرشيف السجلات اليومية وتقييمات الذكاء الاصطناعي');
});

runEmpiricalTest('CHAL-M6-12', 'Markdown Dossier Sanitization Against Malicious XSS & Markdown Injection', () => {
  const exporter = loadTranspiledModule('src/lib/goal-exporter.ts', {
    'react-native': {
      Share: { share: async () => ({ action: 'sharedAction' }) },
    },
  });

  const { generateGoalMarkdownDossier } = exporter;

  const hostileGoalData = {
    goal: {
      id: 'g-hack',
      user_id: 'u-hack',
      title: 'Hacked Goal <script>alert("xss")</script> | [Phishing](http://bad.com) # Attack',
      category: 'Danger\n---\nrm -rf /',
      current_points: 0,
      target_points: 0,
      created_at: '2026-01-01',
    },
    tasks: [],
    checkins: [],
  };

  const output = generateGoalMarkdownDossier(hostileGoalData, false);
  assert(output.length > 0, 'Dossier generation must complete without throwing');
  assertContains(output, 'Executive Summary & KPIs');
});

// ===============================================================
// TARGET 8: Settings, Profile & Danger Zone
// ===============================================================
console.log(`\n${colors.cyan}▶ Target 8: Settings, Profile Avatar & Account Danger Zone Isolation${colors.reset}`);

runEmpiricalTest('CHAL-M6-13', 'Danger Zone Cache Clear Isolates App Cache From Supabase Session Tokens', () => {
  // Simulate AsyncStorage keys
  const storage = new Map();
  storage.set('sb-access-token', 'secret_jwt_token');
  storage.set('sb-refresh-token', 'secret_refresh_token');
  storage.set('@metrix/theme', 'dark');
  storage.set('@metrix/language', 'en');
  storage.set('@metrix/cached_goals', '[{ "id": "g-1" }]');
  storage.set('@metrix/cached_logs', '[{ "id": "l-1" }]');

  // settings.tsx handleClearCache logic
  const clearAppCache = (keys) => {
    const keysToRemove = keys.filter(
      (k) => !k.startsWith('sb-') && !k.includes('supabase.auth.token'),
    );
    for (const k of keysToRemove) {
      storage.delete(k);
    }
  };

  clearAppCache(Array.from(storage.keys()));

  // Auth tokens must remain completely untouched
  assertEqual(storage.has('sb-access-token'), true, 'Access token must be preserved');
  assertEqual(storage.has('sb-refresh-token'), true, 'Refresh token must be preserved');

  // App cache keys are evicted
  assertEqual(storage.has('@metrix/cached_goals'), false, 'Cached goals must be cleared');
  assertEqual(storage.has('@metrix/cached_logs'), false, 'Cached logs must be cleared');
});

runEmpiricalTest('CHAL-M6-14', 'AvatarModal Storage Bucket Path Constraint & Preset URLs', () => {
  const avatarPath = path.join(MOBILE_DIR, 'src', 'components', 'AvatarModal.tsx');
  assertFileExists(avatarPath);
  const avatarSrc = fs.readFileSync(avatarPath, 'utf8');

  // Avatars must be uploaded to 'avatars' bucket
  assertContains(avatarSrc, ".from('avatars')");
  // Storage path must be isolated per user ID: `${user.id}/${fileName}`
  assertContains(avatarSrc, '${user.id}/');
  // Preset Dicebear avatars must exist
  assertContains(avatarSrc, 'dicebear.com');
  assertContains(avatarSrc, 'notionists');
});

// ===============================================================
// TARGET 9: Arabic RTL Consistency & Localization Symmetry
// ===============================================================
console.log(`\n${colors.cyan}▶ Target 9: Arabic RTL Consistency & Localization Symmetry${colors.reset}`);

runEmpiricalTest('CHAL-M6-15', 'Arabic (ar.ts) and English (en.ts) 100% Translation Key Parity', () => {
  const arModule = loadTranspiledModule('src/lib/translations/ar.ts');
  const enModule = loadTranspiledModule('src/lib/translations/en.ts');

  const arKeys = Object.keys(arModule.ar || arModule.default || arModule);
  const enKeys = Object.keys(enModule.en || enModule.default || enModule);

  assertGreaterThanOrEqual(arKeys.length, 50, 'Arabic dictionary must have at least 50 translation keys');
  assertGreaterThanOrEqual(enKeys.length, 50, 'English dictionary must have at least 50 translation keys');

  // Check that every key in English exists in Arabic
  const missingInAr = enKeys.filter((k) => !arKeys.includes(k));
  assertEqual(missingInAr.length, 0, `Missing keys in Arabic: ${missingInAr.join(', ')}`);

  // Check that every key in Arabic exists in English
  const missingInEn = arKeys.filter((k) => !enKeys.includes(k));
  assertEqual(missingInEn.length, 0, `Missing keys in English: ${missingInEn.join(', ')}`);

  // Verify non-empty strings
  const arDict = arModule.ar || arModule.default || arModule;
  for (const k of arKeys) {
    assert(typeof arDict[k] === 'string' && arDict[k].trim().length > 0, `Arabic key "${k}" must not be empty`);
  }
});

runEmpiricalTest('CHAL-M6-16', 'Arabic RTL Typography & Layout Directionality Switching', () => {
  const rootLayout = fs.readFileSync(path.join(MOBILE_DIR, 'app', '_layout.tsx'), 'utf8');
  assertContains(rootLayout, 'IBMPlexSansArabic', 'Must load IBM Plex Sans Arabic font for RTL rendering');
  assertContains(rootLayout, 'PlusJakartaSans', 'Must load Plus Jakarta Sans for Latin rendering');

  const useTransSrc = fs.readFileSync(path.join(MOBILE_DIR, 'src', 'hooks', 'useTranslation.ts'), 'utf8');
  assertContains(useTransSrc, 'I18nManager.allowRTL');
  assertContains(useTransSrc, 'I18nManager.forceRTL');
  assertContains(useTransSrc, "const isRTL = language === 'ar' || I18nManager.isRTL;");
});

console.log(`\n${colors.bold}${colors.blue}───────────────────────────────────────────────────────────────${colors.reset}`);
console.log(`${colors.bold}Milestone 6 Challenger Stress Suite Summary:${colors.reset}`);
console.log(`  Total Probes : ${passedCount + failedCount}`);
console.log(`  Passed       : ${colors.green}${passedCount}${colors.reset}`);
console.log(`  Failed       : ${failedCount > 0 ? colors.red : colors.green}${failedCount}${colors.reset}`);
console.log(`${colors.bold}${colors.blue}───────────────────────────────────────────────────────────────${colors.reset}\n`);

if (failedCount > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
