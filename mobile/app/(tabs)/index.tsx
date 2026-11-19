// mobile/app/(tabs)/index.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  PlusCircle,
  ClipboardCheck,
  Timer,
  Trophy,
  ArrowRight,
  Sparkles,
} from 'lucide-react-native';
import { useAuth } from '../../src/hooks/useAuth';
import { useTranslation } from '../../src/hooks/useTranslation';
import { useGoals } from '../../src/hooks/useGoals';
import { GoalCard } from '../../src/components/GoalCard';
import { DailyFocusCard } from '../../src/components/DailyFocusCard';
import { DESIGN_TOKENS } from '../../src/lib/theme';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { t, language } = useTranslation();
  const isArabic = language === 'ar';

  const { goals, loading, refreshGoals } = useGoals();
  const [refreshing, setRefreshing] = useState(false);

  // Dual-Mode Box State: "new-goal" | "daily-log"
  const [mode, setMode] = useState<'daily-log' | 'new-goal'>('daily-log');
  const [quickGoalText, setQuickGoalText] = useState('');
  const [selectedGoalIds, setSelectedGoalIds] = useState<string[]>([]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshGoals();
    setRefreshing(false);
  };

  const toggleSelectGoal = (id: string) => {
    setSelectedGoalIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleLaunchDailyLog = () => {
    router.push({
      pathname: '/progress-log',
      params: {
        goalIds: selectedGoalIds.length > 0 ? selectedGoalIds.join(',') : undefined,
      },
    });
  };

  const handleCreateNewGoal = () => {
    if (quickGoalText.trim()) {
      // In M4, routes to goal wizard with prepopulated text
      router.push({
        pathname: '/create-goal',
        params: { initialPrompt: quickGoalText.trim() },
      });
    } else {
      router.push('/create-goal');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 16) }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={DESIGN_TOKENS.colors.primaryAccent}
          />
        }
      >
        {/* Brand & Greeting Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>METRIX</Text>
            <Text style={styles.brandSubtitle}>
              {isArabic
                ? 'الالتزام بالمسار اليومي هو سر الوصول إلى غايتك'
                : 'Daily consistency is the secret to reaching your ambition'}
            </Text>
          </View>
          {user?.email && (
            <Text style={styles.userBadge} numberOfLines={1}>
              {user.email.split('@')[0]}
            </Text>
          )}
        </View>

        {/* Action Shortcuts: Focus Mode & Milestone Modal */}
        <View style={styles.shortcutsRow}>
          <TouchableOpacity
            style={styles.shortcutCard}
            onPress={() => router.push('/focus-mode')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Open Focus Mode Pomodoro Timer"
          >
            <View style={[styles.shortcutIconWrap, { backgroundColor: 'rgba(0, 151, 178, 0.15)' }]}>
              <Timer size={18} color={DESIGN_TOKENS.colors.primaryAccent} />
            </View>
            <View style={styles.shortcutTextWrap}>
              <Text style={styles.shortcutTitle}>
                {isArabic ? 'جلسة تركيز' : 'Focus Timer'}
              </Text>
              <Text style={styles.shortcutSubtitle}>
                {isArabic ? 'تقنية بومودورو' : 'Pomodoro'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shortcutCard}
            onPress={() => router.push('/milestone-modal')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Open Milestone Celebration Modal"
          >
            <View style={[styles.shortcutIconWrap, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
              <Trophy size={18} color="#f59e0b" />
            </View>
            <View style={styles.shortcutTextWrap}>
              <Text style={styles.shortcutTitle}>
                {isArabic ? 'توثيق إنجاز' : 'Log Milestone'}
              </Text>
              <Text style={styles.shortcutSubtitle}>
                {isArabic ? 'احتفال بالصور' : 'Photo & Points'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Dual-Mode Box: Toggle between Daily Log and New Goal */}
        <View style={styles.dualModeContainer}>
          <View style={styles.modeToggleBar}>
            <TouchableOpacity
              style={[styles.modeTab, mode === 'daily-log' && styles.modeTabActive]}
              onPress={() => setMode('daily-log')}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'daily-log' }}
            >
              <ClipboardCheck
                size={16}
                color={mode === 'daily-log' ? DESIGN_TOKENS.colors.primaryAccent : DESIGN_TOKENS.colors.mutedText}
              />
              <Text style={[styles.modeTabText, mode === 'daily-log' && styles.modeTabTextActive]}>
                {isArabic ? 'سجل الإنجاز اليومي' : 'Daily Log'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeTab, mode === 'new-goal' && styles.modeTabActive]}
              onPress={() => setMode('new-goal')}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'new-goal' }}
            >
              <PlusCircle
                size={16}
                color={mode === 'new-goal' ? DESIGN_TOKENS.colors.primaryAccent : DESIGN_TOKENS.colors.mutedText}
              />
              <Text style={[styles.modeTabText, mode === 'new-goal' && styles.modeTabTextActive]}>
                {isArabic ? 'هدف جديد' : 'New Goal'}
              </Text>
            </TouchableOpacity>
          </View>

          {mode === 'daily-log' ? (
            <View style={styles.modeBody}>
              <Text style={styles.modeInstruction}>
                {isArabic
                  ? 'اختر الأهداف التي أنجزت مهامها اليوم للتوثيق:'
                  : 'Select active goals to log progress and verify tasks:'}
              </Text>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
                {goals.map((g) => {
                  const selected = selectedGoalIds.includes(g.id);
                  return (
                    <TouchableOpacity
                      key={g.id}
                      style={[styles.goalChip, selected && styles.goalChipSelected]}
                      onPress={() => toggleSelectGoal(g.id)}
                    >
                      <Text style={[styles.goalChipText, selected && styles.goalChipTextSelected]}>
                        {g.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <TouchableOpacity
                style={styles.modeActionBtn}
                onPress={handleLaunchDailyLog}
              >
                <Text style={styles.modeActionText}>
                  {isArabic ? 'فتح نموذج التوثيق اليومي' : 'Open Progress Check-in'}
                </Text>
                <ArrowRight size={16} color="#ffffff" />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.modeBody}>
              <Text style={styles.modeInstruction}>
                {isArabic
                  ? 'ما هو الهدف الكبير الذي تريد تحقيقه؟'
                  : 'What ambitious goal would you like to build?'}
              </Text>

              <TextInput
                style={styles.goalPromptInput}
                value={quickGoalText}
                onChangeText={setQuickGoalText}
                placeholder={
                  isArabic
                    ? 'مثال: إطلاق مشروعي التقني، تعلم لغة جديدة، خفض الوزن...'
                    : 'e.g. Launch my tech product, master React Native, run 10k...'
                }
                placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
              />

              <TouchableOpacity
                style={styles.modeActionBtn}
                onPress={handleCreateNewGoal}
              >
                <Sparkles size={16} color="#ffffff" />
                <Text style={styles.modeActionText}>
                  {isArabic ? 'بدء بناء خطة الهدف' : 'Architect Goal Plan'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Daily Focus Coaching Card */}
        <DailyFocusCard />

        {/* Recent Goals Grid Section */}
        <View style={styles.recentGoalsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {isArabic ? 'أهدافي النشطة' : 'Recent Goals'}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/goals')}>
              <Text style={styles.seeAllText}>
                {isArabic ? 'عرض الكل' : 'View All'}
              </Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator
              size="large"
              color={DESIGN_TOKENS.colors.primaryAccent}
              style={{ marginVertical: 20 }}
            />
          ) : goals.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>
                {isArabic ? 'لا توجد أهداف نشطة حالياً' : 'No active goals yet'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {isArabic
                  ? 'ابدأ بصياغة هدفك الأول لتتبع تقدمك اليومي'
                  : 'Start architecting your first goal to track progress daily'}
              </Text>
            </View>
          ) : (
            <View style={styles.goalsList}>
              {goals.slice(0, 4).map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onPress={() => {
                    // Navigate to goal detail or goals tab
                    router.push('/(tabs)/goals');
                  }}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    marginTop: 8,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
    letterSpacing: 1.5,
  },
  brandSubtitle: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.mutedText,
    marginTop: 2,
    maxWidth: 240,
  },
  userBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryAccent,
    backgroundColor: 'rgba(0, 151, 178, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 151, 178, 0.25)',
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  shortcutCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    gap: 10,
  },
  shortcutIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shortcutTextWrap: {
    flex: 1,
  },
  shortcutTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  shortcutSubtitle: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.mutedText,
    marginTop: 1,
  },
  dualModeContainer: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    padding: 12,
    marginBottom: 16,
  },
  modeToggleBar: {
    flexDirection: 'row',
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  modeTabActive: {
    backgroundColor: DESIGN_TOKENS.colors.cardSurface,
  },
  modeTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.mutedText,
  },
  modeTabTextActive: {
    color: DESIGN_TOKENS.colors.primaryText,
  },
  modeBody: {
    marginTop: 12,
  },
  modeInstruction: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.mutedText,
    marginBottom: 10,
  },
  chipsScroll: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  goalChip: {
    backgroundColor: DESIGN_TOKENS.colors.cardSurface,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  goalChipSelected: {
    backgroundColor: 'rgba(0, 151, 178, 0.2)',
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
  },
  goalChipText: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.primaryText,
  },
  goalChipTextSelected: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '700',
  },
  goalPromptInput: {
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: DESIGN_TOKENS.colors.primaryText,
    fontSize: 13,
    marginBottom: 12,
  },
  modeActionBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    borderRadius: 10,
    paddingVertical: 10,
    gap: 6,
  },
  modeActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  recentGoalsSection: {
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  seeAllText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '600',
  },
  goalsList: {},
  emptyState: {
    backgroundColor: DESIGN_TOKENS.colors.cardSurface,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.mutedText,
    textAlign: 'center',
  },
});
