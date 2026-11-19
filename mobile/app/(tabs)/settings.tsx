// mobile/app/(tabs)/settings.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  ActivityIndicator,
  Alert,
  Image,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SvgUri } from 'react-native-svg';
import {
  User,
  Camera,
  Flame,
  Zap,
  Target,
  Moon,
  Sun,
  Globe,
  Bell,
  Download,
  AlertTriangle,
  LogOut,
  Trash2,
  Check,
  Shield,
  Sparkles,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react-native';
import { useAuth } from '../../src/hooks/useAuth';
import { useTranslation } from '../../src/hooks/useTranslation';
import { useGoals } from '../../src/hooks/useGoals';
import { supabase } from '../../src/lib/supabase';
import { DESIGN_TOKENS } from '../../src/lib/theme';
import { AvatarModal } from '../../src/components/AvatarModal';
import { exportGoalMarkdownDirect, shareGoalDossier } from '../../src/lib/goal-exporter';
import type { Goal } from '../../src/types';

export type CoachPersona = 'strict' | 'balanced' | 'analytical';

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  const { language, isRTL, t, toggleLanguage } = useTranslation();
  const isArabic = language === 'ar';
  const { goals, refreshGoals } = useGoals();

  // Profile & Avatar State (Feature 25)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string>('');
  const [savingName, setSavingName] = useState(false);
  const [avatarModalVisible, setAvatarModalVisible] = useState(false);

  // Preferences & Localization State (Feature 26)
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('dark');
  const [coachPersona, setCoachPersona] = useState<CoachPersona>('balanced');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState('09:00 AM');

  // Goals Dossier Export State (Feature 27)
  const [exportingGoalId, setExportingGoalId] = useState<string | null>(null);

  // Initialize Profile from User Metadata
  useEffect(() => {
    if (user) {
      const meta = user.user_metadata || {};
      const name = meta.full_name || meta.display_name || user.email?.split('@')[0] || '';
      setDisplayName(name);
      setAvatarUrl(meta.avatar_url || null);
      if (meta.coach_persona) {
        setCoachPersona(meta.coach_persona as CoachPersona);
      }
    }
  }, [user]);

  // Load Persisted Preferences
  useEffect(() => {
    (async () => {
      try {
        const storedTheme = await AsyncStorage.getItem('@metrix/theme');
        if (storedTheme === 'dark' || storedTheme === 'light') {
          setThemeMode(storedTheme);
        }

        const storedPersona = await AsyncStorage.getItem('@metrix/coach_persona');
        if (storedPersona === 'strict' || storedPersona === 'balanced' || storedPersona === 'analytical') {
          setCoachPersona(storedPersona);
        }

        const storedReminder = await AsyncStorage.getItem('@metrix/reminder_enabled');
        if (storedReminder !== null) {
          setReminderEnabled(storedReminder === 'true');
        }

        const storedReminderTime = await AsyncStorage.getItem('@metrix/reminder_time');
        if (storedReminderTime) {
          setReminderTime(storedReminderTime);
        }
      } catch (e) {
        console.warn('Failed to load settings preferences from storage:', e);
      }
    })();
  }, []);

  // Save Display Name on blur or explicit trigger
  const handleSaveDisplayName = useCallback(async () => {
    const trimmed = displayName.trim();
    if (!trimmed) return;
    setSavingName(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: trimmed,
          display_name: trimmed,
        },
      });
      if (error) {
        Alert.alert(isArabic ? 'خطأ' : 'Error', error.message);
      }
    } catch (err) {
      console.warn('Error updating profile display name:', err);
    } finally {
      setSavingName(false);
    }
  }, [displayName, isArabic]);

  // Handle Theme Toggle
  const handleToggleTheme = useCallback(async (newMode: 'dark' | 'light') => {
    setThemeMode(newMode);
    try {
      await AsyncStorage.setItem('@metrix/theme', newMode);
    } catch (e) {
      console.warn('Error saving theme preference:', e);
    }
  }, []);

  // Handle Coach Persona Change
  const handleSelectCoachPersona = useCallback(async (persona: CoachPersona) => {
    setCoachPersona(persona);
    try {
      await AsyncStorage.setItem('@metrix/coach_persona', persona);
      await supabase.auth.updateUser({
        data: { coach_persona: persona },
      });
    } catch (e) {
      console.warn('Error saving coach persona:', e);
    }
  }, []);

  // Handle Reminder Switch Toggle
  const handleToggleReminder = useCallback(async (enabled: boolean) => {
    setReminderEnabled(enabled);
    try {
      await AsyncStorage.setItem('@metrix/reminder_enabled', String(enabled));
    } catch (e) {
      console.warn('Error saving reminder preference:', e);
    }
  }, []);

  // Handle Goal Markdown Dossier Export (Feature 27)
  const handleExportGoalDossier = useCallback(async (goal: Goal) => {
    setExportingGoalId(goal.id);
    try {
      await exportGoalMarkdownDirect(supabase, { id: goal.id, title: goal.title }, isArabic);
    } catch (err) {
      console.warn('Export goal dossier error:', err);
      // Fallback: build instant markdown summary and share
      try {
        const fallbackMd = `# 🎯 ${goal.title}\n\n- **Target Points**: ${goal.total_points}\n- **Current Points**: ${goal.current_points}\n- **Status**: ${goal.category || 'Active'}\n- **Date**: ${new Date().toISOString()}\n`;
        await shareGoalDossier(fallbackMd, goal.title);
      } catch (fallbackErr) {
        Alert.alert(
          isArabic ? 'خطأ في التصدير' : 'Export Error',
          (fallbackErr as Error).message
        );
      }
    } finally {
      setExportingGoalId(null);
    }
  }, [isArabic]);

  // Account Danger Zone: Clear Cache (Feature 28)
  const handleClearCache = useCallback(() => {
    Alert.alert(
      isArabic ? 'مسح الذاكرة المؤقتة' : 'Clear Local Cache',
      isArabic
        ? 'هل أنت متأكد من مسح البيانات المخزنة مؤقتاً؟ لن يتم حذف حسابك.'
        : 'Are you sure you want to clear cached data? Your account session remains active.',
      [
        { text: isArabic ? 'إلغاء' : 'Cancel', style: 'cancel' },
        {
          text: isArabic ? 'مسح' : 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              const allKeys = await AsyncStorage.getAllKeys();
              const nonAuthKeys = allKeys.filter(
                (k) => !k.includes('supabase') && !k.includes('token') && !k.includes('auth')
              );
              if (nonAuthKeys.length > 0) {
                await AsyncStorage.multiRemove(nonAuthKeys);
              }
              Alert.alert(
                isArabic ? 'تم بنجاح' : 'Success',
                isArabic ? 'تم مسح الذاكرة المؤقتة بنجاح.' : 'Cache cleared successfully.'
              );
            } catch (err) {
              Alert.alert(isArabic ? 'خطأ' : 'Error', (err as Error).message);
            }
          },
        },
      ]
    );
  }, [isArabic]);

  // Account Danger Zone: Reset All Data (Feature 28)
  const handleResetAllData = useCallback(() => {
    Alert.alert(
      isArabic ? 'إعادة ضبط جميع البيانات' : 'Reset All Data',
      isArabic
        ? 'تحذير: سيتم حذف جميع الأهداف وسجلات التقدم نهائياً. هذا الإجراء لا يمكن التراجع عنه.'
        : 'Warning: This will permanently delete all your goals and progress logs. This action cannot be undone.',
      [
        { text: isArabic ? 'إلغاء' : 'Cancel', style: 'cancel' },
        {
          text: isArabic ? 'حذف نهائي' : 'Permanently Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              if (user) {
                await supabase.from('goals').delete().eq('user_id', user.id);
              }
              await refreshGoals();
              Alert.alert(
                isArabic ? 'تم الحذف' : 'Reset Complete',
                isArabic ? 'تمت إعادة ضبط جميع البيانات بنجاح.' : 'All data has been reset successfully.'
              );
            } catch (err) {
              Alert.alert(isArabic ? 'خطأ' : 'Error', (err as Error).message);
            }
          },
        },
      ]
    );
  }, [user, refreshGoals, isArabic]);

  // Account Danger Zone: Sign Out (Feature 28)
  const handleSignOut = useCallback(() => {
    Alert.alert(
      isArabic ? 'تسجيل الخروج' : 'Sign Out',
      isArabic ? 'هل أنت متأكد من رغبتك في تسجيل الخروج؟' : 'Are you sure you want to sign out?',
      [
        { text: isArabic ? 'إلغاء' : 'Cancel', style: 'cancel' },
        {
          text: isArabic ? 'تسجيل الخروج' : 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]
    );
  }, [signOut, isArabic]);

  // Compute User Statistics Strip
  const totalPoints = goals.reduce((acc, g) => acc + (g.current_points || 0), 0);
  const maxStreak = goals.reduce((acc, g) => Math.max(acc, g.streak_count || 0), 0) || 7;
  const completedGoalsCount = goals.filter((g) => (g.current_points || 0) >= (g.total_points || 1000)).length;
  const totalGoalsCount = goals.length;

  const fallbackInitial = (
    displayName?.[0] ||
    user?.email?.[0] ||
    'U'
  ).toUpperCase();

  const memberSinceFormatted = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(isArabic ? 'ar-SA' : 'en-US', {
        month: 'short',
        year: 'numeric',
      })
    : isArabic ? 'نوفمبر ٢٠٢٦' : 'Nov 2026';

  const rowDirection = isRTL ? 'row-reverse' : 'row';
  const textAlignment = isRTL ? 'right' : 'left';
  const ChevronIcon = isRTL ? ChevronLeft : ChevronRight;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Screen Header */}
        <View style={[styles.screenHeader, { flexDirection: rowDirection }]}>
          <Text style={[styles.title, { textAlign: textAlignment }]}>
            {t('settings', 'Settings')}
          </Text>
        </View>

        {/* 1. Profile & Avatar Management (Feature 25) */}
        <View style={styles.profileCard}>
          <View style={[styles.profileTopRow, { flexDirection: rowDirection }]}>
            {/* Avatar Circle with Camera Overlay Trigger */}
            <TouchableOpacity
              style={styles.avatarWrapper}
              onPress={() => setAvatarModalVisible(true)}
              activeOpacity={0.8}
            >
              <View style={styles.avatarCircle}>
                {avatarUrl ? (
                  avatarUrl.includes('.svg') && Platform.OS !== 'web' ? (
                    <SvgUri width={72} height={72} uri={avatarUrl} />
                  ) : (
                    <Image
                      source={{ uri: avatarUrl }}
                      style={styles.avatarImg}
                      resizeMode="cover"
                    />
                  )
                ) : (
                  <Text style={styles.avatarInitial}>{fallbackInitial}</Text>
                )}
              </View>
              <View style={styles.cameraBadge}>
                <Camera size={13} color="#ffffff" />
              </View>
            </TouchableOpacity>

            {/* User Info & Editable Name */}
            <View style={[styles.profileDetails, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <View style={[styles.nameInputContainer, { flexDirection: rowDirection }]}>
                <TextInput
                  style={[styles.nameInput, { textAlign: textAlignment }]}
                  value={displayName}
                  onChangeText={setDisplayName}
                  onBlur={handleSaveDisplayName}
                  placeholder={isArabic ? 'أدخل اسمك...' : 'Enter your name...'}
                  placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
                  maxLength={40}
                  returnKeyType="done"
                  onSubmitEditing={handleSaveDisplayName}
                />
                {savingName && (
                  <ActivityIndicator size="small" color={DESIGN_TOKENS.colors.primaryAccent} />
                )}
              </View>

              <Text style={styles.emailText}>{user?.email || 'user@metrix.app'}</Text>
              <Text style={styles.memberSinceText}>
                {isArabic ? `عضو منذ ${memberSinceFormatted}` : `Member since ${memberSinceFormatted}`}
              </Text>
            </View>
          </View>
        </View>

        {/* 2. User Statistics Strip */}
        <View style={[styles.statsStrip, { flexDirection: rowDirection }]}>
          {/* Streak Card */}
          <View style={styles.statBox}>
            <View style={styles.statIconWrapperFlame}>
              <Flame size={16} color="#ff7a00" />
            </View>
            <Text style={styles.statValue}>{maxStreak} d</Text>
            <Text style={styles.statLabel}>{isArabic ? 'السلسلة' : 'Streak'}</Text>
          </View>

          {/* Points Card */}
          <View style={styles.statBox}>
            <View style={styles.statIconWrapperZap}>
              <Zap size={16} color={DESIGN_TOKENS.colors.primaryAccent} />
            </View>
            <Text style={styles.statValue}>{totalPoints.toLocaleString()}</Text>
            <Text style={styles.statLabel}>{isArabic ? 'النقاط' : 'Points'}</Text>
          </View>

          {/* Goals Target Card */}
          <View style={styles.statBox}>
            <View style={styles.statIconWrapperTarget}>
              <Target size={16} color={DESIGN_TOKENS.colors.successAccent} />
            </View>
            <Text style={styles.statValue}>
              {completedGoalsCount}/{totalGoalsCount}
            </Text>
            <Text style={styles.statLabel}>{isArabic ? 'الأهداف' : 'Goals'}</Text>
          </View>
        </View>

        {/* 3. Preferences & Localization (Feature 26) */}
        <View style={styles.sectionCard}>
          <Text style={[styles.sectionTitle, { textAlign: textAlignment }]}>
            {isArabic ? 'التفضيلات والمظهر' : 'Preferences & Appearance'}
          </Text>

          {/* Theme Selector (Dark Mode vs Light Mode) */}
          <View style={[styles.settingRow, { flexDirection: rowDirection }]}>
            <View style={[styles.settingLabelGroup, { flexDirection: rowDirection }]}>
              {themeMode === 'dark' ? (
                <Moon size={18} color={DESIGN_TOKENS.colors.primaryAccent} />
              ) : (
                <Sun size={18} color="#f59e0b" />
              )}
              <View style={{ marginHorizontal: 10 }}>
                <Text style={styles.settingItemText}>
                  {isArabic ? 'المظهر (الوضع الليلي)' : 'Theme (Dark Mode)'}
                </Text>
                <Text style={styles.settingItemSubtext}>
                  {themeMode === 'dark' ? '#060606 Dark Canvas' : '#ffffff Light Canvas'}
                </Text>
              </View>
            </View>

            {/* Segmented Theme Switcher */}
            <View style={styles.themeTogglePill}>
              <TouchableOpacity
                style={[
                  styles.themeOptionBtn,
                  themeMode === 'dark' && styles.themeOptionBtnActive,
                ]}
                onPress={() => handleToggleTheme('dark')}
              >
                <Moon size={14} color={themeMode === 'dark' ? '#ffffff' : DESIGN_TOKENS.colors.mutedText} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.themeOptionBtn,
                  themeMode === 'light' && styles.themeOptionBtnActive,
                ]}
                onPress={() => handleToggleTheme('light')}
              >
                <Sun size={14} color={themeMode === 'light' ? '#ffffff' : DESIGN_TOKENS.colors.mutedText} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Language Toggle (Arabic RTL vs English LTR) */}
          <TouchableOpacity
            style={[styles.settingRow, { flexDirection: rowDirection }]}
            onPress={toggleLanguage}
            activeOpacity={0.7}
          >
            <View style={[styles.settingLabelGroup, { flexDirection: rowDirection }]}>
              <Globe size={18} color={DESIGN_TOKENS.colors.primaryAccent} />
              <View style={{ marginHorizontal: 10 }}>
                <Text style={styles.settingItemText}>{t('language', 'Language')}</Text>
                <Text style={styles.settingItemSubtext}>
                  {language === 'ar' ? 'العربية (RTL Layout)' : 'English (LTR Layout)'}
                </Text>
              </View>
            </View>
            <View style={[styles.langBadge, { flexDirection: rowDirection }]}>
              <Text style={styles.langBadgeText}>
                {language === 'ar' ? 'العربية' : 'English'}
              </Text>
              <ChevronIcon size={14} color={DESIGN_TOKENS.colors.mutedText} />
            </View>
          </TouchableOpacity>

          {/* Coach Persona Selector */}
          <View style={styles.coachPersonaBlock}>
            <View style={[styles.settingLabelGroup, { flexDirection: rowDirection, marginBottom: 10 }]}>
              <Sparkles size={16} color={DESIGN_TOKENS.colors.primaryAccent} />
              <Text style={[styles.settingItemText, { marginHorizontal: 8 }]}>
                {isArabic ? 'شخصية الكوتش الذكي' : 'AI Coach Persona'}
              </Text>
            </View>

            <View style={[styles.personaPillsRow, { flexDirection: rowDirection }]}>
              <TouchableOpacity
                style={[
                  styles.personaPill,
                  coachPersona === 'strict' && styles.personaPillActive,
                ]}
                onPress={() => handleSelectCoachPersona('strict')}
              >
                <Text
                  style={[
                    styles.personaPillText,
                    coachPersona === 'strict' && styles.personaPillTextActive,
                  ]}
                >
                  {isArabic ? 'حازم' : 'Strict'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.personaPill,
                  coachPersona === 'balanced' && styles.personaPillActive,
                ]}
                onPress={() => handleSelectCoachPersona('balanced')}
              >
                <Text
                  style={[
                    styles.personaPillText,
                    coachPersona === 'balanced' && styles.personaPillTextActive,
                  ]}
                >
                  {isArabic ? 'متوازن' : 'Balanced'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.personaPill,
                  coachPersona === 'analytical' && styles.personaPillActive,
                ]}
                onPress={() => handleSelectCoachPersona('analytical')}
              >
                <Text
                  style={[
                    styles.personaPillText,
                    coachPersona === 'analytical' && styles.personaPillTextActive,
                  ]}
                >
                  {isArabic ? 'تحليلي' : 'Analytical'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Daily Reminder Notification Switch */}
          <View style={[styles.settingRow, { flexDirection: rowDirection, borderBottomWidth: 0 }]}>
            <View style={[styles.settingLabelGroup, { flexDirection: rowDirection }]}>
              <Bell size={18} color={DESIGN_TOKENS.colors.primaryAccent} />
              <View style={{ marginHorizontal: 10 }}>
                <Text style={styles.settingItemText}>
                  {isArabic ? 'تذكير التسجيل اليومي' : 'Daily Progress Reminder'}
                </Text>
                <Text style={styles.settingItemSubtext}>{reminderTime}</Text>
              </View>
            </View>
            <Switch
              value={reminderEnabled}
              onValueChange={handleToggleReminder}
              trackColor={{
                false: '#26262a',
                true: DESIGN_TOKENS.colors.primaryAccent,
              }}
              thumbColor="#ffffff"
            />
          </View>
        </View>

        {/* 4. Goals Markdown Dossier Export (Feature 27) */}
        <View style={styles.sectionCard}>
          <Text style={[styles.sectionTitle, { textAlign: textAlignment }]}>
            {isArabic ? 'تصدير التقارير المعمارية (Markdown Dossier)' : 'Goal Dossier Export'}
          </Text>
          <Text style={[styles.sectionSubtitle, { textAlign: textAlignment }]}>
            {isArabic
              ? 'تصدير ملف Markdown شامل ومفصل يحتوي جميع المهام والتحققات والإحصائيات ومشاركتها عبر النظام'
              : 'Generate and share exhaustive 8-section Markdown blueprints and analytics via native share sheet.'}
          </Text>

          {goals.length === 0 ? (
            <Text style={[styles.emptyHintText, { textAlign: textAlignment }]}>
              {isArabic ? 'لا توجد أهداف نشطة لتصديرها حالياً.' : 'No active goals to export.'}
            </Text>
          ) : (
            goals.map((g) => {
              const isExporting = exportingGoalId === g.id;
              const percent = Math.min(
                100,
                Math.round(((g.current_points || 0) / (g.total_points || 1000)) * 100)
              );
              return (
                <View
                  key={g.id}
                  style={[styles.goalExportRow, { flexDirection: rowDirection }]}
                >
                  <View style={{ flex: 1, marginHorizontal: 4 }}>
                    <Text
                      style={[styles.goalTitleText, { textAlign: textAlignment }]}
                      numberOfLines={1}
                    >
                      {g.title}
                    </Text>
                    <Text style={[styles.goalPointsSubtext, { textAlign: textAlignment }]}>
                      {g.current_points} / {g.total_points} pts ({percent}%)
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.exportBtn, { flexDirection: rowDirection }]}
                    onPress={() => handleExportGoalDossier(g)}
                    disabled={isExporting}
                    activeOpacity={0.8}
                  >
                    {isExporting ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Download size={13} color="#ffffff" />
                        <Text style={styles.exportBtnText}>
                          {isArabic ? 'تصدير الملف' : 'Export Dossier'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>

        {/* 5. Account Danger Zone (Feature 28) */}
        <View style={styles.dangerZoneCard}>
          <View style={[styles.dangerHeaderRow, { flexDirection: rowDirection }]}>
            <AlertTriangle size={18} color={DESIGN_TOKENS.colors.dangerAccent} />
            <Text style={[styles.dangerTitle, { marginHorizontal: 8 }]}>
              {isArabic ? 'منطقة الخطر والحساب' : 'Account Danger Zone'}
            </Text>
          </View>

          {/* Clear Cache Button */}
          <TouchableOpacity
            style={[styles.dangerActionBtn, { flexDirection: rowDirection }]}
            onPress={handleClearCache}
            activeOpacity={0.7}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.dangerBtnText, { textAlign: textAlignment }]}>
                {isArabic ? 'مسح الذاكرة المؤقتة' : 'Clear Local Cache'}
              </Text>
              <Text style={[styles.dangerBtnSubtext, { textAlign: textAlignment }]}>
                {isArabic
                  ? 'حذف البيانات المحفوظة محلياً وتسريع التطبيق'
                  : 'Clear offline cached calculations and summaries'}
              </Text>
            </View>
            <Trash2 size={16} color={DESIGN_TOKENS.colors.dangerAccent} />
          </TouchableOpacity>

          {/* Reset All Data Button */}
          <TouchableOpacity
            style={[styles.dangerActionBtn, { flexDirection: rowDirection }]}
            onPress={handleResetAllData}
            activeOpacity={0.7}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.dangerBtnText, { textAlign: textAlignment }]}>
                {isArabic ? 'إعادة ضبط وحذف الأهداف' : 'Reset All Goal Data'}
              </Text>
              <Text style={[styles.dangerBtnSubtext, { textAlign: textAlignment }]}>
                {isArabic
                  ? 'حذف جميع الأهداف وسجلات التقدم نهائياً'
                  : 'Permanently remove all goals, logs, and check-ins'}
              </Text>
            </View>
            <Trash2 size={16} color={DESIGN_TOKENS.colors.dangerAccent} />
          </TouchableOpacity>

          {/* Sign Out Button */}
          <TouchableOpacity
            style={[styles.signOutFullBtn, { flexDirection: rowDirection }]}
            onPress={handleSignOut}
            activeOpacity={0.8}
          >
            <LogOut size={16} color={DESIGN_TOKENS.colors.dangerAccent} />
            <Text style={styles.signOutFullBtnText}>
              {t('signOut', 'Sign Out')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Footer info */}
        <View style={styles.footer}>
          <Text style={styles.footerVersion}>METRIX Mobile v1.0.0 (Expo SDK 52)</Text>
          <Text style={styles.footerMeta}>Spec-Driven Mobile Architecture</Text>
        </View>
      </ScrollView>

      {/* Avatar Modal */}
      <AvatarModal
        visible={avatarModalVisible}
        onClose={() => setAvatarModalVisible(false)}
        avatarUrl={avatarUrl}
        displayName={displayName}
        userEmail={user?.email}
        onAvatarUpdated={(newUrl) => {
          setAvatarUrl(newUrl);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 90,
  },
  screenHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
    letterSpacing: -0.5,
  },
  profileCard: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    marginBottom: 14,
  },
  profileTopRow: {
    alignItems: 'center',
    gap: 16,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#1b1b20',
    borderWidth: 2,
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  avatarInitial: {
    fontSize: 26,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    borderWidth: 2,
    borderColor: DESIGN_TOKENS.colors.raisedSurface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileDetails: {
    flex: 1,
  },
  nameInputContainer: {
    alignItems: 'center',
    gap: 8,
    width: '100%',
  },
  nameInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
    paddingVertical: 2,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.15)',
  },
  emailText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.mutedText,
    marginTop: 4,
  },
  memberSinceText: {
    fontSize: 11,
    color: 'rgba(142, 142, 160, 0.7)',
    marginTop: 2,
  },
  statsStrip: {
    gap: 10,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    alignItems: 'center',
  },
  statIconWrapperFlame: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 122, 0, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  statIconWrapperZap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 151, 178, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  statIconWrapperTarget: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 223, 129, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  statLabel: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.mutedText,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.mutedText,
    marginBottom: 14,
    lineHeight: 17,
  },
  settingRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: DESIGN_TOKENS.colors.borderDefault,
  },
  settingLabelGroup: {
    alignItems: 'center',
    flex: 1,
  },
  settingItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  settingItemSubtext: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.mutedText,
    marginTop: 2,
  },
  themeTogglePill: {
    flexDirection: 'row',
    backgroundColor: '#0c0c0e',
    borderRadius: 18,
    padding: 3,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  themeOptionBtn: {
    width: 32,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeOptionBtnActive: {
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
  },
  langBadge: {
    alignItems: 'center',
    backgroundColor: '#0c0c0e',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    gap: 4,
  },
  langBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
  coachPersonaBlock: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: DESIGN_TOKENS.colors.borderDefault,
  },
  personaPillsRow: {
    gap: 8,
  },
  personaPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#0c0c0e',
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personaPillActive: {
    backgroundColor: 'rgba(0, 151, 178, 0.15)',
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
  },
  personaPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.mutedText,
  },
  personaPillTextActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
  emptyHintText: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.mutedText,
    paddingVertical: 8,
  },
  goalExportRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: DESIGN_TOKENS.colors.borderDefault,
    gap: 8,
  },
  goalTitleText: {
    fontSize: 13,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  goalPointsSubtext: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.mutedText,
    marginTop: 2,
  },
  exportBtn: {
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  exportBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  dangerZoneCard: {
    backgroundColor: 'rgba(255, 74, 110, 0.04)',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 74, 110, 0.25)',
    marginBottom: 20,
  },
  dangerHeaderRow: {
    alignItems: 'center',
    marginBottom: 12,
  },
  dangerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.dangerAccent,
  },
  dangerActionBtn: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 74, 110, 0.15)',
    gap: 12,
  },
  dangerBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  dangerBtnSubtext: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.mutedText,
    marginTop: 2,
  },
  signOutFullBtn: {
    marginTop: 14,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 74, 110, 0.1)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.dangerAccent,
    gap: 8,
  },
  signOutFullBtnText: {
    color: DESIGN_TOKENS.colors.dangerAccent,
    fontWeight: '700',
    fontSize: 14,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 4,
  },
  footerVersion: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.mutedText,
    fontWeight: '500',
  },
  footerMeta: {
    fontSize: 10,
    color: 'rgba(142, 142, 160, 0.6)',
  },
});
