# Implementation Plan: METRIX React Native Mobile Conversion

**Feature**: `001-mobile-conversion`
**Status**: Ready for Task Execution
**Input**: Feature specification from `/specs/001-mobile-conversion/spec.md`

## Summary
Convert the METRIX web application into a complete, production-ready React Native mobile application using Expo (Expo SDK and Expo Router v4) inside `/Users/wbtio/Desktop/METRIX/mobile`. Remove all obsolete Capacitor legacy files, replicate full design fidelity, bilingual Arabic (RTL) / English (LTR) localization, Supabase authentication & persistence, and dashboard task operations with zero TypeScript or bundling errors.

## Technical Context
- **Platform**: React Native 0.76+ (Expo SDK 52+, Expo Router v4)
- **Language**: TypeScript 5.x (Strict mode, zero type errors)
- **State Management**: React Context / Custom Hooks (`useAuth`, `useDashboardData`, `useGoalOperations`, `useFocusTimer`)
- **Backend/Data**: Supabase JS Client (`@supabase/supabase-js`) with `@react-native-async-storage/async-storage`
- **Styling**: React Native StyleSheet & NativeWind matching METRIX cosmic dark palette (`#060606`, `#121215`, `#0097b2`)
- **Icons**: `lucide-react-native`
- **Typography**: `@expo-google-fonts/ibm-plex-sans-arabic` and `@expo-google-fonts/plus-jakarta-sans`
- **Target OS**: Universal (iOS 16+ & Android 10+)
- **Testing & Verification**: TypeScript check (`npx tsc --noEmit`), ESLint, and Production export (`npx expo export`)

## Constitution Check
- [x] Principle I (Full Parity & Design Fidelity): Design tokens, components, and animations directly mirror web app.
- [x] Principle II (Native Bilingual & RTL Excellence): Arabic RTL and English LTR layouts supported natively.
- [x] Principle III (Strict Build & Code Quality): Zero type errors (`tsc --noEmit`), zero ESLint errors, zero export errors.
- [x] Principle IV (Direct Supabase & API Integration): Direct client with AsyncStorage and Bearer token API proxy calls.
- [x] Principle V (Offline Resilience & Graceful Error Handling): Optimistic state updates and safe fallbacks.

## Project Structure

### Documentation (`specs/001-mobile-conversion/`)
```text
specs/001-mobile-conversion/
├── spec.md                  # Feature specification & user stories
├── plan.md                  # Technical architecture and plan
├── data-model.md            # Mobile entity models & schema mapping
├── research.md              # Research & technical rationale
├── quickstart.md            # Development and build instructions
├── contracts/               # API & Supabase interface contracts
└── tasks.md                 # Actionable task list
```

### Source Code (`/Users/wbtio/Desktop/METRIX/mobile`)
```text
mobile/
├── app/                                    # Expo Router File-Based Routing
│   ├── _layout.tsx                         # Root layout (Auth Provider, RTL setup, Theme)
│   ├── (auth)/                             # Auth Stack
│   │   ├── login.tsx                       # Login & Register screen
│   │   └── callback.tsx                    # Deep-link auth callback handler
│   ├── (tabs)/                             # Bottom Tab Navigation (Orbit Dock)
│   │   ├── _layout.tsx                     # Tab bar configuration
│   │   ├── index.tsx                       # Home & Dashboard view
│   │   ├── goals.tsx                       # Goals management view
│   │   ├── progress.tsx                    # Daily progress logging
│   │   ├── challenges.tsx                  # Challenge rooms & leaderboards
│   │   └── settings.tsx                    # Settings & language switcher
│   ├── goal/
│   │   ├── [id].tsx                        # Goal detail & task inspector
│   │   └── create.tsx                      # Goal creator wizard (Manual & AI)
│   └── focus-mode.tsx                      # Focus / Pomodoro timer screen
├── src/
│   ├── components/                         # UI & Domain Components
│   │   ├── ui/                             # Primitives (Button, Card, Input, Modal, Badge)
│   │   ├── dashboard/                      # Dashboard cards, Task items, Streak counter
│   │   ├── goal/                           # Goal cards, task tree, creator steps
│   │   ├── progress/                       # AI log modal, evaluation criteria, milestone
│   │   ├── challenge/                      # Leaderboards, activity feeds, duel room
│   │   └── shared/                         # Header, LanguageToggle, EmptyState, OrbitDock
│   ├── hooks/                              # Custom React Hooks
│   │   ├── useAuth.ts                      # Session state and auth methods
│   │   ├── useDashboardData.ts             # Goals and checkin queries
│   │   └── useTaskOperations.ts            # Checkin toggles and optimistic updates
│   ├── lib/                                # Business Logic & Helpers
│   │   ├── supabase.ts                     # Supabase client with AsyncStorage
│   │   ├── auth.ts                         # Auth helper & session state
│   │   ├── streak.ts                       # Ported streak calculation
│   │   ├── task-hierarchy.ts               # Ported task tree & scoring logic
│   │   ├── task-periods.ts                 # Period key & date helpers
│   │   └── translations.ts                 # Bilingual (AR/EN) dictionary
│   ├── constants/
│   │   ├── colors.ts                       # Brand cosmic dark palette & teal highlights
│   │   └── layout.ts                       # Spacing, safe-area, typography
│   └── types/                              # Shared TypeScript types
├── assets/                                 # Brand assets (icon, splash, adaptive-icon)
├── app.json                                # Expo configuration (scheme: com.metrix.app)
├── package.json                            # Mobile package dependencies
└── tsconfig.json                           # Strict TypeScript configuration
```

## Structure Decision
The single-repository mobile subdirectory pattern (`mobile/`) separates the Expo React Native app from the Next.js web application root while allowing direct sharing of Supabase schemas, translation strings, and design tokens.

## Complexity Tracking
No constitutional violations. Direct Expo Router v4 setup avoids unnecessary custom navigation abstractions.
