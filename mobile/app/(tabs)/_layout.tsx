// mobile/app/(tabs)/_layout.tsx
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Target, Settings } from 'lucide-react-native';
import { DESIGN_TOKENS } from '../../src/lib/theme';
import { useTranslation } from '../../src/hooks/useTranslation';

/**
 * Orbit Dock bottom tab navigation layout replicating OrbitDock.tsx.
 * Respects safe-area insets for iPhone home indicator and Android navigation bars.
 */
export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const bottomPadding = Math.max(insets.bottom, 10);
  const dockHeight = 58 + bottomPadding;

  return (
    <View style={styles.container}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
            borderTopColor: DESIGN_TOKENS.colors.borderDefault,
            borderTopWidth: 1,
            height: dockHeight,
            paddingBottom: bottomPadding,
            paddingTop: 8,
            elevation: 8,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.35,
            shadowRadius: 8,
          },
          tabBarActiveTintColor: DESIGN_TOKENS.colors.primaryAccent,
          tabBarInactiveTintColor: DESIGN_TOKENS.colors.mutedText,
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
            marginTop: 2,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t('home', 'Home'),
            tabBarIcon: ({ color, size }) => <Home size={size || 22} color={color} />,
          }}
        />
        <Tabs.Screen
          name="goals"
          options={{
            title: t('myGoals', 'Goals'),
            tabBarIcon: ({ color, size }) => <Target size={size || 22} color={color} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: t('orbitProfile', 'Settings'),
            tabBarIcon: ({ color, size }) => <Settings size={size || 22} color={color} />,
          }}
        />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
  },
});
