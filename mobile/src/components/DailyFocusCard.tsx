// mobile/src/components/DailyFocusCard.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Mic, Sparkles, Send, CheckCircle2 } from 'lucide-react-native';
import { DESIGN_TOKENS } from '../lib/theme';
import { useTranslation } from '../hooks/useTranslation';

interface DailyFocusCardProps {
  initialQuestion?: string;
  onSubmitResponse?: (response: string) => Promise<void> | void;
}

export function DailyFocusCard({
  initialQuestion,
  onSubmitResponse,
}: DailyFocusCardProps) {
  const { language } = useTranslation();
  const isArabic = language === 'ar';

  const defaultQuestion = isArabic
    ? 'ما هو الحاجز أو الإنجاز المفصلي الذي ستركز عليه اليوم لدفع هدفك للأمام؟'
    : 'What critical breakthrough or barrier will you tackle today to advance your goal?';

  const [question] = useState(initialQuestion || defaultQuestion);
  const [response, setResponse] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const toggleRecording = () => {
    Alert.alert(
      isArabic ? 'الإدخال الصوتي' : 'Voice Input',
      isArabic
        ? 'يمكنك استخدام الإملاء الصوتي المدمج في لوحة المفاتيح لإدخال تعهدك مباشرة في الحقل النصي.'
        : 'Please use the native keyboard microphone for direct voice dictation into the text field.'
    );
  };

  const handleSubmit = async () => {
    if (!response.trim()) {
      Alert.alert(
        isArabic ? 'تنبيه' : 'Notice',
        isArabic
          ? 'يرجى كتابة إجابتك قبل الإرسال'
          : 'Please enter your response before submitting'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (onSubmitResponse) {
        await onSubmitResponse(response);
      }
      setSubmitted(true);
    } catch (err) {
      console.warn('Daily focus submit error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleBadge}>
          <Sparkles size={16} color={DESIGN_TOKENS.colors.primaryAccent} />
          <Text style={styles.headerTitle}>
            {isArabic ? 'سؤال التركيز اليومي' : 'Daily Focus Inquiry'}
          </Text>
        </View>
        {submitted && (
          <View style={styles.answeredBadge}>
            <CheckCircle2 size={14} color={DESIGN_TOKENS.colors.successAccent} />
            <Text style={styles.answeredText}>
              {isArabic ? 'تم التوثيق' : 'Logged'}
            </Text>
          </View>
        )}
      </View>

      <Text style={styles.questionText}>{question}</Text>

      {!submitted ? (
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            value={response}
            onChangeText={setResponse}
            placeholder={
              isArabic
                ? 'اكتب إجابتك وتعهدك لليوم هنا...'
                : 'Write your daily reflection or commitment here...'
            }
            placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
            multiline
            numberOfLines={3}
          />

          <View style={styles.actionRow}>
            {/* Voice Audio Recording Button */}
            <TouchableOpacity
              style={styles.voiceButton}
              onPress={toggleRecording}
              accessibilityLabel={isArabic ? 'إملاء صوتي' : 'Voice note'}
            >
              <Mic size={16} color={DESIGN_TOKENS.colors.primaryAccent} />
              <Text style={styles.voiceText}>
                {isArabic ? 'تسجيل صوتي' : 'Voice Note'}
              </Text>
            </TouchableOpacity>

            {/* Submit Response Button */}
            <TouchableOpacity
              style={[styles.submitButton, (!response.trim() || submitting) && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={!response.trim() || submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Text style={styles.submitText}>
                    {isArabic ? 'إرسال' : 'Submit'}
                  </Text>
                  <Send size={14} color="#ffffff" />
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.completedContainer}>
          <Text style={styles.completedResponse}>"{response}"</Text>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => setSubmitted(false)}
          >
            <Text style={styles.editText}>
              {isArabic ? 'تعديل الإجابة' : 'Edit Reflection'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default DailyFocusCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: DESIGN_TOKENS.colors.cardSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  titleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryAccent,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  answeredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 223, 129, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  answeredText: {
    fontSize: 11,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.successAccent,
  },
  questionText: {
    fontSize: 15,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryText,
    lineHeight: 22,
    marginBottom: 12,
  },
  inputContainer: {
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    padding: 10,
  },
  textInput: {
    color: DESIGN_TOKENS.colors.primaryText,
    fontSize: 14,
    minHeight: 64,
    textAlignVertical: 'top',
    padding: 4,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: DESIGN_TOKENS.colors.borderDefault,
    paddingTop: 8,
  },
  voiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 151, 178, 0.12)',
  },
  voiceButtonActive: {
    backgroundColor: 'rgba(255, 74, 110, 0.15)',
  },
  voiceText: {
    fontSize: 12,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
  voiceTextActive: {
    fontSize: 12,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.dangerAccent,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  completedContainer: {
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  completedResponse: {
    fontSize: 14,
    fontStyle: 'italic',
    color: DESIGN_TOKENS.colors.primaryText,
    lineHeight: 20,
    marginBottom: 8,
  },
  editButton: {
    alignSelf: 'flex-start',
  },
  editText: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '600',
  },
});
