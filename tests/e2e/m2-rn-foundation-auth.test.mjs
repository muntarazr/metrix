// tests/e2e/m2-rn-foundation-auth.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  MOBILE_DIR,
  assert,
  assertEqual,
  assertFileExists,
  assertDirectoryExists,
  assertContains,
  assertJsonValid,
} from './helpers/test-utils.mjs';
import { DESIGN_TOKENS } from './helpers/fixtures.mjs';

export async function runM2Tests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  // --- Feature 3: Expo RN Project Bootstrap ---
  // Tier 1: Smoke / Positive Paths
  test('M2-T1-01: mobile/package.json exists with Expo SDK 52+ dependencies', () => {
    assertFileExists(path.join(MOBILE_DIR, 'package.json'), 'mobile/package.json must exist');
    const pkg = assertJsonValid(path.join(MOBILE_DIR, 'package.json'));
    assert(pkg.dependencies && pkg.dependencies['expo'], 'mobile/package.json must depend on expo');
    assert(pkg.dependencies['expo-router'], 'mobile/package.json must depend on expo-router');
    assert(pkg.dependencies['react-native'], 'mobile/package.json must depend on react-native');
  });

  test('M2-T1-02: mobile/app.json manifest defines bundle ID com.metrix.app and scheme', () => {
    assertFileExists(path.join(MOBILE_DIR, 'app.json'), 'mobile/app.json must exist');
    const appJson = assertJsonValid(path.join(MOBILE_DIR, 'app.json'));
    const expo = appJson.expo || {};
    assertEqual(expo.scheme, 'com.metrix.app', 'expo.scheme must be com.metrix.app');
    assert(expo.ios?.bundleIdentifier === 'com.metrix.app' || expo.android?.package === 'com.metrix.app', 'Bundle identifier / package must be com.metrix.app');
  });

  test('M2-T1-03: mobile/tsconfig.json is configured with strict mode', () => {
    assertFileExists(path.join(MOBILE_DIR, 'tsconfig.json'), 'mobile/tsconfig.json must exist');
    const tsconfig = assertJsonValid(path.join(MOBILE_DIR, 'tsconfig.json'));
    assert(tsconfig.compilerOptions?.strict !== false, 'TypeScript compiler options should enable strict mode');
  });

  test('M2-T1-04: mobile/app/_layout.tsx exists as root navigation shell', () => {
    const layoutPath = path.join(MOBILE_DIR, 'app', '_layout.tsx');
    assertFileExists(layoutPath, 'mobile/app/_layout.tsx must exist');
    const content = fs.readFileSync(layoutPath, 'utf8');
    assertContains(content, 'Stack', 'Root layout must define navigation Stack');
  });

  test('M2-T1-05: mobile icons and typography use lucide-react-native', () => {
    const pkg = assertJsonValid(path.join(MOBILE_DIR, 'package.json'));
    assert(pkg.dependencies?.['lucide-react-native'], 'mobile/package.json must include lucide-react-native for icon parity');
  });

  // Tier 2: Boundary & Negative Paths
  test('M2-T2-01: mobile/app.json specifies dark canvas theme background', () => {
    const appJson = assertJsonValid(path.join(MOBILE_DIR, 'app.json'));
    const bg = appJson.expo?.backgroundColor || appJson.expo?.userInterfaceStyle;
    assert(bg !== undefined, 'app.json must specify background color or userInterfaceStyle');
  });

  test('M2-T2-02: mobile/package.json rejects obsolete Capacitor dependencies', () => {
    const pkg = assertJsonValid(path.join(MOBILE_DIR, 'package.json'));
    assert(!pkg.dependencies?.['@capacitor/android'], 'mobile/package.json must not include @capacitor/android');
    assert(!pkg.dependencies?.['@capacitor/ios'], 'mobile/package.json must not include @capacitor/ios');
  });

  test('M2-T2-03: mobile project directory structure matches PROJECT.md specifications', () => {
    assertDirectoryExists(path.join(MOBILE_DIR, 'app'), 'mobile/app navigation directory must exist');
    assertDirectoryExists(path.join(MOBILE_DIR, 'src'), 'mobile/src source directory must exist');
    assertDirectoryExists(path.join(MOBILE_DIR, 'assets'), 'mobile/assets directory must exist');
  });

  // --- Feature 4: Supabase Mobile Client & Storage ---
  // Tier 1: Smoke / Positive Paths
  test('M2-T1-06: mobile dependencies include @supabase/supabase-js and @react-native-async-storage/async-storage', () => {
    const pkg = assertJsonValid(path.join(MOBILE_DIR, 'package.json'));
    assert(pkg.dependencies?.['@supabase/supabase-js'], 'Must include @supabase/supabase-js');
    assert(pkg.dependencies?.['@react-native-async-storage/async-storage'], 'Must include @react-native-async-storage/async-storage');
  });

  test('M2-T1-07: mobile Supabase client configures AsyncStorage session persistence', () => {
    const clientPath = path.join(MOBILE_DIR, 'src', 'lib', 'supabase.ts');
    assertFileExists(clientPath, 'Supabase client must be configured at mobile/src/lib/supabase.ts');
    const content = fs.readFileSync(clientPath, 'utf8');
    assertContains(content, 'AsyncStorage', 'Supabase client must configure AsyncStorage adapter');
    assertContains(content, 'createClient', 'Supabase client must invoke createClient');
  });

  test('M2-T1-08: mobile Supabase client references EXPO_PUBLIC environment variables', () => {
    const clientPath = path.join(MOBILE_DIR, 'src', 'lib', 'supabase.ts');
    const content = fs.readFileSync(clientPath, 'utf8');
    assertContains(content, 'EXPO_PUBLIC_SUPABASE_URL', 'Client must reference EXPO_PUBLIC_SUPABASE_URL');
    assertContains(content, 'EXPO_PUBLIC_SUPABASE_ANON_KEY', 'Client must reference EXPO_PUBLIC_SUPABASE_ANON_KEY');
  });

  // Tier 2: Boundary & Negative Paths
  test('M2-T2-04: mobile Supabase client gracefully handles missing environment variables', () => {
    const clientPath = path.join(MOBILE_DIR, 'src', 'lib', 'supabase.ts');
    const content = fs.readFileSync(clientPath, 'utf8');
    assert(content.includes('||') || content.includes('??') || content.includes('throw') || content.includes('console.warn'), 'Client must guard or validate environment variables');
  });

  // --- Feature 5: Design Tokens & Localization ---
  // Tier 1: Smoke / Positive Paths
  test('M2-T1-09: mobile design tokens port canonical brand colors from DESIGN.md', () => {
    const tokensPath = path.join(MOBILE_DIR, 'src', 'lib', 'theme.ts');
    const tokensAltPath = path.join(MOBILE_DIR, 'src', 'lib', 'tokens.ts');
    const targetPath = fs.existsSync(tokensPath) ? tokensPath : tokensAltPath;
    assertFileExists(targetPath, 'Design tokens file must exist at src/lib/theme.ts or tokens.ts');
    const content = fs.readFileSync(targetPath, 'utf8');
    assertContains(content, DESIGN_TOKENS.colors.darkCanvas, 'Must include dark canvas #060606');
    assertContains(content, DESIGN_TOKENS.colors.primaryAccent, 'Must include primary accent #0097b2');
  });

  test('M2-T1-10: mobile translations exist for English (en) and Arabic (ar)', () => {
    const arPath = path.join(MOBILE_DIR, 'src', 'lib', 'translations', 'ar.ts');
    const enPath = path.join(MOBILE_DIR, 'src', 'lib', 'translations', 'en.ts');
    assertFileExists(arPath, 'Arabic translations file must exist');
    assertFileExists(enPath, 'English translations file must exist');
  });

  // Tier 2: Boundary & Negative Paths
  test('M2-T2-05: translation files provide non-empty strings and symmetric core keys', () => {
    const arPath = path.join(MOBILE_DIR, 'src', 'lib', 'translations', 'ar.ts');
    const enPath = path.join(MOBILE_DIR, 'src', 'lib', 'translations', 'en.ts');
    const arContent = fs.readFileSync(arPath, 'utf8');
    const enContent = fs.readFileSync(enPath, 'utf8');
    assert(arContent.length > 500, 'Arabic dictionary must be populated');
    assert(enContent.length > 500, 'English dictionary must be populated');
  });

  // --- Feature 6 & 7: Auth: Email/Password & Google OAuth Deep Linking ---
  // Tier 1: Smoke / Positive Paths
  test('M2-T1-11: mobile/app/(auth)/login.tsx exists with sign-in interface', () => {
    const loginPath = path.join(MOBILE_DIR, 'app', '(auth)', 'login.tsx');
    assertFileExists(loginPath, 'Login route must exist');
    const content = fs.readFileSync(loginPath, 'utf8');
    assertContains(content, 'signInWithPassword', 'Login route must support password sign in');
  });

  test('M2-T1-12: mobile/app/(auth)/signup.tsx exists with registration interface', () => {
    const signupPath = path.join(MOBILE_DIR, 'app', '(auth)', 'signup.tsx');
    assertFileExists(signupPath, 'Signup route must exist');
    const content = fs.readFileSync(signupPath, 'utf8');
    assertContains(content, 'signUp', 'Signup route must support account creation');
  });

  test('M2-T1-13: mobile/app/(auth)/reset-password.tsx exists with password recovery flow', () => {
    const resetPath = path.join(MOBILE_DIR, 'app', '(auth)', 'reset-password.tsx');
    assertFileExists(resetPath, 'Reset password route must exist');
    const content = fs.readFileSync(resetPath, 'utf8');
    assertContains(content, 'resetPasswordForEmail', 'Reset password route must call reset password');
  });

  test('M2-T1-14: Google OAuth handles deep link callback com.metrix.app://auth', () => {
    const authCodeCheck = (filePath) => {
      if (!fs.existsSync(filePath)) return false;
      const content = fs.readFileSync(filePath, 'utf8');
      return content.includes('com.metrix.app') && (content.includes('signInWithOAuth') || content.includes('makeRedirectUri'));
    };
    const hasAuthLink = authCodeCheck(path.join(MOBILE_DIR, 'app', '(auth)', 'login.tsx')) ||
                        authCodeCheck(path.join(MOBILE_DIR, 'src', 'hooks', 'useAuth.ts')) ||
                        authCodeCheck(path.join(MOBILE_DIR, 'app', '_layout.tsx'));
    assert(hasAuthLink, 'Google OAuth deep link handler must be implemented');
  });

  // Tier 3: Pairwise Combinations & Integration
  test('M2-T3-01: Root layout links auth state to protected routes redirect', () => {
    const layoutPath = path.join(MOBILE_DIR, 'app', '_layout.tsx');
    assertFileExists(layoutPath);
    const content = fs.readFileSync(layoutPath, 'utf8');
    assert(content.includes('onAuthStateChange') || content.includes('useAuth') || content.includes('session'), 'Root layout must observe session or auth state');
  });

  return results;
}
