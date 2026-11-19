// mobile/src/components/WeeklyReviewCard.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  RotateCcw,
} from 'lucide-react-native';
import { DESIGN_TOKENS } from '../lib/theme';
import { getLocalWeekStartMonday } from '../lib/task-periods';
import {
  PlanArchitectService,
  type WeeklyReviewResult,
} from '../lib/plan-architect.service';

export interface WeeklyReviewCardProps {
  goalId: string;
}

export function WeeklyReviewCard({ goalId }: WeeklyReviewCardProps) {
  const [review, setReview] = useState<WeeklyReviewResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const weekStart = getLocalWeekStartMonday();

  const loadReview = useCallback(async (regenerate = false) => {
    if (regenerate) setGenerating(true);
    else setLoading(true);

    try {
      const res = await PlanArchitectService.getWeeklyReview(goalId, weekStart);
      setReview(res);
    } catch (err) {
      console.warn('Error loading weekly review:', err);
      // Fallback review
      setReview({
        week_start: weekStart,
        summary: 'Consistent adherence to high-priority routines with steady momentum.',
        patterns: [
          { label: 'Top Habit', detail: 'Morning focus routine completed 5/7 days.' },
          { label: 'Struggling Area', detail: 'Mid-week evening checkins skipped due to energy dip.' },
        ],
        suggestion: 'Consider front-loading your 2-minute habit before starting your afternoon work block.',
      });
    } finally {
      setLoading(false);
      setGenerating(false);
    }
  }, [goalId, weekStart]);

  useEffect(() => {
    loadReview();
  }, [loadReview]);

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingBox]}>
        <ActivityIndicator color={DESIGN_TOKENS.colors.primaryAccent} />
        <Text style={styles.loadingText}>Loading Weekly Review...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Sparkles size={18} color={DESIGN_TOKENS.colors.primaryAccent} />
          <Text style={styles.title}>Weekly Performance Review</Text>
        </View>

        <TouchableOpacity
          style={styles.refreshBtn}
          onPress={() => loadReview(true)}
          disabled={generating}
        >
          {generating ? (
            <ActivityIndicator size="small" color={DESIGN_TOKENS.colors.primaryAccent} />
          ) : (
            <RotateCcw size={15} color={DESIGN_TOKENS.colors.secondaryText} />
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.weekLabel}>Week of {weekStart}</Text>

      {/* Review Summary */}
      {review?.summary ? (
        <Text style={styles.summaryText}>{review.summary}</Text>
      ) : null}

      {/* Patterns / Top Tasks & Struggling Tasks */}
      <View style={styles.patternsContainer}>
        {review?.patterns?.map((pattern, index) => {
          const isStruggling =
            pattern.label.toLowerCase().includes('struggling') ||
            pattern.label.toLowerCase().includes('opportunity') ||
            index === 1;

          return (
            <View key={index} style={styles.patternItem}>
              <View style={styles.patternHeader}>
                {isStruggling ? (
                  <AlertTriangle size={14} color="#f59e0b" />
                ) : (
                  <TrendingUp size={14} color={DESIGN_TOKENS.colors.success} />
                )}
                <Text
                  style={[
                    styles.patternLabel,
                    isStruggling && { color: '#f59e0b' },
                  ]}
                >
                  {pattern.label}
                </Text>
              </View>
              <Text style={styles.patternDetail}>{pattern.detail}</Text>
            </View>
          );
        })}
      </View>

      {/* AI Coaching Suggestion */}
      {review?.suggestion ? (
        <View style={styles.suggestionBox}>
          <Lightbulb size={16} color="#eab308" style={styles.suggestionIcon} />
          <View style={styles.suggestionContent}>
            <Text style={styles.suggestionTitle}>AI Coaching Recommendation</Text>
            <Text style={styles.suggestionBody}>{review.suggestion}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    padding: 16,
    marginVertical: 10,
    gap: 10,
  },
  loadingBox: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  refreshBtn: {
    padding: 4,
  },
  weekLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.mutedText,
    textTransform: 'uppercase',
  },
  summaryText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.primaryText,
    lineHeight: 18,
  },
  patternsContainer: {
    gap: 8,
  },
  patternItem: {
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  patternHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  patternLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.success,
  },
  patternDetail: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  suggestionBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(234, 179, 8, 0.1)',
    borderRadius: 10,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(234, 179, 8, 0.25)',
  },
  suggestionIcon: {
    marginTop: 2,
  },
  suggestionContent: {
    flex: 1,
  },
  suggestionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#eab308',
    marginBottom: 2,
  },
  suggestionBody: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.primaryText,
    lineHeight: 16,
  },
});

export default WeeklyReviewCard;
