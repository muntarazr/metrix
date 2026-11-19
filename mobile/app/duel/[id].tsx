// mobile/app/duel/[id].tsx
import React from 'react';
import { View, StyleSheet, SafeAreaView, TouchableOpacity, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { DESIGN_TOKENS } from '../../src/lib/theme';
import { DuelRoom } from '../../src/components/DuelRoom';

export default function DuelScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={DESIGN_TOKENS.colors.primaryText} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>1v1 Duel Arena</Text>
        <View style={{ width: 32 }} />
      </View>

      <View style={styles.content}>
        <DuelRoom
          goalId={id || 'duel-default'}
          goalTitle="Head-to-Head Duel"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  backBtn: {
    padding: 6,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  content: {
    padding: 16,
  },
});
