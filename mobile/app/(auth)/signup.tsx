// mobile/app/(auth)/signup.tsx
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
} from 'react-native';
import { useRouter } from 'expo-router';
import { Globe, AlertCircle, ArrowLeft } from 'lucide-react-native';
import { useAuth } from '../../src/hooks/useAuth';
import { useTranslation } from '../../src/hooks/useTranslation';
import { DESIGN_TOKENS } from '../../src/lib/theme';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';

export default function SignupScreen() {
  const router = useRouter();
  const { signUp, loading: authLoading } = useAuth();
  const { t, language, toggleLanguage, isRTL } = useTranslation();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSignup = async () => {
    if (!email.trim() || !password || !confirmPassword) {
      setError(t('fillRequiredFields', 'Please fill in all required fields'));
      return;
    }

    if (password.length < 6) {
      setError(t('passwordTooShort', 'Password must be at least 6 characters'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('passwordsDoNotMatch', 'Passwords do not match'));
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const { data, error: signUpError } = await signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: fullName.trim() || undefined,
            full_name: fullName.trim() || undefined,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
      } else if (data.session) {
        router.replace('/');
      } else {
        setSuccessMessage(
          t('confirmationEmailSent', 'Check your email for the confirmation link to activate your account')
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg || t('unexpectedError', 'An unexpected error occurred'));
    } finally {
      setSubmitting(false);
    }
  };

  const isLoading = submitting || authLoading;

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
          {/* Top Bar with Back & Language Buttons */}
          <View style={[styles.topBar, isRTL && styles.topBarRTL]}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.back()}
              style={styles.iconButton}
              accessibilityLabel="Back"
            >
              <ArrowLeft size={18} color={DESIGN_TOKENS.colors.primaryText} />
            </TouchableOpacity>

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

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>
              {t('createAccount', 'Create Account')}
            </Text>
            <Text style={styles.subtitle}>
              {t('signupSubtitle', 'Join METRIX to master your daily execution with strict accountability')}
            </Text>
          </View>

          {/* Success Banner */}
          {successMessage ? (
            <View style={styles.successBanner}>
              <Text style={styles.successBannerText}>{successMessage}</Text>
            </View>
          ) : null}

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
              label={t('displayName', 'Full Name')}
              placeholder="Alex Hunter"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
            />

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
              helperText={t('passwordRequirements', 'Minimum 6 characters')}
            />

            <Input
              label={t('confirmPassword', 'Confirm Password')}
              placeholder="••••••••"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              isPassword
              autoCapitalize="none"
            />

            {/* Submit Button */}
            <Button
              title={t('signUp', 'Create Account')}
              onPress={handleSignup}
              loading={submitting}
              disabled={isLoading}
              style={styles.submitButton}
            />
          </View>

          {/* Footer - Switch to Login */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              {t('alreadyHaveAccount', 'Already have an account?')}{' '}
            </Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push('/(auth)/login')}
            >
              <Text style={styles.loginLink}>
                {t('signIn', 'Sign In')}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  topBarRTL: {
    flexDirection: 'row-reverse',
  },
  iconButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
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
    marginBottom: 28,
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
    maxWidth: 290,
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
  successBanner: {
    backgroundColor: 'rgba(0, 223, 129, 0.1)',
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.successAccent,
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
  },
  successBannerText: {
    color: DESIGN_TOKENS.colors.successAccent,
    fontSize: 13,
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  submitButton: {
    marginTop: 8,
    marginBottom: 16,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  footerText: {
    color: DESIGN_TOKENS.colors.mutedText,
    fontSize: 14,
  },
  loginLink: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontSize: 14,
    fontWeight: '700',
  },
});
