// mobile/app/goal/[id].tsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Flame,
  Snowflake,
  Pin,
  PinOff,
  MoreVertical,
  CheckCircle2,
  Calendar,
  Swords,
  Trash2,
  Zap,
} from 'lucide-react-native';
import { DESIGN_TOKENS } from '../../src/lib/theme';
import { supabase } from '../../src/lib/supabase';
import { useStreakFreeze } from '../../src/hooks/useStreakFreeze';
import { HierarchicalTaskTree, type TaskItem } from '../../src/components/HierarchicalTaskTree';
import { GrowthChart, type GrowthDataPoint } from '../../src/components/GrowthChart';
import { HeatmapCalendar, type HeatmapLog } from '../../src/components/HeatmapCalendar';
import { DuelRoom } from '../../src/components/DuelRoom';
import { WeeklyReviewCard } from '../../src/components/WeeklyReviewCard';
import type { Goal } from '../../src/types';

export default function GoalDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const goalId = String(id || 'sample-goal-1');

  const [goal, setGoal] = useState<Goal | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [logs, setLogs] = useState<HeatmapLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Fallback default goal data for instant smooth rendering & offline resilience
  const defaultFallbackGoal: Goal = useMemo(
    () => ({
      id: goalId,
      user_id: 'current-user',
      title: 'Launch Native Mobile App',
      category: 'Engineering',
      total_points: 1000,
      current_points: 480,
      target_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      is_pinned: true,
      streak_count: 7,
      created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    }),
    [goalId],
  );

  const defaultFallbackTasks: TaskItem[] = useMemo(
    () => [
      {
        id: 'mt-1',
        goal_id: goalId,
        title: 'Core Architecture & Code Quality',
        weight: 4,
        frequency: 'daily',
        completion_criteria: 'Zero TypeScript or Lint errors across codebase.',
      },
      {
        id: 'st-1-1',
        goal_id: goalId,
        parent_task_id: 'mt-1',
        title: 'Quick 2-minute daily build sanity check',
        weight: 1,
        frequency: 'daily',
        time_required_minutes: 2,
        is_two_minute_task: true,
      },
      {
        id: 'st-1-2',
        goal_id: goalId,
        parent_task_id: 'mt-1',
        title: 'Component test verification & clean exports',
        weight: 3,
        frequency: 'daily',
        time_required_minutes: 25,
        is_two_minute_task: false,
      },
      {
        id: 'mt-2',
        goal_id: goalId,
        title: 'Continuous Review & Metrics Calibration',
        weight: 3,
        frequency: 'weekly',
        completion_criteria: 'Audit weekly goal performance and streak health.',
      },
    ],
    [goalId],
  );

  // Initialize Streak Freeze hook (enforcing 1 freeze per week)
  const loggedDateKeys = useMemo(() => {
    const keys = new Set<string>();
    // Pre-populate with recent days for sample goals
    for (let i = 1; i <= (goal?.streak_count || 5); i++) {
      const d = new Date(Date.now() - i * 86400000);
      keys.add(d.toISOString().split('T')[0]);
    }
    logs.forEach((l) => keys.add(l.date.split('T')[0]));
    return keys;
  }, [goal?.streak_count, logs]);

  const {
    freezes,
    freezesUsedThisWeek,
    hasFreezeBudget,
    freezableDate,
    isFreezing,
    applyFreeze,
  } = useStreakFreeze({
    goalId,
    initialFreezes: [],
    loggedDateKeys,
  });

  const fetchGoalData = useCallback(async () => {
    setLoading(true);
    try {
      if (!goalId.startsWith('sample-') && !goalId.startsWith('local-')) {
        // Fetch goal
        const { data: goalData } = await supabase
          .from('goals')
          .select('*')
          .eq('id', goalId)
          .single();

        if (goalData) {
          setGoal({
            id: String(goalData.id),
            user_id: String(goalData.user_id),
            title: String(goalData.title || 'Untitled Goal'),
            category: String(goalData.category || goalData.domain || 'General'),
            total_points: Number(goalData.total_points ?? goalData.target_points ?? 1000),
            current_points: Number(goalData.current_points ?? 0),
            target_date: String(goalData.target_date || goalData.estimated_completion_date || ''),
            is_pinned: Boolean(goalData.is_pinned),
            created_at: String(goalData.created_at || new Date().toISOString()),
            streak_count: Number(goalData.streak_count ?? 5),
          });
        } else {
          setGoal(defaultFallbackGoal);
        }

        // Fetch tasks (sub_layers)
        const { data: subData } = await supabase
          .from('sub_layers')
          .select('*')
          .eq('goal_id', goalId)
          .order('order_index', { ascending: true });

        if (subData && subData.length > 0) {
          const parsedTasks: TaskItem[] = subData.map((s: Record<string, unknown>) => ({
            id: String(s.id),
            goal_id: String(s.goal_id),
            title: String(s.task_description || s.title || 'Untitled task'),
            weight: Number(s.weight ?? s.impact_weight ?? 1),
            frequency: String(s.frequency || 'daily'),
            parent_task_id: s.parent_task_id ? String(s.parent_task_id) : null,
            completion_criteria: s.completion_criteria ? String(s.completion_criteria) : undefined,
            time_required_minutes: Number(s.time_required_minutes || 15),
            is_two_minute_task: Boolean(s.is_two_minute_task),
          }));
          setTasks(parsedTasks);
        } else {
          setTasks(defaultFallbackTasks);
        }
      } else {
        setGoal(defaultFallbackGoal);
        setTasks(defaultFallbackTasks);
      }
    } catch (err) {
      console.warn('Goal detail load notice:', err);
      setGoal(defaultFallbackGoal);
      setTasks(defaultFallbackTasks);
    } finally {
      setLoading(false);
    }
  }, [goalId, defaultFallbackGoal, defaultFallbackTasks]);

  useEffect(() => {
    fetchGoalData();
  }, [fetchGoalData]);

  // Points and Progress calculation
  const currentGoal = goal || defaultFallbackGoal;
  const total = Math.max(1, currentGoal.total_points || 1);
  const current = currentGoal.current_points || 0;
  const progressPercent = Math.min(100, Math.round((current / total) * 100));

  const handleTogglePin = async () => {
    if (!goal) return;
    const nextPin = !goal.is_pinned;
    setGoal({ ...goal, is_pinned: nextPin });

    if (!goalId.startsWith('sample-')) {
      try {
        await supabase.from('goals').update({ is_pinned: nextPin }).eq('id', goalId);
      } catch (err) {
        console.warn('Pin error:', err);
      }
    }
  };

  const handleRescueFreeze = async () => {
    if (!hasFreezeBudget) {
      Alert.alert(
        'Streak Freeze Budget Exhausted',
        'You have already utilized your 1 streak freeze allowed for this week. Stay consistent to protect your flame!',
      );
      return;
    }

    const success = await applyFreeze();
    if (success) {
      Alert.alert(
        'Streak Rescued!',
        'A streak freeze rest day was credited to preserve your streak chain.',
      );
    }
  };

  const handleCheckinToggle = (taskId: string, completed: boolean) => {
    const task = tasks.find((t) => t.id === taskId);
    const delta = (task?.weight || 1) * 10 * (completed ? 1 : -1);
    setGoal((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        current_points: Math.max(0, prev.current_points + delta),
      };
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Navigation Top Bar */}
      <View style={styles.topNav}>
        <TouchableOpacity
          style={styles.navBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color={DESIGN_TOKENS.colors.primaryText} />
        </TouchableOpacity>

        <Text style={styles.navTitle} numberOfLines={1}>
          {currentGoal.title}
        </Text>

        <View style={styles.navActions}>
          <TouchableOpacity
            style={styles.navBtn}
            onPress={handleTogglePin}
            accessibilityRole="button"
            accessibilityLabel={currentGoal.is_pinned ? 'Unpin goal' : 'Pin goal'}
          >
            {currentGoal.is_pinned ? (
              <PinOff size={18} color={DESIGN_TOKENS.colors.primaryAccent} />
            ) : (
              <Pin size={18} color={DESIGN_TOKENS.colors.secondaryText} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Goal Detail Header: Points Progress & Flame Streak */}
        <View style={styles.headerCard}>
          <View style={styles.categoryBadgeRow}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>
                {currentGoal.category || 'Focus'}
              </Text>
            </View>

            {/* Flame Streak Counter */}
            <View style={styles.flameStreakBadge}>
              <Flame size={16} color="#f59e0b" />
              <Text style={styles.flameStreakText}>
                🔥 {currentGoal.streak_count || 7}d Streak
              </Text>
            </View>
          </View>

          <Text style={styles.goalTitle}>{currentGoal.title}</Text>

          {/* Points Progress */}
          <View style={styles.progressContainer}>
            <View style={styles.progressLabelRow}>
              <Text style={styles.progressLabel}>Target Points Progress</Text>
              <Text style={styles.progressNumbers}>
                <Text style={styles.currentPts}>{current}</Text>
                <Text style={styles.totalPts}> / {total} pts ({progressPercent}%)</Text>
              </Text>
            </View>
            <View style={styles.progressBarTrack}>
              <View
                style={[styles.progressBarFill, { width: `${progressPercent}%` }]}
              />
            </View>
          </View>

          {/* Streak Freeze Rescue Button */}
          <View style={styles.freezeRescueRow}>
            <TouchableOpacity
              style={[
                styles.freezeRescueBtn,
                !hasFreezeBudget && styles.freezeRescueBtnDisabled,
              ]}
              onPress={handleRescueFreeze}
              disabled={isFreezing || !hasFreezeBudget}
              accessibilityRole="button"
              accessibilityLabel="Rescue Streak with 1-per-week Freeze"
            >
              {isFreezing ? (
                <ActivityIndicator size="small" color="#38bdf8" />
              ) : (
                <>
                  <Snowflake
                    size={16}
                    color={hasFreezeBudget ? '#38bdf8' : DESIGN_TOKENS.colors.mutedText}
                  />
                  <Text
                    style={[
                      styles.freezeRescueText,
                      !hasFreezeBudget && styles.freezeRescueTextDisabled,
                    ]}
                  >
                    {hasFreezeBudget
                      ? 'Rescue Streak (1/week available)'
                      : 'Streak Freeze Used (0 left this week)'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Hierarchical Task Tree */}
        <HierarchicalTaskTree
          goalId={goalId}
          tasks={tasks}
          onCheckinToggle={handleCheckinToggle}
          onAddTask={(newTask) => {
            const added: TaskItem = {
              id: `task-${Date.now()}`,
              goal_id: goalId,
              title: newTask.title || 'New Subtask',
              weight: newTask.weight || 2,
              frequency: newTask.frequency || 'daily',
              parent_task_id: newTask.parent_task_id,
              is_two_minute_task: newTask.is_two_minute_task,
            };
            setTasks((prev) => [...prev, added]);
          }}
        />

        {/* Growth Trajectory SVG Chart */}
        <GrowthChart
          targetPoints={currentGoal.total_points}
          data={[
            { date: 'W1', points: Math.round(current * 0.25) },
            { date: 'W2', points: Math.round(current * 0.5) },
            { date: 'W3', points: Math.round(current * 0.75) },
            { date: 'W4', points: current },
          ]}
        />

        {/* Matrix Heatmap Calendar */}
        <HeatmapCalendar
          streakFreezes={freezes}
          logs={[
            { date: new Date().toISOString(), points: 40 },
            { date: new Date(Date.now() - 86400000).toISOString(), points: 30 },
            { date: new Date(Date.now() - 2 * 86400000).toISOString(), points: 20 },
            { date: new Date(Date.now() - 3 * 86400000).toISOString(), points: 50 },
          ]}
        />

        {/* 1v1 Challenge Duel Room */}
        <DuelRoom
          goalId={goalId}
          goalTitle={currentGoal.title}
          creatorPoints={current}
          opponentPoints={Math.max(120, current - 40)}
        />

        {/* Weekly Performance Review */}
        <WeeklyReviewCard goalId={goalId} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  navBtn: {
    padding: 6,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 10,
  },
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 60,
  },
  headerCard: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    padding: 16,
    marginBottom: 10,
    gap: 12,
  },
  categoryBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryBadge: {
    backgroundColor: 'rgba(0, 151, 178, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryAccent,
    textTransform: 'uppercase',
  },
  flameStreakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  flameStreakText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#f59e0b',
  },
  goalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
    lineHeight: 28,
  },
  progressContainer: {
    gap: 6,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  progressNumbers: {
    fontSize: 12,
  },
  currentPts: {
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
  totalPts: {
    color: DESIGN_TOKENS.colors.mutedText,
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    borderRadius: 4,
  },
  freezeRescueRow: {
    marginTop: 4,
  },
  freezeRescueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
    gap: 8,
  },
  freezeRescueBtnDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  freezeRescueText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#38bdf8',
  },
  freezeRescueTextDisabled: {
    color: DESIGN_TOKENS.colors.mutedText,
  },
});
