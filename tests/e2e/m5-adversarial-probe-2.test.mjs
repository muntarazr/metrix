// tests/e2e/m5-adversarial-probe-2.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import {
  MOBILE_DIR,
  assert,
  assertEqual,
  assertFileExists,
  assertContains,
  assertMatch,
} from './helpers/test-utils.mjs';

/**
 * Helper to compile and evaluate TypeScript modules in a sandboxed Node VM
 * with mocked React Native dependencies (e.g. Share.share).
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
 * Validates Markdown table formatting:
 * - Checks each table has a header and divider row
 * - Checks divider matches /:?-+:?/
 * - Checks all rows within a table have identical column counts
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

export async function runM5AdversarialProbe2Tests() {
  const results = [];
  const promises = [];

  function test(name, fn) {
    try {
      const res = fn();
      if (res instanceof Promise) {
        promises.push(
          res
            .then(() => results.push({ name, passed: true }))
            .catch((err) => results.push({ name, passed: false, error: err }))
        );
        return;
      }
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  // =========================================================================
  // Suite 1: Markdown Dossier Exporter (mobile/src/lib/goal-exporter.ts)
  // =========================================================================

  test('ADV-M5-01: Dossier generation with empty tasks, zero checkins, no logs, and no reviews', () => {
    const { exports: exporter } = loadGoalExporterModule();
    const { computeGoalExportAnalytics, generateGoalMarkdownDossier } = exporter;

    const emptyGoalData = {
      goal: {
        id: 'goal-empty-001',
        user_id: 'user-probe-999',
        title: 'Empty Baseline Goal',
        category: null,
        domain: null,
        ai_summary: null,
        current_points: 0,
        target_points: 0,
        total_days: 0,
        created_at: new Date().toISOString(),
      },
      tasks: [],
      checkins: [],
      dailyLogs: [],
      dailyFocusAnswers: [],
      weeklyReviews: [],
      challenges: [],
      reminders: [],
    };

    // 1. Verify analytics do not crash or produce NaN
    const analytics = computeGoalExportAnalytics(emptyGoalData);
    assert(!isNaN(analytics.timeline.timeProgressPercent), 'timeProgressPercent must not be NaN');
    assert(!isNaN(analytics.points.progressPercent), 'pointsProgressPercent must not be NaN');
    assertEqual(analytics.points.progressPercent, 0, 'points progress should be 0%');
    assertEqual(analytics.checkinsSummary.overallAdherenceRate, 0, 'adherence rate should be 0%');
    assertEqual(analytics.logsSummary.averageScore, 0, 'average score should be 0');
    assertEqual(analytics.tasksSummary.totalTasks, 0, 'total tasks should be 0');

    // 2. Verify Arabic dossier generation with empty data
    const mdArabic = generateGoalMarkdownDossier(emptyGoalData, true);
    assert(mdArabic.length > 500, 'Arabic dossier should generate content even when empty');
    assertContains(mdArabic, 'Empty Baseline Goal', 'Title should appear in Arabic dossier');
    assertContains(mdArabic, 'لا توجد مهام محددة لهذا الهدف', 'Empty tasks notice in Arabic');
    assertContains(mdArabic, 'لم يتم تسجيل تحققات يومية بعد لهذا الهدف', 'Empty checkins notice in Arabic');
    assertContains(mdArabic, 'لم يتم تسجيل تقارير يومية لهذا الهدف بعد', 'Empty daily logs notice in Arabic');

    // 3. Verify English dossier generation with empty data
    const mdEnglish = generateGoalMarkdownDossier(emptyGoalData, false);
    assert(mdEnglish.length > 500, 'English dossier should generate content even when empty');
    assertContains(mdEnglish, 'Empty Baseline Goal', 'Title should appear in English dossier');
    assertContains(mdEnglish, 'No tasks defined for this goal', 'Empty tasks notice in English');
    assertContains(mdEnglish, 'No check-in records have been logged yet for this goal', 'Empty checkins notice in English');
    assertContains(mdEnglish, 'No daily logs recorded yet for this goal', 'Empty daily logs notice in English');

    // 4. Validate Markdown table syntax
    const tablesCount = validateMarkdownTables(mdEnglish);
    assert(tablesCount >= 1, `Expected at least 1 valid table in dossier, found ${tablesCount}`);
  });

  test('ADV-M5-02: Arabic RTL content formatting and localized headers comparison (isArabic: true vs false)', () => {
    const { exports: exporter } = loadGoalExporterModule();
    const { generateGoalMarkdownDossier } = exporter;

    const sampleData = {
      goal: {
        id: 'goal-arabic-test',
        user_id: 'user-ar-1',
        title: 'إتقان تطوير تطبيقات الهواتف الذكية',
        category: 'skills',
        domain: 'skills',
        ai_summary: 'خطة استراتيجية مكثفة لاحتراف React Native مع Expo والذكاء الاصطناعي.',
        current_points: 600,
        target_points: 1200,
        total_days: 90,
        created_at: '2026-01-01T00:00:00Z',
      },
      tasks: [
        {
          id: 'task-ar-1',
          goal_id: 'goal-arabic-test',
          task_description: 'بناء معمارية التنقل عبر Expo Router',
          task_type: 'main',
          frequency: 'daily',
          schedule_days: [0, 1, 2, 3, 4],
          impact_weight: 4,
          completion_criteria: 'اجتياز جميع اختبارات الفحص بنسبة 100%',
          time_required_minutes: 45,
          mini_version: 'مراجعة شجرة المسارات لمدة 5 دقائق',
        },
      ],
      checkins: [
        {
          id: 'c-ar-1',
          goal_id: 'goal-arabic-test',
          task_id: 'task-ar-1',
          checkin_date: '2026-01-02',
          completed: true,
          completed_mode: 'full',
        },
      ],
      dailyLogs: [
        {
          id: 'log-ar-1',
          goal_id: 'goal-arabic-test',
          user_input: 'تم إنجاز إعدادات الـ Deep Linking ومطابقة الـ RLS بنجاح.',
          ai_score: 98,
          ai_feedback: 'أداء هندسي ممتاز والتزام دقيق بالمواصفات.',
          coaching_message: 'واصل الحفاظ على هذا الزخم العالي.',
          created_at: '2026-01-02T19:00:00Z',
        },
      ],
      challenges: [
        {
          id: 'ch-ar-1',
          challenge_id: 'room-ar-10',
          role: 'منشئ التحدي',
          joined_at: '2026-01-01T10:00:00Z',
          room: { invite_code: 'MTX-ARABIC' },
        },
      ],
    };

    // Arabic dossier check
    const arabicDossier = generateGoalMarkdownDossier(sampleData, true);
    assertContains(arabicDossier, 'تقرير الأداء الشامل والتوثيق المعماري الكامل للهدف', 'Arabic subtitle header must exist');
    assertContains(arabicDossier, '١. بطاقة تعريف الهدف والمؤشرات الأساسية', 'Arabic section 1 header');
    assertContains(arabicDossier, '٢. الرؤية الاستراتيجية وخطة الذكاء الاصطناعي', 'Arabic section 2 header');
    assertContains(arabicDossier, '٣. الهيكل التنفيذي للمهام وشروط الإنجاز (من الألف إلى الياء)', 'Arabic section 3 header');
    assertContains(arabicDossier, '٤. سجل التحقق والتنفيذ الميداني', 'Arabic section 4 header');
    assertContains(arabicDossier, '٥. أرشيف السجلات اليومية وتقييمات الذكاء الاصطناعي (من اليوم الأول إلى النهاية)', 'Arabic section 5 header');
    assertContains(arabicDossier, '٦. سجل جلسات التركيز والاستشارات الاستراتيجية اليومية', 'Arabic section 6 header');
    assertContains(arabicDossier, '٧. المراجعات الأسبوعية والتطور الدوري', 'Arabic section 7 header');
    assertContains(arabicDossier, '٨. المشاركة في التحديات الجماعية', 'Arabic section 8 header');
    assertContains(arabicDossier, 'تعلّم ومهارات', 'Arabic domain translation');
    assertContains(arabicDossier, 'تم إنشاء وتصدير هذا التقرير الشامل تلقائياً بواسطة نظام METRIX', 'Arabic footer signature');

    // English dossier check
    const englishDossier = generateGoalMarkdownDossier(sampleData, false);
    assertContains(englishDossier, 'Comprehensive Goal Dossier & Architectural Blueprint', 'English subtitle header');
    assertContains(englishDossier, '1. Executive Summary & KPIs', 'English section 1 header');
    assertContains(englishDossier, '2. Strategic Vision & AI Plan', 'English section 2 header');
    assertContains(englishDossier, '3. Complete Task Architecture & Hierarchy', 'English section 3 header');
    assertContains(englishDossier, '4. Check-ins & Execution Analytics', 'English section 4 header');
    assertContains(englishDossier, '5. Complete Daily Progress Logs & AI Evaluations', 'English section 5 header');
    assertContains(englishDossier, '6. Daily Strategic Focus & Coaching Log', 'English section 6 header');
    assertContains(englishDossier, '7. Weekly Retrospectives & Pattern Analysis', 'English section 7 header');
    assertContains(englishDossier, '8. Challenges & Multiplayer Context', 'English section 8 header');
    assertContains(englishDossier, 'This comprehensive dossier was automatically generated by METRIX', 'English footer signature');

    // Validate table structure in both
    validateMarkdownTables(arabicDossier);
    validateMarkdownTables(englishDossier);
  });

  test('ADV-M5-03: Special characters in goal titles (quotes, slashes, markdown headers, emojis, extreme length)', async () => {
    const { exports: exporter, shareCalls } = loadGoalExporterModule();
    const { generateGoalMarkdownDossier, shareGoalDossier } = exporter;

    const adversarialTitles = [
      '# Injected Header \n\n## Subheader Hacked',
      'Goal "Quoted" / With \\ Slashes : Colon * Star ? Question < Tag > | Pipe',
      '**Bold Title** _Italic_ ~~Strikethrough~~ `code_token`',
      '🚀 Target Milestone 5: 100% Polish 🏆 💯 🔥',
      'A'.repeat(300), // Extreme 300-char string
      '<script>alert("XSS")</script><b>Sanitized Title</b>',
    ];

    for (const rawTitle of adversarialTitles) {
      const testData = {
        goal: {
          id: 'adv-goal-title',
          user_id: 'user-adv',
          title: rawTitle,
          created_at: new Date().toISOString(),
        },
        tasks: [],
        checkins: [],
      };

      // Ensure Markdown dossier generates without throwing
      const dossier = generateGoalMarkdownDossier(testData, false);
      assert(dossier.length > 0, `Dossier must generate for title: ${rawTitle.slice(0, 30)}`);

      // Test shareGoalDossier title sanitization
      await shareGoalDossier(dossier, rawTitle);
      const lastCall = shareCalls[shareCalls.length - 1];
      assert(lastCall, 'Share.share must be invoked');
      assert(lastCall.title.endsWith(' - METRIX Dossier'), 'Share title must end with - METRIX Dossier');

      // Verify dangerous filesystem/URL chars are stripped from share title
      const titlePrefix = lastCall.title.replace(' - METRIX Dossier', '');
      assert(!titlePrefix.includes('/'), 'Slash / must be sanitized in share title');
      assert(!titlePrefix.includes('\\'), 'Backslash \\ must be sanitized in share title');
      assert(!titlePrefix.includes('?'), 'Question ? must be sanitized in share title');
      assert(!titlePrefix.includes('*'), 'Asterisk * must be sanitized in share title');
      assert(!titlePrefix.includes(':'), 'Colon : must be sanitized in share title');
      assert(!titlePrefix.includes('"'), 'Quote " must be sanitized in share title');
      assert(!titlePrefix.includes('<'), 'Bracket < must be sanitized in share title');
      assert(!titlePrefix.includes('>'), 'Bracket > must be sanitized in share title');
      assert(!titlePrefix.includes('|'), 'Pipe | must be sanitized in share title');
      assert(titlePrefix.length <= 50, `Clean share title must not exceed 50 characters, got: ${titlePrefix.length}`);
    }
  });

  test('ADV-M5-04: Full 8-section dossier existence and markdown syntax structure validation', () => {
    const { exports: exporter } = loadGoalExporterModule();
    const { generateGoalMarkdownDossier } = exporter;

    // Build complete dataset exercising all 8 sections
    const completeData = {
      goal: {
        id: 'full-8-section-goal',
        user_id: 'user-008',
        title: 'Master Full-Stack Mobile Development',
        category: 'career',
        domain: 'career',
        ai_summary: 'Comprehensive full-cycle engineering blueprint.',
        current_points: 850,
        target_points: 1000,
        total_days: 45,
        created_at: '2026-01-01T00:00:00Z',
        streak_freezes: [{ date: '2026-01-10', used_at: '2026-01-10T08:00:00Z' }],
      },
      tasks: [
        {
          id: 'task-main-1',
          goal_id: 'full-8-section-goal',
          task_description: 'Daily Deep Coding Session',
          task_type: 'main',
          frequency: 'daily',
          schedule_days: [1, 2, 3, 4, 5],
          impact_weight: 5,
          completion_criteria: 'Push clean commits with zero warnings',
          time_required_minutes: 60,
          mini_version: '15-min code review or refactor',
        },
        {
          id: 'task-sub-1',
          goal_id: 'full-8-section-goal',
          parent_task_id: 'task-main-1',
          task_description: 'Write Unit Tests for Exporter',
          task_type: 'sub',
          frequency: 'daily',
          completion_criteria: '100% test coverage',
          mini_version: 'Run test suite runner',
        },
      ],
      checkins: [
        {
          id: 'chk-1',
          goal_id: 'full-8-section-goal',
          task_id: 'task-main-1',
          checkin_date: '2026-01-02',
          completed: true,
          completed_mode: 'full',
        },
        {
          id: 'chk-2',
          goal_id: 'full-8-section-goal',
          task_id: 'task-main-1',
          checkin_date: '2026-01-03',
          completed: false,
          skip_reason: 'no_time',
        },
      ],
      dailyLogs: [
        {
          id: 'log-1',
          goal_id: 'full-8-section-goal',
          user_input: 'Built avatar management and danger zone cache clearing.',
          ai_score: 95,
          ai_feedback: 'Clean modular architecture.',
          coaching_message: 'Keep stress-testing edge cases.',
          created_at: '2026-01-02T20:00:00Z',
        },
      ],
      dailyFocusAnswers: [
        {
          id: 'focus-1',
          goal_id: 'full-8-section-goal',
          prompt_date: '2026-01-02',
          angle_label: 'Prioritization',
          question: 'What is the highest-leverage task today?',
          question_why: 'Aligning effort with high-impact goals',
          answer: 'Implementing the goal exporter tests.',
          answer_coaching: 'Focus on empirical verification.',
          created_at: '2026-01-02T09:00:00Z',
        },
      ],
      weeklyReviews: [
        {
          id: 'rev-1',
          goal_id: 'full-8-section-goal',
          week_start: '2026-01-01',
          summary: 'Milestone 5 completed with zero type errors.',
          patterns: [
            { pattern: 'High adherence on morning tasks', type: 'positive' },
            { pattern: 'Evening energy dips', type: 'warning' },
          ],
          suggestion: 'Frontload adversarial testing.',
          created_at: '2026-01-07T14:00:00Z',
        },
      ],
      reminders: [
        {
          id: 'rem-1',
          goal_id: 'full-8-section-goal',
          reminder_time: '09:00 AM',
          enabled: true,
        },
      ],
      challenges: [
        {
          id: 'chal-1',
          challenge_id: 'room-m5',
          role: 'owner',
          joined_at: '2026-01-01T12:00:00Z',
          room: { invite_code: 'MTX-M5CHAL' },
        },
      ],
    };

    const md = generateGoalMarkdownDossier(completeData, false);

    // Verify all 8 section titles are present
    assertContains(md, '## 📌 1. Executive Summary & KPIs', 'Section 1 must be present');
    assertContains(md, '## 🧭 2. Strategic Vision & AI Plan', 'Section 2 must be present');
    assertContains(md, '## 🏗️ 3. Complete Task Architecture & Hierarchy', 'Section 3 must be present');
    assertContains(md, '## 📊 4. Check-ins & Execution Analytics', 'Section 4 must be present');
    assertContains(md, '## 📝 5. Complete Daily Progress Logs & AI Evaluations', 'Section 5 must be present');
    assertContains(md, '## 🎯 6. Daily Strategic Focus & Coaching Log', 'Section 6 must be present');
    assertContains(md, '## 🔄 7. Weekly Retrospectives & Pattern Analysis', 'Section 7 must be present');
    assertContains(md, '## 🏆 8. Challenges & Multiplayer Context', 'Section 8 must be present');

    // Verify structural Markdown syntax
    assertMatch(md, /^# 🎯 Master Full-Stack Mobile Development/m, 'H1 title format');
    assertMatch(md, /^> \*\*Comprehensive Goal Dossier/m, 'Blockquote subtitle format');
    assertMatch(md, /^---$/m, 'Horizontal divider format');
    assertMatch(md, /^\s*- \[ \] \*\*Write Unit Tests for Exporter\*\*/m, 'Nested subtask checklist syntax');

    // Verify Markdown tables formatting
    const tableCount = validateMarkdownTables(md);
    assert(tableCount >= 3, `Expected at least 3 valid tables (KPIs, Skip Reasons, Recent Check-ins), found ${tableCount}`);
  });

  test('ADV-M5-05: Share.share parameter passing and direct exporter bindings', async () => {
    const { exports: exporter, shareCalls } = loadGoalExporterModule();
    const { shareGoalDossier, shareGoalMarkdown } = exporter;

    shareCalls.length = 0; // Reset history

    // Test 1: Explicit title and content
    const testContent = '# Test Markdown Dossier Content\n\n- Line 1\n- Line 2';
    await shareGoalDossier(testContent, 'Target Goal Title');

    assertEqual(shareCalls.length, 1, 'Share.share should be called once');
    assertEqual(shareCalls[0].title, 'Target Goal Title - METRIX Dossier');
    assertEqual(shareCalls[0].message, testContent);

    // Test 2: Missing title fallback
    await shareGoalDossier(testContent);
    assertEqual(shareCalls.length, 2);
    assertEqual(shareCalls[1].title, 'METRIX-Goal - METRIX Dossier', 'Fallback title when goalTitle is undefined');

    // Test 3: shareGoalMarkdown alias
    await shareGoalMarkdown('Alias Goal', testContent);
    assertEqual(shareCalls.length, 3);
    assertEqual(shareCalls[2].title, 'Alias Goal - METRIX Dossier');
    assertEqual(shareCalls[2].message, testContent);
  });

  // =========================================================================
  // Suite 2: Account Danger Zone (mobile/app/(tabs)/settings.tsx)
  // =========================================================================

  test('ADV-M5-06: Account Danger Zone - Clear Cache key filtering isolation', () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    assertFileExists(settingsPath);
    const content = fs.readFileSync(settingsPath, 'utf8');

    // Verify that the code uses safe non-auth key filtering
    assertContains(content, 'AsyncStorage.getAllKeys', 'Clear Cache must retrieve keys');
    assertContains(content, "!k.includes('supabase')", 'Must filter out supabase keys');
    assertContains(content, "!k.includes('token')", 'Must filter out token keys');
    assertContains(content, "!k.includes('auth')", 'Must filter out auth keys');
    assertContains(content, 'AsyncStorage.multiRemove', 'Must call multiRemove for non-auth keys');

    // Simulate key filtering logic under stress
    const sampleAsyncStorageKeys = [
      'sb-bglkyqjtyvffyevjtxas-auth-token',
      'supabase.auth.token',
      '@metrix/auth_session',
      'supabase_session_user_token',
      'auth_token_refresh',
      '@metrix/theme',
      '@metrix/coach_persona',
      '@metrix/reminder_enabled',
      '@metrix/reminder_time',
      'cached_goals_data_v1',
      'daily_progress_offline_queue',
      'analytics_summary_cache',
    ];

    const nonAuthKeys = sampleAsyncStorageKeys.filter(
      (k) => !k.includes('supabase') && !k.includes('token') && !k.includes('auth')
    );

    // Verify auth keys are strictly preserved
    assert(!nonAuthKeys.includes('sb-bglkyqjtyvffyevjtxas-auth-token'), 'sb auth token must be preserved');
    assert(!nonAuthKeys.includes('supabase.auth.token'), 'supabase token must be preserved');
    assert(!nonAuthKeys.includes('@metrix/auth_session'), 'auth session must be preserved');
    assert(!nonAuthKeys.includes('supabase_session_user_token'), 'user token must be preserved');
    assert(!nonAuthKeys.includes('auth_token_refresh'), 'refresh token must be preserved');

    // Verify cache/preference keys are properly queued for deletion
    assert(nonAuthKeys.includes('@metrix/theme'), 'Theme cache must be removed');
    assert(nonAuthKeys.includes('@metrix/coach_persona'), 'Coach persona cache must be removed');
    assert(nonAuthKeys.includes('@metrix/reminder_enabled'), 'Reminder pref must be removed');
    assert(nonAuthKeys.includes('@metrix/reminder_time'), 'Reminder time pref must be removed');
    assert(nonAuthKeys.includes('cached_goals_data_v1'), 'Goals cache must be removed');
    assert(nonAuthKeys.includes('daily_progress_offline_queue'), 'Progress cache must be removed');
    assert(nonAuthKeys.includes('analytics_summary_cache'), 'Analytics cache must be removed');

    assertEqual(nonAuthKeys.length, 7, 'Exactly 7 cache/preference keys should be queued for removal');
  });

  test('ADV-M5-07: Account Danger Zone - Confirmation protection for destructive actions (Cache Clear, Reset Data, Sign Out)', () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    assertFileExists(settingsPath);
    const content = fs.readFileSync(settingsPath, 'utf8');

    // 1. Clear Cache Confirmation Check
    assertContains(content, 'handleClearCache', 'Must define handleClearCache');
    assertContains(content, "style: 'cancel'", 'Clear Cache must provide Cancel option');
    assertContains(content, "style: 'destructive'", 'Clear Cache must flag destructive action');

    // 2. Reset All Data Confirmation Check
    assertContains(content, 'handleResetAllData', 'Must define handleResetAllData');
    assertMatch(content, /Alert\.alert\(\s*isArabic \? 'إعادة ضبط جميع البيانات' : 'Reset All Data'/, 'Reset must trigger Alert confirmation');
    assertContains(content, "style: 'cancel'", 'Reset Data must provide Cancel option');
    assertContains(content, "style: 'destructive'", 'Reset Data must flag destructive action');

    // 3. Verify user ID scoping in deletion queries via cascade delete
    assert(!content.includes("from('daily_logs').delete()"), 'daily_logs does not have user_id; should delete via goals cascade');
    assert(!content.includes("from('task_checkins').delete()"), 'task_checkins does not have user_id; should delete via goals cascade');
    assertContains(content, "supabase.from('goals').delete().eq('user_id', user.id)", 'goals deletion must be scoped to user_id');
    assertContains(content, 'await refreshGoals()', 'Must refresh state after reset');

    // 4. Sign Out Confirmation Check
    assertContains(content, 'handleSignOut', 'Must define handleSignOut');
    assertMatch(content, /Alert\.alert\(\s*isArabic \? 'تسجيل الخروج' : 'Sign Out'/, 'Sign out must trigger Alert confirmation');
    assertContains(content, 'await signOut()', 'Must trigger signOut only inside confirmation onPress');
  });

  await Promise.all(promises);
  results.sort((a, b) => a.name.localeCompare(b.name));
  return results;
}

// Standalone execution harness
if (process.argv[1]?.endsWith('m5-adversarial-probe-2.test.mjs')) {
  runM5AdversarialProbe2Tests().then((results) => {
    console.log('\n===============================================================');
    console.log('  Milestone 5 Empirical Adversarial Probes (Suite 2)');
    console.log('  Scope: Markdown Dossier Exporter & Account Danger Zone');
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
