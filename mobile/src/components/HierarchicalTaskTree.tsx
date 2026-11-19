// mobile/src/components/HierarchicalTaskTree.tsx
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import {
  CheckSquare,
  Square,
  ChevronDown,
  ChevronRight,
  Sparkles,
  AlertCircle,
  Plus,
  Clock,
  Zap,
  X,
} from 'lucide-react-native';
import { DESIGN_TOKENS } from '../lib/theme';
import { supabase } from '../lib/supabase';
import { getLocalDateKey } from '../lib/task-periods';

export interface TaskItem {
  id: string;
  goal_id: string;
  title: string;
  weight?: number;
  frequency?: string;
  parent_task_id?: string | null;
  completion_criteria?: string;
  time_required_minutes?: number;
  is_two_minute_task?: boolean;
  order_index?: number;
}

export interface HierarchicalTaskTreeProps {
  goalId: string;
  tasks: TaskItem[];
  completedTaskIds?: Set<string>;
  onCheckinToggle?: (taskId: string, completed: boolean) => void;
  onSkipTask?: (taskId: string, reason: string) => void;
  onAddTask?: (task: Partial<TaskItem>) => void;
}

const SKIP_REASONS = [
  'Time conflict / Urgent priority',
  'Low energy / Feeling unwell',
  'Environmental blocker',
  'Planned rest day',
];

export function HierarchicalTaskTree({
  goalId,
  tasks,
  completedTaskIds = new Set<string>(),
  onCheckinToggle,
  onSkipTask,
  onAddTask,
}: HierarchicalTaskTreeProps) {
  // Local completed tracking for immediate optimistic feedback
  const [localCompleted, setLocalCompleted] = useState<Set<string>>(() => new Set(completedTaskIds));
  const [collapsedMains, setCollapsedMains] = useState<Set<string>>(new Set());

  // Skip modal state
  const [skippingTask, setSkippingTask] = useState<TaskItem | null>(null);
  const [selectedReason, setSelectedReason] = useState<string>(SKIP_REASONS[0]);
  const [customReason, setCustomReason] = useState('');

  // Add subtask modal
  const [addingSubParentId, setAddingSubParentId] = useState<string | null>(null);
  const [newSubTitle, setNewSubTitle] = useState('');
  const [newSubIs2Min, setNewSubIs2Min] = useState(false);

  // Group tasks into Main and Subtasks
  const { mainTasks, subtasksByParent } = useMemo(() => {
    const mains: TaskItem[] = [];
    const subsMap = new Map<string, TaskItem[]>();

    tasks.forEach((task) => {
      if (!task.parent_task_id) {
        mains.push(task);
      } else {
        const existing = subsMap.get(task.parent_task_id) || [];
        existing.push(task);
        subsMap.set(task.parent_task_id, existing);
      }
    });

    // If no parent_task_id exists on any task, treat all as main tasks or wrap into a default main
    if (mains.length === 0 && tasks.length > 0) {
      mains.push({
        id: 'main-root',
        goal_id: goalId,
        title: 'Core Milestone Focus',
        weight: 3,
      });
      subsMap.set('main-root', tasks);
    }

    return { mainTasks: mains, subtasksByParent: subsMap };
  }, [tasks, goalId]);

  const toggleComplete = async (task: TaskItem) => {
    const isCurrentlyDone = localCompleted.has(task.id);
    const nextCompleted = new Set(localCompleted);

    if (isCurrentlyDone) {
      nextCompleted.delete(task.id);
    } else {
      nextCompleted.add(task.id);
    }
    setLocalCompleted(nextCompleted);
    onCheckinToggle?.(task.id, !isCurrentlyDone);

    // Persist to Supabase task_checkins
    const todayKey = getLocalDateKey();
    if (!goalId.startsWith('sample-')) {
      try {
        if (!isCurrentlyDone) {
          await supabase.from('task_checkins').insert({
            goal_id: goalId,
            task_id: task.id,
            checkin_date: todayKey,
            period_key: todayKey,
            points_earned: (task.weight || 1) * 10,
            status: 'completed',
          });
        } else {
          await supabase
            .from('task_checkins')
            .delete()
            .eq('goal_id', goalId)
            .eq('task_id', task.id)
            .eq('checkin_date', todayKey);
        }
      } catch (err) {
        console.warn('Task checkin persistence notice:', err);
      }
    }
  };

  const handleConfirmSkip = async () => {
    if (!skippingTask) return;
    const finalReason = customReason.trim() || selectedReason;

    onSkipTask?.(skippingTask.id, finalReason);

    // Persist skipped checkin
    const todayKey = getLocalDateKey();
    if (!goalId.startsWith('sample-')) {
      try {
        await supabase.from('task_checkins').insert({
          goal_id: goalId,
          task_id: skippingTask.id,
          checkin_date: todayKey,
          period_key: todayKey,
          points_earned: 0,
          status: 'skipped',
          skip_reason: finalReason,
        });
      } catch (err) {
        console.warn('Skip persistence notice:', err);
      }
    }

    setSkippingTask(null);
    setCustomReason('');
  };

  const toggleCollapse = (mainId: string) => {
    setCollapsedMains((prev) => {
      const next = new Set(prev);
      if (next.has(mainId)) next.delete(mainId);
      else next.add(mainId);
      return next;
    });
  };

  const handleCreateSubtask = () => {
    if (!addingSubParentId || !newSubTitle.trim()) return;
    onAddTask?.({
      goal_id: goalId,
      parent_task_id: addingSubParentId,
      title: newSubTitle.trim(),
      frequency: 'daily',
      weight: newSubIs2Min ? 1 : 2,
      time_required_minutes: newSubIs2Min ? 2 : 20,
      is_two_minute_task: newSubIs2Min,
    });
    setAddingSubParentId(null);
    setNewSubTitle('');
    setNewSubIs2Min(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.treeTitle}>Hierarchical Task Tree</Text>
        <Text style={styles.treeBadge}>{tasks.length} Active Tasks</Text>
      </View>

      {mainTasks.map((main) => {
        const isCollapsed = collapsedMains.has(main.id);
        const subtasks = subtasksByParent.get(main.id) || [];
        const isMainDone = localCompleted.has(main.id);

        return (
          <View key={main.id} style={styles.mainCard}>
            {/* Main Task Header */}
            <View style={styles.mainHeader}>
              <TouchableOpacity
                style={styles.checkboxTouch}
                onPress={() => toggleComplete(main)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isMainDone }}
                accessibilityLabel={`Toggle ${main.title}`}
              >
                {isMainDone ? (
                  <CheckSquare size={20} color={DESIGN_TOKENS.colors.success} />
                ) : (
                  <Square size={20} color={DESIGN_TOKENS.colors.mutedText} />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.mainTitleTouch}
                onPress={() => toggleCollapse(main.id)}
              >
                <Text
                  style={[
                    styles.mainTitle,
                    isMainDone && styles.completedText,
                  ]}
                  numberOfLines={2}
                >
                  {main.title}
                </Text>
                {main.completion_criteria ? (
                  <Text style={styles.criteriaText} numberOfLines={1}>
                    {main.completion_criteria}
                  </Text>
                ) : null}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.collapseBtn}
                onPress={() => toggleCollapse(main.id)}
              >
                {isCollapsed ? (
                  <ChevronRight size={18} color={DESIGN_TOKENS.colors.secondaryText} />
                ) : (
                  <ChevronDown size={18} color={DESIGN_TOKENS.colors.secondaryText} />
                )}
              </TouchableOpacity>
            </View>

            {/* Subtasks (Level 2) */}
            {!isCollapsed && (
              <View style={styles.subtasksContainer}>
                {subtasks.map((sub) => {
                  const isSubDone = localCompleted.has(sub.id);
                  return (
                    <View key={sub.id} style={styles.subtaskRow}>
                      <TouchableOpacity
                        style={styles.checkboxTouch}
                        onPress={() => toggleComplete(sub)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: isSubDone }}
                      >
                        {isSubDone ? (
                          <CheckSquare size={18} color={DESIGN_TOKENS.colors.primaryAccent} />
                        ) : (
                          <Square size={18} color={DESIGN_TOKENS.colors.borderDefault} />
                        )}
                      </TouchableOpacity>

                      <View style={styles.subtaskInfo}>
                        <Text
                          style={[
                            styles.subtaskTitle,
                            isSubDone && styles.completedText,
                          ]}
                        >
                          {sub.title}
                        </Text>
                        <View style={styles.subtaskBadges}>
                          {sub.is_two_minute_task && (
                            <View style={styles.miniBadge}>
                              <Zap size={10} color="#eab308" />
                              <Text style={styles.miniBadgeText}>2-min</Text>
                            </View>
                          )}
                          {sub.frequency && (
                            <Text style={styles.freqText}>{sub.frequency}</Text>
                          )}
                        </View>
                      </View>

                      {/* Skip button */}
                      <TouchableOpacity
                        style={styles.skipBtn}
                        onPress={() => setSkippingTask(sub)}
                        accessibilityRole="button"
                        accessibilityLabel={`Skip task ${sub.title}`}
                      >
                        <Text style={styles.skipBtnText}>Skip</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}

                {/* Add Subtask Trigger */}
                <TouchableOpacity
                  style={styles.addSubtaskBtn}
                  onPress={() => setAddingSubParentId(main.id)}
                >
                  <Plus size={14} color={DESIGN_TOKENS.colors.primaryAccent} />
                  <Text style={styles.addSubtaskText}>Add subtask</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        );
      })}

      {/* Skip Reasons Modal */}
      <Modal
        visible={Boolean(skippingTask)}
        transparent
        animationType="fade"
        onRequestClose={() => setSkippingTask(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <AlertCircle size={20} color="#eab308" />
              <Text style={styles.modalTitle}>Reason for Skipping</Text>
              <TouchableOpacity onPress={() => setSkippingTask(null)}>
                <X size={20} color={DESIGN_TOKENS.colors.mutedText} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSub}>
              Skipping &quot;{skippingTask?.title}&quot;. Log an objective reason to calibrate
              AI coaching without breaking your streak chain.
            </Text>

            <View style={styles.reasonsList}>
              {SKIP_REASONS.map((r) => {
                const isSelected = selectedReason === r && !customReason;
                return (
                  <TouchableOpacity
                    key={r}
                    style={[styles.reasonOption, isSelected && styles.reasonOptionActive]}
                    onPress={() => {
                      setSelectedReason(r);
                      setCustomReason('');
                    }}
                  >
                    <Text
                      style={[
                        styles.reasonText,
                        isSelected && styles.reasonTextActive,
                      ]}
                    >
                      {r}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              style={styles.customReasonInput}
              placeholder="Or write custom reason..."
              placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
              value={customReason}
              onChangeText={setCustomReason}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setSkippingTask(null)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmSkipBtn}
                onPress={handleConfirmSkip}
              >
                <Text style={styles.confirmSkipText}>Confirm Skip</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Subtask Modal */}
      <Modal
        visible={Boolean(addingSubParentId)}
        transparent
        animationType="fade"
        onRequestClose={() => setAddingSubParentId(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Plus size={20} color={DESIGN_TOKENS.colors.primaryAccent} />
              <Text style={styles.modalTitle}>Add Subtask</Text>
              <TouchableOpacity onPress={() => setAddingSubParentId(null)}>
                <X size={20} color={DESIGN_TOKENS.colors.mutedText} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.customReasonInput}
              placeholder="Subtask description..."
              placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
              value={newSubTitle}
              onChangeText={setNewSubTitle}
              autoFocus
            />

            <TouchableOpacity
              style={[styles.miniToggleRow, newSubIs2Min && styles.miniToggleRowActive]}
              onPress={() => setNewSubIs2Min(!newSubIs2Min)}
            >
              <Sparkles size={16} color={newSubIs2Min ? '#eab308' : DESIGN_TOKENS.colors.mutedText} />
              <Text style={styles.miniToggleText}>Mark as 2-Minute Starter Habit</Text>
            </TouchableOpacity>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setAddingSubParentId(null)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmSkipBtn}
                onPress={handleCreateSubtask}
              >
                <Text style={styles.confirmSkipText}>Add Subtask</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  treeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  treeBadge: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.secondaryText,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  mainCard: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    marginBottom: 10,
    overflow: 'hidden',
  },
  mainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  checkboxTouch: {
    paddingRight: 10,
  },
  mainTitleTouch: {
    flex: 1,
  },
  mainTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  criteriaText: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.secondaryText,
    marginTop: 2,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: DESIGN_TOKENS.colors.mutedText,
  },
  collapseBtn: {
    padding: 6,
  },
  subtasksContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderTopWidth: 1,
    borderTopColor: DESIGN_TOKENS.colors.borderSubtle,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
  },
  subtaskInfo: {
    flex: 1,
  },
  subtaskTitle: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.primaryText,
  },
  subtaskBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  miniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(234, 179, 8, 0.15)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  miniBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#eab308',
  },
  freqText: {
    fontSize: 10,
    color: DESIGN_TOKENS.colors.mutedText,
    textTransform: 'capitalize',
  },
  skipBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  skipBtnText: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  addSubtaskBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  addSubtaskText: {
    fontSize: 12,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    padding: 18,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
    flex: 1,
    marginLeft: 8,
  },
  modalSub: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.secondaryText,
    lineHeight: 18,
  },
  reasonsList: {
    gap: 6,
  },
  reasonOption: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  reasonOptionActive: {
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
    backgroundColor: 'rgba(0, 151, 178, 0.15)',
  },
  reasonText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.primaryText,
  },
  reasonTextActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '600',
  },
  customReasonInput: {
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: DESIGN_TOKENS.colors.primaryText,
  },
  miniToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
  },
  miniToggleRowActive: {
    // Active styling
  },
  miniToggleText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  cancelBtnText: {
    color: DESIGN_TOKENS.colors.secondaryText,
    fontSize: 14,
  },
  confirmSkipBtn: {
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  confirmSkipText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default HierarchicalTaskTree;
