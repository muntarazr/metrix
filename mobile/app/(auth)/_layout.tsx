// mobile/app/(auth)/_layout.tsx
import { Stack } from 'expo-router';
import { DESIGN_TOKENS } from '../../src/lib/theme';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
        },
        animation: 'fade',
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="reset-password" />
    </Stack>
  );
}
