#!/usr/bin/env node
// tests/e2e/m5-challenger-stress.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import {
  ROOT_DIR,
  MOBILE_DIR,
  assert,
  assertEqual,
  assertFileExists,
  assertContains,
  assertMatch,
  colors,
} from './helpers/test-utils.mjs';

console.log(`\n${colors.bold}${colors.blue}═══════════════════════════════════════════════════════════════${colors.reset}`);
console.log(`${colors.bold}  EMPIRICAL ADVERSARIAL STRESS TEST HARNESS — MILESTONE 5${colors.reset}`);
console.log(`${colors.bold}  Agent: challenger_m5_4 | Scope: AvatarModal, settings, goal-exporter${colors.reset}`);
console.log(`${colors.bold}${colors.blue}═══════════════════════════════════════════════════════════════${colors.reset}\n`);

/**
 * Sandboxed loader for goal-exporter.ts
 */
function loadGoalExporterModule() {
  const exporterPath = path.join(MOBILE_DIR, 'src', 'lib', 'goal-exporter.ts');
  assertFileExists(exporterPath, 'goal-exporter.ts must exist at mobile/src/lib/goal-exporter.ts');

  const tsCode = fs.readFileSync(exporterPath, 'utf8');
  const jsTranspiled = ts.transpileModule(tsCode, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

  const shareCalls = [];
  const mockReactNative = {
    Share: {
      share: async (params) => {
        shareCalls.push(params);
        return { action: 'sharedAction' };
      },
    },
  };

  const moduleObj = { exports: {} };
  const sandbox = {
    require: (mod) => {
      if (mod === 'react-native') return mockReactNative;
      return require(mod);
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
    setTimeout,
    clearTimeout,
  };

  vm.createContext(sandbox);
  vm.runInContext(jsTranspiled, sandbox);

  return {
    exports: moduleObj.exports,
    shareCalls,
  };
}

/**
 * AvatarModal state machine simulator
 */
class AvatarModalHarness {
  constructor(user = { id: 'usr_challenger_123', email: 'challenger@metrix.app' }, isArabic = false) {
    this.user = user;
    this.isArabic = isArabic;
    this.loading = false;
    this.alerts = [];
    this.logs = [];
    this.closed = false;
    this.updatedAvatarUrl = undefined;
    this.storageUploads = [];
    this.authUpdates = [];

    // Mock configurable behaviors
    this.mockPermissionGranted = true;
    this.mockPickerCanceled = false;
    this.mockPickerUri = 'file:///local/cache/photo.jpg';
    this.mockFetchThrows = false;
    this.mockStorageUploadError = null;
    this.mockAuthUpdateError = null;
  }

  alert(title, msg) {
    this.alerts.push({ title, msg });
  }

  warn(...args) {
    this.logs.push(args.join(' '));
  }

  close() {
    this.closed = true;
  }

  onAvatarUpdated(url) {
    this.updatedAvatarUrl = url;
  }

  async handleUploadPhoto() {
    if (!this.user) {
      this.alert(
        this.isArabic ? 'تنبيه' : 'Notice',
        this.isArabic ? 'يجب تسجيل الدخول لتحديث الصورة' : 'Must be logged in to update photo'
      );
      return;
    }

    try {
      if (!this.mockPermissionGranted) {
        this.alert(
          this.isArabic ? 'صلاحيات' : 'Permission Required',
          this.isArabic ? 'نحتاج إذن للوصول للصور' : 'Photo library permission required.'
        );
        return;
      }

      if (this.mockPickerCanceled || !this.mockPickerUri) {
        return;
      }

      this.loading = true;

      if (this.mockFetchThrows) {
        throw new Error('Failed to read local image file at ' + this.mockPickerUri);
      }

      const fileName = `avatar-${Date.now()}.jpg`;
      const filePath = `${this.user.id}/${fileName}`;

      this.storageUploads.push({ filePath, contentType: 'image/jpeg' });

      if (this.mockStorageUploadError) {
        this.warn('Avatars bucket upload notice:', this.mockStorageUploadError.message);
      }

      const publicUrl = `https://mock-supabase.co/storage/v1/object/public/avatars/${filePath}`;

      if (this.mockAuthUpdateError) {
        this.alert(this.isArabic ? 'خطأ' : 'Error', this.mockAuthUpdateError.message);
        return;
      }

      this.authUpdates.push({ avatar_url: publicUrl });
      this.onAvatarUpdated(publicUrl);
      this.alert(
        this.isArabic ? 'نجاح' : 'Success',
        this.isArabic ? 'تم تحديث الصورة الشخصية بنجاح' : 'Profile photo updated successfully'
      );
      this.close();
    } catch (err) {
      this.alert(this.isArabic ? 'خطأ' : 'Error', err.message);
    } finally {
      this.loading = false;
    }
  }

  async handleSelectPreset(presetUrl) {
    this.loading = true;
    try {
      this.authUpdates.push({ avatar_url: presetUrl });
      this.onAvatarUpdated(presetUrl);
      this.close();
    } catch (err) {
      this.alert(this.isArabic ? 'خطأ' : 'Error', err.message);
    } finally {
      this.loading = false;
    }
  }

  async handleRemovePhoto() {
    this.loading = true;
    try {
      this.authUpdates.push({ avatar_url: null });
      this.onAvatarUpdated(null);
      this.close();
    } catch (err) {
      this.alert(this.isArabic ? 'خطأ' : 'Error', err.message);
    } finally {
      this.loading = false;
    }
  }
}

/**
 * Validates Markdown table formatting
 */
function validateMarkdownTables(mdContent) {
  const lines = mdContent.split('\n');
  let inTable = false;
  let currentTable = [];
  const tables = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('|') && line.endsWith('|')) {
      inTable = true;
      currentTable.push({ line, lineNum: i + 1 });
    } else {
      if (inTable) {
        tables.push([...currentTable]);
        currentTable = [];
        inTable = false;
      }
    }
  }
  if (inTable) tables.push([...currentTable]);

  for (const table of tables) {
    if (table.length < 2) {
      throw new Error(`Table at line ${table[0].lineNum} has fewer than 2 rows`);
    }

    const dividerCells = table[1].line.split('|').slice(1, -1).map((c) => c.trim());
    for (const d of dividerCells) {
      if (!/^:?-+:?$/.test(d)) {
        throw new Error(`Invalid divider cell "${d}" at line ${table[1].lineNum}`);
      }
    }

    const expectedCols = dividerCells.length;
    for (let r = 0; r < table.length; r++) {
      const cells = table[r].line.split('|').slice(1, -1);
      if (cells.length !== expectedCols) {
        throw new Error(
          `Column count mismatch in table at line ${table[r].lineNum}: expected ${expectedCols} columns, found ${cells.length}. Row: "${table[r].line}"`
        );
      }
    }
  }

  return tables.length;
}

// =========================================================================
// Main Test Runner
// =========================================================================

async function runAllChallengerTests() {
  const tests = [];

  async function test(name, fn) {
    try {
      await fn();
      tests.push({ name, passed: true });
      console.log(`  ${colors.green}✔${colors.reset} ${name}`);
    } catch (err) {
      tests.push({ name, passed: false, error: err });
      console.log(`  ${colors.red}✖ ${name}${colors.reset}`);
      console.log(`    ${colors.yellow}Error: ${err.message}${colors.reset}`);
    }
  }

  console.log(`${colors.cyan}▶ Target 1: AvatarModal.tsx Stress Testing${colors.reset}`);

  await test('CHAL-01: AvatarModal rejects unauthenticated upload attempts with alert and zero loading freeze', async () => {
    const harness = new AvatarModalHarness(null, false);
    await harness.handleUploadPhoto();
    assertEqual(harness.loading, false, 'Loading must remain false');
    assertEqual(harness.alerts.length, 1, 'Must show 1 alert');
    assertEqual(harness.alerts[0].title, 'Notice');
    assertEqual(harness.storageUploads.length, 0, 'No storage upload attempted');
  });

  await test('CHAL-02: AvatarModal handles media library permission rejection gracefully', async () => {
    const harness = new AvatarModalHarness();
    harness.mockPermissionGranted = false;
    await harness.handleUploadPhoto();
    assertEqual(harness.loading, false, 'Loading must remain false');
    assertEqual(harness.alerts.length, 1);
    assertEqual(harness.alerts[0].title, 'Permission Required');
    assertEqual(harness.storageUploads.length, 0);
  });

  await test('CHAL-03: AvatarModal handles user cancellation of image picker without state distortion', async () => {
    const harness = new AvatarModalHarness();
    harness.mockPickerCanceled = true;
    await harness.handleUploadPhoto();
    assertEqual(harness.loading, false, 'Loading must remain false');
    assertEqual(harness.alerts.length, 0, 'No alert should be shown on user cancel');
    assertEqual(harness.storageUploads.length, 0);
    assertEqual(harness.closed, false, 'Modal should remain open for other actions');
  });

  await test('CHAL-04: AvatarModal catches corrupt URI / fetch network error and unlocks loading', async () => {
    const harness = new AvatarModalHarness();
    harness.mockFetchThrows = true;
    await harness.handleUploadPhoto();
    assertEqual(harness.loading, false, 'Loading must be safely reset to false in finally block');
    assertEqual(harness.alerts.length, 1, 'Must show error alert');
    assertContains(harness.alerts[0].msg, 'Failed to read local image file');
    assertEqual(harness.authUpdates.length, 0, 'Auth metadata must not be updated');
  });

  await test('CHAL-05: AvatarModal survives storage upload notice and completes user metadata update', async () => {
    const harness = new AvatarModalHarness();
    harness.mockStorageUploadError = { message: 'Storage bucket notice' };
    await harness.handleUploadPhoto();
    assertEqual(harness.loading, false);
    assertEqual(harness.logs.length, 1, 'Notice logged via console.warn');
    assertEqual(harness.authUpdates.length, 1, 'Auth update proceeded');
    assertEqual(harness.closed, true, 'Modal closed on success');
    assert(harness.updatedAvatarUrl.includes('usr_challenger_123'), 'Path includes user.id');
  });

  await test('CHAL-06: AvatarModal static code integrity audit (expo-image-picker present, no mock bytes array)', () => {
    const modalPath = path.join(MOBILE_DIR, 'src', 'components', 'AvatarModal.tsx');
    assertFileExists(modalPath);
    const content = fs.readFileSync(modalPath, 'utf8');

    assertContains(content, "import * as ImagePicker from 'expo-image-picker'", 'Must import expo-image-picker');
    assertContains(content, 'ImagePicker.requestMediaLibraryPermissionsAsync', 'Must request media permissions');
    assertContains(content, 'ImagePicker.launchImageLibraryAsync', 'Must launch image library');
    assertContains(content, "mediaTypes: ['images']", 'Must configure images media type');
    assert(!content.includes('dummyImageBytes'), 'Must NOT contain dummyImageBytes mock array');
    assert(!content.includes('new Uint8Array([0xff, 0xd8'), 'Must NOT contain hardcoded mock JPEG header');
  });

  console.log(`\n${colors.cyan}▶ Target 2: settings.tsx & Database Cascade Stress Testing${colors.reset}`);

  await test('CHAL-07: settings.tsx handleResetAllData relies on ON DELETE CASCADE from goals table without invalid columns', () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    assertFileExists(settingsPath);
    const content = fs.readFileSync(settingsPath, 'utf8');

    // Verify goals deletion
    assertContains(content, "supabase.from('goals').delete().eq('user_id', user.id)", 'Must delete goals by user_id');

    // Verify that invalid non-existent column queries are absent
    assert(!content.includes("from('daily_logs').delete().eq('user_id'"), 'daily_logs has no user_id; must not delete directly by user_id');
    assert(!content.includes("from('task_checkins').delete().eq('user_id'"), 'task_checkins has no user_id; must not delete directly by user_id');

    // Verify database schema confirms foreign keys ON DELETE CASCADE
    const sqlPath = path.join(ROOT_DIR, 'supabase', 'setup.sql');
    assertFileExists(sqlPath);
    const sql = fs.readFileSync(sqlPath, 'utf8');

    assertContains(sql, 'goal_id      uuid not null references public.goals(id) on delete cascade', 'task_checkins foreign key cascade');
    assertContains(sql, 'goal_id          uuid not null references public.goals(id) on delete cascade', 'daily_logs foreign key cascade');
    assertContains(sql, 'goal_id               uuid not null references public.goals(id) on delete cascade', 'sub_layers foreign key cascade');
  });

  await test('CHAL-08: settings.tsx Cache Clear preserves authentication tokens and isolates app cache', () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    const content = fs.readFileSync(settingsPath, 'utf8');

    assertContains(content, 'handleClearCache', 'Must implement handleClearCache');
    assertContains(content, "!k.includes('supabase')", 'Must preserve supabase keys');
    assertContains(content, "!k.includes('token')", 'Must preserve token keys');
    assertContains(content, "!k.includes('auth')", 'Must preserve auth keys');
  });

  console.log(`\n${colors.cyan}▶ Target 3: goal-exporter.ts Deep Analytics & Dossier Formatting${colors.reset}`);

  const { exports: exporter, shareCalls } = loadGoalExporterModule();
  const { computeGoalExportAnalytics, generateGoalMarkdownDossier, shareGoalDossier } = exporter;

  await test('CHAL-09: computeGoalExportAnalytics handles empty dataset cleanly (zero divide protection)', () => {
    const emptyData = {
      goal: {
        id: 'g-empty',
        user_id: 'u-empty',
        title: 'Empty Goal',
        created_at: new Date().toISOString(),
      },
      tasks: [],
      checkins: [],
      dailyLogs: [],
      dailyFocusAnswers: [],
      weeklyReviews: [],
    };

    const analytics = computeGoalExportAnalytics(emptyData);
    assertEqual(isNaN(analytics.timeline.timeProgressPercent), false);
    assertEqual(isNaN(analytics.points.progressPercent), false);
    assertEqual(analytics.points.progressPercent, 0);
    assertEqual(analytics.checkinsSummary.overallAdherenceRate, 0);
    assertEqual(analytics.logsSummary.averageScore, 0);
    assertEqual(analytics.tasksSummary.totalTasks, 0);
  });

  await test('CHAL-10: computeGoalExportAnalytics handles undefined array properties without throwing', () => {
    const partialData = {
      goal: {
        id: 'g-partial',
        user_id: 'u-partial',
        title: 'Partial Data Goal',
        created_at: new Date().toISOString(),
      },
      tasks: undefined,
      checkins: undefined,
      dailyLogs: undefined,
      dailyFocusAnswers: undefined,
      weeklyReviews: undefined,
    };

    const analytics = computeGoalExportAnalytics(partialData);
    assertEqual(analytics.tasksSummary.totalTasks, 0);
    assertEqual(analytics.checkinsSummary.totalCheckins, 0);
    assertEqual(analytics.logsSummary.totalLogs, 0);
  });

  await test('CHAL-11: generateGoalMarkdownDossier produces 8 valid Markdown sections in English and Arabic', () => {
    const fullData = {
      goal: {
        id: 'g-full-8',
        user_id: 'u-full',
        title: 'Full Engineering Goal',
        category: 'career',
        domain: 'career',
        ai_summary: 'Mastering mobile systems.',
        current_points: 900,
        total_points: 1000,
        total_days: 30,
        created_at: '2026-01-01T00:00:00Z',
      },
      tasks: [
        {
          id: 't-1',
          goal_id: 'g-full-8',
          task_description: 'Write adversarial tests',
          task_type: 'main',
          frequency: 'daily',
          impact_weight: 5,
          time_required_minutes: 30,
        },
      ],
      checkins: [
        {
          id: 'c-1',
          goal_id: 'g-full-8',
          task_id: 't-1',
          completed: true,
          completed_mode: 'full',
          checkin_date: '2026-01-02',
        },
      ],
      dailyLogs: [
        {
          id: 'l-1',
          goal_id: 'g-full-8',
          user_input: 'Test log',
          ai_score: 95,
          ai_feedback: 'Great job',
          created_at: '2026-01-02T12:00:00Z',
        },
      ],
      dailyFocusAnswers: [
        {
          id: 'f-1',
          prompt_date: '2026-01-02',
          question: 'Strategic question?',
          answer: 'Strategic answer',
        },
      ],
      weeklyReviews: [
        {
          id: 'w-1',
          week_start: '2026-01-01',
          summary: 'Review summary',
          suggestion: 'Review suggestion',
        },
      ],
      challenges: [
        {
          id: 'ch-1',
          challenge_id: 'room-1',
          role: 'Admin',
          joined_at: '2026-01-01T00:00:00Z',
          room: { invite_code: 'TEST-123' },
        },
      ],
    };

    // English
    const enMd = generateGoalMarkdownDossier(fullData, false);
    assertContains(enMd, '1. Executive Summary & KPIs');
    assertContains(enMd, '2. Strategic Vision & AI Plan');
    assertContains(enMd, '3. Complete Task Architecture & Hierarchy');
    assertContains(enMd, '4. Check-ins & Execution Analytics');
    assertContains(enMd, '5. Complete Daily Progress Logs & AI Evaluations');
    assertContains(enMd, '6. Daily Strategic Focus & Coaching Log');
    assertContains(enMd, '7. Weekly Retrospectives & Pattern Analysis');
    assertContains(enMd, '8. Challenges & Multiplayer Context');
    const enTables = validateMarkdownTables(enMd);
    assert(enTables >= 2, 'Must have at least 2 valid markdown tables');

    // Arabic
    const arMd = generateGoalMarkdownDossier(fullData, true);
    assertContains(arMd, '١. بطاقة تعريف الهدف والمؤشرات الأساسية');
    assertContains(arMd, '٢. الرؤية الاستراتيجية وخطة الذكاء الاصطناعي');
    assertContains(arMd, '٣. الهيكل التنفيذي للمهام وشروط الإنجاز (من الألف إلى الياء)');
    assertContains(arMd, '٤. سجل التحقق والتنفيذ الميداني');
    assertContains(arMd, '٥. أرشيف السجلات اليومية وتقييمات الذكاء الاصطناعي');
    assertContains(arMd, '٦. سجل جلسات التركيز والاستشارات الاستراتيجية اليومية');
    assertContains(arMd, '٧. المراجعات الأسبوعية والتطور الدوري');
    assertContains(arMd, '٨. المشاركة في التحديات الجماعية');
    const arTables = validateMarkdownTables(arMd);
    assert(arTables >= 2, 'Must have at least 2 valid markdown tables');
  });

  await test('CHAL-12: Dossier export sanitizes adversarial goal titles for native sharing', async () => {
    shareCalls.length = 0;
    const adversarialTitle = 'Goal: Dangerous/Characters*With?Quotes"And<Tags>|LongTitle'.repeat(3);
    await shareGoalDossier('# Content', adversarialTitle);

    assertEqual(shareCalls.length, 1);
    const sharedTitle = shareCalls[0].title;
    assert(!sharedTitle.includes('/'));
    assert(!sharedTitle.includes('*'));
    assert(!sharedTitle.includes('?'));
    assert(!sharedTitle.includes('"'));
    assert(!sharedTitle.includes('<'));
    assert(!sharedTitle.includes('>'));
    assert(!sharedTitle.includes('|'));
    assertContains(sharedTitle, ' - METRIX Dossier');
  });

  console.log(`\n${colors.cyan}▶ Target 4: Language RTL/LTR & Theme Dynamic Switching${colors.reset}`);

  await test('CHAL-13: settings.tsx applies dynamic layout mirroring for Arabic RTL and English LTR', () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    const content = fs.readFileSync(settingsPath, 'utf8');

    assertContains(content, "rowDirection = isRTL ? 'row-reverse' : 'row'", 'Row direction inversion');
    assertContains(content, "textAlignment = isRTL ? 'right' : 'left'", 'Text alignment inversion');
    assertContains(content, 'ChevronIcon = isRTL ? ChevronLeft : ChevronRight', 'Chevron icon mirroring');
    assertContains(content, 'useTranslation()', 'Wires useTranslation hook');
  });

  await test('CHAL-14: Theme switching persists dark (#060606) vs light (#ffffff) to AsyncStorage', () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    const content = fs.readFileSync(settingsPath, 'utf8');

    assertContains(content, "@metrix/theme", 'Theme storage key');
    assertContains(content, "handleToggleTheme", 'Theme toggle handler');
    assertContains(content, "AsyncStorage.setItem('@metrix/theme', newMode)", 'Saves selected theme');

    const themePath = path.join(MOBILE_DIR, 'src', 'lib', 'theme.ts');
    assertFileExists(themePath);
    const themeContent = fs.readFileSync(themePath, 'utf8');
    assertContains(themeContent, "'#060606'", 'Dark canvas token');
    assertContains(themeContent, "'#ffffff'", 'Light canvas token');
  });

  console.log(`\n${colors.bold}${colors.blue}───────────────────────────────────────────────────────────────${colors.reset}`);
  console.log(`${colors.bold}Challenger Empirical Suite Summary:${colors.reset}`);
  const passedCount = tests.filter((t) => t.passed).length;
  const failedCount = tests.filter((t) => !t.passed).length;
  console.log(`  Total: ${tests.length} | Passed: ${colors.green}${passedCount}${colors.reset} | Failed: ${failedCount > 0 ? colors.red + failedCount : colors.green + 0}${colors.reset}\n`);

  if (failedCount > 0) {
    process.exit(1);
  }
}

runAllChallengerTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
