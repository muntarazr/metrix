// tests/e2e/acceptance-criteria.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT_DIR,
  MOBILE_DIR,
  SPECIFY_DIR,
  SPECS_DIR,
  assert,
  assertEqual,
  assertFileExists,
  assertFileMissing,
  assertDirectoryExists,
  assertJsonValid,
  runProcess,
} from './helpers/test-utils.mjs';

export async function runAcceptanceCriteriaTests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  // --- Acceptance Criterion 1: Legacy Mobile Cleanup ---
  test('AC-1.1: Legacy capacitor.config.ts is completely removed from mobile/', () => {
    assertFileMissing(path.join(MOBILE_DIR, 'capacitor.config.ts'));
  });

  test('AC-1.2: Legacy android/ native project folder is completely removed', () => {
    assertFileMissing(path.join(MOBILE_DIR, 'android'));
  });

  test('AC-1.3: Legacy app-debug.apk debug binary is completely removed', () => {
    assertFileMissing(path.join(MOBILE_DIR, 'app-debug.apk'));
  });

  test('AC-1.4: Legacy www/ web export folder is completely removed', () => {
    assertFileMissing(path.join(MOBILE_DIR, 'www'));
  });

  test('AC-1.5: Obsolete scripts/build-mobile.sh script is completely removed', () => {
    assertFileMissing(path.join(ROOT_DIR, 'scripts', 'build-mobile.sh'));
  });

  test('AC-1.6: Root package.json scripts contain no legacy mobile build commands', () => {
    const pkg = assertJsonValid(path.join(ROOT_DIR, 'package.json'));
    assert(!pkg.scripts?.['mobile:sync'], 'mobile:sync script must be removed');
  });

  // --- Acceptance Criterion 2: Spec Kit Verification ---
  test('AC-2.1: Spec Kit configuration directory .specify/ exists', () => {
    assertDirectoryExists(SPECIFY_DIR);
  });

  test('AC-2.2: Spec Kit Project Constitution exists in .specify/memory/constitution.md', () => {
    assertFileExists(path.join(SPECIFY_DIR, 'memory', 'constitution.md'));
  });

  test('AC-2.3: Spec Kit Full SDD workflow definition exists', () => {
    assertFileExists(path.join(SPECIFY_DIR, 'workflows', 'speckit', 'workflow.yml'));
  });

  test('AC-2.4: Spec Kit specifications exist in specs/001-mobile-conversion/spec.md', () => {
    assertFileExists(path.join(SPECS_DIR, '001-mobile-conversion', 'spec.md'));
  });

  test('AC-2.5: Spec Kit implementation plan exists in specs/001-mobile-conversion/plan.md', () => {
    assertFileExists(path.join(SPECS_DIR, '001-mobile-conversion', 'plan.md'));
  });

  test('AC-2.6: Spec Kit data model exists in specs/001-mobile-conversion/data-model.md', () => {
    assertFileExists(path.join(SPECS_DIR, '001-mobile-conversion', 'data-model.md'));
  });

  // --- Acceptance Criterion 3: Expo React Native Project Structure ---
  test('AC-3.1: mobile/package.json initializes with Expo and React Native', () => {
    assertFileExists(path.join(MOBILE_DIR, 'package.json'), 'mobile/package.json must exist');
    const pkg = assertJsonValid(path.join(MOBILE_DIR, 'package.json'));
    assert(pkg.dependencies?.['expo'], 'Missing expo dependency');
    assert(pkg.dependencies?.['expo-router'], 'Missing expo-router dependency');
    assert(pkg.dependencies?.['react-native'], 'Missing react-native dependency');
  });

  test('AC-3.2: mobile/app.json configures com.metrix.app bundle scheme', () => {
    assertFileExists(path.join(MOBILE_DIR, 'app.json'), 'mobile/app.json must exist');
    const appJson = assertJsonValid(path.join(MOBILE_DIR, 'app.json'));
    assertEqual(appJson.expo?.scheme, 'com.metrix.app');
  });

  test('AC-3.3: Root layout and Orbit Dock navigation routes exist', () => {
    assertFileExists(path.join(MOBILE_DIR, 'app', '_layout.tsx'));
    assertFileExists(path.join(MOBILE_DIR, 'app', '(tabs)', '_layout.tsx'));
  });

  // --- Acceptance Criterion 4: TypeScript Typecheck ---
  test('AC-4.1: mobile TypeScript type checking passes with zero errors (tsc --noEmit)', () => {
    if (!fs.existsSync(path.join(MOBILE_DIR, 'tsconfig.json'))) {
      throw new Error('mobile/tsconfig.json not found');
    }
    const res = runProcess('npx tsc --noEmit', { cwd: MOBILE_DIR, timeout: 60000 });
    assertEqual(res.code, 0, `TypeScript typecheck failed: ${res.stderr || res.stdout}`);
  });

  // --- Acceptance Criterion 5: Linting ---
  test('AC-5.1: mobile linting passes with zero errors', () => {
    if (!fs.existsSync(path.join(MOBILE_DIR, 'package.json'))) {
      throw new Error('mobile/package.json not found');
    }
    const res = runProcess('npm run lint || npx eslint .', { cwd: MOBILE_DIR, timeout: 60000 });
    assertEqual(res.code, 0, `Linting failed: ${res.stderr || res.stdout}`);
  });

  // --- Acceptance Criterion 6: Production Bundle Export ---
  test('AC-6.1: mobile production bundle export succeeds (npx expo export)', () => {
    if (!fs.existsSync(path.join(MOBILE_DIR, 'app.json'))) {
      throw new Error('mobile/app.json not found');
    }
    const res = runProcess('npx expo export', { cwd: MOBILE_DIR, timeout: 120000 });
    assertEqual(res.code, 0, `Production bundle export failed: ${res.stderr || res.stdout}`);
  });

  // --- Acceptance Criterion 7: Feature & Screen Parity ---
  test('AC-7.1: All primary application routes are ported to mobile/app/', () => {
    const requiredRoutes = [
      path.join(MOBILE_DIR, 'app', '_layout.tsx'),
      path.join(MOBILE_DIR, 'app', '(auth)', 'login.tsx'),
      path.join(MOBILE_DIR, 'app', '(tabs)', '_layout.tsx'),
      path.join(MOBILE_DIR, 'app', '(tabs)', 'index.tsx'),
      path.join(MOBILE_DIR, 'app', '(tabs)', 'goals.tsx'),
      path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx'),
      path.join(MOBILE_DIR, 'app', 'goal', '[id].tsx'),
      path.join(MOBILE_DIR, 'app', 'progress-log.tsx'),
      path.join(MOBILE_DIR, 'app', 'focus-mode.tsx'),
    ];
    for (const route of requiredRoutes) {
      assertFileExists(route, `Missing required route: ${route}`);
    }
  });

  return results;
}
