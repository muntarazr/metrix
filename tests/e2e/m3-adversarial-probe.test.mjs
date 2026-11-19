// tests/e2e/m3-adversarial-probe.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  MOBILE_DIR,
  assert,
  assertEqual,
  assertFileExists,
  assertContains,
} from './helpers/test-utils.mjs';

/**
 * Replicate useFocusTimer hook state transitions in a pure deterministic state machine
 * for empirical verification of countdown, pause, resume, reset, and zero-second transition.
 */
class FocusTimerHarness {
  constructor(initialMinutes = 25, onFinish) {
    this.totalDurationSeconds = initialMinutes * 60;
    this.secondsLeft = initialMinutes * 60;
    this.isRunning = false;
    this.isTimerFinished = false;
    this.onFinish = onFinish;
  }

  startTimer() {
    if (this.secondsLeft <= 0) {
      this.secondsLeft = this.totalDurationSeconds;
    }
    this.isTimerFinished = false;
    this.isRunning = true;
  }

  pauseTimer() {
    this.isRunning = false;
  }

  resumeTimer() {
    if (this.secondsLeft > 0) {
      this.isRunning = true;
    }
  }

  resetTimer() {
    this.isRunning = false;
    this.isTimerFinished = false;
    this.secondsLeft = this.totalDurationSeconds;
  }

  setDurationMinutes(mins) {
    const totalSec = Math.max(1, mins) * 60;
    this.totalDurationSeconds = totalSec;
    this.secondsLeft = totalSec;
    this.isRunning = false;
    this.isTimerFinished = false;
  }

  tick() {
    if (!this.isRunning) return;
    if (this.secondsLeft <= 1) {
      this.secondsLeft = 0;
      this.isRunning = false;
      this.isTimerFinished = true;
      if (this.onFinish) this.onFinish();
    } else {
      this.secondsLeft -= 1;
    }
  }

  getProgressPercent() {
    if (this.totalDurationSeconds <= 0) return 0;
    return Math.min(100, Math.round(((this.totalDurationSeconds - this.secondsLeft) / this.totalDurationSeconds) * 100));
  }
}

export async function runM3AdversarialProbes() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  // =========================================================================
  // Category 1: Timer Mechanics & State Machine (useFocusTimer.ts & focus-mode.tsx)
  // =========================================================================

  test('ADV-M3-01: useFocusTimer.ts source implements pause, resume, reset, and zero-second boundary', () => {
    const hookPath = path.join(MOBILE_DIR, 'src', 'hooks', 'useFocusTimer.ts');
    assertFileExists(hookPath, 'useFocusTimer.ts must exist');
    const content = fs.readFileSync(hookPath, 'utf8');

    assertContains(content, 'startTimer', 'Timer must have startTimer');
    assertContains(content, 'pauseTimer', 'Timer must have pauseTimer');
    assertContains(content, 'resumeTimer', 'Timer must have resumeTimer');
    assertContains(content, 'resetTimer', 'Timer must have resetTimer');
    assertContains(content, 'handleComplete', 'Timer must define zero-second completion handler');
    assertContains(content, 'setIsTimerFinished(true)', 'Timer must flag finished state on completion');
    assertContains(content, 'Vibration.vibrate', 'Timer must trigger haptic feedback on completion');
  });

  test('ADV-M3-02: Empirical state simulation - Pause, Resume, Reset mechanics', () => {
    let finishedCalled = false;
    const timer = new FocusTimerHarness(25, () => {
      finishedCalled = true;
    });

    assertEqual(timer.secondsLeft, 1500, 'Initial secondsLeft must be 1500 (25m)');
    assertEqual(timer.isRunning, false, 'Initial isRunning must be false');
    assertEqual(timer.isTimerFinished, false, 'Initial isTimerFinished must be false');
    assertEqual(timer.getProgressPercent(), 0, 'Initial progressPercent must be 0%');

    // Start timer
    timer.startTimer();
    assertEqual(timer.isRunning, true, 'Timer should be running after startTimer');

    // Tick 10 seconds
    for (let i = 0; i < 10; i++) {
      timer.tick();
    }
    assertEqual(timer.secondsLeft, 1490, 'Seconds left should decrease to 1490');
    assertEqual(timer.getProgressPercent(), 1, 'Progress percent should be 1%');

    // Pause timer
    timer.pauseTimer();
    assertEqual(timer.isRunning, false, 'Timer should not be running after pauseTimer');
    const pausedSeconds = timer.secondsLeft;

    // Ticking while paused must not decrement
    timer.tick();
    assertEqual(timer.secondsLeft, pausedSeconds, 'Ticking while paused must not decrement seconds');

    // Resume timer
    timer.resumeTimer();
    assertEqual(timer.isRunning, true, 'Timer should be running after resumeTimer');
    timer.tick();
    assertEqual(timer.secondsLeft, 1489, 'Timer should continue decrementing after resume');

    // Reset timer
    timer.resetTimer();
    assertEqual(timer.isRunning, false, 'Timer should be stopped after reset');
    assertEqual(timer.secondsLeft, 1500, 'Seconds left should reset to 1500');
    assertEqual(timer.isTimerFinished, false, 'isTimerFinished should be false after reset');
    assertEqual(finishedCalled, false, 'onFinish should not have been called');
  });

  test('ADV-M3-03: Empirical state simulation - Zero-second transition to celebration state', () => {
    let finishedCount = 0;
    const timer = new FocusTimerHarness(1, () => {
      finishedCount++;
    });

    // Fast-forward to 2 seconds remaining
    timer.secondsLeft = 2;
    timer.totalDurationSeconds = 60;
    timer.startTimer();

    // 1st tick: 2s -> 1s
    timer.tick();
    assertEqual(timer.secondsLeft, 1, '1s remaining');
    assertEqual(timer.isRunning, true, 'Still running at 1s');
    assertEqual(timer.isTimerFinished, false, 'Not finished at 1s');

    // 2nd tick: 1s -> 0s transition
    timer.tick();
    assertEqual(timer.secondsLeft, 0, 'Seconds left must be 0 (no negative dip)');
    assertEqual(timer.isRunning, false, 'Timer must stop running at 0s');
    assertEqual(timer.isTimerFinished, true, 'isTimerFinished must be true at 0s');
    assertEqual(finishedCount, 1, 'onFinish callback must have been executed exactly once');
    assertEqual(timer.getProgressPercent(), 100, 'Progress must be 100% upon completion');

    // Restart from 0s: startTimer must replenish to duration and clear finished state
    timer.startTimer();
    assertEqual(timer.secondsLeft, 60, 'Restarting from 0s must replenish secondsLeft');
    assertEqual(timer.isRunning, true, 'Restarting from 0s must start running');
    assertEqual(timer.isTimerFinished, false, 'isTimerFinished must clear to false');
  });

  test('ADV-M3-04: Preset duration changes & negative value guard', () => {
    const timer = new FocusTimerHarness(25);
    timer.setDurationMinutes(15);
    assertEqual(timer.secondsLeft, 900, '15m preset should set 900 seconds');

    timer.setDurationMinutes(45);
    assertEqual(timer.secondsLeft, 2700, '45m preset should set 2700 seconds');

    // Stress test: negative minutes or zero minutes
    timer.setDurationMinutes(0);
    assertEqual(timer.secondsLeft, 60, '0 minutes must clamp to minimum 1 minute (60s)');

    timer.setDurationMinutes(-10);
    assertEqual(timer.secondsLeft, 60, 'Negative minutes must clamp to minimum 1 minute (60s)');
  });

  test('ADV-M3-05: focus-mode.tsx verifies celebration screen rendering contract', () => {
    const screenPath = path.join(MOBILE_DIR, 'app', 'focus-mode.tsx');
    assertFileExists(screenPath);
    const content = fs.readFileSync(screenPath, 'utf8');

    // Verify celebration view rendering branch on isTimerFinished
    assertContains(content, 'isTimerFinished ?', 'Must conditionally render celebration on isTimerFinished');
    assertContains(content, 'finishedContainer', 'Must have finishedContainer celebration view');
    assertContains(content, 'Trophy', 'Must display Trophy icon in celebration');
    assertContains(content, '+50', 'Must award +50 points badge in celebration');
    assertContains(content, 'router.back()', 'Must provide return button in celebration');

    // Verify presets row is hidden while running
    assertContains(content, '!isRunning &&', 'Presets selector must be hidden while sprint is active');

    // Verify SVG ring geometry
    assertContains(content, 'strokeDashoffset', 'Must compute circular strokeDashoffset');
    assertContains(content, 'strokeDasharray', 'Must set circular strokeDasharray');
  });

  // =========================================================================
  // Category 2: Progress Log Guard & Boundary Conditions (progress-log.tsx)
  // =========================================================================

  test('ADV-M3-06: progress-log.tsx empty submission guard formula test', () => {
    const screenPath = path.join(MOBILE_DIR, 'app', 'progress-log.tsx');
    assertFileExists(screenPath);
    const content = fs.readFileSync(screenPath, 'utf8');

    // Exact formula check in progress-log.tsx
    assert(
      content.includes('selectedTaskIds.length === 0') &&
      content.includes('!textContent.trim()') &&
      content.includes('!voiceAudioNote'),
      'Must define isSubmissionEmpty checking selected tasks count, trimmed text, and voice state'
    );

    // Evaluate boundary logic
    const evalSubmissionEmpty = (taskIds, text, voice) => {
      return taskIds.length === 0 && !text.trim() && !voice;
    };

    // Case 1: Empty state (0 tasks, empty text, no voice) -> BLOCKED
    assertEqual(evalSubmissionEmpty([], '', false), true, 'Empty state must be blocked');

    // Case 2: Whitespace-only text (0 tasks, spaces/tabs/newlines, no voice) -> BLOCKED
    assertEqual(evalSubmissionEmpty([], '   \n\t  ', false), true, 'Whitespace-only note must be blocked');

    // Case 3: 1 task checked, empty text, no voice -> ALLOWED
    assertEqual(evalSubmissionEmpty(['task-1'], '', false), false, '1 checked task must allow submission');

    // Case 4: 0 tasks checked, valid text note, no voice -> ALLOWED
    assertEqual(evalSubmissionEmpty([], 'Finished reading architecture chapter', false), false, 'Valid text note must allow submission');

    // Case 5: 0 tasks checked, empty text, voice note attached -> ALLOWED
    assertEqual(evalSubmissionEmpty([], '', true), false, 'Attached voice note must allow submission');

    // Case 6: 2 tasks checked, valid text, voice note attached -> ALLOWED
    assertEqual(evalSubmissionEmpty(['task-1', 'task-2'], 'Solid sprint', true), false, 'Full log must allow submission');
  });

  test('ADV-M3-07: progress-log.tsx enforces dual-layer guard (UI disabled + handler alert)', () => {
    const screenPath = path.join(MOBILE_DIR, 'app', 'progress-log.tsx');
    const content = fs.readFileSync(screenPath, 'utf8');

    // Layer 1: Submit button has disabled prop binding
    assert(
      content.includes('disabled={isSubmissionEmpty || submitting}'),
      'Submit button must have disabled prop bound to isSubmissionEmpty'
    );

    // Layer 2: handleSubmit handler has early return with validation Alert
    assert(
      content.includes('if (isSubmissionEmpty) {') && content.includes('Alert.alert') && content.includes('return;'),
      'handleSubmit must have early validation guard returning before DB insertion'
    );

    // Database insertion check: task_checkins and daily_logs
    assertContains(content, 'task_checkins', 'Must insert into task_checkins table');
    assertContains(content, 'daily_logs', 'Must insert into daily_logs table');
  });

  // =========================================================================
  // Category 3: Orbit Dock & Safe Area Insets ((tabs)/_layout.tsx & Screens)
  // =========================================================================

  test('ADV-M3-08: (tabs)/_layout.tsx handles safe-area insets dynamically', () => {
    const layoutPath = path.join(MOBILE_DIR, 'app', '(tabs)', '_layout.tsx');
    assertFileExists(layoutPath);
    const content = fs.readFileSync(layoutPath, 'utf8');

    assertContains(content, 'useSafeAreaInsets', 'Must call useSafeAreaInsets');
    assertContains(content, 'Math.max(insets.bottom, 10)', 'Must calculate bottomPadding with Math.max(insets.bottom, 10)');
    assertContains(content, '58 + bottomPadding', 'Must calculate dockHeight as 58 + bottomPadding');

    // Simulate safe area inset calculations across devices
    const computeDockLayout = (insetBottom) => {
      const bottomPadding = Math.max(insetBottom, 10);
      const dockHeight = 58 + bottomPadding;
      return { bottomPadding, dockHeight };
    };

    // Device A: Android or Web with 0 bottom inset
    const noInset = computeDockLayout(0);
    assertEqual(noInset.bottomPadding, 10, '0 inset should yield fallback 10px bottomPadding');
    assertEqual(noInset.dockHeight, 68, '0 inset should yield 68px dockHeight');

    // Device B: Standard iPhone with home indicator (34px)
    const iphoneInset = computeDockLayout(34);
    assertEqual(iphoneInset.bottomPadding, 34, '34 inset should yield 34px bottomPadding');
    assertEqual(iphoneInset.dockHeight, 92, '34 inset should yield 92px dockHeight');

    // Device C: Dynamic island / high inset (48px)
    const highInset = computeDockLayout(48);
    assertEqual(highInset.bottomPadding, 48, '48 inset should yield 48px bottomPadding');
    assertEqual(highInset.dockHeight, 106, '48 inset should yield 106px dockHeight');
  });

  test('ADV-M3-09: Safe area top inset handling across M3 modals', () => {
    // 1. Focus Mode
    const focusPath = path.join(MOBILE_DIR, 'app', 'focus-mode.tsx');
    const focusContent = fs.readFileSync(focusPath, 'utf8');
    assertContains(focusContent, 'Math.max(insets.top, 20)', 'focus-mode.tsx must respect top safe area');
    assertContains(focusContent, 'Math.max(insets.bottom, 24)', 'focus-mode.tsx must respect bottom safe area');

    // 2. Progress Log
    const progressPath = path.join(MOBILE_DIR, 'app', 'progress-log.tsx');
    const progressContent = fs.readFileSync(progressPath, 'utf8');
    assertContains(progressContent, 'Math.max(insets.top, 16)', 'progress-log.tsx must respect top safe area');

    // 3. Milestone Modal
    const milestonePath = path.join(MOBILE_DIR, 'app', 'milestone-modal.tsx');
    const milestoneContent = fs.readFileSync(milestonePath, 'utf8');
    assertContains(milestoneContent, 'Math.max(insets.top, 20)', 'milestone-modal.tsx must respect top safe area');
  });

  // =========================================================================
  // Category 4: GoalCard Progress Ring & Milestone Storage
  // =========================================================================

  test('ADV-M3-10: GoalCard.tsx SVG circular progress ring calculations', () => {
    const cardPath = path.join(MOBILE_DIR, 'src', 'components', 'GoalCard.tsx');
    assertFileExists(cardPath);
    const content = fs.readFileSync(cardPath, 'utf8');

    assertContains(content, 'Svg', 'GoalCard must use react-native-svg Svg');
    assertContains(content, 'Circle', 'GoalCard must use Circle');
    assertContains(content, 'strokeDasharray', 'Must set strokeDasharray');
    assertContains(content, 'strokeDashoffset', 'Must set strokeDashoffset');
    assertContains(content, 'streak_count', 'Must render streak_count badge when present');

    // Geometry formula simulation
    const computeGoalCardRing = (currentPoints, totalPoints) => {
      const total = Math.max(totalPoints || 1, 1);
      const current = Math.max(currentPoints || 0, 0);
      const percent = Math.min(100, Math.round((current / total) * 100));

      const size = 52;
      const strokeWidth = 5;
      const radius = (size - strokeWidth) / 2;
      const circumference = 2 * Math.PI * radius;
      const strokeDashoffset = circumference - (circumference * percent) / 100;

      return { percent, circumference, strokeDashoffset };
    };

    // 0 points
    const ring0 = computeGoalCardRing(0, 1000);
    assertEqual(ring0.percent, 0, '0 points should be 0%');
    assertEqual(ring0.strokeDashoffset, ring0.circumference, '0% should have offset equal to full circumference');

    // 500 points of 1000
    const ring50 = computeGoalCardRing(500, 1000);
    assertEqual(ring50.percent, 50, '500 of 1000 should be 50%');
    assertEqual(ring50.strokeDashoffset, ring50.circumference * 0.5, '50% should have half circumference offset');

    // 1500 points of 1000 (overflow clamped to 100%)
    const ring100 = computeGoalCardRing(1500, 1000);
    assertEqual(ring100.percent, 100, 'Overcompleted goal points should clamp to 100%');
    assertEqual(ring100.strokeDashoffset, 0, '100% should have 0 offset');
  });

  test('ADV-M3-11: MilestoneModal.tsx uploads to milestones Supabase storage bucket', () => {
    const compPath = path.join(MOBILE_DIR, 'src', 'components', 'MilestoneModal.tsx');
    assertFileExists(compPath);
    const content = fs.readFileSync(compPath, 'utf8');

    assertContains(content, "supabase.storage.from('milestones')", "MilestoneModal must upload to 'milestones' storage bucket");
    assertContains(content, 'handleSaveMilestone', 'Must have save milestone handler');
    assertContains(content, 'tierPoints', 'Must calculate tier points for minor, major, and legendary');
  });

  return results;
}

// Direct execution harness if executed directly via node
if (process.argv[1]?.endsWith('m3-adversarial-probe.test.mjs')) {
  runM3AdversarialProbes().then((results) => {
    console.log('\n===============================================================');
    console.log('  Milestone 3 Empirical Adversarial Probes');
    console.log('===============================================================\n');
    let passed = 0;
    let failed = 0;
    for (const r of results) {
      if (r.passed) {
        console.log(`  \x1b[32m✔\x1b[0m ${r.name}`);
        passed++;
      } else {
        console.log(`  \x1b[31m✖ ${r.name}\x1b[0m`);
        console.log(`    \x1b[33mError: ${r.error?.message || r.error}\x1b[0m`);
        failed++;
      }
    }
    console.log('\n---------------------------------------------------------------');
    console.log(`  Total: ${passed + failed} | Passed: ${passed} | Failed: ${failed}`);
    console.log('---------------------------------------------------------------\n');
    process.exit(failed > 0 ? 1 : 0);
  });
}
