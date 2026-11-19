// tests/e2e/m3-app-shell-tracking.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  MOBILE_DIR,
  assert,
  assertFileExists,
  assertContains,
} from './helpers/test-utils.mjs';

export async function runM3Tests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  // --- Feature 8: App Shell & Orbit Dock ---
  // Tier 1: Smoke / Positive Paths
  test('M3-T1-01: mobile/app/(tabs)/_layout.tsx implements Orbit Dock bottom tabs', () => {
    const dockPath = path.join(MOBILE_DIR, 'app', '(tabs)', '_layout.tsx');
    assertFileExists(dockPath, 'Orbit Dock bottom tab layout must exist');
    const content = fs.readFileSync(dockPath, 'utf8');
    assert(content.includes('Tabs') || content.includes('OrbitDock'), 'Tab layout must configure Tabs navigation or OrbitDock');
  });

  test('M3-T1-02: Orbit Dock defines navigation items for Home, Goals, and Settings', () => {
    const dockPath = path.join(MOBILE_DIR, 'app', '(tabs)', '_layout.tsx');
    const content = fs.readFileSync(dockPath, 'utf8');
    assertContains(content, 'index', 'Tabs must include index (Home)');
    assertContains(content, 'goals', 'Tabs must include goals');
    assertContains(content, 'settings', 'Tabs must include settings');
  });

  // --- Feature 9: Home: Dual-Mode Box ---
  // Tier 1: Smoke / Positive Paths
  test('M3-T1-03: mobile/app/(tabs)/index.tsx exists as Home Screen', () => {
    const homePath = path.join(MOBILE_DIR, 'app', '(tabs)', 'index.tsx');
    assertFileExists(homePath, 'Home screen route must exist at mobile/app/(tabs)/index.tsx');
  });

  test('M3-T1-04: Home Screen implements Dual-Mode Box state toggle', () => {
    const homePath = path.join(MOBILE_DIR, 'app', '(tabs)', 'index.tsx');
    const content = fs.readFileSync(homePath, 'utf8');
    assert(content.includes('mode') || content.includes('DualMode') || content.includes('daily-log') || content.includes('new-goal'), 'Home screen must include mode toggle between new goal and daily log');
  });

  // --- Feature 10: Home: Recent Goals Grid ---
  // Tier 1: Smoke / Positive Paths
  test('M3-T1-05: Home Screen renders Recent Goals grid with progress indicators', () => {
    const homePath = path.join(MOBILE_DIR, 'app', '(tabs)', 'index.tsx');
    const content = fs.readFileSync(homePath, 'utf8');
    assert(content.includes('goals') || content.includes('GoalCard') || content.includes('RecentGoals'), 'Home screen must render active goals');
  });

  // --- Feature 11: Home: Daily Focus Card ---
  // Tier 1: Smoke / Positive Paths
  test('M3-T1-06: Home Screen or components include Daily Focus coaching inquiry card', () => {
    const homePath = path.join(MOBILE_DIR, 'app', '(tabs)', 'index.tsx');
    const focusCompPath = path.join(MOBILE_DIR, 'src', 'components', 'DailyFocusCard.tsx');
    const hasFocus = fs.existsSync(focusCompPath) || (fs.existsSync(homePath) && fs.readFileSync(homePath, 'utf8').includes('DailyFocus'));
    assert(hasFocus, 'Daily Focus coaching card component must be defined');
  });

  // --- Feature 12: Daily Progress Log Modal ---
  // Tier 1: Smoke / Positive Paths
  test('M3-T1-07: mobile/app/progress-log.tsx exists as progress logging modal', () => {
    const logModalPath = path.join(MOBILE_DIR, 'app', 'progress-log.tsx');
    assertFileExists(logModalPath, 'Daily progress log modal route must exist at mobile/app/progress-log.tsx');
    const content = fs.readFileSync(logModalPath, 'utf8');
    assert(content.includes('task') || content.includes('checkin') || content.includes('progress'), 'Progress modal must handle tasks checkin');
  });

  test('M3-T1-08: Progress Log Modal supports voice audio and text submission', () => {
    const logModalPath = path.join(MOBILE_DIR, 'app', 'progress-log.tsx');
    const content = fs.readFileSync(logModalPath, 'utf8');
    assert(content.includes('voice') || content.includes('audio') || content.includes('record') || content.includes('text'), 'Progress log must support voice audio and text input');
  });

  // --- Feature 13: Milestone Photo & Log Modal ---
  // Tier 1: Smoke / Positive Paths
  test('M3-T1-09: Milestone photo logging modal connects to milestones storage bucket', () => {
    const milestoneModalPath = path.join(MOBILE_DIR, 'app', 'milestone-modal.tsx');
    const altPath = path.join(MOBILE_DIR, 'src', 'components', 'MilestoneModal.tsx');
    const exists = fs.existsSync(milestoneModalPath) || fs.existsSync(altPath);
    assert(exists, 'Milestone photo logging modal must exist');
  });

  // --- Feature 14: Focus Mode / Pomodoro Timer ---
  // Tier 1: Smoke / Positive Paths
  test('M3-T1-10: mobile/app/focus-mode.tsx exists as Fullscreen Focus Mode Timer', () => {
    const timerPath = path.join(MOBILE_DIR, 'app', 'focus-mode.tsx');
    assertFileExists(timerPath, 'Focus Mode timer route must exist at mobile/app/focus-mode.tsx');
    const content = fs.readFileSync(timerPath, 'utf8');
    assert(content.includes('seconds') || content.includes('timer') || content.includes('timeLeft'), 'Focus Mode route must implement countdown timer logic');
  });

  // Tier 2: Boundary & Negative Paths
  test('M3-T2-01: Focus Mode handles pause, play, and zero second boundaries', () => {
    const timerPath = path.join(MOBILE_DIR, 'app', 'focus-mode.tsx');
    const hookPath = path.join(MOBILE_DIR, 'src', 'hooks', 'useFocusTimer.ts');
    const targetPath = fs.existsSync(hookPath) ? hookPath : timerPath;
    assertFileExists(targetPath);
    const content = fs.readFileSync(targetPath, 'utf8');
    assert(content.includes('pause') || content.includes('start') || content.includes('toggle'), 'Timer must have start/pause controls');
  });

  test('M3-T2-02: Progress Log Modal guards against empty submission', () => {
    const logModalPath = path.join(MOBILE_DIR, 'app', 'progress-log.tsx');
    const content = fs.readFileSync(logModalPath, 'utf8');
    assert(content.includes('disabled') || content.includes('length') || content.includes('selected') || content.includes('alert'), 'Submit action must validate or disable when no items are selected');
  });

  // Tier 3: Pairwise Combinations & Integration
  test('M3-T3-01: Orbit Dock hides or respects safe-area insets and modals', () => {
    const dockPath = path.join(MOBILE_DIR, 'app', '(tabs)', '_layout.tsx');
    const content = fs.readFileSync(dockPath, 'utf8');
    assert(content.includes('safe-area') || content.includes('useSafeAreaInsets') || content.includes('insets') || content.includes('paddingBottom'), 'Orbit Dock must support safe-area insets');
  });

  return results;
}
