// mobile/app/create-goal/manual.tsx
import React from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { DESIGN_TOKENS } from '../../src/lib/theme';
import { ManualGoalCreator } from '../../src/components/ManualGoalCreator';

export default function ManualGoalRoute() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <ManualGoalCreator
        onCancel={() => router.back()}
        onSuccess={(goalId) => {
          router.replace({
            pathname: '/goal/[id]',
            params: { id: goalId },
          });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
  },
});
