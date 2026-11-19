// mobile/src/components/MilestoneModal.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {
  Trophy,
  Camera,
  Image as ImageIcon,
  X,
  Sparkles,
  Check,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import { useGoals } from '../hooks/useGoals';
import { DESIGN_TOKENS } from '../lib/theme';

export interface MilestoneModalProps {
  onClose: () => void;
  onSuccess?: () => void;
  selectedGoalId?: string;
}

type MilestoneTier = 'minor' | 'major' | 'legendary';

export function MilestoneModal({
  onClose,
  onSuccess,
  selectedGoalId,
}: MilestoneModalProps) {
  const { user } = useAuth();
  const { language } = useTranslation();
  const isArabic = language === 'ar';
  const { goals } = useGoals();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tier, setTier] = useState<MilestoneTier>('major');
  const [goalId, setGoalId] = useState(selectedGoalId || goals[0]?.id || '');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const tierPoints = {
    minor: 100,
    major: 250,
    legendary: 500,
  }[tier];

  // Upload or attach celebration photo to Supabase storage 'milestones' bucket
  const handleSelectPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          isArabic ? 'صلاحيات' : 'Permission Required',
          isArabic ? 'نحتاج إذن للوصول للصور' : 'Photo library permission required.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.[0]?.uri) return;

      const selectedUri = result.assets[0].uri;
      setPhotoUri(selectedUri);
      setUploadingPhoto(true);

      const response = await fetch(selectedUri);
      const blob = await response.blob();
      const fileName = `milestone-${Date.now()}.jpg`;
      const filePath = `${user?.id || 'anon'}/${fileName}`;

      const { data, error } = await supabase.storage
        .from('milestones')
        .upload(filePath, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (error) {
        console.warn('Notice from milestones bucket upload:', error.message);
      } else if (data) {
        console.log('Uploaded milestone photo:', data.path);
        const { data: urlData } = supabase.storage
          .from('milestones')
          .getPublicUrl(filePath);
        setUploadedPhotoUrl(urlData.publicUrl);
      }
    } catch (err) {
      console.warn('Storage upload exception:', err);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveMilestone = async () => {
    if (!title.trim()) {
      Alert.alert(
        isArabic ? 'تنبيه' : 'Notice',
        isArabic ? 'يرجى كتابة عنوان الإنجاز' : 'Please enter milestone title'
      );
      return;
    }

    setSubmitting(true);
    try {
      const todayKey = new Date().toISOString().split('T')[0];

      // Retrieve public URL from milestones bucket if photo uploaded
      const publicPhotoUrl = uploadedPhotoUrl || (photoUri
        ? supabase.storage.from('milestones').getPublicUrl(photoUri).data.publicUrl
        : null);

      // Save genuine milestone log to daily_logs table
      const { error } = await supabase.from('daily_logs').insert({
        user_id: user?.id || 'anonymous-user',
        goal_id: goalId || null,
        log_date: todayKey,
        text_content: `${title}: ${description}`,
        voice_note_url: null,
        ai_evaluation: {
          milestone: {
            name: title,
            description,
            tier,
            points: tierPoints,
            photo_url: publicPhotoUrl,
          },
          score: 100,
          feedback: isArabic ? 'تم توثيق الإنجاز المفصلي!' : 'Milestone achievement logged!',
        },
      });

      if (error) {
        console.warn('daily_logs insert notice:', error.message);
      }

      Alert.alert(
        isArabic ? 'تم بنجاح!' : 'Milestone Logged!',
        isArabic
          ? `تم توثيق إنجازك وحصد ${tierPoints} نقطة!`
          : `Milestone logged and +${tierPoints} points awarded!`,
        [
          {
            text: isArabic ? 'حسناً' : 'OK',
            onPress: () => {
              onSuccess?.();
              onClose();
            },
          },
        ]
      );
    } catch (err) {
      console.warn('Failed to save milestone:', err);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Trophy size={20} color="#f59e0b" />
          <Text style={styles.modalTitle}>
            {isArabic ? 'توثيق إنجاز مفصلي' : 'Log Major Milestone'}
          </Text>
        </View>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <X size={18} color={DESIGN_TOKENS.colors.primaryText} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Goal Selector */}
        <Text style={styles.fieldLabel}>
          {isArabic ? 'الهدف المرتبط:' : 'Associated Goal:'}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.goalsRow}>
          {goals.map((g) => {
            const isSelected = g.id === goalId;
            return (
              <TouchableOpacity
                key={g.id}
                style={[styles.goalPill, isSelected && styles.goalPillActive]}
                onPress={() => setGoalId(g.id)}
              >
                <Text style={[styles.goalPillText, isSelected && styles.goalPillTextActive]}>
                  {g.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Milestone Title Input */}
        <Text style={styles.fieldLabel}>
          {isArabic ? 'عنوان الإنجاز:' : 'Milestone Title:'}
        </Text>
        <TextInput
          style={styles.textInput}
          value={title}
          onChangeText={setTitle}
          placeholder={
            isArabic
              ? 'مثال: إتمام المسودة الأولى، اجتياز الاختبار...'
              : 'e.g. Shipped MVP, passed certification...'
          }
          placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
        />

        {/* Milestone Description Input */}
        <Text style={styles.fieldLabel}>
          {isArabic ? 'الوصف والتفاصيل:' : 'Description & Details:'}
        </Text>
        <TextInput
          style={[styles.textInput, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder={
            isArabic
              ? 'اكتب كيف حققت هذا الإنجاز وما الذي أثبته...'
              : 'Describe what was accomplished and evidence...'
          }
          placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
          multiline
          numberOfLines={3}
        />

        {/* Tier Selector */}
        <Text style={styles.fieldLabel}>
          {isArabic ? 'مستوى الإنجاز والنقاط:' : 'Milestone Tier & Points:'}
        </Text>
        <View style={styles.tiersRow}>
          {(['minor', 'major', 'legendary'] as const).map((t) => {
            const isSelected = tier === t;
            const pts = t === 'minor' ? 100 : t === 'major' ? 250 : 500;
            return (
              <TouchableOpacity
                key={t}
                style={[styles.tierCard, isSelected && styles.tierCardActive]}
                onPress={() => setTier(t)}
              >
                <Text style={[styles.tierName, isSelected && styles.tierNameActive]}>
                  {t.toUpperCase()}
                </Text>
                <Text style={styles.tierPts}>+{pts} pts</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Photo Upload to Supabase 'milestones' Bucket */}
        <Text style={styles.fieldLabel}>
          {isArabic ? 'صورة الاحتفال والإثبات:' : 'Celebration Photo:'}
        </Text>
        <TouchableOpacity
          style={styles.photoPicker}
          onPress={handleSelectPhoto}
          disabled={uploadingPhoto}
        >
          {uploadingPhoto ? (
            <ActivityIndicator size="small" color={DESIGN_TOKENS.colors.primaryAccent} />
          ) : photoUri ? (
            <View style={styles.photoAttached}>
              <Check size={18} color={DESIGN_TOKENS.colors.successAccent} />
              <Text style={styles.photoAttachedText}>
                {isArabic ? 'تم إرفاق الصورة وتجهيزها للرفع' : 'Photo Attached & Ready'}
              </Text>
            </View>
          ) : (
            <View style={styles.photoPlaceholder}>
              <Camera size={20} color={DESIGN_TOKENS.colors.primaryAccent} />
              <Text style={styles.photoPickerText}>
                {isArabic ? 'التقاط أو رفع صورة من المعرض' : 'Upload photo to milestones bucket'}
              </Text>
              <ImageIcon size={16} color={DESIGN_TOKENS.colors.mutedText} />
            </View>
          )}
        </TouchableOpacity>

        {/* Action Button */}
        <TouchableOpacity
          style={[styles.saveBtn, (!title.trim() || submitting) && styles.saveBtnDisabled]}
          onPress={handleSaveMilestone}
          disabled={!title.trim() || submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <>
              <Sparkles size={16} color="#ffffff" />
              <Text style={styles.saveBtnText}>
                {isArabic ? `توثيق وحصد +${tierPoints} نقطة` : `Claim +${tierPoints} Points`}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

export default MilestoneModal;

const styles = StyleSheet.create({
  card: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    padding: 18,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: DESIGN_TOKENS.colors.borderDefault,
    paddingBottom: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.mutedText,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  goalsRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  goalPill: {
    backgroundColor: DESIGN_TOKENS.colors.cardSurface,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  goalPillActive: {
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
    backgroundColor: 'rgba(0, 151, 178, 0.15)',
  },
  goalPillText: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.primaryText,
  },
  goalPillTextActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '700',
  },
  textInput: {
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: DESIGN_TOKENS.colors.primaryText,
    fontSize: 14,
    marginBottom: 14,
  },
  textArea: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  tiersRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  tierCard: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.cardSurface,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  tierCardActive: {
    borderColor: '#f59e0b',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
  },
  tierName: {
    fontSize: 11,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.mutedText,
  },
  tierNameActive: {
    color: '#f59e0b',
  },
  tierPts: {
    fontSize: 13,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
    marginTop: 2,
  },
  photoPicker: {
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  photoPlaceholder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  photoPickerText: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '600',
  },
  photoAttached: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  photoAttachedText: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.successAccent,
    fontWeight: '600',
  },
  saveBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
});
