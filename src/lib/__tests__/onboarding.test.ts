import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ONBOARDING_RELEASE_DATE, ONBOARDING_STAGE_KEY, onboardingStorageKey, resolveOnboardingStage } from '../onboarding.ts';
import { CONTACTS, LAST_SEEN_RELEASE_METADATA_KEY, RELEASES, hasSeenRelease, seenReleaseStorageKey } from '../about-metrix.ts';

const newDate = ONBOARDING_RELEASE_DATE;
const oldDate = new Date(Date.parse(newDate) - 1).toISOString();

test('only accounts created on or after release start the tour', () => {
  assert.equal(resolveOnboardingStage(newDate, {}, null), 'tour');
  assert.equal(resolveOnboardingStage(oldDate, {}, null), 'done');
  assert.equal(resolveOnboardingStage(undefined, {}, null), 'done');
  assert.equal(resolveOnboardingStage('invalid', {}, null), 'done');
  assert.equal(resolveOnboardingStage(newDate, { onboarding_seen: true }, null), 'done');
});

test('resumes the most advanced stage across account and device', () => {
  assert.equal(resolveOnboardingStage(newDate, {}, 'founder'), 'founder');
  assert.equal(resolveOnboardingStage(newDate, { [ONBOARDING_STAGE_KEY]: 'done' }, 'founder'), 'done');
  assert.equal(resolveOnboardingStage(newDate, { [ONBOARDING_STAGE_KEY]: 'founder' }, 'done'), 'done');
  assert.equal(resolveOnboardingStage(newDate, { [ONBOARDING_STAGE_KEY]: 'bad' }, 'bad'), 'tour');
  assert.notEqual(onboardingStorageKey('one'), onboardingStorageKey('two'));
});

test('release and contact destinations are consistent', () => {
  assert.equal(RELEASES[0].version, '1.08');
  assert.ok(RELEASES[0].improvements.ar.length && RELEASES[0].improvements.en.length);
  assert.equal(RELEASES[1].version, '1.07');
  assert.equal(CONTACTS.github.href, 'https://github.com/muntarazr');
  assert.equal(CONTACTS.telegram.href, 'https://t.me/wbtio2');
  assert.equal(CONTACTS.whatsapp.href, 'https://wa.me/9647846295574');
});

test('hasSeenRelease tracks seen state per version across metadata and localStorage', () => {
  assert.equal(seenReleaseStorageKey('user-1'), 'metrix_seen_release:user-1');
  assert.equal(hasSeenRelease('1.08', undefined, null), false);
  assert.equal(hasSeenRelease('1.08', { [LAST_SEEN_RELEASE_METADATA_KEY]: '1.07' }, '1.07'), false);
  assert.equal(hasSeenRelease('1.08', { [LAST_SEEN_RELEASE_METADATA_KEY]: '1.08' }, null), true);
  assert.equal(hasSeenRelease('1.08', undefined, '1.08'), true);
});
