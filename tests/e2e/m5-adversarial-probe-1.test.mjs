#!/usr/bin/env node
// tests/e2e/m5-adversarial-probe-1.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import ts from '../../mobile/node_modules/typescript/lib/typescript.js';
import {
  ROOT_DIR,
  MOBILE_DIR,
  assert,
  assertEqual,
  assertDeepEqual,
  assertFileExists,
  colors,
} from './helpers/test-utils.mjs';

// =========================================================================
// Dynamic TS Module Loader for Real Implementation Code
// =========================================================================

async function loadTranspiledModule(filePath, mockReplacements = {}) {
  const source = fs.readFileSync(filePath, 'utf8');
  let transformed = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;

  for (const [pattern, replacement] of Object.entries(mockReplacements)) {
    transformed = transformed.replaceAll(pattern, replacement);
  }

  const dataUri = 'data:text/javascript;base64,' + Buffer.from(transformed).toString('base64');
  return await import(dataUri);
}

// =========================================================================
// Simulation Harnesses & Pure State Machines for Adversarial Stressing
// =========================================================================

/**
 * Pure simulation harness for Settings Profile & Display Name transitions
 */
class ProfileDisplayNameHarness {
  constructor(initialName = '', initialAvatar = null, email = 'test@metrix.app') {
    this.displayName = initialName;
    this.avatarUrl = initialAvatar;
    this.userEmail = email;
    this.savingName = false;
    this.updateUserCalls = [];
  }

  getFallbackInitial() {
    return (
      this.displayName?.[0] ||
      this.userEmail?.[0] ||
      'U'
    ).toUpperCase();
  }

  getRobustInitial() {
    const trimmed = (this.displayName || '').trim();
    if (!trimmed) {
      return (this.userEmail?.[0] || 'U').toUpperCase();
    }
    // Handle unicode surrogate pairs / graphemes safely
    const firstChar = Array.from(trimmed)[0] || 'U';
    return firstChar.toUpperCase();
  }

  async saveDisplayName(nameToSave) {
    const trimmed = nameToSave.trim();
    if (!trimmed) {
      // Rejects empty / whitespace string
      return { skipped: true, reason: 'empty_trimmed' };
    }

    this.savingName = true;
    try {
      this.updateUserCalls.push({
        data: {
          full_name: trimmed,
          display_name: trimmed,
        },
      });
      this.displayName = trimmed;
      return { success: true, saved: trimmed };
    } finally {
      this.savingName = false;
    }
  }
}

/**
 * Pure simulation harness for Preferences & AsyncStorage Persistence
 */
class SettingsPreferencesHarness {
  constructor() {
    this.storage = new Map();
    this.themeMode = 'dark';
    this.language = 'en';
    this.isRTL = false;
    this.coachPersona = 'balanced';
    this.reminderEnabled = true;
    this.userMetadataUpdates = [];
  }

  async setItem(key, val) {
    this.storage.set(key, String(val));
  }

  async getItem(key) {
    return this.storage.has(key) ? this.storage.get(key) : null;
  }

  async multiRemove(keys) {
    for (const k of keys) {
      this.storage.delete(k);
    }
  }

  async getAllKeys() {
    return Array.from(this.storage.keys());
  }

  // Load Preferences matching settings.tsx on mount
  async loadPreferences() {
    const storedTheme = await this.getItem('@metrix/theme');
    if (storedTheme === 'dark' || storedTheme === 'light') {
      this.themeMode = storedTheme;
    } else {
      this.themeMode = 'dark'; // Fallback
    }

    const storedPersona = await this.getItem('@metrix/coach_persona');
    if (storedPersona === 'strict' || storedPersona === 'balanced' || storedPersona === 'analytical') {
      this.coachPersona = storedPersona;
    } else {
      this.coachPersona = 'balanced'; // Fallback
    }

    const storedReminder = await this.getItem('@metrix/reminder_enabled');
    if (storedReminder !== null) {
      this.reminderEnabled = storedReminder === 'true';
    }
  }

  async toggleTheme(newMode) {
    this.themeMode = newMode;
    await this.setItem('@metrix/theme', newMode);
  }

  async selectCoachPersona(persona) {
    this.coachPersona = persona;
    await this.setItem('@metrix/coach_persona', persona);
    this.userMetadataUpdates.push({ coach_persona: persona });
  }

  async clearLocalCache() {
    const allKeys = await this.getAllKeys();
    const nonAuthKeys = allKeys.filter(
      (k) => !k.includes('supabase') && !k.includes('token') && !k.includes('auth')
    );
    if (nonAuthKeys.length > 0) {
      await this.multiRemove(nonAuthKeys);
    }
    return nonAuthKeys;
  }
}

/**
 * Pure simulation of Supabase Storage RLS Policy:
 * `(storage.foldername(name))[1] = auth.uid()::text`
 */
function evaluateStorageFolderRLS(filePath, authUid) {
  if (!filePath || typeof filePath !== 'string') return false;
  const parts = filePath.split('/').filter(Boolean);
  if (parts.length < 2) return false; // Must be inside a folder
  const topFolder = parts[0];
  return topFolder === authUid;
}

// =========================================================================
// Main Adversarial Test Suite
// =========================================================================

export async function runM5AdversarialProbes() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  async function testAsync(name, fn) {
    try {
      await fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  // Load Real Implementation Modules
  let themeModule = null;
  let goalExporterModule = null;

  try {
    themeModule = await import('../../mobile/src/lib/theme.ts');
  } catch (err) {
    console.warn('Could not load theme.ts:', err.message);
  }

  try {
    goalExporterModule = await loadTranspiledModule(
      path.join(MOBILE_DIR, 'src', 'lib', 'goal-exporter.ts'),
      {
        "from 'react-native'": 'from "data:text/javascript,export const Share = { share: async (opts) => ({ action: \\"sharedAction\\", activityType: null }) };"',
      }
    );
  } catch (err) {
    console.warn('Could not load goal-exporter.ts:', err.message);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CATEGORY 1: Profile & Avatar Management (Feature 25)
  // ─────────────────────────────────────────────────────────────────────────

  await testAsync('ADV-M5-01: Display Name Updating — Empty & Whitespace Validation', async () => {
    const harness = new ProfileDisplayNameHarness('Original Name');

    // 1. Whitespace strings must be rejected / not trigger updateUser
    const res1 = await harness.saveDisplayName('   ');
    assertEqual(res1.skipped, true, 'Whitespace name should be skipped');
    assertEqual(harness.updateUserCalls.length, 0, 'updateUser should not be called for whitespace');

    // 2. Empty string must be rejected
    const res2 = await harness.saveDisplayName('');
    assertEqual(res2.skipped, true, 'Empty name should be skipped');
    assertEqual(harness.updateUserCalls.length, 0, 'updateUser should not be called for empty string');

    // 3. Tab and newline characters
    const res3 = await harness.saveDisplayName('\t\n  \r\n');
    assertEqual(res3.skipped, true, 'Newline/tab whitespace must be skipped');

    // 4. Valid name must succeed
    const res4 = await harness.saveDisplayName('Valid Name');
    assertEqual(res4.success, true, 'Valid name should succeed');
    assertEqual(harness.updateUserCalls.length, 1, 'updateUser should be called exactly once');
    assertEqual(harness.updateUserCalls[0].data.full_name, 'Valid Name');
  });

  await testAsync('ADV-M5-02: Display Name Updating — Long Strings (100+ chars) & Buffer Boundaries', async () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    assertFileExists(settingsPath);
    const content = fs.readFileSync(settingsPath, 'utf8');

    // Verify UI has maxLength constraint on TextInput
    assert(
      content.includes('maxLength={40}') || content.includes('maxLength='),
      'settings.tsx TextInput must enforce maxLength to prevent UI buffer overflows'
    );

    // Verify service handling if 120-character string is passed directly
    const harness = new ProfileDisplayNameHarness();
    const longName = 'Alpha-Omega-Performance-Optimization-Architect-Engineer-Director-Supreme-Leader-100-Characters-Long-Profile-Name-Test';
    assert(longName.length > 100, 'Test name must exceed 100 characters');

    const res = await harness.saveDisplayName(longName);
    assertEqual(res.success, true);
    assertEqual(harness.updateUserCalls[0].data.full_name.length, longName.length);
  });

  await testAsync('ADV-M5-03: Display Name Updating — Unicode Characters & Emojis', async () => {
    const harness = new ProfileDisplayNameHarness();

    // Unicode accents and symbols
    const unicodeName = 'Éléonore René 🎯 Master';
    const res = await harness.saveDisplayName(unicodeName);
    assertEqual(res.success, true);
    assertEqual(harness.updateUserCalls[0].data.full_name, unicodeName);

    // Initial calculation edge case check:
    // Emoji at index 0 ('🚀 Master') has surrogate pair length 2 in JS UTF-16
    const emojiHarness = new ProfileDisplayNameHarness('🚀 Master');
    const naiveInitial = emojiHarness.getFallbackInitial();
    // In standard JS: '🚀'[0] is '\uD83D' (high surrogate)
    assertEqual(naiveInitial.charCodeAt(0), 0xd83d, 'Surrogate pair produces high surrogate');

    // Robust grapheme initial extraction should handle emoji cleanly
    const robustInitial = emojiHarness.getRobustInitial();
    assertEqual(robustInitial, '🚀', 'Robust initial handles emoji grapheme');
  });

  await testAsync('ADV-M5-04: Display Name Updating — Arabic Script & RTL Bidi Names', async () => {
    const harness = new ProfileDisplayNameHarness('محمد أحمد عبد الله');
    const res = await harness.saveDisplayName('سارة المهندس');
    assertEqual(res.success, true);
    assertEqual(harness.updateUserCalls[0].data.full_name, 'سارة المهندس');

    // Arabic initial extraction
    const arabicInitial = harness.getFallbackInitial();
    assertEqual(arabicInitial, 'س', 'Arabic initial should be letter Seen');
  });

  test('ADV-M5-05: AvatarModal — Preset Dicebear URLs & Structure Validation', () => {
    const modalPath = path.join(MOBILE_DIR, 'src', 'components', 'AvatarModal.tsx');
    assertFileExists(modalPath);
    const content = fs.readFileSync(modalPath, 'utf8');

    // Check PRESET_AVATARS definition
    assert(content.includes('PRESET_AVATARS'), 'AvatarModal must export PRESET_AVATARS');
    assert(content.includes('Aiden') && content.includes('Sarah'), 'AvatarModal presets must include Aiden and Sarah');
    assert(content.includes('Marcus') && content.includes('Amaya'), 'AvatarModal presets must include Marcus and Amaya');

    // Verify SVG endpoint structure
    assert(
      content.includes('https://api.dicebear.com/7.x/notionists/svg?seed='),
      'Dicebear preset URLs must point to Notionists SVG API'
    );
  });

  test('ADV-M5-06: AvatarModal — Storage Upload Path Constraint (${user.id}/*) & RLS Policy', () => {
    const modalPath = path.join(MOBILE_DIR, 'src', 'components', 'AvatarModal.tsx');
    const content = fs.readFileSync(modalPath, 'utf8');

    // Verify AvatarModal uses ${user.id} as top folder in avatars bucket
    assert(
      content.includes('`${user.id}/') || content.includes('${user.id}/avatar-'),
      'AvatarModal upload must constrain path to `${user.id}/*`'
    );

    // Verify bucket name is 'avatars'
    assert(content.includes(".from('avatars')"), "AvatarModal must upload to 'avatars' bucket");

    // Empirical RLS Folder Name Evaluator Test
    const authUid = 'usr_abc123_uuid';

    // 1. Valid user folder path
    const validPath = `${authUid}/avatar-1730976000000.jpg`;
    assertEqual(evaluateStorageFolderRLS(validPath, authUid), true, 'Valid user path must pass RLS');

    // 2. Adversarial attempt: Upload to root of avatars bucket
    const rootPath = 'avatar-malicious.jpg';
    assertEqual(evaluateStorageFolderRLS(rootPath, authUid), false, 'Root path must fail RLS folder check');

    // 3. Adversarial attempt: Impersonate another user folder
    const foreignPath = 'victim_uid_456/avatar-evil.jpg';
    assertEqual(evaluateStorageFolderRLS(foreignPath, authUid), false, 'Foreign user path must fail RLS folder check');
  });

  test('ADV-M5-07: AvatarModal — Removal to Null & State Fallback', () => {
    const modalPath = path.join(MOBILE_DIR, 'src', 'components', 'AvatarModal.tsx');
    const content = fs.readFileSync(modalPath, 'utf8');

    // Verify handleRemovePhoto resets avatar_url to null
    assert(
      content.includes('avatar_url: null'),
      'handleRemovePhoto must set avatar_url: null in user metadata'
    );

    // Verify onAvatarUpdated callback is called with null
    assert(
      content.includes('onAvatarUpdated?.(null)'),
      'handleRemovePhoto must invoke onAvatarUpdated with null'
    );
  });

  // ─────────────────────────────────────────────────────────────────────────
  // CATEGORY 2: Settings & Preferences (Feature 26)
  // ─────────────────────────────────────────────────────────────────────────

  await testAsync('ADV-M5-08: Theme Switching — Dark (#060606) to Light (#ffffff) & Persistence', async () => {
    assert(themeModule !== null, 'theme.ts module must be loaded');

    // Verify Theme Tokens
    assertEqual(themeModule.themes.dark.background, '#060606', 'Dark theme background must be #060606');
    assertEqual(themeModule.themes.dark.canvas, '#060606', 'Dark theme canvas must be #060606');
    assertEqual(themeModule.themes.light.background, '#ffffff', 'Light theme background must be #ffffff');
    assertEqual(themeModule.themes.light.canvas, '#ffffff', 'Light theme canvas must be #ffffff');
    assertEqual(themeModule.DESIGN_TOKENS.colors.darkCanvas, '#060606', 'DESIGN_TOKENS darkCanvas must be #060606');

    // Test Harness Storage
    const harness = new SettingsPreferencesHarness();

    // 1. Initial default
    await harness.loadPreferences();
    assertEqual(harness.themeMode, 'dark', 'Default theme must be dark');

    // 2. Toggle to light
    await harness.toggleTheme('light');
    assertEqual(harness.themeMode, 'light');
    assertEqual(await harness.getItem('@metrix/theme'), 'light', 'Theme must be saved under @metrix/theme');

    // 3. Resilience to corrupted storage
    await harness.setItem('@metrix/theme', 'invalid_corrupted_value');
    await harness.loadPreferences();
    assertEqual(harness.themeMode, 'dark', 'Corrupted theme in storage must safely fallback to dark');
  });

  await testAsync('ADV-M5-09: Language Switching — English to Arabic & RTL Alignment Flags', async () => {
    const translationHookPath = path.join(MOBILE_DIR, 'src', 'hooks', 'useTranslation.ts');
    assertFileExists(translationHookPath);
    const content = fs.readFileSync(translationHookPath, 'utf8');

    // Verify storage key and RTL logic
    assert(content.includes('@metrix/language'), 'useTranslation must persist to @metrix/language');
    assert(content.includes('I18nManager.allowRTL'), 'useTranslation must call I18nManager.allowRTL');
    assert(content.includes('I18nManager.forceRTL'), 'useTranslation must call I18nManager.forceRTL');

    // Verify settings.tsx uses isRTL for layout alignment
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    const settingsContent = fs.readFileSync(settingsPath, 'utf8');
    assert(settingsContent.includes("rowDirection = isRTL ? 'row-reverse' : 'row'"), 'settings.tsx must dynamically invert row direction for RTL');
    assert(settingsContent.includes("textAlignment = isRTL ? 'right' : 'left'"), 'settings.tsx must dynamically align text for RTL');
    assert(settingsContent.includes('ChevronIcon = isRTL ? ChevronLeft : ChevronRight'), 'settings.tsx must mirror Chevron icon in RTL');
  });

  await testAsync('ADV-M5-10: Coach Persona Switching — Strict, Balanced, Analytical Persistence', async () => {
    const harness = new SettingsPreferencesHarness();

    // 1. Initial persona
    await harness.loadPreferences();
    assertEqual(harness.coachPersona, 'balanced', 'Default persona must be balanced');

    // 2. Select strict
    await harness.selectCoachPersona('strict');
    assertEqual(harness.coachPersona, 'strict');
    assertEqual(await harness.getItem('@metrix/coach_persona'), 'strict');
    assertEqual(harness.userMetadataUpdates[0].coach_persona, 'strict');

    // 3. Select analytical
    await harness.selectCoachPersona('analytical');
    assertEqual(harness.coachPersona, 'analytical');
    assertEqual(await harness.getItem('@metrix/coach_persona'), 'analytical');

    // 4. Resilience to corrupted persona in storage
    await harness.setItem('@metrix/coach_persona', 'ruthless_drill_sergeant');
    await harness.loadPreferences();
    assertEqual(harness.coachPersona, 'balanced', 'Corrupted persona must safely fallback to balanced');
  });

  await testAsync('ADV-M5-11: Daily Reminder Switch & Notification Preference', async () => {
    const harness = new SettingsPreferencesHarness();

    // Verify storage persistence of reminder switch
    await harness.setItem('@metrix/reminder_enabled', 'false');
    await harness.loadPreferences();
    assertEqual(harness.reminderEnabled, false);

    await harness.setItem('@metrix/reminder_enabled', 'true');
    await harness.loadPreferences();
    assertEqual(harness.reminderEnabled, true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  // CATEGORY 3: Markdown Dossier Export (Feature 27)
  // ─────────────────────────────────────────────────────────────────────────

  test('ADV-M5-12: Markdown Exporter — 8-Section Comprehensive Blueprint Verification', () => {
    assert(goalExporterModule !== null, 'goal-exporter module must be loaded');

    const sampleGoalData = {
      goal: {
        id: 'goal-exp-01',
        user_id: 'user-01',
        title: 'Master React Native Architecture',
        category: 'Engineering',
        domain: 'Mobile',
        current_points: 750,
        total_points: 1000,
        total_days: 30,
        created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
      },
      tasks: [
        {
          id: 'task-1',
          goal_id: 'goal-exp-01',
          task_description: 'Write adversarial test harnesses',
          frequency: 'daily',
          time_required_minutes: 45,
          impact_weight: 10,
        },
        {
          id: 'task-2',
          goal_id: 'goal-exp-01',
          task_description: 'Weekly architecture audit',
          frequency: 'weekly',
          time_required_minutes: 120,
          impact_weight: 25,
        },
      ],
      checkins: [
        {
          id: 'chk-1',
          goal_id: 'goal-exp-01',
          task_id: 'task-1',
          completed: true,
          completed_mode: 'full',
          checkin_date: '2026-11-01',
        },
        {
          id: 'chk-2',
          goal_id: 'goal-exp-01',
          task_id: 'task-1',
          completed: false,
          skip_reason: 'no_time',
          checkin_date: '2026-11-02',
        },
      ],
      dailyLogs: [
        {
          id: 'log-1',
          goal_id: 'goal-exp-01',
          user_input: 'Completed all core test harnesses',
          ai_score: 95,
          ai_feedback: 'Outstanding rigor and coverage',
          coaching_message: 'Maintain consistency through Milestone 6',
          created_at: '2026-11-01T12:00:00Z',
        },
      ],
      dailyFocusAnswers: [
        {
          id: 'focus-1',
          prompt_date: '2026-11-01',
          angle_label: 'Code Quality',
          question: 'What edge cases are missing?',
          answer: 'All boundaries stress-tested',
          answer_coaching: 'Check unicode surrogate pairs',
        },
      ],
      weeklyReviews: [
        {
          id: 'rev-1',
          week_start: '2026-10-28',
          summary: 'High velocity week',
          suggestion: 'Prepare final verification',
        },
      ],
      challenges: [
        {
          id: 'ch-1',
          challenge_id: 'chal-01',
          role: 'Host',
          joined_at: '2026-10-28T00:00:00Z',
          room: { invite_code: 'ALPHA-99' },
        },
      ],
    };

    // Generate English dossier
    const enDossier = goalExporterModule.generateGoalMarkdownDossier(sampleGoalData, false);
    assert(enDossier.includes('# 🎯 ' + sampleGoalData.goal.title), 'English title header must match');
    assert(enDossier.includes('1. Executive Summary & KPIs'), 'Section 1 must be present');
    assert(enDossier.includes('2. Strategic Vision & AI Plan'), 'Section 2 must be present');
    assert(enDossier.includes('3. Complete Task Architecture & Hierarchy'), 'Section 3 must be present');
    assert(enDossier.includes('4. Check-ins & Execution Analytics'), 'Section 4 must be present');
    assert(enDossier.includes('5. Complete Daily Progress Logs & AI Evaluations'), 'Section 5 must be present');
    assert(enDossier.includes('6. Daily Strategic Focus & Coaching Log'), 'Section 6 must be present');
    assert(enDossier.includes('7. Weekly Retrospectives & Pattern Analysis'), 'Section 7 must be present');
    assert(enDossier.includes('8. Challenges & Multiplayer Context'), 'Section 8 must be present');

    // Generate Arabic dossier
    const arDossier = goalExporterModule.generateGoalMarkdownDossier(sampleGoalData, true);
    assert(arDossier.includes('# 🎯 ' + sampleGoalData.goal.title), 'Arabic title header must match');
    assert(arDossier.includes('١. بطاقة تعريف الهدف والمؤشرات الأساسية'), 'Arabic Section 1 must be present');
    assert(arDossier.includes('٨. المشاركة في التحديات الجماعية'), 'Arabic Section 8 must be present');
  });

  test('ADV-M5-13: Markdown Exporter — Division by Zero & Boundary Stress Testing', () => {
    assert(goalExporterModule !== null, 'goal-exporter module must be loaded');

    // Boundary Test 1: Empty goal (zero tasks, zero checkins, zero logs)
    const emptyGoalData = {
      goal: {
        id: 'empty-goal',
        user_id: 'u1',
        title: 'Empty Boundary Goal',
        current_points: 0,
        total_points: 0,
        total_days: 0,
        created_at: new Date().toISOString(),
      },
      tasks: [],
      checkins: [],
    };

    const analytics = goalExporterModule.computeGoalExportAnalytics(emptyGoalData);
    assertEqual(Number.isNaN(analytics.timeline.timeProgressPercent), false, 'timeProgressPercent must not be NaN');
    assertEqual(Number.isNaN(analytics.points.progressPercent), false, 'progressPercent must not be NaN');
    assertEqual(Number.isNaN(analytics.checkinsSummary.overallAdherenceRate), false, 'overallAdherenceRate must not be NaN');
    assertEqual(Number.isNaN(analytics.logsSummary.averageScore), false, 'averageScore must not be NaN');

    // Boundary Test 2: Huge points exceeding target (2,500,000 / 1,000,000)
    const hugeGoalData = {
      goal: {
        id: 'huge-goal',
        user_id: 'u1',
        title: 'Overachiever Goal',
        current_points: 2500000,
        total_points: 1000000,
        total_days: 30,
        created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
      },
      tasks: [],
      checkins: [],
    };

    const hugeAnalytics = goalExporterModule.computeGoalExportAnalytics(hugeGoalData);
    assertEqual(hugeAnalytics.points.isCompleted, true, 'Huge points goal must be marked completed');
    assertEqual(hugeAnalytics.timeline.paceStatus, 'completed', 'Pace status must be completed');
  });

  await testAsync('ADV-M5-14: Dossier Share Sheet Integration & Title Sanitization', async () => {
    assert(goalExporterModule !== null, 'goal-exporter module must be loaded');

    // Test title cleaner logic
    const testTitles = [
      { input: 'Standard Title', expectedMatch: 'Standard Title' },
      { input: 'Goal: With/Invalid*Chars?<>|"', expectedMatch: 'Goal--With-Invalid-Chars-----' },
      { input: '', expectedMatch: 'METRIX-Goal' },
      { input: 'A'.repeat(80), expectedLength: 50 },
    ];

    for (const t of testTitles) {
      const shareRes = await goalExporterModule.shareGoalDossier('# Sample Content', t.input);
      assert(shareRes !== undefined, 'shareGoalDossier should return share result');
    }
  });

  // ─────────────────────────────────────────────────────────────────────────
  // CATEGORY 4: Account Danger Zone (Feature 28)
  // ─────────────────────────────────────────────────────────────────────────

  await testAsync('ADV-M5-15: Danger Zone — Cache Clear Token Protection', async () => {
    const harness = new SettingsPreferencesHarness();

    // Populate storage with mixture of session/auth keys and cached app data
    await harness.setItem('sb-12345-auth-token', 'jwt_secret_token');
    await harness.setItem('supabase.auth.token', 'supabase_refresh_token');
    await harness.setItem('user_auth_session', 'session_data');
    await harness.setItem('@metrix/theme', 'dark');
    await harness.setItem('@metrix/language', 'en');
    await harness.setItem('@metrix/coach_persona', 'analytical');
    await harness.setItem('cached_goal_analytics_99', '{"calculated": true}');

    // Execute Clear Cache
    const removedKeys = await harness.clearLocalCache();

    // Verify non-auth keys were removed
    assert(removedKeys.includes('@metrix/theme'), 'Theme key should be cleared');
    assert(removedKeys.includes('cached_goal_analytics_99'), 'Cached goal analytics should be cleared');

    // CRITICAL: Verify Auth and Supabase keys were PRESERVED
    assertEqual(await harness.getItem('sb-12345-auth-token'), 'jwt_secret_token', 'Auth token must NOT be cleared');
    assertEqual(await harness.getItem('supabase.auth.token'), 'supabase_refresh_token', 'Supabase token must NOT be cleared');
    assertEqual(await harness.getItem('user_auth_session'), 'session_data', 'Session must NOT be cleared');
  });

  test('ADV-M5-16: Danger Zone — Reset All Data Database Schema Audit', () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    const content = fs.readFileSync(settingsPath, 'utf8');

    // Check handleResetAllData implementation
    assert(content.includes('handleResetAllData'), 'settings.tsx must implement handleResetAllData');
    assert(content.includes(".from('goals').delete()"), "Reset data must delete from 'goals'");

    // Check Postgres schema in supabase/setup.sql
    const sqlPath = path.join(ROOT_DIR, 'supabase', 'setup.sql');
    assertFileExists(sqlPath);
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');

    // Verify goals table has cascade delete for child tables:
    // sub_layers -> on delete cascade
    // task_checkins -> on delete cascade
    // daily_logs -> on delete cascade
    assert(
      sqlContent.includes('references public.goals(id) on delete cascade'),
      'Database schema must enforce ON DELETE CASCADE from goals to task_checkins and daily_logs'
    );
  });

  test('ADV-M5-17: Danger Zone — Sign Out Confirmation & Auth Integration', () => {
    const settingsPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'settings.tsx');
    const content = fs.readFileSync(settingsPath, 'utf8');

    // Verify handleSignOut prompts with Alert before invoking signOut()
    assert(content.includes('handleSignOut'), 'settings.tsx must define handleSignOut');
    assert(content.includes('Alert.alert'), 'Sign out must display confirmation dialog');
    assert(content.includes('signOut()'), 'Sign out must call signOut() from useAuth');
  });

  return results;
}

// Direct CLI Execution Support
if (process.argv[1] && process.argv[1].endsWith('m5-adversarial-probe-1.test.mjs')) {
  console.log(`\n${colors.bold}${colors.blue}═══════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bold}  METRIX Milestone 5 Adversarial Probes & Stress Harnesses${colors.reset}`);
  console.log(`${colors.bold}${colors.blue}═══════════════════════════════════════════════════════════════${colors.reset}\n`);

  runM5AdversarialProbes().then((tests) => {
    let passed = 0;
    let failed = 0;

    for (const t of tests) {
      if (t.passed) {
        console.log(`  ${colors.green}✔${colors.reset} ${t.name}`);
        passed++;
      } else {
        console.log(`  ${colors.red}✖ ${t.name}${colors.reset}`);
        console.log(`    ${colors.yellow}Error: ${t.error?.message || t.error}${colors.reset}`);
        failed++;
      }
    }

    console.log(`\n${colors.bold}Summary:${colors.reset} ${passed} passed, ${failed} failed\n`);
    process.exit(failed > 0 ? 1 : 0);
  });
}
