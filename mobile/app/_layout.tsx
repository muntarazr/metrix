// mobile/app/_layout.tsx
import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
} from '@expo-google-fonts/ibm-plex-sans-arabic';
import { AuthProvider, useAuth } from '../src/hooks/useAuth';
import { TranslationProvider } from '../src/hooks/useTranslation';
import { DESIGN_TOKENS } from '../src/lib/theme';
import { supabase } from '../src/lib/supabase';

function RootNavigation() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // Deep linking listener for com.metrix.app schemes
  useEffect(() => {
    const handleUrl = (url: string) => {
      const parsed = Linking.parse(url);
      const fullPath = [parsed.hostname, parsed.path].filter(Boolean).join('/');
      if (
        fullPath === 'auth' ||
        fullPath === 'auth/callback' ||
        parsed.path === 'auth' ||
        parsed.path === 'auth/callback' ||
        parsed.hostname === 'auth'
      ) {
        router.push({
          pathname: '/auth/callback',
          params: parsed.queryParams || {},
        });
      }
    };

    Linking.getInitialURL().then((initialUrl) => {
      if (initialUrl) {
        handleUrl(initialUrl);
      }
    });

    const subscription = Linking.addEventListener('url', (event) => {
      handleUrl(event.url);
    });

    return () => {
      subscription.remove();
    };
  }, [router]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
        },
        animation: 'fade',
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="auth/index" options={{ headerShown: false }} />
      <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="focus-mode" options={{ presentation: 'fullScreenModal', headerShown: false }} />
      <Stack.Screen name="progress-log" options={{ presentation: 'modal', headerShown: false }} />
      <Stack.Screen name="milestone-modal" options={{ presentation: 'modal', headerShown: false }} />
      <Stack.Screen name="goal/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="create-goal/index" options={{ headerShown: false }} />
      <Stack.Screen name="create-goal/manual" options={{ headerShown: false }} />
      <Stack.Screen name="duel/[id]" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
    IBMPlexSansArabic_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={DESIGN_TOKENS.colors.primaryAccent} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <TranslationProvider>
        <AuthProvider>
          <StatusBar style="light" />
          <RootNavigation />
        </AuthProvider>
      </TranslationProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
