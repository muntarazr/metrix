// mobile/app/(auth)/reset-password.tsx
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
import { ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react-native';
import { useAuth } from '../../src/hooks/useAuth';
import { useTranslation } from '../../src/hooks/useTranslation';
import { DESIGN_TOKENS } from '../../src/lib/theme';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { resetPasswordForEmail, loading: authLoading } = useAuth();
  const { t, isRTL } = useTranslation();

  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleResetPassword = async () => {
    if (!email.trim()) {
      setError(t('fillRequiredFields', 'Please enter your email address'));
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const { error: resetError } = await resetPasswordForEmail(email.trim());
      if (resetError) {
        setError(resetError.message);
      } else {
        setSuccess(true);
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
          {/* Top Bar with Back Button */}
          <View style={[styles.topBar, isRTL && styles.topBarRTL]}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.back()}
              style={styles.iconButton}
              accessibilityLabel="Back"
            >
              <ArrowLeft size={18} color={DESIGN_TOKENS.colors.primaryText} />
            </TouchableOpacity>
          </View>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>
              {t('resetPassword', 'Reset Password')}
            </Text>
            <Text style={styles.subtitle}>
              {t('resetPasswordSubtitle', 'Enter your account email to receive a password reset recovery link')}
            </Text>
          </View>

          {/* Success Banner */}
          {success ? (
            <View style={styles.successBanner}>
              <CheckCircle size={20} color={DESIGN_TOKENS.colors.successAccent} />
              <View style={styles.successTextContainer}>
                <Text style={styles.successTitle}>
                  {t('resetLinkSentTitle', 'Reset link sent!')}
                </Text>
                <Text style={styles.successMessage}>
                  {t('resetLinkSentDesc', 'If an account exists for this email, you will receive password reset instructions shortly.')}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Error Banner */}
          {error ? (
            <View style={styles.errorBanner}>
              <AlertCircle size={18} color={DESIGN_TOKENS.colors.dangerAccent} />
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          ) : null}

          {/* Form */}
          {!success ? (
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

              <Button
                title={t('sendResetLink', 'Send Reset Link')}
                onPress={handleResetPassword}
                loading={submitting}
                disabled={isLoading}
                style={styles.submitButton}
              />
            </View>
          ) : (
            <Button
              title={t('backToSignIn', 'Back to Sign In')}
              onPress={() => router.replace('/(auth)/login')}
              style={styles.submitButton}
            />
          )}

          {/* Footer - Back to Login */}
          <View style={styles.footer}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.replace('/(auth)/login')}
            >
              <Text style={styles.backLink}>
                ← {t('backToSignIn', 'Back to Sign In')}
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
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: DESIGN_TOKENS.colors.mutedText,
    textAlign: 'center',
    maxWidth: 290,
    lineHeight: 20,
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
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 223, 129, 0.1)',
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.successAccent,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    gap: 12,
    alignItems: 'flex-start',
  },
  successTextContainer: {
    flex: 1,
  },
  successTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.successAccent,
    marginBottom: 4,
  },
  successMessage: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.primaryText,
    lineHeight: 18,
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
    marginTop: 20,
  },
  backLink: {
    color: DESIGN_TOKENS.colors.mutedText,
    fontSize: 14,
    fontWeight: '500',
  },
});
