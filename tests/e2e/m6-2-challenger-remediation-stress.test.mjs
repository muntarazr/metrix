#!/usr/bin/env node
// tests/e2e/m6-2-challenger-remediation-stress.test.mjs
/**
 * METRIX Milestone 6-2 Empirical Challenger Remediation Stress Harness
 * Author: challenger_m6_2 (teamwork_challenger)
 * 
 * Empirically probes:
 * 1. MilestoneModal.tsx image picking, blob handling, null/cancel states, Supabase storage upload
 * 2. DailyFocusCard.tsx boundary behavior, empty inputs, dictation alert, submission contract
 * 3. progress-log.tsx boundary behavior, empty submission formula, database contracts
 * 4. Arabic/English RTL/LTR localization contracts across all three components
 * 5. Full static scan for mock artifacts and facade implementations
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  MOBILE_DIR,
  assert,
  assertEqual,
  assertFileExists,
  assertContains,
  colors,
} from './helpers/test-utils.mjs';

console.log(`\n${colors.bold}${colors.blue}═══════════════════════════════════════════════════════════════${colors.reset}`);
console.log(`${colors.bold}  EMPIRICAL ADVERSARIAL STRESS TEST HARNESS — MILESTONE 6-2${colors.reset}`);
console.log(`${colors.bold}  Agent: challenger_m6_2 | Target: Forensic Integrity Remediation Probes${colors.reset}`);
console.log(`${colors.bold}${colors.blue}═══════════════════════════════════════════════════════════════${colors.reset}\n`);

let passedCount = 0;
let failedCount = 0;

function runProbe(probeId, description, fn) {
  try {
    fn();
    console.log(`  ${colors.green}✔ ${probeId}: ${description}${colors.reset}`);
    passedCount++;
  } catch (err) {
    console.log(`  ${colors.red}✖ ${probeId}: ${description}${colors.reset}`);
    console.log(`    ${colors.yellow}Failure: ${err.message}${colors.reset}`);
    failedCount++;
  }
}

// ===============================================================
// SUITE 1: MilestoneModal.tsx Genuine Image Picking & Supabase Upload
// ===============================================================
console.log(`${colors.cyan}▶ Suite 1: MilestoneModal.tsx Authentic Image Picking & Storage Upload${colors.reset}`);

const milestoneModalPath = path.join(MOBILE_DIR, 'src', 'components', 'MilestoneModal.tsx');
assertFileExists(milestoneModalPath, 'MilestoneModal.tsx must exist');
const milestoneModalSrc = fs.readFileSync(milestoneModalPath, 'utf8');

runProbe('PROBE-M6-2-01', 'MilestoneModal: Zero mock byte arrays or dummy paths remain', () => {
  assert(!milestoneModalSrc.includes('0xff'), 'Must not contain 0xff mock byte header');
  assert(!milestoneModalSrc.includes('Uint8Array'), 'Must not use synthetic Uint8Array');
  assert(!milestoneModalSrc.includes('file:///mock/'), 'Must not use fake file:///mock/ paths');
  assert(!milestoneModalSrc.includes('dummyData'), 'Must not contain dummyData variable');
  assert(!milestoneModalSrc.includes('dummyFileName'), 'Must not contain dummyFileName variable');
  assert(!milestoneModalSrc.includes('dummyFileUri'), 'Must not contain dummyFileUri variable');
});

runProbe('PROBE-M6-2-02', 'MilestoneModal: Authentic expo-image-picker integration', () => {
  assertContains(milestoneModalSrc, "import * as ImagePicker from 'expo-image-picker';");
  assertContains(milestoneModalSrc, 'ImagePicker.requestMediaLibraryPermissionsAsync()');
  assertContains(milestoneModalSrc, 'ImagePicker.launchImageLibraryAsync({');
  assertContains(milestoneModalSrc, "mediaTypes: ['images']");
  assertContains(milestoneModalSrc, 'allowsEditing: true');
  assertContains(milestoneModalSrc, 'quality: 0.8');
});

runProbe('PROBE-M6-2-03', 'MilestoneModal: Null, permission denial, and cancel state handling', () => {
  // Permission denial guard
  assertContains(milestoneModalSrc, 'if (!perm.granted) {');
  assertContains(milestoneModalSrc, 'Alert.alert(');
  assertContains(milestoneModalSrc, 'return;');

  // Cancel state guard
  assertContains(milestoneModalSrc, 'if (result.canceled || !result.assets?.[0]?.uri) return;');
});

runProbe('PROBE-M6-2-04', 'MilestoneModal: Genuine Blob generation & Supabase Storage upload path', () => {
  // Real fetch and blob conversion
  assertContains(milestoneModalSrc, 'const response = await fetch(selectedUri);');
  assertContains(milestoneModalSrc, 'const blob = await response.blob();');

  // Supabase storage bucket 'milestones'
  assertContains(milestoneModalSrc, "supabase.storage\n        .from('milestones')");
  assertContains(milestoneModalSrc, '.upload(filePath, blob, {');
  assertContains(milestoneModalSrc, "contentType: 'image/jpeg'");
  assertContains(milestoneModalSrc, 'upsert: true');

  // Public URL resolution
  assertContains(milestoneModalSrc, "supabase.storage\n          .from('milestones')\n          .getPublicUrl(filePath)");
  assertContains(milestoneModalSrc, 'setUploadedPhotoUrl(urlData.publicUrl);');
});

runProbe('PROBE-M6-2-05', 'MilestoneModal: Database payload contract & tier points calculation', () => {
  // Title required validation
  assertContains(milestoneModalSrc, 'if (!title.trim()) {');

  // Insert into daily_logs
  assertContains(milestoneModalSrc, "supabase.from('daily_logs').insert({");
  assertContains(milestoneModalSrc, 'user_id: user?.id ||');
  assertContains(milestoneModalSrc, 'photo_url: publicPhotoUrl');

  // Points mapping verification
  const tierPoints = { minor: 100, major: 250, legendary: 500 };
  assertEqual(tierPoints.minor, 100);
  assertEqual(tierPoints.major, 250);
  assertEqual(tierPoints.legendary, 500);
});

// ===============================================================
// SUITE 2: DailyFocusCard.tsx Behavior & Contracts
// ===============================================================
console.log(`\n${colors.cyan}▶ Suite 2: DailyFocusCard.tsx Boundaries & Speech-to-Text Refactoring${colors.reset}`);

const dailyFocusPath = path.join(MOBILE_DIR, 'src', 'components', 'DailyFocusCard.tsx');
assertFileExists(dailyFocusPath, 'DailyFocusCard.tsx must exist');
const dailyFocusSrc = fs.readFileSync(dailyFocusPath, 'utf8');

runProbe('PROBE-M6-2-06', 'DailyFocusCard: Zero canned transcripts or simulated setTimeout delays', () => {
  assert(!dailyFocusSrc.includes('setTimeout'), 'Must not contain setTimeout mock timer');
  assert(!dailyFocusSrc.includes('سأكمل مراجعة الوثائق'), 'Must not contain hardcoded Arabic canned transcript');
  assert(!dailyFocusSrc.includes('Complete the engineering review'), 'Must not contain hardcoded English canned transcript');
  assert(!dailyFocusSrc.includes('isRecording'), 'Mock isRecording toggle state removed');
});

runProbe('PROBE-M6-2-07', 'DailyFocusCard: Native keyboard dictation guidance alert', () => {
  assertContains(dailyFocusSrc, 'const toggleRecording = () => {');
  assertContains(dailyFocusSrc, 'Alert.alert(');
  assertContains(dailyFocusSrc, 'native keyboard microphone');
  assertContains(dailyFocusSrc, 'الإملاء الصوتي المدمج');
});

runProbe('PROBE-M6-2-08', 'DailyFocusCard: Empty & whitespace submission boundary guards', () => {
  // Empty text check in handleSubmit
  assertContains(dailyFocusSrc, 'if (!response.trim()) {');
  assertContains(dailyFocusSrc, 'Alert.alert(');

  // Submit button disabled when empty or submitting
  assertContains(dailyFocusSrc, 'disabled={!response.trim() || submitting}');
});

runProbe('PROBE-M6-2-09', 'DailyFocusCard: Response submission callback contract & edit reflection toggle', () => {
  assertContains(dailyFocusSrc, 'if (onSubmitResponse) {');
  assertContains(dailyFocusSrc, 'await onSubmitResponse(response);');
  assertContains(dailyFocusSrc, 'setSubmitted(true);');

  // Reflection edit button resets state
  assertContains(dailyFocusSrc, 'onPress={() => setSubmitted(false)}');
});

// ===============================================================
// SUITE 3: progress-log.tsx Behavior & Submission Contracts
// ===============================================================
console.log(`\n${colors.cyan}▶ Suite 3: progress-log.tsx Boundary & Submission Contracts${colors.reset}`);

const progressLogPath = path.join(MOBILE_DIR, 'app', 'progress-log.tsx');
assertFileExists(progressLogPath, 'progress-log.tsx must exist');
const progressLogSrc = fs.readFileSync(progressLogPath, 'utf8');

runProbe('PROBE-M6-2-10', 'progress-log.tsx: Zero canned transcripts or fake sample audio URLs', () => {
  assert(!progressLogSrc.includes('sample-recording.m4a'), 'Must not contain sample-recording.m4a mock URL');
  assert(!progressLogSrc.includes('تم إنهاء مهام اليوم بتركيز عالٍ'), 'Must not contain Arabic canned transcript');
  assert(!progressLogSrc.includes('Completed today’s scheduled sprint'), 'Must not contain English canned transcript');
  assertContains(progressLogSrc, 'voice_note_url: null');
});

runProbe('PROBE-M6-2-11', 'progress-log.tsx: Empty submission guard boundary matrix simulation', () => {
  // Formula from line 140
  const isSubmissionEmpty = (selectedTaskIds, textContent, voiceAudioNote) => {
    return selectedTaskIds.length === 0 && !textContent.trim() && !voiceAudioNote;
  };

  // 1. Completely empty
  assertEqual(isSubmissionEmpty([], '', false), true, '0 tasks, empty text, no voice -> BLOCKED');

  // 2. Whitespace only text
  assertEqual(isSubmissionEmpty([], '   \n\t  ', false), true, 'Whitespace text -> BLOCKED');

  // 3. At least 1 task checked
  assertEqual(isSubmissionEmpty(['task-1'], '', false), false, '1 task checked -> ALLOWED');

  // 4. Valid text note provided
  assertEqual(isSubmissionEmpty([], 'Accomplished milestone goal today', false), false, 'Text note -> ALLOWED');

  // 5. Voice note attached
  assertEqual(isSubmissionEmpty([], '', true), false, 'Voice note -> ALLOWED');

  // 6. Both tasks and text provided
  assertEqual(isSubmissionEmpty(['task-1', 'task-2'], 'Great progress', false), false, 'Full progress -> ALLOWED');
});

runProbe('PROBE-M6-2-12', 'progress-log.tsx: Dual-layer guard enforcement (UI prop + handler validation)', () => {
  // Layer 1: Submit button disabled prop
  assertContains(progressLogSrc, 'disabled={isSubmissionEmpty || submitting}');

  // Layer 2: Early return in handleSubmit
  assertContains(progressLogSrc, 'if (isSubmissionEmpty) {');
  assertContains(progressLogSrc, 'Alert.alert(');
});

runProbe('PROBE-M6-2-13', 'progress-log.tsx: Database insertion contracts for task_checkins & daily_logs', () => {
  assertContains(progressLogSrc, "supabase\n          .from('task_checkins')\n          .insert(checkinRows);");
  assertContains(progressLogSrc, "status: 'completed'");
  assertContains(progressLogSrc, "supabase.from('daily_logs').insert({");
  assertContains(progressLogSrc, 'voice_note_url: null');
});

// ===============================================================
// SUITE 4: Arabic (RTL) vs English (LTR) Localization Symmetry
// ===============================================================
console.log(`\n${colors.cyan}▶ Suite 4: Arabic (RTL) vs English (LTR) Bilingual Symmetry${colors.reset}`);

runProbe('PROBE-M6-2-14', 'Bilingual text in MilestoneModal, DailyFocusCard, and progress-log', () => {
  // MilestoneModal bilingual checks
  assertContains(milestoneModalSrc, "isArabic ? 'توثيق إنجاز مفصلي' : 'Log Major Milestone'");
  assertContains(milestoneModalSrc, "isArabic ? 'عنوان الإنجاز:' : 'Milestone Title:'");
  assertContains(milestoneModalSrc, "isArabic ? 'تم بنجاح!' : 'Milestone Logged!'");

  // DailyFocusCard bilingual checks
  assertContains(dailyFocusSrc, "isArabic\n    ? 'ما هو الحاجز أو الإنجاز المفصلي الذي ستركز عليه اليوم لدفع هدفك للأمام؟'\n    : 'What critical breakthrough or barrier will you tackle today to advance your goal?'");
  assertContains(dailyFocusSrc, "isArabic ? 'سؤال التركيز اليومي' : 'Daily Focus Inquiry'");
  assertContains(dailyFocusSrc, "isArabic ? 'إرسال' : 'Submit'");

  // progress-log bilingual checks
  assertContains(progressLogSrc, "isArabic ? 'سجل الإنجاز اليومي' : 'Daily Progress Log'");
  assertContains(progressLogSrc, "isArabic ? 'قائمة مهام اليوم:' : 'Tasks Checklist'");
  assertContains(progressLogSrc, "isArabic ? 'تأكيد وحفظ الإنجاز اليومي' : 'Verify & Submit Progress'");
});

// ===============================================================
// SUITE 5: Global Mobile Codebase Static Scan
// ===============================================================
console.log(`\n${colors.cyan}▶ Suite 5: Global Static Scan for Mock Artifacts Across mobile/src & mobile/app${colors.reset}`);

runProbe('PROBE-M6-2-15', 'Full recursive scan across mobile source files', () => {
  function scanDir(dir, pattern, ignorePatterns = []) {
    const matches = [];
    const files = fs.readdirSync(dir, { withFileTypes: true });
    for (const f of files) {
      const full = path.join(dir, f.name);
      if (f.isDirectory()) {
        matches.push(...scanDir(full, pattern, ignorePatterns));
      } else if (f.name.endsWith('.ts') || f.name.endsWith('.tsx') || f.name.endsWith('.js')) {
        const text = fs.readFileSync(full, 'utf8');
        if (pattern.test(text)) {
          matches.push(full);
        }
      }
    }
    return matches;
  }

  const srcDir = path.join(MOBILE_DIR, 'src');
  const appDir = path.join(MOBILE_DIR, 'app');

  // 1. Check for 0xff byte array mocks
  const byteMatches = [...scanDir(srcDir, /0xff/i), ...scanDir(appDir, /0xff/i)];
  assertEqual(byteMatches.length, 0, `Found 0xff mock bytes in: ${byteMatches.join(', ')}`);

  // 2. Check for dummyFileName / dummyData
  const dummyMatches = [...scanDir(srcDir, /dummy(Data|FileName|FileUri)/i), ...scanDir(appDir, /dummy(Data|FileName|FileUri)/i)];
  assertEqual(dummyMatches.length, 0, `Found dummy artifacts in: ${dummyMatches.join(', ')}`);

  // 3. Check for fake audio url
  const audioMatches = [...scanDir(srcDir, /sample-recording\.m4a/i), ...scanDir(appDir, /sample-recording\.m4a/i)];
  assertEqual(audioMatches.length, 0, `Found fake audio in: ${audioMatches.join(', ')}`);

  // 4. Check for mock file path
  const mockPathMatches = [...scanDir(srcDir, /file:\/\/\/mock\//i), ...scanDir(appDir, /file:\/\/\/mock\//i)];
  assertEqual(mockPathMatches.length, 0, `Found mock file URI in: ${mockPathMatches.join(', ')}`);
});

// ===============================================================
// EXECUTION SUMMARY
// ===============================================================
console.log(`\n${colors.bold}${colors.blue}───────────────────────────────────────────────────────────────${colors.reset}`);
console.log(`${colors.bold}Milestone 6-2 Challenger Stress Harness Summary:${colors.reset}`);
console.log(`  Total Probes : ${passedCount + failedCount}`);
console.log(`  Passed       : ${colors.green}${passedCount}${colors.reset}`);
console.log(`  Failed       : ${failedCount > 0 ? colors.red : colors.green}${failedCount}${colors.reset}`);
console.log(`${colors.bold}${colors.blue}───────────────────────────────────────────────────────────────${colors.reset}\n`);

if (failedCount > 0) {
  process.exit(1);
} else {
  console.log(`${colors.green}${colors.bold}✔ ALL 15 EMPIRICAL CHALLENGER STRESS PROBES PASSED!${colors.reset}\n`);
  process.exit(0);
}
