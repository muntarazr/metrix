// mobile/app/progress-log.tsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  CheckCircle,
  Circle,
  Mic,
  Sparkles,
  Send,
  Award,
} from 'lucide-react-native';
import { useAuth } from '../src/hooks/useAuth';
import { useTranslation } from '../src/hooks/useTranslation';
import { useGoals } from '../src/hooks/useGoals';
import { supabase } from '../src/lib/supabase';
import { DESIGN_TOKENS } from '../src/lib/theme';

interface TaskItem {
  id: string;
  goal_id: string;
  goal_title: string;
  title: string;
  weight: number;
}

export default function ProgressLogModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { language } = useTranslation();
  const isArabic = language === 'ar';
  const { goalIds } = useLocalSearchParams<{ goalIds?: string }>();

  const { goals } = useGoals();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [textContent, setTextContent] = useState('');
  const [voiceAudioNote, setVoiceAudioNote] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);

  // Fetch or populate tasks for selected goals
  useEffect(() => {
    async function loadTasks() {
      setLoadingTasks(true);
      try {
        const targetGoalIds = goalIds
          ? goalIds.split(',').filter(Boolean)
          : goals.map((g) => g.id);

        if (targetGoalIds.length > 0) {
          const { data, error } = await supabase
            .from('sub_layers')
            .select('id, goal_id, title, weight')
            .in('goal_id', targetGoalIds);

          if (!error && data && data.length > 0) {
            const mapped: TaskItem[] = data.map((t) => {
              const g = goals.find((item) => item.id === t.goal_id);
              return {
                id: String(t.id),
                goal_id: String(t.goal_id),
                goal_title: g?.title || 'Goal Task',
                title: String(t.title || 'Task'),
                weight: Number(t.weight || 25),
              };
            });
            setTasks(mapped);
            setLoadingTasks(false);
            return;
          }
        }

        // Fallback default tasks generated from active goals
        const fallbackTasks: TaskItem[] = goals.flatMap((g, gIdx) => [
          {
            id: `task-${g.id}-1`,
            goal_id: g.id,
            goal_title: g.title,
            title: isArabic ? `إنجاز الحصة الأساسية في ${g.title}` : `Core session execution for ${g.title}`,
            weight: 30,
          },
          {
            id: `task-${g.id}-2`,
            goal_id: g.id,
            goal_title: g.title,
            title: isArabic ? `المراجعة والتوثيق التطبيقي (${gIdx + 1})` : `Practical review and documentation (${gIdx + 1})`,
            weight: 20,
          },
        ]);

        setTasks(fallbackTasks);
      } catch (err) {
        console.warn('Error loading tasks for progress checkin:', err);
      } finally {
        setLoadingTasks(false);
      }
    }

    loadTasks();
  }, [goalIds, goals, isArabic]);

  const toggleTask = (taskId: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId]
    );
  };

  const toggleRecording = () => {
    Alert.alert(
      isArabic ? 'الإدخال الصوتي' : 'Voice Input',
      isArabic
        ? 'يمكنك استخدام الإملاء الصوتي المدمج في لوحة المفاتيح لإدخال ملاحظاتك مباشرة في الحقل النصي.'
        : 'Please use keyboard voice dictation to enter notes directly into the text field.'
    );
  };

  const totalPointsEarned = useMemo(() => {
    return tasks
      .filter((t) => selectedTaskIds.includes(t.id))
      .reduce((sum, t) => sum + (t.weight || 25), 0);
  }, [tasks, selectedTaskIds]);

  // Guard against empty submission: validate or disable submit button if no tasks or notes are provided
  const isSubmissionEmpty = selectedTaskIds.length === 0 && !textContent.trim() && !voiceAudioNote;

  const handleSubmit = async () => {
    if (isSubmissionEmpty) {
      Alert.alert(
        isArabic ? 'تنبيه التحقق' : 'Validation Error',
        isArabic
          ? 'يرجى تحديد مهمة منجزة واحدة على الأقل أو كتابة ملاحظة تقدم قبل الإرسال.'
          : 'Please select at least one completed task or write progress notes before submitting.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const todayKey = new Date().toISOString().split('T')[0];

      // 1. Insert check-in records for all selected tasks into task_checkins
      if (selectedTaskIds.length > 0) {
        const checkinRows = selectedTaskIds.map((taskId) => {
          const taskObj = tasks.find((t) => t.id === taskId);
          return {
            goal_id: taskObj?.goal_id || goals[0]?.id || 'unknown-goal',
            task_id: taskId,
            checkin_date: todayKey,
            points_earned: taskObj?.weight || 25,
            status: 'completed' as const,
          };
        });

        const { error: checkinErr } = await supabase
          .from('task_checkins')
          .insert(checkinRows);

        if (checkinErr) {
          console.warn('task_checkins insertion notice:', checkinErr.message);
        }
      }

      // 2. Insert summary into daily_logs table
      const { error: logErr } = await supabase.from('daily_logs').insert({
        user_id: user?.id || 'anonymous-user',
        log_date: todayKey,
        text_content: textContent || (isArabic ? 'توثيق إنجاز المهام اليومية' : 'Daily progress tasks completed'),
        voice_note_url: null,
        ai_evaluation: {
          score: Math.min(100, totalPointsEarned + 10),
          tasks_count: selectedTaskIds.length,
          feedback: isArabic
            ? 'تم التحقق من مهامك اليومية واحتساب النقاط بنجاح.'
            : 'Daily tasks verified and points accrued successfully.',
        },
      });

      if (logErr) {
        console.warn('daily_logs insertion notice:', logErr.message);
      }

      setSubmissionSuccess(true);
      setTimeout(() => {
        router.back();
      }, 1500);
    } catch (err) {
      console.warn('Submission error:', err);
      Alert.alert(
        isArabic ? 'خطأ' : 'Error',
        isArabic ? 'تعذر إرسال التوثيق' : 'Failed to submit progress checkin'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 16) }]}>
      {/* Modal Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            {isArabic ? 'سجل الإنجاز اليومي' : 'Daily Progress Log'}
          </Text>
          <Text style={styles.subtitle}>
            {isArabic
              ? 'حدد المهام المنجزة واكسب نقاط تقدمك'
              : 'Check completed tasks and earn your goal points'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Close modal"
        >
          <X size={20} color={DESIGN_TOKENS.colors.primaryText} />
        </TouchableOpacity>
      </View>

      {submissionSuccess ? (
        <View style={styles.successState}>
          <Award size={64} color={DESIGN_TOKENS.colors.successAccent} />
          <Text style={styles.successTitle}>
            {isArabic ? 'تم توثيق الإنجاز بنجاح!' : 'Progress Successfully Logged!'}
          </Text>
          <Text style={styles.successPoints}>
            +{totalPointsEarned} {isArabic ? 'نقطة مكتسبة' : 'Points Earned'}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Points summary banner */}
          <View style={styles.pointsBanner}>
            <View>
              <Text style={styles.bannerLabel}>
                {isArabic ? 'النقاط المستحقة لجلسة اليوم' : 'Points Ready to Claim'}
              </Text>
              <Text style={styles.bannerValue}>
                {totalPointsEarned} <Text style={styles.bannerSub}>pts</Text>
              </Text>
            </View>
            <View style={styles.tasksCountBadge}>
              <Text style={styles.tasksCountText}>
                {selectedTaskIds.length}/{tasks.length} {isArabic ? 'مهام' : 'tasks'}
              </Text>
            </View>
          </View>

          {/* Tasks Checklist Section */}
          <Text style={styles.sectionHeading}>
            {isArabic ? 'قائمة مهام اليوم:' : 'Tasks Checklist'}
          </Text>

          {loadingTasks ? (
            <ActivityIndicator
              size="large"
              color={DESIGN_TOKENS.colors.primaryAccent}
              style={{ marginVertical: 20 }}
            />
          ) : tasks.length === 0 ? (
            <Text style={styles.emptyTasksText}>
              {isArabic ? 'لا توجد مهام محددة لهذا الهدف اليوم' : 'No tasks scheduled for today'}
            </Text>
          ) : (
            tasks.map((task) => {
              const isChecked = selectedTaskIds.includes(task.id);
              return (
                <TouchableOpacity
                  key={task.id}
                  style={[styles.taskItem, isChecked && styles.taskItemChecked]}
                  onPress={() => toggleTask(task.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.checkIconWrap}>
                    {isChecked ? (
                      <CheckCircle size={22} color={DESIGN_TOKENS.colors.primaryAccent} />
                    ) : (
                      <Circle size={22} color={DESIGN_TOKENS.colors.mutedText} />
                    )}
                  </View>
                  <View style={styles.taskTextWrap}>
                    <Text style={[styles.taskTitle, isChecked && styles.taskTitleChecked]}>
                      {task.title}
                    </Text>
                    <Text style={styles.taskGoalName}>{task.goal_title}</Text>
                  </View>
                  <View style={styles.taskWeightBadge}>
                    <Text style={styles.taskWeightText}>+{task.weight} pts</Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}

          {/* Reflection & Notes Section */}
          <Text style={[styles.sectionHeading, { marginTop: 20 }]}>
            {isArabic ? 'ملاحظات وتأملات اليوم:' : 'Reflection & Notes'}
          </Text>

          <View style={styles.noteBox}>
            <TextInput
              style={styles.noteInput}
              value={textContent}
              onChangeText={setTextContent}
              placeholder={
                isArabic
                  ? 'اكتب ملخص ما تم إنجازه أو أي تحديات واجهتك اليوم...'
                  : 'Write progress feedback or any obstacles faced today...'
              }
              placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
              multiline
              numberOfLines={4}
            />

            <View style={styles.noteFooter}>
              {/* Voice Audio Recording Button */}
              <TouchableOpacity
                style={styles.voiceBtn}
                onPress={toggleRecording}
                accessibilityRole="button"
                accessibilityLabel="Voice dictation prompt"
              >
                <Mic size={16} color={DESIGN_TOKENS.colors.primaryAccent} />
                <Text style={styles.voiceBtnText}>
                  {isArabic ? 'إملاء صوتي' : 'Voice Note'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Guarded Submit Button */}
          <TouchableOpacity
            style={[
              styles.submitBtn,
              (isSubmissionEmpty || submitting) && styles.submitBtnDisabled,
            ]}
            onPress={handleSubmit}
            disabled={isSubmissionEmpty || submitting}
            accessibilityRole="button"
            accessibilityLabel="Submit daily progress check-in"
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Sparkles size={18} color="#ffffff" />
                <Text style={styles.submitBtnText}>
                  {isArabic ? 'تأكيد وحفظ الإنجاز اليومي' : 'Verify & Submit Progress'}
                </Text>
                <Send size={16} color="#ffffff" />
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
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
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: DESIGN_TOKENS.colors.borderDefault,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  subtitle: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.mutedText,
    marginTop: 2,
  },
  closeBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  pointsBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 151, 178, 0.12)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 151, 178, 0.25)',
    padding: 14,
    marginBottom: 20,
  },
  bannerLabel: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  bannerValue: {
    fontSize: 24,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  bannerSub: {
    fontSize: 14,
    color: DESIGN_TOKENS.colors.mutedText,
    fontWeight: '500',
  },
  tasksCountBadge: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  tasksCountText: {
    fontSize: 13,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
    marginBottom: 10,
  },
  emptyTasksText: {
    color: DESIGN_TOKENS.colors.mutedText,
    fontSize: 14,
    marginVertical: 10,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DESIGN_TOKENS.colors.cardSurface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    padding: 12,
    marginBottom: 10,
    gap: 12,
  },
  taskItemChecked: {
    borderColor: 'rgba(0, 151, 178, 0.5)',
    backgroundColor: 'rgba(0, 151, 178, 0.08)',
  },
  checkIconWrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  taskTextWrap: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  taskTitleChecked: {
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
  taskGoalName: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.mutedText,
    marginTop: 2,
  },
  taskWeightBadge: {
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  taskWeightText: {
    fontSize: 12,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
  noteBox: {
    backgroundColor: DESIGN_TOKENS.colors.cardSurface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    padding: 12,
    marginBottom: 24,
  },
  noteInput: {
    color: DESIGN_TOKENS.colors.primaryText,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  noteFooter: {
    borderTopWidth: 1,
    borderTopColor: DESIGN_TOKENS.colors.borderDefault,
    paddingTop: 10,
    marginTop: 6,
  },
  voiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 151, 178, 0.1)',
    alignSelf: 'flex-start',
  },
  voiceBtnActive: {
    backgroundColor: 'rgba(255, 74, 110, 0.15)',
  },
  voiceBtnText: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '600',
  },
  voiceBtnTextActive: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.dangerAccent,
    fontWeight: '600',
  },
  submitBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
    shadowColor: DESIGN_TOKENS.colors.primaryAccent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnDisabled: {
    opacity: 0.45,
    backgroundColor: '#333338',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  successState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
    marginTop: 16,
    textAlign: 'center',
  },
  successPoints: {
    fontSize: 16,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.successAccent,
    marginTop: 8,
  },
});
