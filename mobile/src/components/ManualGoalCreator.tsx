// mobile/src/components/ManualGoalCreator.tsx
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Trash2,
  Sparkles,
  Target,
  Clock,
  Layers,
  Award,
} from 'lucide-react-native';
import { DESIGN_TOKENS } from '../lib/theme';
import { useAuth } from '../hooks/useAuth';
import { persistGoalWithTaskTree, type PersistGoalTaskInput } from '../lib/goal-persistence';

export interface ManualGoalCreatorProps {
  initialTitle?: string;
  onSuccess?: (goalId: string) => void;
  onCancel?: () => void;
}

const CATEGORIES = [
  'Health',
  'Career',
  'Learning',
  'Finance',
  'Habits',
  'Personal',
];

const DIFFICULTIES = [
  { id: 'easy', label: 'Balanced (Easy)', rate: 50 },
  { id: 'medium', label: 'Standard (Medium)', rate: 100 },
  { id: 'hard', label: 'Intense (Hard)', rate: 150 },
];

export function ManualGoalCreator({
  initialTitle = '',
  onSuccess,
  onCancel,
}: ManualGoalCreatorProps) {
  const router = useRouter();
  const { user } = useAuth();

  // 4 Steps: 1: Basics, 2: Timeline/Points, 3: Tasks Builder, 4: Launch
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Basics
  const [title, setTitle] = useState(initialTitle);
  const [category, setCategory] = useState('Career');

  // Step 2: Timeline & Points
  const [totalDays, setTotalDays] = useState(90);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [customPoints, setCustomPoints] = useState<string>('');

  const targetPoints = useMemo(() => {
    if (customPoints.trim() !== '') {
      const parsed = parseInt(customPoints, 10);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    const diffRate = DIFFICULTIES.find((d) => d.id === difficulty)?.rate || 100;
    return totalDays * diffRate;
  }, [totalDays, difficulty, customPoints]);

  // Step 3: Hierarchical Tasks
  const [tasks, setTasks] = useState<PersistGoalTaskInput[]>([
    {
      id: 'task-1',
      title: 'Daily Core Practice & Deep Work',
      frequency: 'daily',
      impact_weight: 4,
      time_required_minutes: 30,
      completion_criteria: 'Spend 30 uninterrupted minutes on main goal.',
      is_two_minute_task: false,
    },
    {
      id: 'task-2',
      title: 'Quick 2-minute daily reflection',
      frequency: 'daily',
      impact_weight: 1,
      time_required_minutes: 2,
      completion_criteria: 'Write down 1 bullet point what was learned today.',
      is_two_minute_task: true,
    },
  ]);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskFrequency, setNewTaskFrequency] = useState<'daily' | 'weekly'>('daily');
  const [isTwoMinute, setIsTwoMinute] = useState(false);

  // Step 4: Launching
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddTask = () => {
    if (!newTaskTitle.trim()) return;
    const newTask: PersistGoalTaskInput = {
      id: `task-${Date.now()}`,
      title: newTaskTitle.trim(),
      frequency: newTaskFrequency,
      impact_weight: isTwoMinute ? 1 : 3,
      time_required_minutes: isTwoMinute ? 2 : 25,
      completion_criteria: `Complete ${newTaskTitle.trim()}`,
      is_two_minute_task: isTwoMinute,
    };
    setTasks((prev) => [...prev, newTask]);
    setNewTaskTitle('');
    setIsTwoMinute(false);
  };

  const handleDeleteTask = (taskId?: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const handleNext = () => {
    setError(null);
    if (currentStep === 1) {
      if (!title.trim()) {
        setError('Please enter a goal title.');
        return;
      }
    }
    if (currentStep === 3) {
      if (tasks.length === 0) {
        setError('Please add at least one task for your goal.');
        return;
      }
    }
    if (currentStep < 4) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    setError(null);
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    } else if (onCancel) {
      onCancel();
    } else {
      router.back();
    }
  };

  const handleLaunchGoal = async () => {
    setSaving(true);
    setError(null);

    const userId = user?.id || 'default-user';

    try {
      const result = await persistGoalWithTaskTree({
        userId,
        title: title.trim(),
        category,
        domain: category,
        targetPoints,
        totalDays,
        tasks,
      });

      if (onSuccess) {
        onSuccess(result.goal.id);
      } else {
        router.replace({
          pathname: '/goal/[id]',
          params: { id: result.goal.id },
        });
      }
    } catch (err) {
      console.error('Launch goal error:', err);
      setError((err as Error).message || 'Failed to launch goal');
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Stepper Progress Bar */}
      <View style={styles.stepperHeader}>
        {[1, 2, 3, 4].map((stepNum) => {
          const isActive = currentStep === stepNum;
          const isDone = currentStep > stepNum;
          return (
            <View key={stepNum} style={styles.stepItem}>
              <View
                style={[
                  styles.stepBadge,
                  isActive && styles.stepBadgeActive,
                  isDone && styles.stepBadgeDone,
                ]}
              >
                {isDone ? (
                  <Check size={14} color="#ffffff" />
                ) : (
                  <Text
                    style={[
                      styles.stepBadgeText,
                      isActive && styles.stepBadgeTextActive,
                    ]}
                  >
                    {stepNum}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  isActive && styles.stepLabelActive,
                ]}
              >
                {stepNum === 1
                  ? 'Basics'
                  : stepNum === 2
                  ? 'Timeline'
                  : stepNum === 3
                  ? 'Tasks'
                  : 'Launch'}
              </Text>
            </View>
          );
        })}
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
        {/* Step 1: Basics */}
        {currentStep === 1 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Goal Basics</Text>
            <Text style={styles.stepDescription}>
              Define what you want to achieve and choose the appropriate domain.
            </Text>

            <Text style={styles.fieldLabel}>Goal Title</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. Run my first half-marathon"
              placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.fieldLabel}>Category Domain</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => {
                const isSelected = category.toLowerCase() === cat.toLowerCase();
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryOption,
                      isSelected && styles.categoryOptionActive,
                    ]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.categoryOptionText,
                        isSelected && styles.categoryOptionTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Step 2: Timeline & Points */}
        {currentStep === 2 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Timeline & Target Points</Text>
            <Text style={styles.stepDescription}>
              Configure the timeframe and difficulty to calibrate your target points.
            </Text>

            <Text style={styles.fieldLabel}>Duration: {totalDays} Days</Text>
            <View style={styles.durationRow}>
              {[30, 60, 90, 180, 365].map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[
                    styles.durationChip,
                    totalDays === d && styles.durationChipActive,
                  ]}
                  onPress={() => setTotalDays(d)}
                >
                  <Text
                    style={[
                      styles.durationChipText,
                      totalDays === d && styles.durationChipTextActive,
                    ]}
                  >
                    {d}d
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Difficulty Level</Text>
            <View style={styles.diffContainer}>
              {DIFFICULTIES.map((d) => {
                const isSelected = difficulty === d.id;
                return (
                  <TouchableOpacity
                    key={d.id}
                    style={[
                      styles.diffCard,
                      isSelected && styles.diffCardActive,
                    ]}
                    onPress={() => setDifficulty(d.id as 'easy' | 'medium' | 'hard')}
                  >
                    <Text
                      style={[
                        styles.diffLabel,
                        isSelected && styles.diffLabelActive,
                      ]}
                    >
                      {d.label}
                    </Text>
                    <Text style={styles.diffSub}>{d.rate} pts / day</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.pointsSummaryCard}>
              <View style={styles.pointsRow}>
                <Award size={24} color="#eab308" />
                <View>
                  <Text style={styles.pointsSubText}>Calculated Target Points</Text>
                  <Text style={styles.pointsTotalText}>{targetPoints} Points</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Step 3: Hierarchical Tasks Builder */}
        {currentStep === 3 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Hierarchical Task Builder</Text>
            <Text style={styles.stepDescription}>
              Break your goal into recurring main tasks and effortless 2-minute starter habits.
            </Text>

            {/* Task Add Form */}
            <View style={styles.addTaskCard}>
              <TextInput
                style={styles.textInput}
                placeholder="New habit or task description..."
                placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
                value={newTaskTitle}
                onChangeText={setNewTaskTitle}
              />

              <View style={styles.addTaskOptionsRow}>
                <TouchableOpacity
                  style={[
                    styles.freqButton,
                    newTaskFrequency === 'daily' && styles.freqButtonActive,
                  ]}
                  onPress={() => setNewTaskFrequency('daily')}
                >
                  <Text
                    style={[
                      styles.freqButtonText,
                      newTaskFrequency === 'daily' && styles.freqButtonTextActive,
                    ]}
                  >
                    Daily
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.freqButton,
                    newTaskFrequency === 'weekly' && styles.freqButtonActive,
                  ]}
                  onPress={() => setNewTaskFrequency('weekly')}
                >
                  <Text
                    style={[
                      styles.freqButtonText,
                      newTaskFrequency === 'weekly' && styles.freqButtonTextActive,
                    ]}
                  >
                    Weekly
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.miniTagButton,
                    isTwoMinute && styles.miniTagButtonActive,
                  ]}
                  onPress={() => setIsTwoMinute(!isTwoMinute)}
                >
                  <Sparkles size={14} color={isTwoMinute ? '#ffffff' : DESIGN_TOKENS.colors.secondaryText} />
                  <Text
                    style={[
                      styles.miniTagText,
                      isTwoMinute && styles.miniTagTextActive,
                    ]}
                  >
                    2-min Mini
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.addTaskConfirmButton}
                onPress={handleAddTask}
              >
                <Plus size={16} color="#ffffff" />
                <Text style={styles.addTaskConfirmText}>Add Task</Text>
              </TouchableOpacity>
            </View>

            {/* Current Tasks List */}
            <Text style={styles.subTasksHeader}>Planned Tasks ({tasks.length})</Text>
            {tasks.map((task) => (
              <View key={task.id} style={styles.taskItem}>
                <View style={styles.taskItemInfo}>
                  <Text style={styles.taskItemTitle}>{task.title}</Text>
                  <View style={styles.taskItemBadges}>
                    <Text style={styles.taskBadgeText}>{task.frequency}</Text>
                    {task.is_two_minute_task && (
                      <Text style={[styles.taskBadgeText, { color: '#eab308' }]}>
                        ⚡ 2-min starter
                      </Text>
                    )}
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.taskDeleteBtn}
                  onPress={() => handleDeleteTask(task.id)}
                >
                  <Trash2 size={16} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Step 4: Launch */}
        {currentStep === 4 && (
          <View style={styles.stepContainer}>
            <View style={styles.launchIconBox}>
              <Target size={44} color={DESIGN_TOKENS.colors.primaryAccent} />
            </View>
            <Text style={styles.launchTitle}>Ready to Commit!</Text>
            <Text style={styles.launchSub}>
              Review your setup before locking into your achievement journey.
            </Text>

            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Goal</Text>
                <Text style={styles.summaryValue}>{title}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Category</Text>
                <Text style={styles.summaryValue}>{category}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Duration</Text>
                <Text style={styles.summaryValue}>{totalDays} Days</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Target Points</Text>
                <Text style={[styles.summaryValue, { color: '#eab308', fontWeight: '700' }]}>
                  {targetPoints} pts
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Tasks</Text>
                <Text style={styles.summaryValue}>{tasks.length} items</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Footer Navigation Buttons */}
      <View style={styles.footerNav}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={handlePrev}
          disabled={saving}
        >
          <ArrowLeft size={18} color={DESIGN_TOKENS.colors.primaryText} />
          <Text style={styles.backBtnText}>
            {currentStep === 1 ? 'Cancel' : 'Back'}
          </Text>
        </TouchableOpacity>

        {currentStep < 4 ? (
          <TouchableOpacity
            style={styles.nextBtn}
            onPress={handleNext}
          >
            <Text style={styles.nextBtnText}>Continue</Text>
            <ArrowRight size={18} color="#ffffff" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.nextBtn, styles.launchBtn]}
            onPress={handleLaunchGoal}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Text style={styles.nextBtnText}>Launch Goal</Text>
                <Sparkles size={18} color="#ffffff" />
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
  },
  stepperHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  stepItem: {
    alignItems: 'center',
    gap: 6,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepBadgeActive: {
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
  },
  stepBadgeDone: {
    backgroundColor: DESIGN_TOKENS.colors.success,
    borderColor: DESIGN_TOKENS.colors.success,
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  stepBadgeTextActive: {
    color: '#ffffff',
  },
  stepLabel: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  stepLabelActive: {
    color: DESIGN_TOKENS.colors.primaryText,
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    padding: 12,
    marginHorizontal: 20,
    marginTop: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 20,
  },
  stepContainer: {
    gap: 14,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  stepDescription: {
    fontSize: 14,
    color: DESIGN_TOKENS.colors.secondaryText,
    lineHeight: 20,
    marginBottom: 8,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryText,
    marginTop: 6,
  },
  textInput: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: DESIGN_TOKENS.colors.primaryText,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  categoryOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  categoryOptionActive: {
    backgroundColor: 'rgba(0, 151, 178, 0.2)',
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
  },
  categoryOptionText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.secondaryText,
    fontWeight: '600',
  },
  categoryOptionTextActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
  durationRow: {
    flexDirection: 'row',
    gap: 10,
  },
  durationChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    alignItems: 'center',
  },
  durationChipActive: {
    backgroundColor: 'rgba(0, 151, 178, 0.2)',
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
  },
  durationChipText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.secondaryText,
    fontWeight: '600',
  },
  durationChipTextActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
  diffContainer: {
    gap: 8,
  },
  diffCard: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  diffCardActive: {
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
    backgroundColor: 'rgba(0, 151, 178, 0.12)',
  },
  diffLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryText,
    marginBottom: 2,
  },
  diffLabelActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
  diffSub: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  pointsSummaryCard: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    marginTop: 8,
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  pointsSubText: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  pointsTotalText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#eab308',
  },
  addTaskCard: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    gap: 10,
  },
  addTaskOptionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  freqButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  freqButtonActive: {
    backgroundColor: 'rgba(0, 151, 178, 0.2)',
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
  },
  freqButtonText: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  freqButtonTextActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '600',
  },
  miniTagButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  miniTagButtonActive: {
    backgroundColor: '#eab308',
    borderColor: '#eab308',
  },
  miniTagText: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  miniTagTextActive: {
    color: '#000000',
    fontWeight: '700',
  },
  addTaskConfirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  addTaskConfirmText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  subTasksHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.secondaryText,
    marginTop: 8,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  taskItemInfo: {
    flex: 1,
  },
  taskItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryText,
    marginBottom: 4,
  },
  taskItemBadges: {
    flexDirection: 'row',
    gap: 8,
  },
  taskBadgeText: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.secondaryText,
    textTransform: 'capitalize',
  },
  taskDeleteBtn: {
    padding: 8,
  },
  launchIconBox: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 151, 178, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 8,
  },
  launchTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
    textAlign: 'center',
  },
  launchSub: {
    fontSize: 14,
    color: DESIGN_TOKENS.colors.secondaryText,
    textAlign: 'center',
    marginBottom: 12,
  },
  summaryCard: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: DESIGN_TOKENS.colors.borderSubtle,
    paddingBottom: 8,
  },
  summaryLabel: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  footerNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 6,
  },
  backBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 14,
    gap: 8,
  },
  launchBtn: {
    backgroundColor: DESIGN_TOKENS.colors.success,
  },
  nextBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});

export default ManualGoalCreator;
