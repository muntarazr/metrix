# Technical Research & Architecture Decisions: METRIX Mobile

**Feature**: `001-mobile-conversion`
**Status**: Completed

## 1. Mobile Framework Selection: Expo vs. Bare React Native
- **Decision**: Expo SDK 52+ with Expo Router v4.
- **Rationale**:
  - Expo manages native iOS and Android build chains without checking in brittle `ios/` or `android/` folders.
  - Expo Router v4 offers file-based routing mirroring Next.js App Router patterns, enabling seamless conceptual parity with the web codebase.
  - Native asset prebuild (`npx expo prebuild`) is available whenever custom native modules are required.

## 2. Navigation Architecture: Expo Router v4 & Orbit Dock
- **Decision**: Bottom tab layout with custom floating `OrbitDock` component.
- **Tabs**:
  1. `index.tsx`: Home / Dashboard with dual-mode box, recent goals grid, daily focus card.
  2. `goals.tsx`: Goals list, filtering, and aggregate statistics.
  3. `progress.tsx`: Daily progress log modal and AI evaluation.
  4. `challenges.tsx`: 1v1 duel room and leaderboard.
  5. `settings.tsx`: Preferences, profile, and Arabic/English toggle.
- **Modals / Stacks**:
  - `(auth)/login.tsx`: Unauthenticated gate.
  - `goal/[id].tsx`: Comprehensive goal dashboard.
  - `goal/create.tsx`: Multi-step AI/Manual goal creator.
  - `focus-mode.tsx`: Fullscreen Pomodoro timer.

## 3. Persistent Supabase Authentication & Storage
- **Decision**: `@supabase/supabase-js` configured with `@react-native-async-storage/async-storage`.
- **Implementation**:
  ```typescript
  import AsyncStorage from '@react-native-async-storage/async-storage';
  import { createClient } from '@supabase/supabase-js';

  export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false, // Mobile uses deep linking scheme instead of window.location
    },
  });
  ```
- **Deep Linking Protocol**:
  - Scheme: `com.metrix.app`.
  - Auth route: `mobile/app/auth/callback.tsx` handles `com.metrix.app://auth?code=...` using `supabase.auth.exchangeCodeForSession(code)`.

## 4. Bilingual Support & Native RTL Handling
- **Decision**: React Native `I18nManager` combined with bilingual translation dictionaries (`ar.ts` and `en.ts`).
- **Implementation**:
  - RTL-safe flex layouts (using `flexDirection: 'row'`, start/end alignments, and mirrored navigation back buttons).
  - Arabic typography loaded via `@expo-google-fonts/ibm-plex-sans-arabic`.
  - English typography loaded via `@expo-google-fonts/plus-jakarta-sans`.

## 5. Visual Theme & Brand Consistency
- **Ground Background**: `#060606` (deep dark canvas).
- **Surface Elevation**: `#121215` (card background).
- **Accent Primary**: `#0097b2` (vibrant teal).
- **Text Dominant**: `#f4f4f5` (high contrast white).
- **Muted Text**: `#71717a` (zinc 500).
