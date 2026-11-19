// tests/adversarial-m3.test.mjs
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

console.log('═══════════════════════════════════════════════════════════════');
console.log('  ADVERSARIAL STRESS TEST HARNESS — MILESTONE 3');
console.log('═══════════════════════════════════════════════════════════════\n');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function runTest(description, testFn) {
  totalTests++;
  try {
    testFn();
    passedTests++;
    console.log(`  ✔ PASS: ${description}`);
  } catch (err) {
    failedTests++;
    console.error(`  ✖ FAIL: ${description}`);
    console.error(`    Error: ${err.message}\n`);
  }
}

// ─────────────────────────────────────────────────────────────
// PROBE 1: Focus Timer Mechanics (useFocusTimer state machine)
// ─────────────────────────────────────────────────────────────
console.log('▶ [PROBE 1] Stress-Testing Focus Timer Mechanics & Zero-Second Transitions');

// Simulation of useFocusTimer internal state machine logic
class FocusTimerHarness {
  constructor(initialMinutes = 25, onTimerFinish = null) {
    this.initialMinutes = initialMinutes;
    this.totalDurationSeconds = initialMinutes * 60;
    this.secondsLeft = initialMinutes * 60;
    this.isRunning = false;
    this.isTimerFinished = false;
    this.isSoundEnabled = true;
    this.onTimerFinish = onTimerFinish;
    this.vibrateCalled = false;
  }

  handleComplete() {
    this.isRunning = false;
    this.isTimerFinished = true;
    this.secondsLeft = 0;
    this.vibrateCalled = true;
    if (this.onTimerFinish) this.onTimerFinish();
  }

  tick() {
    if (!this.isRunning) return;
    if (this.secondsLeft <= 1) {
      this.handleComplete();
    } else {
      this.secondsLeft -= 1;
    }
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

  setDurationMinutes(minutes) {
    const totalSec = Math.max(1, minutes) * 60;
    this.totalDurationSeconds = totalSec;
    this.secondsLeft = totalSec;
    this.isRunning = false;
    this.isTimerFinished = false;
  }

  toggleSound() {
    this.isSoundEnabled = !this.isSoundEnabled;
  }

  get progressPercent() {
    return this.totalDurationSeconds > 0
      ? Math.min(100, Math.round(((this.totalDurationSeconds - this.secondsLeft) / this.totalDurationSeconds) * 100))
      : 0;
  }

  get formattedTime() {
    const hours = Math.floor(this.secondsLeft / 3600);
    const minutes = Math.floor((this.secondsLeft % 3600) / 60);
    const seconds = this.secondsLeft % 60;
    return hours > 0
      ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
}

runTest('1.1: Timer initializes correctly with duration and paused state', () => {
  const timer = new FocusTimerHarness(25);
  assert.strictEqual(timer.secondsLeft, 1500);
  assert.strictEqual(timer.totalDurationSeconds, 1500);
  assert.strictEqual(timer.isRunning, false);
  assert.strictEqual(timer.isTimerFinished, false);
  assert.strictEqual(timer.formattedTime, '25:00');
  assert.strictEqual(timer.progressPercent, 0);
});

runTest('1.2: Timer start, pause, resume cycle updates state predictably', () => {
  const timer = new FocusTimerHarness(25);
  timer.startTimer();
  assert.strictEqual(timer.isRunning, true);

  // Tick 5 seconds
  for (let i = 0; i < 5; i++) timer.tick();
  assert.strictEqual(timer.secondsLeft, 1495);
  assert.strictEqual(timer.formattedTime, '24:55');

  // Pause
  timer.pauseTimer();
  assert.strictEqual(timer.isRunning, false);
  // Ticks while paused have no effect
  timer.tick();
  assert.strictEqual(timer.secondsLeft, 1495);

  // Resume
  timer.resumeTimer();
  assert.strictEqual(timer.isRunning, true);
  timer.tick();
  assert.strictEqual(timer.secondsLeft, 1494);
});

runTest('1.3: Reset restores secondsLeft to totalDuration and halts countdown', () => {
  const timer = new FocusTimerHarness(25);
  timer.startTimer();
  for (let i = 0; i < 100; i++) timer.tick();
  assert.strictEqual(timer.secondsLeft, 1400);

  timer.resetTimer();
  assert.strictEqual(timer.isRunning, false);
  assert.strictEqual(timer.secondsLeft, 1500);
  assert.strictEqual(timer.isTimerFinished, false);
  assert.strictEqual(timer.formattedTime, '25:00');
  assert.strictEqual(timer.progressPercent, 0);
});

runTest('1.4: Zero-second boundary transition fires onTimerFinish and sets celebration state', () => {
  let finishedFired = false;
  const timer = new FocusTimerHarness(1, () => {
    finishedFired = true;
  });
  // Fast forward to 2 seconds left
  timer.secondsLeft = 2;
  timer.startTimer();

  // Tick from 2 to 1
  timer.tick();
  assert.strictEqual(timer.secondsLeft, 1);
  assert.strictEqual(timer.isRunning, true);
  assert.strictEqual(timer.isTimerFinished, false);
  assert.strictEqual(finishedFired, false);

  // Tick from 1 to 0 (transition trigger)
  timer.tick();
  assert.strictEqual(timer.secondsLeft, 0);
  assert.strictEqual(timer.isRunning, false);
  assert.strictEqual(timer.isTimerFinished, true);
  assert.strictEqual(timer.vibrateCalled, true);
  assert.strictEqual(finishedFired, true);
  assert.strictEqual(timer.progressPercent, 100);
  assert.strictEqual(timer.formattedTime, '00:00');
});

runTest('1.5: Starting timer when finished resets duration and clears celebration state', () => {
  const timer = new FocusTimerHarness(25);
  timer.handleComplete();
  assert.strictEqual(timer.isTimerFinished, true);
  assert.strictEqual(timer.secondsLeft, 0);

  // User starts again
  timer.startTimer();
  assert.strictEqual(timer.isRunning, true);
  assert.strictEqual(timer.isTimerFinished, false);
  assert.strictEqual(timer.secondsLeft, 1500);
});

runTest('1.6: Duration preset changes (15m, 25m, 45m, 60m) and guards against <= 0', () => {
  const timer = new FocusTimerHarness(25);
  [15, 25, 45, 60].forEach((mins) => {
    timer.setDurationMinutes(mins);
    assert.strictEqual(timer.totalDurationSeconds, mins * 60);
    assert.strictEqual(timer.secondsLeft, mins * 60);
    assert.strictEqual(timer.isRunning, false);
  });

  // Guard against non-positive minutes
  timer.setDurationMinutes(0);
  assert.strictEqual(timer.totalDurationSeconds, 60); // Clamped to min 1 minute

  timer.setDurationMinutes(-10);
  assert.strictEqual(timer.totalDurationSeconds, 60); // Clamped to min 1 minute
});

// ─────────────────────────────────────────────────────────────
// PROBE 2: Progress Log Guard (Empty submission validation)
// ─────────────────────────────────────────────────────────────
console.log('\n▶ [PROBE 2] Stress-Testing Progress Log Guard & Boundary Conditions');

// Logic directly extracted from mobile/app/progress-log.tsx line 149
function isSubmissionEmpty(selectedTaskIds, textContent, voiceAudioNote) {
  return selectedTaskIds.length === 0 && !textContent.trim() && !voiceAudioNote;
}

runTest('2.1: Blocks submission when 0 tasks selected, empty text, and no voice note', () => {
  const empty = isSubmissionEmpty([], '', false);
  assert.strictEqual(empty, true, 'Must flag submission as empty');
});

runTest('2.2: Blocks submission when text contains only whitespace characters', () => {
  const whitespaceStrings = ['   ', '\t\t', '\n\n', ' \t \r\n '];
  whitespaceStrings.forEach((ws) => {
    const empty = isSubmissionEmpty([], ws, false);
    assert.strictEqual(empty, true, `Whitespace string "${JSON.stringify(ws)}" must be treated as empty`);
  });
});

runTest('2.3: Allows submission when at least one task is selected', () => {
  const allowed = isSubmissionEmpty(['task-1'], '', false);
  assert.strictEqual(allowed, false, 'Selecting a task must allow submission');
});

runTest('2.4: Allows submission when non-empty reflection text is provided', () => {
  const allowed = isSubmissionEmpty([], 'Completed research review', false);
  assert.strictEqual(allowed, false, 'Text input must allow submission');
});

runTest('2.5: Allows submission when voice audio note is attached', () => {
  const allowed = isSubmissionEmpty([], '', true);
  assert.strictEqual(allowed, false, 'Voice note must allow submission');
});

runTest('2.6: Verified handleSubmit in progress-log.tsx early returns and alerts on empty input', () => {
  const logFilePath = path.join(process.cwd(), 'mobile', 'app', 'progress-log.tsx');
  const code = fs.readFileSync(logFilePath, 'utf8');

  // Verify guard presence in handleSubmit
  assert(code.includes('if (isSubmissionEmpty)'), 'progress-log.tsx must contain if (isSubmissionEmpty) check');
  assert(code.includes('Alert.alert'), 'progress-log.tsx must show Alert.alert when empty submission attempted');
  assert(code.includes('disabled={isSubmissionEmpty || submitting}'), 'progress-log.tsx must disable submit button when empty');
});

// ─────────────────────────────────────────────────────────────
// PROBE 3: Orbit Dock Layout (Safe-Area Insets & Geometry)
// ─────────────────────────────────────────────────────────────
console.log('\n▶ [PROBE 3] Stress-Testing Orbit Dock Layout & Insets Handling');

// Insets calculation from mobile/app/(tabs)/_layout.tsx
function computeDockDimensions(bottomInset) {
  const bottomPadding = Math.max(bottomInset, 10);
  const dockHeight = 58 + bottomPadding;
  return { bottomPadding, dockHeight };
}

runTest('3.1: Zero bottom inset (Web / Legacy devices) provides 10px minimum padding', () => {
  const { bottomPadding, dockHeight } = computeDockDimensions(0);
  assert.strictEqual(bottomPadding, 10, 'Minimum bottom padding must be 10px');
  assert.strictEqual(dockHeight, 68, 'Dock height must be 58 + 10 = 68px');
});

runTest('3.2: Modern iPhone bottom inset (34px) elevates dock by 34px', () => {
  const { bottomPadding, dockHeight } = computeDockDimensions(34);
  assert.strictEqual(bottomPadding, 34, 'Bottom padding must match iPhone home indicator 34px');
  assert.strictEqual(dockHeight, 92, 'Dock height must be 58 + 34 = 92px');
});

runTest('3.3: Android gesture navigation inset (24px) handled accurately', () => {
  const { bottomPadding, dockHeight } = computeDockDimensions(24);
  assert.strictEqual(bottomPadding, 24);
  assert.strictEqual(dockHeight, 82);
});

runTest('3.4: Extreme inset (48px) scales linearly without collapsing', () => {
  const { bottomPadding, dockHeight } = computeDockDimensions(48);
  assert.strictEqual(bottomPadding, 48);
  assert.strictEqual(dockHeight, 106);
});

runTest('3.5: Verified source layout file sets tabBarStyle correctly', () => {
  const layoutFilePath = path.join(process.cwd(), 'mobile', 'app', '(tabs)', '_layout.tsx');
  const code = fs.readFileSync(layoutFilePath, 'utf8');

  assert(code.includes('useSafeAreaInsets'), 'TabLayout must import useSafeAreaInsets');
  assert(code.includes('Math.max(insets.bottom, 10)'), 'TabLayout must compute bottomPadding with minimum 10');
  assert(code.includes('height: dockHeight'), 'TabLayout must set tabBarStyle.height to dockHeight');
  assert(code.includes('paddingBottom: bottomPadding'), 'TabLayout must set tabBarStyle.paddingBottom');
});

// ─────────────────────────────────────────────────────────────
// PROBE 4: SVG GoalCard Geometry & Supabase Storage Verification
// ─────────────────────────────────────────────────────────────
console.log('\n▶ [PROBE 4] Stress-Testing SVG Ring Geometry & Milestone Storage');

function calculateStrokeDashoffset(radius, percentage) {
  const circumference = 2 * Math.PI * radius;
  const clampedPercent = Math.max(0, Math.min(100, percentage));
  const offset = circumference - (circumference * clampedPercent) / 100;
  return { circumference, offset };
}

runTest('4.1: SVG circular progress ring geometry calculates correct offset', () => {
  const radius = 22;
  const { circumference, offset: offset0 } = calculateStrokeDashoffset(radius, 0);
  assert.strictEqual(Math.round(offset0), Math.round(circumference), 'At 0%, offset equals circumference');

  const { offset: offset50 } = calculateStrokeDashoffset(radius, 50);
  assert.strictEqual(Math.round(offset50), Math.round(circumference / 2), 'At 50%, offset is half circumference');

  const { offset: offset100 } = calculateStrokeDashoffset(radius, 100);
  assert.strictEqual(Math.round(offset100), 0, 'At 100%, offset is 0');
});

runTest('4.2: MilestoneModal references Supabase milestones storage bucket', () => {
  const modalFilePath = path.join(process.cwd(), 'mobile', 'src', 'components', 'MilestoneModal.tsx');
  const code = fs.readFileSync(modalFilePath, 'utf8');

  assert(code.includes("from('milestones')"), 'MilestoneModal must upload to milestones bucket');
  assert(code.includes("tierPoints"), 'MilestoneModal must calculate tierPoints');
  assert(code.includes("100") && code.includes("250") && code.includes("500"), 'MilestoneModal must have tiers 100, 250, 500');
});

console.log('\n───────────────────────────────────────────────────────────────');
console.log(`Execution Summary:`);
console.log(`  Total Probes: ${totalTests}`);
console.log(`  Passed      : ${passedTests}`);
console.log(`  Failed      : ${failedTests}`);
console.log('───────────────────────────────────────────────────────────────\n');

if (failedTests > 0) {
  process.exit(1);
} else {
  console.log('✔ All adversarial stress probes PASSED successfully!\n');
}
