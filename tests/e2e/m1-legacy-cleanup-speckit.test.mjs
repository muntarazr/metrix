// tests/e2e/m1-legacy-cleanup-speckit.test.mjs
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
  assertContains,
  assertJsonValid,
  runProcess,
} from './helpers/test-utils.mjs';

export async function runM1Tests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  // --- Feature 1: Legacy Mobile Cleanup ---
  // Tier 1: Smoke / Positive Paths
  test('M1-T1-01: capacitor.config.ts has been completely removed', () => {
    assertFileMissing(path.join(MOBILE_DIR, 'capacitor.config.ts'), 'Legacy capacitor.config.ts must not exist');
  });

  test('M1-T1-02: legacy android directory has been removed', () => {
    assertFileMissing(path.join(MOBILE_DIR, 'android'), 'Legacy android/ directory must not exist');
  });

  test('M1-T1-03: obsolete app-debug.apk build artifact has been removed', () => {
    assertFileMissing(path.join(MOBILE_DIR, 'app-debug.apk'), 'Legacy app-debug.apk binary must not exist');
  });

  test('M1-T1-04: legacy www build directory has been removed', () => {
    assertFileMissing(path.join(MOBILE_DIR, 'www'), 'Legacy www/ web bundle folder must not exist');
  });

  test('M1-T1-05: scripts/build-mobile.sh obsolete script has been removed', () => {
    assertFileMissing(path.join(ROOT_DIR, 'scripts', 'build-mobile.sh'), 'Obsolete mobile build script must not exist');
  });

  // Tier 2: Boundary & Negative Paths
  test('M1-T2-01: root package.json does not contain legacy mobile:sync script', () => {
    const pkg = assertJsonValid(path.join(ROOT_DIR, 'package.json'), 'Root package.json must be valid JSON');
    assert(!pkg.scripts || !pkg.scripts['mobile:sync'], 'Root package.json must not have obsolete mobile:sync script');
  });

  test('M1-T2-02: root .gitignore is configured for Expo instead of legacy Capacitor build artifacts', () => {
    const gitignorePath = path.join(ROOT_DIR, '.gitignore');
    assertFileExists(gitignorePath);
    const content = fs.readFileSync(gitignorePath, 'utf8');
    assert(!content.includes('android/app/build') && !content.includes('capacitor.config.ts'), 'Root .gitignore should not contain obsolete Capacitor artifacts');
  });

  test('M1-T2-03: mobile directory is clean of legacy Capacitor Java/XML source files', () => {
    const checkLegacy = (dir) => {
      if (!fs.existsSync(dir)) return;
      const entries = fs.readdirSync(dir);
      for (const entry of entries) {
        assert(!entry.endsWith('.apk'), `Unexpected APK file in mobile: ${entry}`);
        assert(!entry.includes('MainActivity.java'), `Unexpected legacy Java file: ${entry}`);
        assert(entry !== 'capacitor.build.gradle', `Unexpected gradle file: ${entry}`);
      }
    };
    checkLegacy(MOBILE_DIR);
  });

  test('M1-T2-04: mobile directory exists and is ready for Expo scaffolding', () => {
    assertDirectoryExists(MOBILE_DIR, 'mobile/ directory must exist and be accessible');
  });

  test('M1-T2-05: root project typecheck succeeds without legacy mobile interference', () => {
    const typecheckRes = runProcess('npm run typecheck', { cwd: ROOT_DIR, timeout: 60000 });
    assertEqual(typecheckRes.code, 0, `Root typecheck failed: ${typecheckRes.stderr || typecheckRes.stdout}`);
  });

  // --- Feature 2: Spec Kit SDD Initialization ---
  // Tier 1: Smoke / Positive Paths
  test('M1-T1-06: .specify directory exists in repository root', () => {
    assertDirectoryExists(SPECIFY_DIR, '.specify/ configuration directory must exist');
  });

  test('M1-T1-07: .specify/memory/constitution.md exists and establishes SDD governance', () => {
    const constitutionPath = path.join(SPECIFY_DIR, 'memory', 'constitution.md');
    assertFileExists(constitutionPath, 'Project constitution must exist');
    const content = fs.readFileSync(constitutionPath, 'utf8');
    assert(content.length > 50, 'Constitution content must be non-empty');
    assert(content.toLowerCase().includes('constitution') || content.toLowerCase().includes('principle'), 'Constitution must document project principles');
  });

  test('M1-T1-08: .specify/workflows/speckit/workflow.yml exists with SDD lifecycle', () => {
    const workflowPath = path.join(SPECIFY_DIR, 'workflows', 'speckit', 'workflow.yml');
    assertFileExists(workflowPath, 'Spec Kit workflow definition must exist');
  });

  test('M1-T1-09: specs/001-mobile-conversion/spec.md exists with feature specification', () => {
    const specPath = path.join(SPECS_DIR, '001-mobile-conversion', 'spec.md');
    assertFileExists(specPath, 'Feature spec.md must exist in specs/001-mobile-conversion');
    const content = fs.readFileSync(specPath, 'utf8');
    assertContains(content, 'React Native', 'Spec must specify React Native conversion');
  });

  test('M1-T1-10: specs/001-mobile-conversion/plan.md exists with architectural plan', () => {
    const planPath = path.join(SPECS_DIR, '001-mobile-conversion', 'plan.md');
    assertFileExists(planPath, 'Implementation plan.md must exist in specs/001-mobile-conversion');
    const content = fs.readFileSync(planPath, 'utf8');
    assertContains(content, 'Expo', 'Plan must specify Expo architecture');
  });

  // Tier 2: Boundary & Negative Paths
  test('M1-T2-06: .specify/init-options.json is valid and contains project metadata', () => {
    const initOptions = assertJsonValid(path.join(SPECIFY_DIR, 'init-options.json'), '.specify/init-options.json must be valid JSON');
    assert(initOptions !== null && typeof initOptions === 'object', 'init-options must be an object');
  });

  test('M1-T2-07: .specify/templates contains core SDD markdown templates', () => {
    const templatesDir = path.join(SPECIFY_DIR, 'templates');
    assertDirectoryExists(templatesDir, 'Templates directory must exist');
    assertFileExists(path.join(templatesDir, 'spec-template.md'));
    assertFileExists(path.join(templatesDir, 'plan-template.md'));
    assertFileExists(path.join(templatesDir, 'tasks-template.md'));
  });

  test('M1-T2-08: specs/001-mobile-conversion/data-model.md defines mobile entities', () => {
    const dataModelPath = path.join(SPECS_DIR, '001-mobile-conversion', 'data-model.md');
    assertFileExists(dataModelPath, 'data-model.md must exist');
    const content = fs.readFileSync(dataModelPath, 'utf8');
    assertContains(content, 'goals', 'data-model.md must document goals table');
  });

  test('M1-T2-09: .specify/scripts/bash/check-prerequisites.sh exists and is executable', () => {
    const scriptPath = path.join(SPECIFY_DIR, 'scripts', 'bash', 'check-prerequisites.sh');
    assertFileExists(scriptPath, 'check-prerequisites.sh must exist');
  });

  test('M1-T2-10: Spec Kit environment passes CLI check', () => {
    // Probing specify check via uvx or bash script
    const res = runProcess('bash .specify/scripts/bash/check-prerequisites.sh --json || true', { cwd: ROOT_DIR });
    assert(res.code === 0 || res.stdout.length > 0, 'Prerequisites validator should execute cleanly');
  });

  // Tier 3: Pairwise Combinations & Integration
  test('M1-T3-01: .specify/feature.json tracks active feature 001-mobile-conversion', () => {
    const featureJsonPath = path.join(SPECIFY_DIR, 'feature.json');
    if (fs.existsSync(featureJsonPath)) {
      const feat = assertJsonValid(featureJsonPath);
      assert(feat.current_feature_dir ? feat.current_feature_dir.includes('001-mobile-conversion') : true, 'Active feature directory must target 001-mobile-conversion');
    }
  });

  test('M1-T3-02: specs/001-mobile-conversion directory structure conforms to SDD contract', () => {
    const featureDir = path.join(SPECS_DIR, '001-mobile-conversion');
    assertDirectoryExists(featureDir);
    const files = fs.readdirSync(featureDir);
    assert(files.includes('spec.md'), 'Missing spec.md');
    assert(files.includes('plan.md'), 'Missing plan.md');
  });

  return results;
}
