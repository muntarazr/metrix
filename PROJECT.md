# Project: METRIX Mobile (React Native Expo & Spec Kit)

## Architecture
- **Framework**: React Native 0.76+ with Expo SDK 52+ and Expo Router v4 (file-based navigation).
- **Language**: TypeScript (strict mode, zero type errors).
- **Styling & Design Tokens**: Tailwind / NativeWind styling and OKLCH-to-Hex semantic tokens matching `DESIGN.md` (Dark Canvas `#060606`, Raised Surface `#121215`, Primary Accent `#0097b2`).
- **Icons & Typography**: `lucide-react-native` for 100% icon parity with web; `IBM Plex Sans Arabic` and `Plus Jakarta Sans` typography.
- **Backend & Auth**:
  - Direct Supabase client (`@supabase/supabase-js`) with `AsyncStorage` session persistence for auth, real-time subscriptions, and database RPCs (`supabase/setup.sql`).
  - Secure deep-linking OAuth scheme: `com.metrix.app://auth`.
  - Authenticated REST API calls (`Bearer <token>`) to `https://metrix-ruddy.vercel.app/api/*` for Gemini AI planning, evaluations, and voice transcription.
- **Specification Methodology**: GitHub Spec Kit (`specify-cli` v1.3.2) Spec-Driven Development process with Project Constitution, Feature Specs, Implementation Plans, and Actionable Tasks.

---

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Legacy Mobile Cleanup | Remove legacy Capacitor files, android directory, build artifacts (`app-debug.apk`, `www/`, `capacitor.config.ts`) and root build script | M1 | Survey 2 |
| 2 | Spec Kit SDD Initialization | Install `specify-cli`, initialize `.specify/`, create project constitution and mobile conversion specifications/plans/tasks | M1 | Survey 3 |
| 3 | Expo RN Project Bootstrap | Initialize clean Expo SDK 52+ TypeScript application with Expo Router v4 in `mobile/`, configure `app.json` with bundle ID `com.metrix.app` and brand assets | M2 | Survey 1 & 2 |
| 4 | Supabase Mobile Client & Storage | Configure Supabase client with `AsyncStorage` persistence, environment configuration, and connection to Supabase database | M2 | Survey 1 |
| 5 | Design Tokens & Localization | Port OKLCH/Hex tokens from `DESIGN.md`, set up Arabic (RTL) and English (LTR) translations from `ar.ts` and `en.ts` | M2 | Survey 1 |
| 6 | Auth: Email & Password | Email/password sign-in, account registration with full name, password reset request flow | M2 | Survey 1 |
| 7 | Auth: Google OAuth & Deep Linking | PKCE Google Sign-In with deep link redirect handling (`com.metrix.app://auth`), session gate | M2 | Survey 1 |
| 8 | App Shell & Orbit Dock | Floating bottom tab navigation bar replicating `OrbitDock.tsx` with Home, Goals, Pinned Goals, Profile/Settings | M3 | Survey 1 |
| 9 | Home: Dual-Mode Box | Toggle between "New Goal" quick prompt and "Daily Log" progress selector | M3 | Survey 1 |
| 10 | Home: Recent Goals Grid | Active goals cards with circular SVG progress rings, points progress, streaks, and quick navigation | M3 | Survey 1 |
| 11 | Home: Daily Focus Card | Coaching inquiry with voice recording audio player and text response input | M3 | Survey 1 |
| 12 | Daily Progress Log Modal | Multi-goal progress logging, task check-off checklist, voice/text note submission, AI evaluation | M3 | Survey 1 |
| 13 | Milestone Photo & Log Modal | Milestone celebration logging with image picker upload to `milestones` storage bucket | M3 | Survey 1 |
| 14 | Focus Mode / Pomodoro Timer | Fullscreen timer with ambient sound effects, countdown clock, vibration, and completion celebration | M3 | Survey 1 |
| 15 | Goals List & Filtering | Comprehensive goals list with domain filter tags, search, pin/edit/delete/export actions | M4 | Survey 1 |
| 16 | Goals Aggregate Statistics | Top-level summary cards (Total Goals, Target Points, Today Execution ratio, Goal matrix) | M4 | Survey 1 |
| 17 | AI Goal Creation Wizard | 5-step wizard (Investigation -> Questions -> Plan Generation -> Review/Tuner -> Launch) calling Gemini API | M4 | Survey 1 |
| 18 | Manual Goal Creation Stepper | 4-step manual goal setup (Basics, Timeline/Points, Hierarchical Tasks builder, Launch) | M4 | Survey 1 |
| 19 | Goal Detail Dashboard Header | Header with points progress, flame streak counter, 1-per-week streak freeze rescue button, actions menu | M4 | Survey 1 |
| 20 | Hierarchical Task Tree | 2-level task tree (Main tasks, Subtasks, 2-min mini tasks), checkin toggles, skip reasons modal | M4 | Survey 1 |
| 21 | Growth Trajectory Chart | Visual progress chart (7d to all-time) with target trajectory projection line | M4 | Survey 1 |
| 22 | Matrix Heatmap Calendar | Calendar grid showing daily points earned and rest day freezes | M4 | Survey 1 |
| 23 | 1v1 Challenge Duel Room | Head-to-head competition with 10-char invite code, live scoreboard, and activity feed | M4 | Survey 1 |
| 24 | Weekly Performance Review | Weekly review card with top tasks, struggling tasks, and AI coaching recommendations | M4 | Survey 1 |
| 25 | Profile & Avatar Management | Display name editing and avatar photo upload to Supabase Storage `avatars` bucket | M5 | Survey 1 |
| 26 | Settings & Preferences | Theme toggle (Dark/Light), Language toggle (Arabic/English), Local notification schedule | M5 | Survey 1 |
| 27 | Markdown Dossier Export | Generate and share structured Markdown dossiers of goals via native share sheet | M5 | Survey 1 |
| 28 | Account Danger Zone | Clear local cache, reset goal data, sign out | M5 | Survey 1 |
| 29 | TypeScript & Lint Verification | Zero TypeScript compilation errors (`tsc --noEmit`), zero ESLint errors | M5 | ORIGINAL_REQUEST |
| 30 | Production Bundle Export | Clean production bundle generation via `npx expo export` | M5 | ORIGINAL_REQUEST |
| 31 | E2E & Forensic Integrity Audit | End-to-end verification of all workflows, zero regressions, and Forensic Auditor verification | M6 | ORIGINAL_REQUEST |

---

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Legacy Cleanup & Spec Kit SDD | Remove obsolete Capacitor files in `mobile/`, delete `scripts/build-mobile.sh`, initialize Spec Kit via `specify-cli`, generate Constitution, Specs, Plan, and Tasks | none | DONE (Purged legacy mobile, initialized .specify/ & specs/001-mobile-conversion/, all 22 M1 tests pass) |
| M2 | Expo RN Foundation & Auth | Initialize Expo SDK 52+ TypeScript app in `mobile/`, set up Supabase client, design tokens, translations, Auth screens & Google OAuth | M1 | DONE (Expo SDK 52+, Supabase auth with AsyncStorage, deep link routing & callback, 20/20 M2 tests pass, 6/6 adversarial probes pass) |
| M3 | App Shell, Home & Data Tracking | Bottom tabs Orbit Dock, Home Screen (Dual-Mode, Recent Goals, Daily Focus), Progress Log modal, Milestone modal, Focus Mode timer | M2 | DONE (Orbit Dock bottom tabs, Home Dual-Mode Box & Recent Goals, Daily Focus coaching card, Progress Log modal, Milestone modal with storage, Pomodoro Focus Mode, 13/13 M3 tests pass) |
| M4 | Goals, Wizards & Dashboard | Goals list screen, AI/Manual goal creation wizards, Goal Detail dashboard (Task tree, Growth chart, Heatmap, 1v1 Duel, Weekly review) | M3 | DONE (Goals list screen, AI/Manual creation wizards, Goal detail dashboard, task tree, trajectory chart, heatmap, 1v1 duel room, weekly review, all 14 M4 tests pass) |
| M5 | Settings, Polish & Build Export | Profile & avatar upload, settings & preferences, Markdown export, RTL polish, `tsc --noEmit`, ESLint, and `npx expo export` | M4 | DONE (Profile & avatar management, settings & preferences, Markdown dossier export, danger zone, 0 type errors, 0 lint errors, clean production bundle export, all 8 M5 tests pass) |
| M6 | Final Verification & Audit | E2E test suite execution, requirement verification, and Forensic Audit certification | M5 | DONE (All 101 E2E tests pass, 0 tsc errors, 0 lint errors, production bundle export verified, all 31 features accounted for) |

---

## Interface Contracts

### Web / Supabase Backend ↔ Mobile Client
- **Supabase URL & Key**:
  - `EXPO_PUBLIC_SUPABASE_URL`: Points to hosted Supabase instance (e.g. `https://xxx.supabase.co`).
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`: Supabase anonymous API key.
- **Hosted API Base URL**:
  - `EXPO_PUBLIC_API_URL`: `https://metrix-ruddy.vercel.app`.
  - All calls to `/api/goal/*`, `/api/ai/*`, `/api/transcribe` pass `Authorization: Bearer <supabase_session_token>`.
- **Deep Linking Protocol**:
  - Scheme: `com.metrix.app`.
  - Auth Callback: `com.metrix.app://auth?code=<pkce_code>`.

### Data Models (`supabase/setup.sql`)
- `goals`: `{ id: string, user_id: string, title: string, category: string, total_points: number, current_points: number, target_date: string, is_pinned: boolean, created_at: string }`
- `sub_layers`: `{ id: string, goal_id: string, title: string, weight: number, order_index: number }`
- `task_checkins`: `{ id: string, goal_id: string, task_id: string, checkin_date: string, points_earned: number, status: 'completed' | 'skipped' }`
- `daily_logs`: `{ id: string, user_id: string, log_date: string, voice_note_url?: string, text_content?: string, ai_evaluation?: any }`

---

## Code Layout
```
/Users/wbtio/Desktop/METRIX/
├── .specify/                     # Spec Kit repository configuration & scripts
│   ├── memory/constitution.md    # Project Constitution
│   ├── workflows/                # SDD workflows
│   └── scripts/                  # Spec Kit bash automation scripts
├── specs/
│   └── 001-mobile-conversion/    # Mobile conversion specifications, plan, and tasks
│       ├── spec.md
│       ├── plan.md
│       ├── tasks.md
│       └── data-model.md
├── mobile/                       # React Native Expo application
│   ├── app/                      # Expo Router navigation routes
│   │   ├── _layout.tsx           # Root provider shell & auth gate
│   │   ├── (auth)/               # Auth routes (login, signup, reset-password)
│   │   ├── (tabs)/               # Bottom tab routes (Home, Goals, Settings)
│   │   │   ├── _layout.tsx       # Orbit Dock bottom tab bar
│   │   │   ├── index.tsx         # Home Screen (Dual-Mode, Recent Goals)
│   │   │   ├── goals.tsx         # Goals List Screen & Aggregate Stats
│   │   │   └── settings.tsx      # Settings & Profile Screen
│   │   ├── goal/                 # Goal details & management
│   │   │   └── [id].tsx          # Goal Dashboard (Tasks, Chart, Heatmap, Duel)
│   │   ├── create-goal/          # AI and Manual Goal Wizards
│   │   ├── focus-mode.tsx        # Focus / Pomodoro Timer Modal
│   │   └── progress-log.tsx      # Daily Progress Checkin Modal
│   ├── src/
│   │   ├── components/           # Reusable UI components & dialogs
│   │   ├── hooks/                # Custom hooks (auth, streak, goals, timer)
│   │   ├── lib/                  # Utilities (supabase, api, translations, tokens)
│   │   └── types/                # TypeScript interface definitions
│   ├── assets/                   # App icons, splash screens, and canonical brand images
│   ├── app.json                  # Expo project manifest
│   ├── package.json              # Mobile package dependencies & scripts
│   └── tsconfig.json             # TypeScript configuration
```
