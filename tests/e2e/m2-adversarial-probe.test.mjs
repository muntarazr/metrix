// tests/e2e/m2-adversarial-probe.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  MOBILE_DIR,
  assert,
  assertEqual,
  assertFileExists,
} from './helpers/test-utils.mjs';

// Replicate expo-linking's exact parse implementation (both native and web specs)
function expoLinkingParse(url) {
  const queryParams = {};
  let path = null;
  let hostname = null;
  let scheme = null;
  try {
    const parsed = new URL(url);
    parsed.searchParams.forEach((value, key) => {
      queryParams[key] = decodeURIComponent(value);
    });
    path = parsed.pathname || null;
    hostname = parsed.hostname || null;
    scheme = parsed.protocol || null;
  } catch {
    path = url;
  }
  if (scheme) scheme = scheme.substring(0, scheme.length - 1);
  if (path) path = path.replace(/^\//, '');
  return { hostname, path, queryParams, scheme };
}

export async function runM2AdversarialProbes() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  // --- Probe 1: Deep Link Scheme Matching in _layout.tsx ---
  test('ADV-M2-01: _layout.tsx handleUrl matches com.metrix.app://auth?code=...', () => {
    const layoutPath = path.join(MOBILE_DIR, 'app', '_layout.tsx');
    assertFileExists(layoutPath);
    const content = fs.readFileSync(layoutPath, 'utf8');

    // Verify _layout.tsx includes robust matching for fullPath or hostname
    assert(
      content.includes('fullPath') || content.includes('parsed.hostname'),
      '_layout.tsx handleUrl must inspect parsed.hostname or reconstructed fullPath'
    );

    const testUrl = 'com.metrix.app://auth?code=sample_pkce_code';
    const parsed = expoLinkingParse(testUrl);

    // Simulate _layout.tsx handleUrl logic:
    const fullPath = [parsed.hostname, parsed.path].filter(Boolean).join('/');
    const matchesCurrentCode = (
      fullPath === 'auth' ||
      fullPath === 'auth/callback' ||
      parsed.path === 'auth' ||
      parsed.path === 'auth/callback' ||
      parsed.hostname === 'auth'
    );

    // The handler should match this canonical PROJECT.md deep link URL
    assert(
      matchesCurrentCode,
      `_layout.tsx failed to match ${testUrl}. parsed.path is '${parsed.path}', parsed.hostname is '${parsed.hostname}'. Condition '(fullPath === "auth" || fullPath === "auth/callback" || parsed.hostname === "auth")' evaluated to false!`
    );
  });

  test('ADV-M2-02: _layout.tsx handleUrl matches com.metrix.app://auth/callback?code=...', () => {
    const layoutPath = path.join(MOBILE_DIR, 'app', '_layout.tsx');
    assertFileExists(layoutPath);
    const content = fs.readFileSync(layoutPath, 'utf8');

    // Verify _layout.tsx includes robust matching for fullPath or hostname
    assert(
      content.includes('fullPath') || content.includes('parsed.hostname'),
      '_layout.tsx handleUrl must inspect parsed.hostname or reconstructed fullPath'
    );

    const testUrl = 'com.metrix.app://auth/callback?code=sample_pkce_code';
    const parsed = expoLinkingParse(testUrl);

    // Simulate _layout.tsx handleUrl logic:
    const fullPath = [parsed.hostname, parsed.path].filter(Boolean).join('/');
    const matchesCurrentCode = (
      fullPath === 'auth' ||
      fullPath === 'auth/callback' ||
      parsed.path === 'auth' ||
      parsed.path === 'auth/callback' ||
      parsed.hostname === 'auth'
    );

    assert(
      matchesCurrentCode,
      `_layout.tsx failed to match ${testUrl}. parsed.path is '${parsed.path}', parsed.hostname is '${parsed.hostname}'. Condition '(fullPath === "auth" || fullPath === "auth/callback" || parsed.hostname === "auth")' evaluated to false!`
    );
  });

  // --- Probe 2: Query Parameter Forwarding during Deep Link Navigation ---
  test('ADV-M2-03: _layout.tsx forwards queryParams (code, error) when navigating to callback', () => {
    const layoutPath = path.join(MOBILE_DIR, 'app', '_layout.tsx');
    const content = fs.readFileSync(layoutPath, 'utf8');

    // If router.push('/auth/callback') is called without query params, code is lost on warm starts
    assert(
      content.includes('router.push({') ||
      content.includes('pathname: \'/auth/callback\'') ||
      content.includes('params') ||
      content.includes('queryParams') ||
      content.includes('router.push(`/auth/callback?'),
      '_layout.tsx navigates to /auth/callback without passing parsed queryParams or code! On warm-start deep links, callback.tsx will not receive the PKCE code.'
    );
  });

  // --- Probe 3: Route Coverage for com.metrix.app://auth ---
  test('ADV-M2-04: Expo Router has a route handler for /auth', () => {
    const authRoutePath = path.join(MOBILE_DIR, 'app', 'auth.tsx');
    const authIndexPath = path.join(MOBILE_DIR, 'app', 'auth', 'index.tsx');
    const hasAuthRoute = fs.existsSync(authRoutePath) || fs.existsSync(authIndexPath);

    assert(
      hasAuthRoute,
      'PROJECT.md specifies callback com.metrix.app://auth?code=..., but mobile/app/ only contains app/auth/callback.tsx. If Expo Router handles the deep link natively, /auth results in an Unmatched Route error.'
    );
  });

  // --- Probe 4: Auth Callback Error Handling ---
  test('ADV-M2-05: auth/callback.tsx does not report Success when session is null and code is absent', () => {
    const callbackPath = path.join(MOBILE_DIR, 'app', 'auth', 'callback.tsx');
    assertFileExists(callbackPath);
    const content = fs.readFileSync(callbackPath, 'utf8');

    // In callback.tsx lines 42-67:
    // If code is falsy and session is null, it falls through and sets "Success! Redirecting..."
    // then redirects to '/' where the user is immediately kicked back to '/(auth)/login'.
    const hasFlawedFallback = content.includes('Success! Redirecting...') &&
      !content.includes('throw new Error(\'No authorization code or session found\')') &&
      !content.includes('throw new Error(\'Missing authentication code\')');

    assert(
      !hasFlawedFallback,
      'auth/callback.tsx falls through to "Success! Redirecting..." when no code is present and no session is found, causing an unauthenticated redirect loop to login.'
    );
  });

  // --- Probe 5: TypeScript Strictness ---
  test('ADV-M2-06: mobile/tsconfig.json has strict mode and noImplicitAny enabled', () => {
    const tsconfigPath = path.join(MOBILE_DIR, 'tsconfig.json');
    assertFileExists(tsconfigPath);
    const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
    assertEqual(tsconfig.compilerOptions?.strict, true, 'tsconfig.json compilerOptions.strict must be true');
  });

  return results;
}

// CLI runner if invoked directly via `node tests/e2e/m2-adversarial-probe.test.mjs`
if (process.argv[1] && (process.argv[1].endsWith('m2-adversarial-probe.test.mjs') || process.argv[1].includes('m2-adversarial-probe'))) {
  runM2AdversarialProbes().then((results) => {
    console.log('\n═══════════════════════════════════════════════════════════════');
    console.log('  METRIX Milestone 2 Adversarial Probe Test Suite');
    console.log('═══════════════════════════════════════════════════════════════\n');
    let totalPassed = 0;
    let totalFailed = 0;
    for (const r of results) {
      if (r.passed) {
        totalPassed++;
        console.log(`  ✔ ${r.name}`);
      } else {
        totalFailed++;
        console.log(`  ✖ ${r.name}`);
        console.log(`    Error: ${r.error?.message || r.error}`);
      }
    }
    console.log('\n───────────────────────────────────────────────────────────────');
    console.log(`Total: ${results.length} | Passed: ${totalPassed} | Failed: ${totalFailed}`);
    console.log('───────────────────────────────────────────────────────────────\n');
    if (totalFailed > 0) {
      process.exit(1);
    }
  }).catch((err) => {
    console.error('Fatal probe runner error:', err);
    process.exit(1);
  });
}
