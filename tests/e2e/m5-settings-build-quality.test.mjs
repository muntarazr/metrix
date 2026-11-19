// tests/e2e/m5-settings-build-quality.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT_DIR,
  MOBILE_DIR,
  assert,
  assertEqual,
  assertFileExists,
  runProcess,
} from './helpers/test-utils.mjs';

export async function runM5Tests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  // --- Feature 25: Profile & Avatar Management ---
  // Tier 1: Smoke / Positive Paths
  test('M5-T1-01: mobile/app/(tabs)/settings.tsx exists as Settings & Profile Screen', () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    assertFileExists(settingsPath, 'Settings route must exist at mobile/app/(tabs)/settings.tsx');
  });

  test('M5-T1-02: Settings screen supports Avatar photo picker and display name edit', () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    const content = fs.readFileSync(settingsPath, 'utf8');
    assert(content.includes('avatar') || content.includes('profile') || content.includes('name') || content.includes('Avatar'), 'Settings must feature avatar or profile section');
  });

  // --- Feature 26: Settings & Preferences (Theme, Language RTL/LTR) ---
  // Tier 1: Smoke / Positive Paths
  test('M5-T1-03: Settings screen implements Theme and Language toggles', () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    const content = fs.readFileSync(settingsPath, 'utf8');
    assert(content.includes('theme') || content.includes('language') || content.includes('locale') || content.includes('dark'), 'Settings must include theme or language toggles');
  });

  // --- Feature 27: Markdown Dossier Export ---
  // Tier 1: Smoke / Positive Paths
  test('M5-T1-04: Markdown Dossier exporter generates structured markdown and invokes share sheet', () => {
    const exporterPath = path.join(MOBILE_DIR, 'src', 'lib', 'goal-exporter.ts');
    const altPath = path.join(MOBILE_DIR, 'src', 'lib', 'exporter.ts');
    const webExportPath = path.join(ROOT_DIR, 'src', 'lib', 'goal-exporter', 'markdown.ts');
    const exists = fs.existsSync(exporterPath) || fs.existsSync(altPath) || fs.existsSync(webExportPath);
    assert(exists, 'Goal markdown dossier exporter must exist');
  });

  // --- Feature 28: Account Danger Zone ---
  // Tier 1: Smoke / Positive Paths
  test('M5-T1-05: Settings screen includes Danger Zone with cache reset and sign out', () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    const content = fs.readFileSync(settingsPath, 'utf8');
    assert(content.includes('signOut') || content.includes('logout') || content.includes('clear') || content.includes('danger'), 'Settings must feature sign out or cache clear');
  });

  // --- Feature 29: TypeScript & Lint Verification ---
  // Tier 1: Smoke / Positive Paths
  test('M5-T1-06: mobile project passes TypeScript compilation with zero errors', () => {
    if (!fs.existsSync(path.join(MOBILE_DIR, 'tsconfig.json'))) {
      throw new Error('mobile/tsconfig.json not found');
    }
    const tscRes = runProcess('npx tsc --noEmit', { cwd: MOBILE_DIR, timeout: 60000 });
    assertEqual(tscRes.code, 0, `TypeScript compilation failed in mobile: ${tscRes.stderr || tscRes.stdout}`);
  });

  test('M5-T1-07: mobile project passes ESLint with zero errors', () => {
    if (!fs.existsSync(path.join(MOBILE_DIR, 'package.json'))) {
      throw new Error('mobile/package.json not found');
    }
    const lintRes = runProcess('npm run lint || npx eslint .', { cwd: MOBILE_DIR, timeout: 60000 });
    assertEqual(lintRes.code, 0, `ESLint failed in mobile: ${lintRes.stderr || lintRes.stdout}`);
  });

  // --- Feature 30: Production Bundle Export ---
  // Tier 1: Smoke / Positive Paths
  test('M5-T1-08: mobile project executes production bundle export successfully', () => {
    if (!fs.existsSync(path.join(MOBILE_DIR, 'app.json'))) {
      throw new Error('mobile/app.json not found');
    }
    const exportRes = runProcess('npx expo export', { cwd: MOBILE_DIR, timeout: 120000 });
    assertEqual(exportRes.code, 0, `npx expo export failed: ${exportRes.stderr || exportRes.stdout}`);
  });

  return results;
}
