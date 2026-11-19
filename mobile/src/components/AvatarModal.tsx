// mobile/src/components/AvatarModal.tsx
import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { SvgUri } from 'react-native-svg';
import { Camera, X, Trash2, Check } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import { DESIGN_TOKENS } from '../lib/theme';

export interface PresetAvatar {
  id: string;
  label: string;
  url: string;
}

export const PRESET_AVATARS: PresetAvatar[] = [
  { id: 'notion-1', label: 'Aiden', url: 'https://api.dicebear.com/7.x/notionists/svg?seed=Aiden' },
  { id: 'notion-2', label: 'Sarah', url: 'https://api.dicebear.com/7.x/notionists/svg?seed=Sarah' },
  { id: 'notion-3', label: 'Marcus', url: 'https://api.dicebear.com/7.x/notionists/svg?seed=Marcus' },
  { id: 'notion-4', label: 'Amaya', url: 'https://api.dicebear.com/7.x/notionists/svg?seed=Amaya' },
];

export interface AvatarModalProps {
  visible: boolean;
  onClose: () => void;
  avatarUrl: string | null;
  displayName: string;
  userEmail?: string;
  onAvatarUpdated?: (newUrl: string | null) => void;
}

function RenderAvatar({ uri, size = 56 }: { uri: string; size?: number }) {
  if (uri.includes('.svg')) {
    if (Platform.OS === 'web') {
      return (
        <Image
          source={{ uri }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          resizeMode="cover"
        />
      );
    }
    return <SvgUri width={size} height={size} uri={uri} />;
  }
  return (
    <Image
      source={{ uri }}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      resizeMode="cover"
    />
  );
}

export function AvatarModal({
  visible,
  onClose,
  avatarUrl,
  displayName,
  userEmail,
  onAvatarUpdated,
}: AvatarModalProps) {
  const { user } = useAuth();
  const { language, isRTL } = useTranslation();
  const isArabic = language === 'ar';
  const [loading, setLoading] = useState(false);

  const fallbackInitial = (
    displayName?.[0] ||
    userEmail?.[0] ||
    user?.email?.[0] ||
    'U'
  ).toUpperCase();

  const handleSelectPreset = async (presetUrl: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: { avatar_url: presetUrl },
      });
      if (error) {
        Alert.alert(isArabic ? 'خطأ' : 'Error', error.message);
      } else {
        onAvatarUpdated?.(presetUrl);
        onClose();
      }
    } catch (err) {
      Alert.alert(isArabic ? 'خطأ' : 'Error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadPhoto = async () => {
    if (!user) {
      Alert.alert(
        isArabic ? 'تنبيه' : 'Notice',
        isArabic ? 'يجب تسجيل الدخول لتحديث الصورة' : 'Must be logged in to update photo'
      );
      return;
    }

    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          isArabic ? 'صلاحيات' : 'Permission Required',
          isArabic ? 'نحتاج إذن للوصول للصور' : 'Photo library permission required.'
        );
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (res.canceled || !res.assets?.[0]?.uri) return;

      setLoading(true);

      const response = await fetch(res.assets[0].uri);
      const blob = await response.blob();
      const fileName = `avatar-${Date.now()}.jpg`;
      const filePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) {
        console.warn('Avatars bucket upload notice:', uploadError.message);
      }

      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const publicUrl = urlData.publicUrl;

      const { error: updateError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl },
      });

      if (updateError) {
        Alert.alert(isArabic ? 'خطأ' : 'Error', updateError.message);
      } else {
        onAvatarUpdated?.(publicUrl);
        Alert.alert(
          isArabic ? 'نجاح' : 'Success',
          isArabic ? 'تم تحديث الصورة الشخصية بنجاح' : 'Profile photo updated successfully'
        );
        onClose();
      }
    } catch (err) {
      Alert.alert(isArabic ? 'خطأ' : 'Error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRemovePhoto = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: { avatar_url: null },
      });
      if (error) {
        Alert.alert(isArabic ? 'خطأ' : 'Error', error.message);
      } else {
        onAvatarUpdated?.(null);
        onClose();
      }
    } catch (err) {
      Alert.alert(isArabic ? 'خطأ' : 'Error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {/* Header */}
          <View style={[styles.header, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Text style={styles.headerTitle}>
              {isArabic ? 'الصورة الشخصية' : 'Profile Picture'}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              disabled={loading}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.closeBtn}
            >
              <X size={20} color={DESIGN_TOKENS.colors.mutedText} />
            </TouchableOpacity>
          </View>

          {/* Current Avatar Preview */}
          <View style={styles.previewContainer}>
            <View style={styles.avatarCircle}>
              {avatarUrl ? (
                <RenderAvatar uri={avatarUrl} size={84} />
              ) : (
                <Text style={styles.initialText}>{fallbackInitial}</Text>
              )}
            </View>
          </View>

          {/* Primary Action: Upload Photo */}
          <TouchableOpacity
            style={[styles.uploadBtn, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
            onPress={handleUploadPhoto}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Camera size={18} color="#ffffff" />
                <Text style={styles.uploadBtnText}>
                  {isArabic ? 'رفع صورتك من جهازك' : 'Upload your photo'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={[styles.dividerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>
              {isArabic ? 'أو اختر رسماً مبسطاً' : 'Or choose a sketch'}
            </Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Preset Sketches Grid */}
          <View style={styles.presetGrid}>
            {PRESET_AVATARS.map((preset) => {
              const isSelected = avatarUrl === preset.url;
              return (
                <TouchableOpacity
                  key={preset.id}
                  style={[
                    styles.presetItem,
                    isSelected && styles.presetItemSelected,
                  ]}
                  onPress={() => handleSelectPreset(preset.url)}
                  disabled={loading}
                >
                  <RenderAvatar uri={preset.url} size={48} />
                  {isSelected && (
                    <View style={styles.selectedBadge}>
                      <Check size={12} color="#ffffff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Remove Photo (Initial Fallback) */}
          {avatarUrl ? (
            <TouchableOpacity
              style={[styles.removeBtn, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
              onPress={handleRemovePhoto}
              disabled={loading}
            >
              <Trash2 size={15} color={DESIGN_TOKENS.colors.dangerAccent} />
              <Text style={styles.removeBtnText}>
                {isArabic ? 'إزالة الصورة واستخدام الحرف الأول' : 'Remove photo (use initials)'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

export default AvatarModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    padding: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
  },
  header: {
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  closeBtn: {
    padding: 4,
  },
  previewContainer: {
    marginVertical: 12,
    alignItems: 'center',
  },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#1c1c22',
    borderWidth: 2,
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  initialText: {
    fontSize: 32,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  uploadBtn: {
    width: '100%',
    height: 46,
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  uploadBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  dividerRow: {
    width: '100%',
    alignItems: 'center',
    marginVertical: 18,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: DESIGN_TOKENS.colors.borderDefault,
  },
  dividerText: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.mutedText,
    fontWeight: '500',
  },
  presetGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 16,
  },
  presetItem: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#18181c',
    borderWidth: 1.5,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  presetItemSelected: {
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
    backgroundColor: 'rgba(0, 151, 178, 0.15)',
  },
  selectedBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeBtn: {
    marginTop: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    width: '100%',
  },
  removeBtnText: {
    color: DESIGN_TOKENS.colors.dangerAccent,
    fontSize: 13,
    fontWeight: '600',
  },
});
