// mobile/app/focus-mode.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Sparkles,
  Trophy,
  CheckCircle2,
} from 'lucide-react-native';
import { useFocusTimer } from '../src/hooks/useFocusTimer';
import { useTranslation } from '../src/hooks/useTranslation';
import { DESIGN_TOKENS } from '../src/lib/theme';

export default function FocusModeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language } = useTranslation();
  const isArabic = language === 'ar';

  const [focusIntention, setFocusIntention] = useState('');
  const [selectedPreset, setSelectedPreset] = useState(25);

  const {
    secondsLeft,
    totalDurationSeconds,
    isRunning,
    isTimerFinished,
    isSoundEnabled,
    formattedTime,
    progressPercent,
    startTimer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    setDurationMinutes,
    toggleSound,
  } = useFocusTimer({
    initialMinutes: 25,
  });

  const handleSelectPreset = (mins: number) => {
    setSelectedPreset(mins);
    setDurationMinutes(mins);
  };

  // SVG Circular ring geometry
  const ringSize = 260;
  const strokeWidth = 10;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * progressPercent) / 100;

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 20), paddingBottom: Math.max(insets.bottom, 24) }]}>
      {/* Top Controls Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Exit Focus Mode"
        >
          <X size={22} color={DESIGN_TOKENS.colors.primaryText} />
        </TouchableOpacity>

        <View style={styles.sessionHeader}>
          <Sparkles size={16} color={DESIGN_TOKENS.colors.primaryAccent} />
          <Text style={styles.sessionTitle}>
            {isArabic ? 'جلسة تركيز عميق' : 'Deep Focus Mode'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={toggleSound}
          accessibilityRole="button"
          accessibilityLabel={isSoundEnabled ? 'Mute ambient sound' : 'Enable ambient sound'}
        >
          {isSoundEnabled ? (
            <Volume2 size={20} color={DESIGN_TOKENS.colors.primaryAccent} />
          ) : (
            <VolumeX size={20} color={DESIGN_TOKENS.colors.mutedText} />
          )}
        </TouchableOpacity>
      </View>

      {/* Zero-second celebration view */}
      {isTimerFinished ? (
        <View style={styles.finishedContainer}>
          <View style={styles.trophyWrap}>
            <Trophy size={64} color="#f59e0b" />
          </View>
          <Text style={styles.finishedTitle}>
            {isArabic ? 'انتهت الجلسة بنجاح!' : 'Focus Session Complete!'}
          </Text>
          <Text style={styles.finishedSubtitle}>
            {isArabic
              ? 'حققت تقدمك وكرّست وقتك للهدف دون مقاطعات.'
              : 'You completed your full focus interval with sustained discipline.'}
          </Text>

          <View style={styles.rewardCard}>
            <CheckCircle2 size={24} color={DESIGN_TOKENS.colors.successAccent} />
            <Text style={styles.rewardText}>
              {isArabic ? '+50 نقطة تركيز مستحقة' : '+50 Focus Points Earned'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.returnBtn}
            onPress={() => router.back()}
          >
            <Text style={styles.returnBtnText}>
              {isArabic ? 'العودة للرئيسية' : 'Return to Home'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.timerBody}>
          {/* Focus Intention / Task input */}
          <View style={styles.intentionWrap}>
            <TextInput
              style={styles.intentionInput}
              value={focusIntention}
              onChangeText={setFocusIntention}
              placeholder={
                isArabic
                  ? 'اكتب ما ستركز عليه في هذه الجلسة...'
                  : 'What is your core focus for this sprint?'
              }
              placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
            />
          </View>

          {/* Circular Countdown Ring */}
          <View style={styles.ringContainer}>
            <Svg width={ringSize} height={ringSize}>
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                stroke={DESIGN_TOKENS.colors.raisedSurface}
                strokeWidth={strokeWidth}
                fill="none"
              />
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                stroke={DESIGN_TOKENS.colors.primaryAccent}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                rotation="-90"
                origin={`${ringSize / 2}, ${ringSize / 2}`}
              />
            </Svg>

            <View style={styles.timeCenter}>
              <Text style={styles.countdownText}>{formattedTime}</Text>
              <Text style={styles.timeLeftLabel}>
                {isRunning
                  ? isArabic
                    ? 'جارِ التركيز...'
                    : 'Sprint in Progress'
                  : isArabic
                  ? 'متوقف مؤقتاً'
                  : 'Ready to Sprint'}
              </Text>
            </View>
          </View>

          {/* Duration Presets */}
          {!isRunning && (
            <View style={styles.presetsRow}>
              {[15, 25, 45, 60].map((mins) => {
                const isSelected = selectedPreset === mins;
                return (
                  <TouchableOpacity
                    key={mins}
                    style={[styles.presetBtn, isSelected && styles.presetBtnActive]}
                    onPress={() => handleSelectPreset(mins)}
                  >
                    <Text style={[styles.presetText, isSelected && styles.presetTextActive]}>
                      {mins}m
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Primary Controls: Play / Pause / Resume / Reset */}
          <View style={styles.controlsRow}>
            <TouchableOpacity
              style={styles.secondaryControl}
              onPress={resetTimer}
              accessibilityRole="button"
              accessibilityLabel="Reset Timer"
            >
              <RotateCcw size={22} color={DESIGN_TOKENS.colors.mutedText} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.mainControlBtn}
              onPress={isRunning ? pauseTimer : secondsLeft < totalDurationSeconds ? resumeTimer : startTimer}
              accessibilityRole="button"
              accessibilityLabel={isRunning ? 'Pause Timer' : 'Start Timer'}
            >
              {isRunning ? (
                <Pause size={30} color="#ffffff" />
              ) : (
                <Play size={30} color="#ffffff" style={{ marginLeft: 4 }} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryControl}
              onPress={toggleSound}
              accessibilityRole="button"
              accessibilityLabel="Sound Toggle"
            >
              {isSoundEnabled ? (
                <Volume2 size={22} color={DESIGN_TOKENS.colors.primaryAccent} />
              ) : (
                <VolumeX size={22} color={DESIGN_TOKENS.colors.mutedText} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  sessionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sessionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  timerBody: {
    flex: 1,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  intentionWrap: {
    width: '100%',
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  intentionInput: {
    fontSize: 14,
    color: DESIGN_TOKENS.colors.primaryText,
    textAlign: 'center',
  },
  ringContainer: {
    position: 'relative',
    width: 260,
    height: 260,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 20,
  },
  timeCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  countdownText: {
    fontSize: 52,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
    fontVariant: ['tabular-nums'],
    letterSpacing: 2,
  },
  timeLeftLabel: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '600',
    marginTop: 4,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 10,
  },
  presetBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  presetBtnActive: {
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
    backgroundColor: 'rgba(0, 151, 178, 0.15)',
  },
  presetText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.mutedText,
    fontWeight: '600',
  },
  presetTextActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '700',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    marginTop: 20,
  },
  mainControlBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: DESIGN_TOKENS.colors.primaryAccent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  secondaryControl: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  finishedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  trophyWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    marginBottom: 20,
  },
  finishedTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
    marginBottom: 8,
    textAlign: 'center',
  },
  finishedSubtitle: {
    fontSize: 14,
    color: DESIGN_TOKENS.colors.mutedText,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  rewardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(0, 223, 129, 0.12)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 223, 129, 0.25)',
    marginBottom: 32,
  },
  rewardText: {
    fontSize: 15,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.successAccent,
  },
  returnBtn: {
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  returnBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
