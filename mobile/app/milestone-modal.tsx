// mobile/app/milestone-modal.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MilestoneModal } from '../src/components/MilestoneModal';
import { DESIGN_TOKENS } from '../src/lib/theme';

export default function MilestoneModalScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screenContainer, { paddingTop: Math.max(insets.top, 20) }]}>
      <MilestoneModal
        onClose={() => router.back()}
        onSuccess={() => router.back()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    padding: 16,
    justifyContent: 'center',
  },
});
