// mobile/src/components/GoalCard.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Flame, ChevronRight } from 'lucide-react-native';
import { DESIGN_TOKENS } from '../lib/theme';
import type { Goal } from '../types';

interface GoalCardProps {
  goal: Goal;
  onPress?: () => void;
}

export function GoalCard({ goal, onPress }: GoalCardProps) {
  const total = Math.max(goal.total_points || 1, 1);
  const current = Math.max(goal.current_points || 0, 0);
  const percent = Math.min(100, Math.round((current / total) * 100));

  // Circular progress ring geometry
  const size = 52;
  const strokeWidth = 5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * percent) / 100;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={`${goal.title}, ${percent}% complete`}
    >
      <View style={styles.headerRow}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{goal.category || 'Focus'}</Text>
        </View>

        {Boolean(goal.streak_count) && (
          <View style={styles.streakBadge}>
            <Flame size={14} color="#f59e0b" />
            <Text style={styles.streakText}>{goal.streak_count}d</Text>
          </View>
        )}
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {goal.title}
      </Text>

      <View style={styles.footerRow}>
        {/* SVG Progress Ring */}
        <View style={styles.ringContainer}>
          <Svg width={size} height={size}>
            {/* Background track circle */}
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={DESIGN_TOKENS.colors.borderDefault}
              strokeWidth={strokeWidth}
              fill="none"
            />
            {/* Active progress circle */}
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={DESIGN_TOKENS.colors.primaryAccent}
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              rotation="-90"
              origin={`${size / 2}, ${size / 2}`}
            />
          </Svg>
          <View style={styles.ringLabel}>
            <Text style={styles.percentText}>{percent}%</Text>
          </View>
        </View>

        {/* Points Progress */}
        <View style={styles.pointsColumn}>
          <Text style={styles.pointsLabel}>Progress</Text>
          <Text style={styles.pointsValue}>
            <Text style={styles.pointsCurrent}>{current}</Text>
            <Text style={styles.pointsTotal}> / {total} pts</Text>
          </Text>
        </View>

        <ChevronRight size={18} color={DESIGN_TOKENS.colors.mutedText} />
      </View>
    </TouchableOpacity>
  );
}

export default GoalCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: DESIGN_TOKENS.colors.cardSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    padding: 16,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  categoryBadge: {
    backgroundColor: 'rgba(0, 151, 178, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 151, 178, 0.25)',
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryAccent,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  streakText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#f59e0b',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
    lineHeight: 22,
    marginBottom: 14,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ringContainer: {
    position: 'relative',
    width: 52,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringLabel: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  percentText: {
    fontSize: 11,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  pointsColumn: {
    flex: 1,
    marginLeft: 14,
  },
  pointsLabel: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.mutedText,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  pointsValue: {
    fontSize: 14,
  },
  pointsCurrent: {
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
  pointsTotal: {
    color: DESIGN_TOKENS.colors.mutedText,
  },
});
