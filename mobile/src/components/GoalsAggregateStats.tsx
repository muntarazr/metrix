// mobile/src/components/GoalsAggregateStats.tsx
import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Target, Zap, CheckCircle2, Flame } from 'lucide-react-native';
import { DESIGN_TOKENS } from '../lib/theme';
import type { Goal } from '../types';

export interface GoalsAggregateStatsProps {
  goals: Goal[];
  todayExecutionRatio?: number;
}

export function GoalsAggregateStats({
  goals,
  todayExecutionRatio,
}: GoalsAggregateStatsProps) {
  const stats = useMemo(() => {
    const totalGoals = goals.length;
    const totalTargetPoints = goals.reduce((sum, g) => sum + (g.total_points || 0), 0);
    const totalEarnedPoints = goals.reduce((sum, g) => sum + (g.current_points || 0), 0);
    const overallProgress = totalTargetPoints > 0
      ? Math.round((totalEarnedPoints / totalTargetPoints) * 100)
      : 0;

    // Execution ratio: default to todayExecutionRatio if provided, else compute active ratio
    const activeStreaks = goals.filter((g) => (g.streak_count || 0) > 0).length;
    const executionRatio = typeof todayExecutionRatio === 'number'
      ? Math.round(todayExecutionRatio * 100)
      : totalGoals > 0
        ? Math.round((activeStreaks / totalGoals) * 100)
        : 0;

    // Category breakdown matrix
    const categoryCounts: Record<string, number> = {};
    goals.forEach((g) => {
      const cat = g.category ? g.category.toLowerCase() : 'other';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });

    return {
      totalGoals,
      totalTargetPoints,
      totalEarnedPoints,
      overallProgress,
      executionRatio,
      categoryCounts,
    };
  }, [goals, todayExecutionRatio]);

  return (
    <View style={styles.container}>
      <Text style={styles.sectionHeader}>Overview & Matrix</Text>

      {/* Grid of 4 top-level stat cards */}
      <View style={styles.grid}>
        {/* Total Goals */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(0, 151, 178, 0.15)' }]}>
              <Target size={18} color={DESIGN_TOKENS.colors.primaryAccent} />
            </View>
            <Text style={styles.cardLabel}>Total Goals</Text>
          </View>
          <Text style={styles.cardValue}>{stats.totalGoals}</Text>
          <Text style={styles.cardSub}>Active journeys</Text>
        </View>

        {/* Target Points */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(234, 179, 8, 0.15)' }]}>
              <Zap size={18} color="#eab308" />
            </View>
            <Text style={styles.cardLabel}>Target Points</Text>
          </View>
          <Text style={styles.cardValue}>
            {stats.totalEarnedPoints}/{stats.totalTargetPoints}
          </Text>
          <Text style={styles.cardSub}>{stats.overallProgress}% overall completion</Text>
        </View>

        {/* Today Execution Ratio */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <CheckCircle2 size={18} color={DESIGN_TOKENS.colors.success} />
            </View>
            <Text style={styles.cardLabel}>Today Execution</Text>
          </View>
          <Text style={styles.cardValue}>{stats.executionRatio}%</Text>
          <Text style={styles.cardSub}>Consistency score</Text>
        </View>

        {/* Goal Matrix Categories */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]}>
              <Flame size={18} color="#ef4444" />
            </View>
            <Text style={styles.cardLabel}>Goal Matrix</Text>
          </View>
          <Text style={styles.cardValue}>
            {Object.keys(stats.categoryCounts).length} Domains
          </Text>
          <Text style={styles.cardSub} numberOfLines={1}>
            {Object.entries(stats.categoryCounts)
              .map(([k, v]) => `${k}: ${v}`)
              .join(' · ') || 'Balanced'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '48%',
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: DESIGN_TOKENS.colors.secondaryText,
    flex: 1,
  },
  cardValue: {
    fontSize: 18,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
    marginBottom: 4,
  },
  cardSub: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
});

export default GoalsAggregateStats;
