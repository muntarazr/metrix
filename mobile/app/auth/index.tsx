// mobile/app/auth/index.tsx
import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { DESIGN_TOKENS } from '../../src/lib/theme';

export default function AuthIndex() {
  const router = useRouter();
  const params = useLocalSearchParams();

  useEffect(() => {
    // Forward com.metrix.app://auth to /auth/callback preserving all query params
    router.replace({
      pathname: '/auth/callback',
      params: params as Record<string, string>,
    });
  }, [router, params]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={DESIGN_TOKENS.colors.primaryAccent} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
