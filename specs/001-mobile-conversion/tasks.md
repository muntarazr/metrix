---
description: "Task list for METRIX React Native Mobile Conversion"
---

# Tasks: METRIX React Native Mobile Conversion

**Input**: Design documents from `/specs/001-mobile-conversion/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

## Phase 1: Setup & Legacy Cleanup
- [x] T001 Remove legacy Capacitor files (`mobile/capacitor.config.ts`, `mobile/android/`, `mobile/app-debug.apk`, `mobile/www/`, `mobile/package.json`, `mobile/package-lock.json`)
- [x] T002 Initialize Expo React Native project with TypeScript and Expo Router in `mobile/`
- [x] T003 Configure `tsconfig.json` with strict type checking in `mobile/tsconfig.json`
- [x] T004 Install core dependencies: `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, `lucide-react-native`, `expo-router`, `react-native-safe-area-context`, `react-native-screens`

## Phase 2: Foundational (Core Infrastructure)
- [x] T005 Setup Supabase client with AsyncStorage adapter in `mobile/lib/supabase.ts`
- [x] T006 Implement AuthContext and session state listener in `mobile/lib/auth.ts`
- [x] T007 Port bilingual translations dictionary and RTL helpers in `mobile/lib/translations.ts`
- [x] T008 Port streak, task hierarchy, and period logic from web in `mobile/lib/task-hierarchy.ts` and `mobile/lib/streak.ts`
- [x] T009 Create design tokens and theme constants in `mobile/constants/colors.ts`
- [x] T010 Create root application layout with theme and auth providers in `mobile/app/_layout.tsx`

## Phase 3: User Story 1 - Authentication & Session (Priority: P1)
- [x] T011 [P] [US1] Build primitive UI components in `mobile/components/ui/` (Button, Input, Card, Text)
- [x] T012 [US1] Implement Login and Signup screen in `mobile/app/auth/login.tsx`
- [x] T013 [US1] Implement deep-link callback handler for OAuth/magic links in `mobile/app/auth/callback.tsx`
- [x] T014 [US1] Add auth redirect protection and session restoration in `mobile/app/_layout.tsx`

## Phase 4: User Story 2 - Dashboard & Task Check-ins (Priority: P1)
- [x] T015 [P] [US2] Implement Tab navigation layout in `mobile/app/(tabs)/_layout.tsx`
- [x] T016 [US2] Build Dashboard header with streak counter and point badges in `mobile/components/dashboard/DashboardHeader.tsx`
- [x] T017 [US2] Build Main Task and Sub Task cards with check-in buttons in `mobile/components/dashboard/TaskCard.tsx`
- [x] T018 [US2] Implement Dashboard screen with data fetching and task operations in `mobile/app/(tabs)/index.tsx`

## Phase 5: User Story 3 - Daily Progress Logging & AI Evaluation (Priority: P2)
- [x] T019 [P] [US3] Build Progress logging screen in `mobile/app/(tabs)/progress.tsx`
- [x] T020 [US3] Implement AI progress evaluation modal and criteria feedback in `mobile/components/progress/EvaluationModal.tsx`
- [x] T021 [US3] Implement Milestone logging and celebration modal in `mobile/components/progress/MilestoneModal.tsx`

## Phase 6: User Story 4 - Goal Creation & Management (Priority: P2)
- [x] T022 [P] [US4] Build Goals list screen in `mobile/app/(tabs)/goals.tsx`
- [x] T023 [US4] Implement Goal Creator wizard (Manual & AI Plan Architect) in `mobile/app/goal/create.tsx`
- [x] T024 [US4] Implement Goal Detail and task inspector in `mobile/app/goal/[id].tsx`

## Phase 7: User Story 5 - Challenges & Leaderboards (Priority: P3)
- [x] T025 [P] [US5] Build Challenges screen with active rooms in `mobile/app/(tabs)/challenges.tsx`
- [x] T026 [US5] Implement Challenge leaderboard and participant ranking card in `mobile/components/challenge/Leaderboard.tsx`

## Phase 8: User Story 6 - Settings & Bilingual Localization (Priority: P3)
- [x] T027 [US6] Implement Settings screen with profile, preferences, and danger zone in `mobile/app/(tabs)/settings.tsx`
- [x] T028 [US6] Add dynamic Arabic (RTL) and English (LTR) language switcher in mobile/app/(tabs)/settings.tsx with useTranslation

## Phase 9: Polish & Verification
- [x] T029 Execute TypeScript type check (`npx tsc --noEmit`) in `mobile/` and fix any issues
- [x] T030 Execute ESLint in `mobile/` and verify zero errors
- [x] T031 Execute production bundle export (`npx expo export`) in `mobile/` and verify zero errors
- [x] T032 Verify removal of all obsolete Capacitor files in `mobile/`

## Phase 10: Full-Fidelity In-App Web Integration & Convergence (Priority: P1)
- [x] T033 Configure Native WebView single-page container in `mobile/app/index.tsx` pointing to full METRIX platform (`EXPO_PUBLIC_API_URL`)
- [x] T034 Implement Bi-directional Native Bridge for `expo-haptics`, Native Share API, and Deep-link OAuth interception
- [x] T035 Implement Android hardware back button listener, history traversal, and pull-to-refresh
- [x] T036 Implement custom Obsidian & Cyan offline recovery screen with Arabic/English retry trigger
- [x] T037 Safe Area insets and CSS variable injection (`--safe-area-top`, `--safe-area-bottom`)
- [x] T038 Verify 100% full-stack TypeScript type safety and Expo SDK 58 production bundling

