// mobile/app/auth/callback.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { supabase } from '../../src/lib/supabase';
import { DESIGN_TOKENS } from '../../src/lib/theme';

export default function AuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string; error?: string; error_description?: string }>();
  const [statusMessage, setStatusMessage] = useState('Completing authentication...');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function handleAuth() {
      try {
        // First check query params passed by Expo Router
        let code = params.code;

        // If not found in params, parse from initial or current URL
        if (!code) {
          const initialUrl = await Linking.getInitialURL();
          if (initialUrl) {
            const parsed = Linking.parse(initialUrl);
            code = (parsed.queryParams?.code as string) || undefined;
          }
        }

        if (params.error || params.error_description) {
          throw new Error(params.error_description || params.error || 'Authentication error');
        }

        if (code) {
          setStatusMessage('Exchanging authorization code...');
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            throw exchangeError;
          }
        } else {
          // Check if session is already active
          let activeSession = false;
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            activeSession = true;
          } else {
            // Check hash fragment in case tokens were passed directly
            const currentUrl = await Linking.getInitialURL();
            if (currentUrl && currentUrl.includes('access_token')) {
              const hash = currentUrl.split('#')[1] || '';
              const hashParams = new URLSearchParams(hash);
              const accessToken = hashParams.get('access_token');
              const refreshToken = hashParams.get('refresh_token');
              if (accessToken && refreshToken) {
                const { data: sessionData, error: setSessionError } = await supabase.auth.setSession({
                  access_token: accessToken,
                  refresh_token: refreshToken,
                });
                if (setSessionError) throw setSessionError;
                if (sessionData?.session) {
                  activeSession = true;
                }
              }
            }
          }

          if (!activeSession) {
            console.warn('Auth callback: No authorization code or session found. Redirecting to login...');
            throw new Error('No authorization code or session found');
          }
        }

        if (mounted) {
          setStatusMessage('Success! Redirecting...');
          router.replace('/');
        }
      } catch (err: unknown) {
        if (mounted) {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn('Auth callback error:', msg);
          const displayMsg =
            msg === 'No authorization code or session found'
              ? 'No authorization code or session found. Redirecting to login...'
              : msg;
          setError(displayMsg);
          setTimeout(() => {
            router.replace('/(auth)/login');
          }, 2500);
        }
      }
    }

    handleAuth();

    return () => {
      mounted = false;
    };
  }, [params, router]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoBadge}>
          <Text style={styles.logoText}>M</Text>
        </View>

        {error ? (
          <>
            <Text style={styles.errorTitle}>Authentication Failed</Text>
            <Text style={styles.errorMessage}>{error}</Text>
            <Text style={styles.redirectingText}>Redirecting to login...</Text>
          </>
        ) : (
          <>
            <ActivityIndicator
              size="large"
              color={DESIGN_TOKENS.colors.primaryAccent}
              style={styles.spinner}
            />
            <Text style={styles.statusMessage}>{statusMessage}</Text>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  content: {
    alignItems: 'center',
    maxWidth: 320,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderWidth: 1.5,
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  logoText: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -1,
  },
  spinner: {
    marginBottom: 16,
  },
  statusMessage: {
    fontSize: 15,
    color: DESIGN_TOKENS.colors.primaryText,
    fontWeight: '500',
    textAlign: 'center',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.dangerAccent,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 14,
    color: DESIGN_TOKENS.colors.mutedText,
    textAlign: 'center',
    marginBottom: 16,
  },
  redirectingText: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.mutedText,
  },
});
