// mobile/app/create-goal/index.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Wand2,
  Clock,
  Zap,
  Sliders,
  Check,
  Edit3,
} from 'lucide-react-native';
import { DESIGN_TOKENS } from '../../src/lib/theme';
import { useAuth } from '../../src/hooks/useAuth';
import {
  PlanArchitectService,
  type InvestigationQuestion,
  type PlanResult,
  type StructuredMainTask,
} from '../../src/lib/plan-architect.service';
import { persistGoalWithTaskTree, type PersistGoalTaskInput } from '../../src/lib/goal-persistence';

type WizardStep = 'PROMPT' | 'QUESTIONS' | 'GENERATING' | 'REVIEW' | 'LAUNCHED';

export default function CreateGoalAiWizard() {
  const router = useRouter();
  const { user } = useAuth();

  const [step, setStep] = useState<WizardStep>('PROMPT');
  const [goalPrompt, setGoalPrompt] = useState('');
  const [questions, setQuestions] = useState<InvestigationQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Tuner & Review State
  const [planResult, setPlanResult] = useState<PlanResult | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [tunerDuration, setTunerDuration] = useState(90);
  const [tunerDifficulty, setTunerDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [createdGoalId, setCreatedGoalId] = useState<string | null>(null);

  // Step 1: Submit Prompt and run Investigation
  const handleStartInvestigation = async () => {
    if (!goalPrompt.trim()) {
      setError('Please enter a goal description.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const inv = await PlanArchitectService.investigateGoal(goalPrompt.trim());
      if (inv.questions && inv.questions.length > 0) {
        setQuestions(inv.questions);
        setStep('QUESTIONS');
      } else {
        // Direct plan generation if no clarification needed
        await handleGeneratePlan();
      }
    } catch (err) {
      console.warn('Investigation error:', err);
      // Proceed gracefully to plan generation
      await handleGeneratePlan();
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Answer Adaptive Questions & Trigger Plan Generation
  const handleAnswerChange = (qId: string, val: string) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  const handleGeneratePlan = async () => {
    setLoading(true);
    setStep('GENERATING');
    setError(null);

    try {
      const plan = await PlanArchitectService.generatePlan(
        goalPrompt.trim(),
        answers,
        { durationDays: tunerDuration },
      );
      setPlanResult(plan);
      setGoalTitle(plan.plan?.goal_summary || goalPrompt.trim());
      if (plan.plan?.estimated_total_days) {
        setTunerDuration(plan.plan.estimated_total_days);
      }
      setStep('REVIEW');
    } catch (err) {
      console.error('Plan generation error:', err);
      setError((err as Error).message || 'Failed to generate plan');
      setStep('QUESTIONS');
    } finally {
      setLoading(false);
    }
  };

  // Step 4: Review / Tuner -> Launch Celebration
  const calculatedPoints = Math.max(
    100,
    tunerDuration * (tunerDifficulty === 'hard' ? 150 : tunerDifficulty === 'easy' ? 50 : 100),
  );

  const handleLaunchPlan = async () => {
    setLoading(true);
    setError(null);

    const userId = user?.id || 'default-user';

    // Map main tasks and subtasks into flat persist format
    const tasksToPersist: PersistGoalTaskInput[] = [];

    if (planResult?.main_tasks && planResult.main_tasks.length > 0) {
      planResult.main_tasks.forEach((mainTask: StructuredMainTask, idx: number) => {
        tasksToPersist.push({
          id: mainTask.id,
          title: mainTask.task,
          frequency: mainTask.frequency || 'daily',
          impact_weight: mainTask.impact_weight || 4,
          completion_criteria: mainTask.completion_criteria,
          task_type: 'main',
          sort_order: idx * 10,
        });

        if (mainTask.subtasks) {
          mainTask.subtasks.forEach((sub, sIdx) => {
            tasksToPersist.push({
              id: sub.id,
              title: sub.task,
              frequency: sub.frequency || 'daily',
              impact_weight: sub.impact_weight || 2,
              time_required_minutes: sub.time_required_minutes || 20,
              completion_criteria: sub.completion_criteria,
              parent_task_id: mainTask.id,
              task_type: 'sub',
              sort_order: idx * 10 + sIdx + 1,
              is_two_minute_task: sub.is_two_minute_task,
            });
          });
        }
      });
    } else {
      // Default fallback tasks
      tasksToPersist.push(
        {
          title: 'Daily Core Routine',
          frequency: 'daily',
          impact_weight: 4,
          completion_criteria: 'Spend 30 minutes executing main action.',
        },
        {
          title: '2-minute Daily Momentum Starter',
          frequency: 'daily',
          impact_weight: 1,
          time_required_minutes: 2,
          is_two_minute_task: true,
          completion_criteria: 'Review today goals checklist.',
        },
      );
    }

    try {
      const result = await persistGoalWithTaskTree({
        userId,
        title: goalTitle.trim() || goalPrompt.trim(),
        targetPoints: calculatedPoints,
        totalDays: tunerDuration,
        aiSummary: planResult?.ai_summary,
        tasks: tasksToPersist,
      });

      setCreatedGoalId(result.goal.id);
      setStep('LAUNCHED');
    } catch (err) {
      console.error('Persist error:', err);
      setError((err as Error).message || 'Failed to save goal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            if (step === 'QUESTIONS') setStep('PROMPT');
            else if (step === 'REVIEW') setStep('QUESTIONS');
            else router.back();
          }}
        >
          <ArrowLeft size={20} color={DESIGN_TOKENS.colors.primaryText} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Goal Architect</Text>
        <TouchableOpacity
          style={styles.manualSwitchBtn}
          onPress={() => router.push('/create-goal/manual')}
          accessibilityRole="button"
          accessibilityLabel="Switch to Manual Goal Creation"
        >
          <Text style={styles.manualSwitchText}>Manual</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
        {/* Step 1: Goal Prompt */}
        {step === 'PROMPT' && (
          <View style={styles.stepContainer}>
            <View style={styles.iconCircle}>
              <Wand2 size={32} color={DESIGN_TOKENS.colors.primaryAccent} />
            </View>
            <Text style={styles.stepTitle}>What is your big goal?</Text>
            <Text style={styles.stepDesc}>
              State your target in plain words. Our AI evaluator will analyze
              feasibility, ask smart clarifying questions, and design your daily execution path.
            </Text>

            <TextInput
              style={styles.largeInput}
              placeholder="e.g. Run a 10K marathon conditioning program in 90 days..."
              placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
              value={goalPrompt}
              onChangeText={setGoalPrompt}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={handleStartInvestigation}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Investigate & Plan</Text>
                  <Sparkles size={18} color="#ffffff" />
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Step 2: Adaptive Clarification Questions */}
        {step === 'QUESTIONS' && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Refine Your Strategy</Text>
            <Text style={styles.stepDesc}>
              Answer a few questions so we can calibrate the workload and difficulty to your life.
            </Text>

            {questions.map((q) => (
              <View key={q.id} style={styles.questionCard}>
                <Text style={styles.questionText}>{q.question}</Text>
                {q.options && q.options.length > 0 ? (
                  <View style={styles.optionsWrap}>
                    {q.options.map((opt) => {
                      const isChosen = answers[q.id] === opt;
                      return (
                        <TouchableOpacity
                          key={opt}
                          style={[styles.optionChip, isChosen && styles.optionChipActive]}
                          onPress={() => handleAnswerChange(q.id, opt)}
                        >
                          <Text
                            style={[
                              styles.optionChipText,
                              isChosen && styles.optionChipTextActive,
                            ]}
                          >
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : (
                  <TextInput
                    style={styles.singleLineInput}
                    placeholder="Your answer..."
                    placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
                    value={answers[q.id] || ''}
                    onChangeText={(val) => handleAnswerChange(q.id, val)}
                  />
                )}
              </View>
            ))}

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={handleGeneratePlan}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Generate My Plan</Text>
                  <ArrowRight size={18} color="#ffffff" />
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Step 3: Generating Plan Animation */}
        {step === 'GENERATING' && (
          <View style={styles.generatingContainer}>
            <ActivityIndicator size="large" color={DESIGN_TOKENS.colors.primaryAccent} />
            <Text style={styles.generatingTitle}>Architecting Your Plan...</Text>
            <Text style={styles.generatingSub}>
              Synthesizing milestones, daily habits, and difficulty calibration.
            </Text>
          </View>
        )}

        {/* Step 4: Plan Review & Tuner */}
        {step === 'REVIEW' && planResult && (
          <View style={styles.stepContainer}>
            <View style={styles.aiBadgeRow}>
              <Sparkles size={16} color={DESIGN_TOKENS.colors.primaryAccent} />
              <Text style={styles.aiBadgeText}>AI Plan Architect</Text>
            </View>

            <Text style={styles.stepTitle}>Review & Fine-Tune</Text>

            {/* Editable Title */}
            <View style={styles.fieldBox}>
              <Text style={styles.fieldLabel}>Goal Title</Text>
              <TextInput
                style={styles.singleLineInput}
                value={goalTitle}
                onChangeText={setGoalTitle}
              />
            </View>

            {/* Tuner Controls */}
            <View style={styles.tunerCard}>
              <View style={styles.tunerHeader}>
                <Sliders size={18} color={DESIGN_TOKENS.colors.primaryAccent} />
                <Text style={styles.tunerTitle}>Plan Tuner</Text>
              </View>

              {/* Duration Tuner */}
              <Text style={styles.tunerSub}>Duration: {tunerDuration} Days</Text>
              <View style={styles.durationOptions}>
                {[30, 60, 90, 180].map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={[
                      styles.durationBtn,
                      tunerDuration === d && styles.durationBtnActive,
                    ]}
                    onPress={() => setTunerDuration(d)}
                  >
                    <Text
                      style={[
                        styles.durationBtnText,
                        tunerDuration === d && styles.durationBtnTextActive,
                      ]}
                    >
                      {d}d
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Difficulty Tuner */}
              <Text style={[styles.tunerSub, { marginTop: 12 }]}>Difficulty</Text>
              <View style={styles.diffOptions}>
                {(['easy', 'medium', 'hard'] as const).map((diff) => (
                  <TouchableOpacity
                    key={diff}
                    style={[
                      styles.diffBtn,
                      tunerDifficulty === diff && styles.diffBtnActive,
                    ]}
                    onPress={() => setTunerDifficulty(diff)}
                  >
                    <Text
                      style={[
                        styles.diffBtnText,
                        tunerDifficulty === diff && styles.diffBtnTextActive,
                      ]}
                    >
                      {diff}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.pointsBadge}>
                <Zap size={16} color="#eab308" />
                <Text style={styles.pointsBadgeText}>
                  Target Points: {calculatedPoints} pts
                </Text>
              </View>
            </View>

            {/* Tasks Preview */}
            <Text style={styles.tasksPreviewTitle}>Architected Tasks</Text>
            {planResult.main_tasks?.map((main) => (
              <View key={main.id} style={styles.previewMainCard}>
                <Text style={styles.previewMainTitle}>{main.task}</Text>
                <Text style={styles.previewCriteria}>{main.completion_criteria}</Text>
                {main.subtasks?.map((sub) => (
                  <View key={sub.id} style={styles.previewSubRow}>
                    <CheckCircle2 size={14} color={DESIGN_TOKENS.colors.primaryAccent} />
                    <Text style={styles.previewSubText}>{sub.task}</Text>
                    {sub.is_two_minute_task && (
                      <Text style={styles.twoMinBadge}>2m</Text>
                    )}
                  </View>
                ))}
              </View>
            ))}

            <TouchableOpacity
              style={[styles.primaryBtn, styles.launchBtn]}
              onPress={handleLaunchPlan}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Lock In & Launch</Text>
                  <Sparkles size={18} color="#ffffff" />
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Step 5: Launch Celebration */}
        {step === 'LAUNCHED' && (
          <View style={styles.celebrationContainer}>
            <View style={styles.celebrationIcon}>
              <CheckCircle2 size={64} color={DESIGN_TOKENS.colors.success} />
            </View>
            <Text style={styles.celebrationTitle}>Goal Activated!</Text>
            <Text style={styles.celebrationSub}>
              Your AI-designed journey is live. Build daily consistency, protect your streak,
              and watch your progress compound.
            </Text>

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => {
                if (createdGoalId) {
                  router.replace({
                    pathname: '/goal/[id]',
                    params: { id: createdGoalId },
                  });
                } else {
                  router.replace('/(tabs)/goals');
                }
              }}
            >
              <Text style={styles.primaryBtnText}>Go to Goal Dashboard</Text>
              <ArrowRight size={18} color="#ffffff" />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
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
    paddingVertical: 14,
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
  manualSwitchBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  manualSwitchText: {
    fontSize: 12,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryAccent,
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
    paddingBottom: 60,
  },
  stepContainer: {
    gap: 16,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0, 151, 178, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
    textAlign: 'center',
  },
  stepDesc: {
    fontSize: 14,
    color: DESIGN_TOKENS.colors.secondaryText,
    textAlign: 'center',
    lineHeight: 20,
  },
  largeInput: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    padding: 16,
    color: DESIGN_TOKENS.colors.primaryText,
    fontSize: 15,
    minHeight: 120,
  },
  singleLineInput: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: DESIGN_TOKENS.colors.primaryText,
    fontSize: 15,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    marginTop: 8,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  launchBtn: {
    backgroundColor: DESIGN_TOKENS.colors.success,
  },
  questionCard: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    gap: 10,
  },
  questionText: {
    fontSize: 14,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  optionChipActive: {
    backgroundColor: 'rgba(0, 151, 178, 0.25)',
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
  },
  optionChipText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  optionChipTextActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '600',
  },
  generatingContainer: {
    paddingVertical: 80,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  generatingTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  generatingSub: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.secondaryText,
    textAlign: 'center',
    maxWidth: 260,
  },
  aiBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
  },
  aiBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryAccent,
    textTransform: 'uppercase',
  },
  fieldBox: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  tunerCard: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    gap: 8,
  },
  tunerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  tunerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  tunerSub: {
    fontSize: 12,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  durationOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  durationBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  durationBtnActive: {
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
    backgroundColor: 'rgba(0, 151, 178, 0.2)',
  },
  durationBtnText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  durationBtnTextActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '700',
  },
  diffOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  diffBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  diffBtnActive: {
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
    backgroundColor: 'rgba(0, 151, 178, 0.2)',
  },
  diffBtnText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.secondaryText,
    textTransform: 'capitalize',
  },
  diffBtnTextActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '700',
  },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(234, 179, 8, 0.1)',
    padding: 10,
    borderRadius: 10,
    marginTop: 6,
  },
  pointsBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#eab308',
  },
  tasksPreviewTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
    marginTop: 6,
  },
  previewMainCard: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    gap: 6,
  },
  previewMainTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  previewCriteria: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  previewSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 8,
    paddingTop: 4,
  },
  previewSubText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.primaryText,
    flex: 1,
  },
  twoMinBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#eab308',
    backgroundColor: 'rgba(234, 179, 8, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  celebrationContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 16,
  },
  celebrationIcon: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  celebrationTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  celebrationSub: {
    fontSize: 14,
    color: DESIGN_TOKENS.colors.secondaryText,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 280,
  },
});
