// mobile/src/components/ui/Button.tsx
import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacityProps,
  View,
} from 'react-native';
import { DESIGN_TOKENS } from '../../lib/theme';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  loading?: boolean;
  icon?: React.ReactNode;
}

export function Button({
  title,
  variant = 'primary',
  loading = false,
  disabled,
  icon,
  style,
  ...props
}: ButtonProps) {
  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';
  const isOutline = variant === 'outline';
  const isGhost = variant === 'ghost';
  const isDanger = variant === 'danger';

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={disabled || loading}
      style={[
        styles.base,
        isPrimary && styles.primary,
        isSecondary && styles.secondary,
        isOutline && styles.outline,
        isGhost && styles.ghost,
        isDanger && styles.danger,
        disabled && styles.disabled,
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={isPrimary ? '#060606' : DESIGN_TOKENS.colors.primaryAccent}
        />
      ) : (
        <View style={styles.content}>
          {icon ? <View style={styles.iconContainer}>{icon}</View> : null}
          <Text
            style={[
              styles.text,
              isPrimary && styles.textPrimary,
              isSecondary && styles.textSecondary,
              isOutline && styles.textOutline,
              isGhost && styles.textGhost,
              isDanger && styles.textDanger,
              disabled && styles.textDisabled,
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    height: DESIGN_TOKENS.spacing.touchTargetMin,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    flexDirection: 'row',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: 8,
  },
  primary: {
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
  },
  secondary: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderDefault,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  danger: {
    backgroundColor: DESIGN_TOKENS.colors.dangerAccent,
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  textPrimary: {
    color: '#060606',
    fontWeight: '700',
  },
  textSecondary: {
    color: DESIGN_TOKENS.colors.primaryText,
  },
  textOutline: {
    color: DESIGN_TOKENS.colors.primaryText,
  },
  textGhost: {
    color: DESIGN_TOKENS.colors.mutedText,
  },
  textDanger: {
    color: '#ffffff',
  },
  textDisabled: {
    color: DESIGN_TOKENS.colors.mutedText,
  },
});

export default Button;
