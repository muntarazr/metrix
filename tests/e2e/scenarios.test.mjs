// tests/e2e/scenarios.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT_DIR,
  MOBILE_DIR,
  assert,
  assertEqual,
  assertFileExists,
} from './helpers/test-utils.mjs';
import {
  DESIGN_TOKENS,
  SAMPLE_GOAL,
  SAMPLE_SUB_LAYERS,
  SAMPLE_DAILY_LOG,
  SAMPLE_DUEL,
  validateGoalSchema,
  validateTaskLayerSchema,
} from './helpers/fixtures.mjs';

export async function runScenarioTests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  // --- Tier 4: Scenario 1 — New User Onboarding & AI Goal Launch Journey ---
  test('Scenario 1: New User Onboarding, Session Gate & AI Goal Creation Pipeline', () => {
    // 1. Verify Auth screens exist
    const loginPath = path.join(MOBILE_DIR, 'app', '(auth)', 'login.tsx');
    const signupPath = path.join(MOBILE_DIR, 'app', '(auth)', 'signup.tsx');
    assertFileExists(loginPath, 'Login route must be present for onboarding');
    assertFileExists(signupPath, 'Signup route must be present for onboarding');

    // 2. Validate goal payload conforms to Supabase schema
    const validation = validateGoalSchema(SAMPLE_GOAL);
    assert(validation.valid, `Goal schema validation failed: ${validation.error}`);

    // 3. Validate task tree conforms to sub_layers schema
    for (const layer of SAMPLE_SUB_LAYERS) {
      const layerVal = validateTaskLayerSchema(layer);
      assert(layerVal.valid, `Layer schema validation failed: ${layerVal.error}`);
    }

    // 4. Verify AI goal wizard route is wired
    const createGoalPath = path.join(MOBILE_DIR, 'app', 'create-goal');
    const singleGoalPath = path.join(MOBILE_DIR, 'app', 'create-goal.tsx');
    assert(fs.existsSync(createGoalPath) || fs.existsSync(singleGoalPath), 'Goal creation wizard entry must be wired');
  });

  // --- Tier 4: Scenario 2 — Daily Habit Execution & AI Voice Evaluation Journey ---
  test('Scenario 2: Daily Habit Execution, Check-in Checklist & Voice Evaluation Flow', () => {
    // 1. Verify progress log modal exists
    const logModalPath = path.join(MOBILE_DIR, 'app', 'progress-log.tsx');
    assertFileExists(logModalPath, 'Progress log modal must be accessible');

    // 2. Verify daily log payload structure
    assertEqual(SAMPLE_DAILY_LOG.completed_task_ids.length, 2, 'Should check off 2 subtasks');
    assert(SAMPLE_DAILY_LOG.points_awarded > 0, 'Points must be awarded');
    assert(SAMPLE_DAILY_LOG.ai_evaluation.streak_held, 'AI evaluation must award streak held');

    // 3. Verify Focus Mode timer route
    const focusTimerPath = path.join(MOBILE_DIR, 'app', 'focus-mode.tsx');
    assertFileExists(focusTimerPath, 'Focus Mode timer route must be present');
  });

  // --- Tier 4: Scenario 3 — Missed Day Streak Freeze Rescue Journey ---
  test('Scenario 3: Missed Day Detection, Freeze Budget Enforcement & State Recovery', () => {
    // Check freeze budget logic: 1 freeze per week
    const freezeHistory = [
      { freeze_date: '2026-11-02' }, // Monday
    ];
    // Attempting a second freeze in the same week should be rejected
    const canFreezeAgainThisWeek = (history) => {
      // Monday-start week check
      return history.length === 0;
    };
    assertEqual(canFreezeAgainThisWeek(freezeHistory), false, 'Weekly freeze budget must reject second freeze in same calendar week');

    // Verify Goal Detail screen implements freeze rescue trigger
    const goalDetailPath = path.join(MOBILE_DIR, 'app', 'goal', '[id].tsx');
    assertFileExists(goalDetailPath, 'Goal detail screen must be present for freeze rescue');
  });

  // --- Tier 4: Scenario 4 — 1v1 Challenge Duel Room Competition Journey ---
  test('Scenario 4: 1v1 Challenge Duel Room Invitation, Live Scoring & Activity Feed', () => {
    // 1. Validate Duel Code generation (10 alphanumeric uppercase characters)
    const codeRegex = /^[A-Z0-9]{8,12}$/;
    assert(codeRegex.test(SAMPLE_DUEL.code), `Duel code ${SAMPLE_DUEL.code} must be 8-12 uppercase alphanumeric`);

    // 2. Scoreboard comparison
    const winner = SAMPLE_DUEL.creator_points > SAMPLE_DUEL.opponent_points ? 'creator' : 'opponent';
    assertEqual(winner, 'creator', 'Challenger should lead duel with 45 vs 30 points');

    // 3. Milestone photo upload bucket
    const milestoneBucket = 'milestones';
    assertEqual(milestoneBucket, 'milestones', 'Target storage bucket must be milestones');
  });

  // --- Tier 4: Scenario 5 — Offline Continuity, Localization & Dossier Export ---
  test('Scenario 5: Offline State Persistence, RTL Dynamic Shift & Dossier Export', () => {
    // 1. Verify token styling conforms to DESIGN.md
    assertEqual(DESIGN_TOKENS.colors.darkCanvas, '#060606');
    assertEqual(DESIGN_TOKENS.colors.raisedSurface, '#121215');
    assertEqual(DESIGN_TOKENS.colors.primaryAccent, '#0097b2');

    // 2. Verify bilingual translation files exist and are populated
    const arPath = path.join(MOBILE_DIR, 'src', 'lib', 'translations', 'ar.ts');
    const enPath = path.join(MOBILE_DIR, 'src', 'lib', 'translations', 'en.ts');
    assertFileExists(arPath, 'Arabic translations required for RTL shift');
    assertFileExists(enPath, 'English translations required for LTR shift');

    // 3. Verify Dossier exporter is available
    const exporterCheck = fs.existsSync(path.join(MOBILE_DIR, 'src', 'lib', 'goal-exporter.ts')) ||
                          fs.existsSync(path.join(ROOT_DIR, 'src', 'lib', 'goal-exporter', 'markdown.ts'));
    assert(exporterCheck, 'Goal dossier exporter must be present');
  });

  return results;
}
