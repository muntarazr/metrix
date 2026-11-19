// mobile/app/(auth)/login.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { Globe, Lock, Mail, AlertCircle } from 'lucide-react-native';
import { useAuth, makeRedirectUri } from '../../src/hooks/useAuth';
import { useTranslation } from '../../src/hooks/useTranslation';
import { DESIGN_TOKENS } from '../../src/lib/theme';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';

export default function LoginScreen() {
  const router = useRouter();
  const { signInWithPassword, signInWithGoogle, loading: authLoading } = useAuth();
  const { t, language, toggleLanguage, isRTL } = useTranslation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);

  const handlePasswordLogin = async () => {
    if (!email.trim() || !password) {
      setError(t('fillRequiredFields', 'Please fill in all required fields'));
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const { error: signInError } = await signInWithPassword(email.trim(), password);
      if (signInError) {
        setError(signInError.message || t('invalidCredentials', 'Invalid email or password'));
      } else {
        router.replace('/');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg || t('unexpectedError', 'An unexpected error occurred'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setOauthLoading(true);

    try {
      // Use explicit scheme com.metrix.app for deep link return
      const redirectUri = makeRedirectUri({
        scheme: 'com.metrix.app',
        path: 'auth/callback',
      });

      const { error: googleError } = await signInWithGoogle();
      if (googleError) {
        setError(googleError.message || 'Google sign-in failed');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg || 'Google sign-in failed');
    } finally {
      setOauthLoading(false);
    }
  };

  const isLoading = submitting || authLoading || oauthLoading;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Bar with Language Switcher */}
          <View style={[styles.topBar, isRTL && styles.topBarRTL]}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={toggleLanguage}
              style={styles.languageButton}
              accessibilityLabel="Toggle Language"
            >
              <Globe size={16} color={DESIGN_TOKENS.colors.primaryAccent} />
              <Text style={styles.languageText}>
                {language === 'ar' ? 'English' : 'العربية'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Logo & Headline */}
          <View style={styles.header}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoText}>M</Text>
            </View>
            <Text style={styles.title}>METRIX</Text>
            <Text style={styles.subtitle}>
              {t('loginSubtitle', 'Strict point-based goal accountability engine')}
            </Text>
          </View>

          {/* Error Banner */}
          {error ? (
            <View style={styles.errorBanner}>
              <AlertCircle size={18} color={DESIGN_TOKENS.colors.dangerAccent} />
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          ) : null}

          {/* Form Fields */}
          <View style={styles.form}>
            <Input
              label={t('emailAddress', 'Email')}
              placeholder="name@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
            />

            <Input
              label={t('password', 'Password')}
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              isPassword
              autoCapitalize="none"
            />

            {/* Forgot Password Link */}
            <View style={[styles.forgotRow, isRTL && styles.forgotRowRTL]}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push('/(auth)/reset-password')}
              >
                <Text style={styles.forgotText}>
                  {t('forgotPassword', 'Forgot password?')}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Sign In Button */}
            <Button
              title={t('signIn', 'Sign In')}
              onPress={handlePasswordLogin}
              loading={submitting}
              disabled={isLoading}
              style={styles.submitButton}
            />

            {/* Divider */}
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>
                {t('orContinueWith', 'OR')}
              </Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Google OAuth Button */}
            <Button
              title="Continue with Google"
              variant="secondary"
              onPress={handleGoogleLogin}
              loading={oauthLoading}
              disabled={isLoading}
              style={styles.googleButton}
            />
          </View>

          {/* Footer - Switch to Signup */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              {t('dontHaveAccount', "Don't have an account?")}{' '}
            </Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push('/(auth)/signup')}
            >
              <Text style={styles.signupLink}>
                {t('signUp', 'Sign Up')}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 20,
  },
  topBarRTL: {
    justifyContent: 'flex-start',
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    gap: 6,
  },
  languageText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.primaryText,
    fontWeight: '500',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoBadge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderWidth: 1.5,
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoText: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -1,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: DESIGN_TOKENS.colors.mutedText,
    textAlign: 'center',
    maxWidth: 280,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 74, 110, 0.1)',
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.dangerAccent,
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
    gap: 10,
  },
  errorBannerText: {
    flex: 1,
    color: DESIGN_TOKENS.colors.dangerAccent,
    fontSize: 13,
    fontWeight: '500',
  },
  form: {
    width: '100%',
  },
  forgotRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 20,
    marginTop: -4,
  },
  forgotRowRTL: {
    justifyContent: 'flex-start',
  },
  forgotText: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontSize: 13,
    fontWeight: '500',
  },
  submitButton: {
    marginBottom: 16,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: DESIGN_TOKENS.colors.borderDefault,
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    color: DESIGN_TOKENS.colors.mutedText,
    fontWeight: '600',
  },
  googleButton: {
    marginBottom: 16,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  footerText: {
    color: DESIGN_TOKENS.colors.mutedText,
    fontSize: 14,
  },
  signupLink: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontSize: 14,
    fontWeight: '700',
  },
});
