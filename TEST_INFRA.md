# E2E Test Infrastructure & Test Philosophy

## 1. Test Philosophy & Principles

### 1.1 Opaque-Box, Requirement-Driven Testing
The METRIX Mobile E2E Test Infrastructure adheres to strict **opaque-box, requirement-driven verification**. Tests treat the application and its artifacts as black-box systems validated against:
1. **User Requirements**: Derived directly from `ORIGINAL_REQUEST.md` (Cleanup R1, React Native Expo App R2, Spec Kit SDD Integration R3).
2. **Acceptance Criteria**: Strict verification of legacy cleanup, Spec Kit artifacts, Expo React Native architecture, TypeScript compilation (`tsc --noEmit`), ESLint linting, and production bundle export (`expo export`).
3. **Feature Inventory & Interface Contracts**: All 31 features documented in `PROJECT.md § Feature Inventory` and § Interface Contracts (Supabase client, deep linking `com.metrix.app://auth`, REST API `https://metrix-ruddy.vercel.app/api/*`, database schemas).

### 1.2 Anti-Facade & Forensic Integrity Mandate
- **No Facade Tests**: Tests execute real system checks, file system verifications, syntax tree parsers, build commands, and contract validators. Tests must never return artificial `true` without executing logic.
- **Fail-First Progressive Testability**: Tests for unimplemented milestones fail cleanly with detailed diagnostic messages outlining missing files, failed commands, or unfulfilled interface contracts.
- **Progressive Milestone Execution**: The test runner supports milestone filtering (`--milestone=M1`, `--milestone=M2`, etc.) allowing developers and CI to run tests corresponding to current and completed milestones.
- **Standardized Exit Codes**:
  - `0`: All executed tests passed.
  - `1`: One or more test assertions failed or errors occurred.
  - `2`: Invalid command-line usage or configuration failure.

---

## 2. Multi-Tier Testing Pyramid & Coverage Thresholds

| Tier | Category | Minimum Threshold | Focus |
|---|---|---|---|
| **Tier 1** | Smoke & Positive Paths | $\ge 5$ assertions / cases per feature | Verifies happy paths, file existence, component exports, syntax validity, basic render readiness. |
| **Tier 2** | Boundary & Negative Paths | $\ge 5$ assertions / cases per feature | Validates error handling, invalid inputs, edge-case states, missing auth tokens, zero-point floors, network failures. |
| **Tier 3** | Pairwise Combinations & Integration | Cross-module pairwise matrix | Validates cross-component interactions (e.g., Theme $\times$ Locale RTL/LTR, Dual-Mode $\times$ Filter State, Streak $\times$ Freeze Budget). |
| **Tier 4** | Real-World Application Scenarios | Complete end-to-end user journeys | Multi-step end-to-end user flows verifying cohesive system operation from sign-in to export. |

---

## 3. Feature Inventory & Coverage Mapping

The 31 features from `PROJECT.md` are mapped across all 4 testing tiers:

| # | Feature | Milestone | Tier 1: Smoke / Positive Paths | Tier 2: Boundary & Negative Paths | Tier 3: Integration & Pairwise | Tier 4: Scenarios |
|---|---------|-----------|--------------------------------|-----------------------------------|--------------------------------|-------------------|
| 1 | Legacy Mobile Cleanup | M1 | Verifies removal of `capacitor.config.ts`, `android/`, `app-debug.apk`, `www/`, `build-mobile.sh` | Verifies no dangling capacitor plugins or scripts in root `package.json` | Cross-check clean root vs mobile build targets | Clean repo setup |
| 2 | Spec Kit SDD Initialization | M1 | Verifies `.specify/` configuration, Project Constitution, workflow definitions, and CLI check | Rejects malformed constitution, tests missing feature directories | CLI check $\times$ bash scripts permissions | SDD lifecycle |
| 3 | Expo RN Project Bootstrap | M2 | Verifies `mobile/package.json`, Expo SDK 52+, Expo Router v4, `mobile/app.json` | Rejects missing bundle ID, validates invalid configuration values | Expo manifest $\times$ Babel / TSConfig | Project Bootstrap |
| 4 | Supabase Mobile Client & Storage | M2 | Verifies Supabase client initialization, `AsyncStorage` persistence, URL & anon key | Verifies fallback on missing env vars, offline storage failure handling | Session storage $\times$ Database RPC calls | Auth & Sync |
| 5 | Design Tokens & Localization | M2 | Verifies OKLCH-to-Hex tokens (`#060606`, `#121215`, `#0097b2`), bilingual symmetry | Rejects untranslated keys, verifies fallback to English on missing key | Theme (Dark/Light) $\times$ Locale (AR/EN RTL/LTR) | Visual Shell |
| 6 | Auth: Email & Password | M2 | Verifies sign-in, signup, password reset routes and form fields | Rejects invalid email formats, weak passwords, mismatch passwords | Auth form errors $\times$ session state gate | User Onboarding |
| 7 | Auth: Google OAuth & Deep Linking | M2 | Verifies PKCE Google Sign-In handlers, deep link scheme `com.metrix.app://auth` | Rejects invalid deep link tokens, handles OAuth cancellation | Deep link callback $\times$ Root layout auth gate | OAuth Flow |
| 8 | App Shell & Orbit Dock | M3 | Verifies Orbit Dock bottom tabs, Home, Goals, Settings navigation links | Verifies tab selection clamping, hidden dock on modal routes | Tab state $\times$ Safe area insets | Shell Navigation |
| 9 | Home: Dual-Mode Box | M3 | Verifies toggle between "New Goal" prompt and "Daily Log" progress selector | Rejects empty prompt submission, verifies mode persistence | Dual mode toggle $\times$ Active goal count | Daily Routine |
| 10 | Home: Recent Goals Grid | M3 | Verifies goal cards render, progress ring SVGs, points counters, streak badges | Handles zero goals empty state, clamped progress (0% and 100%) | Goals grid $\times$ Streak freeze indicator | Dashboard Flow |
| 11 | Home: Daily Focus Card | M3 | Verifies coaching inquiry question display, voice player UI, text input | Handles audio playback failure, empty response validation | Voice playback $\times$ Text answer submission | Daily Coaching |
| 12 | Daily Progress Log Modal | M3 | Verifies multi-goal progress selector, task check-off checklist, note submit | Rejects empty check-in submit, verifies point total calculation | Multi-goal selection $\times$ AI evaluation trigger | Daily Checkin |
| 13 | Milestone Photo & Log Modal | M3 | Verifies image picker launch, preview render, upload to `milestones` bucket | Handles upload failure, invalid MIME type rejection | Image upload $\times$ Milestone progress increment | Milestone Celebration |
| 14 | Focus Mode / Pomodoro Timer | M3 | Verifies countdown clock, play/pause controls, duration settings | Handles timer interruption, zero second boundary, background pause | Ambient sound toggle $\times$ Vibration trigger | Focus Session |
| 15 | Goals List & Filtering | M4 | Verifies goals list render, domain filter tags, search text filtering | Handles search with zero results, special characters in query | Search query $\times$ Domain filter tag combination | Goals Management |
| 16 | Goals Aggregate Statistics | M4 | Verifies summary cards (Total Goals, Target Points, Today Ratio, Goal Matrix) | Handles division by zero on 0 target points, null log records | Aggregate math $\times$ Time window selection | Metrics Overview |
| 17 | AI Goal Creation Wizard | M4 | Verifies 5-step wizard (Investigation, Questions, Plan, Review, Launch) | Handles Gemini API 429 quota error, rejects self-harm content | AI Plan tuner $\times$ Subtask weight rebalance | AI Goal Creation |
| 18 | Manual Goal Creation Stepper | M4 | Verifies 4-step manual wizard (Basics, Timeline, Hierarchical Tasks, Launch) | Rejects 0 duration, empty task tree, task without title | Manual stepper $\times$ Task weight normalization | Manual Goal Setup |
| 19 | Goal Detail Dashboard Header | M4 | Verifies flame streak counter, points meter, 1-per-week freeze rescue button | Disables freeze button when budget = 0 or no gap exists | Freeze budget $\times$ Consecutive day streak count | Goal Retention |
| 20 | Hierarchical Task Tree | M4 | Verifies 2-level task tree (Main, Subtasks, 2-min mini tasks), checkin toggle | Handles orphan subtask pruning, skip reasons popover selection | Checkin toggle $\times$ Points accumulation | Task Execution |
| 21 | Growth Trajectory Chart | M4 | Verifies SVG chart render, target projection line, historical points curve | Handles single data point, non-monotonic date entries | Time range (7d, 30d, all) $\times$ Target pacing | Progress Visuals |
| 22 | Matrix Heatmap Calendar | M4 | Verifies daily points cells, color heat tiers (0-4), rest day freeze icons | Handles month rollover, leap years, empty history | Heat tier color $\times$ Frozen day badge | Habit Tracking |
| 23 | 1v1 Challenge Duel Room | M4 | Verifies 10-char invite code generator, duel scoreboard, activity feed | Rejects invalid duel codes, handles ties in points | Duel score update $\times$ Live activity feed | Social Duel |
| 24 | Weekly Performance Review | M4 | Verifies top tasks, struggling tasks list, AI coaching advice display | Handles zero completions in week, all-completed tasks edge case | Top tasks calculation $\times$ Recommendation engine | Weekly Review |
| 25 | Profile & Avatar Management | M5 | Verifies display name edit, photo picker, upload to `avatars` bucket | Rejects file sizes exceeding bucket limits, empty display names | Avatar upload $\times$ Supabase auth session profile | Profile Edit |
| 26 | Settings & Preferences | M5 | Verifies Theme toggle (Dark/Light), Language toggle (AR/EN), notification toggle | Verifies persistence to `AsyncStorage`, RTL layout restart trigger | Theme toggle $\times$ Language toggle matrix | Preferences |
| 27 | Markdown Dossier Export | M5 | Verifies dossier markdown generation, native share sheet trigger | Handles goals with 0 tasks, goals with 100+ check-ins | Markdown export $\times$ Native share API mock | Data Portability |
| 28 | Account Danger Zone | M5 | Verifies cache clear prompt, data reset confirmation modal, sign out | Prevents accidental reset without confirmation keyword | Cache clear $\times$ Session logout | Account Security |
| 29 | TypeScript & Lint Verification | M5 | Verifies `tsc --noEmit` exits with 0, ESLint exits with 0 in `mobile/` | Catches deliberate type mismatch, detects missing import lints | Full AST linting $\times$ Strict type checking | Code Quality |
| 30 | Production Bundle Export | M5 | Verifies `npx expo export` exits with 0 and writes bundle assets to `mobile/dist` | Verifies no development secrets in exported bundle assets | Hermes bytecode $\times$ Static asset manifest | Production Build |
| 31 | E2E & Forensic Integrity Audit | M6 | Verifies zero test regressions across full suite, produces audit certification | Rejects facade tests, detects mock leaks, verifies real commands | Cross-platform compatibility $\times$ CI gates | Complete Audit |

---

## 4. Test Architecture & Directory Layout

```
/Users/wbtio/Desktop/METRIX/
├── TEST_INFRA.md                          # This document
├── TEST_READY.md                          # Test Readiness Declaration
├── tests/
│   └── e2e/
│       ├── run-all.sh                     # Executable CLI test runner script
│       ├── runner.mjs                     # Test engine, milestone filter, TAP reporter
│       ├── helpers/
│       │   ├── test-utils.mjs             # Assertion helpers, process runners, AST checkers
│       │   └── fixtures.mjs               # Mock data, contract schemas, sample payloads
│       ├── m1-legacy-cleanup-speckit.test.mjs    # Milestone 1: Cleanup & Spec Kit SDD
│       ├── m2-rn-foundation-auth.test.mjs        # Milestone 2: RN Expo Setup, Tokens & Auth
│       ├── m3-app-shell-tracking.test.mjs        # Milestone 3: Orbit Dock, Home & Tracking
│       ├── m4-goals-wizards-dashboard.test.mjs   # Milestone 4: Goals, Wizards, Dashboard & Duel
│       ├── m5-settings-build-quality.test.mjs    # Milestone 5: Settings, Export & Build Verifications
│       ├── acceptance-criteria.test.mjs          # Acceptance criteria verification
│       └── scenarios.test.mjs                    # Tier 4 real-world user application journeys
```

### 4.1 Test Runner Invocation

The test suite can be executed with either the shell script or directly via Node:

```bash
# Run all tests
./tests/e2e/run-all.sh
# or
node tests/e2e/runner.mjs

# Run specific milestone
node tests/e2e/runner.mjs --milestone=M1
node tests/e2e/runner.mjs --milestone=M2
node tests/e2e/runner.mjs --milestone=M3
node tests/e2e/runner.mjs --milestone=M4
node tests/e2e/runner.mjs --milestone=M5
node tests/e2e/runner.mjs --milestone=M6

# Run Acceptance Criteria verification only
node tests/e2e/runner.mjs --acceptance

# Run Tier 4 Application Scenarios only
node tests/e2e/runner.mjs --scenarios

# JSON output mode (for automated CI reporting)
node tests/e2e/runner.mjs --json
```

---

## 5. Tier 4: Real-World Application Scenarios

The suite includes five realistic, multi-step user scenarios validating the cohesive functioning of the mobile application:

### Scenario 1: New User Onboarding & AI Goal Launch Journey
1. **User Sign Up**: User opens app, navigates to `mobile/app/(auth)/signup.tsx`, enters credentials (`user@metrix.app`), validates email format, and creates account.
2. **Session Persistence**: Verifies `AsyncStorage` securely stores Supabase session tokens.
3. **App Shell Entry**: Root `_layout.tsx` detects active session and directs to Orbit Dock `(tabs)`.
4. **AI Goal Creation**: User taps "New Goal" in Dual-Mode box, initiates 5-step wizard (`mobile/app/create-goal/`), sends prompt to Gemini AI service, reviews generated hierarchical task tree (Main Tasks, Subtasks, 2-min mini tasks), tunes daily weights, and launches goal.
5. **Dashboard Reflection**: New goal appears in Recent Goals grid with 0 points and initial streak counter.

### Scenario 2: Daily Habit Execution & AI Voice Evaluation Journey
1. **Home Screen Focus**: User selects active goal, listens to daily coaching inquiry.
2. **Focus Mode Session**: User starts 25-minute Pomodoro timer (`mobile/app/focus-mode.tsx`), completes task, receives celebration trigger.
3. **Progress Checkin**: User opens Daily Progress Log modal (`mobile/app/progress-log.tsx`), checks off 2 subtasks, attaches voice audio note.
4. **AI Evaluation Flow**: Payload sent to evaluation service, points awarded according to task weights, local points state updated.
5. **Heatmap & Streak Update**: Day calendar matrix reflects new heat tier (tier 2), streak counter increments from 3 to 4 days.

### Scenario 3: Missed Day Streak Freeze Rescue Journey
1. **Gap Detection**: User skips logging on Wednesday; logs back in on Thursday.
2. **Streak Risk Warning**: Goal Detail header shows streak at risk (pending gap).
3. **Rescue Trigger**: User clicks "Freeze Streak" button; system checks weekly budget ($\le 1$ freeze per Monday-Sunday calendar week).
4. **Persistence & State Restoration**: Freeze date recorded in goal metadata, streak counter preserved without reset, calendar cell displays rest day snowflake badge.
5. **Weekly Performance Review**: Weekly review card highlights freeze usage and generates AI habit recovery recommendation.

### Scenario 4: 1v1 Duel Room Competition Journey
1. **Challenge Creation**: User generates a 10-character duel code for an active goal.
2. **Opponent Join**: Opponent accepts invitation via deep link or manual code entry.
3. **Checkin & Point Racing**: Both users complete daily subtasks; points increment live on scoreboard.
4. **Milestone Log**: Challenger hits 50% milestone, captures celebratory photo via camera picker, uploads to `milestones` storage bucket.
5. **Duel Feed & Victory Verification**: Activity feed broadcasts milestone event, scoreboard updates standings.

### Scenario 5: Offline Continuity, Localization & Dossier Export
1. **Offline Logging**: Network disconnection simulated; task checkins persisted locally in `AsyncStorage`.
2. **Localization Toggle**: User enters Settings (`mobile/app/(tabs)/settings.tsx`), switches language from English to Arabic.
3. **RTL Dynamic Shift**: Text direction shifts to RTL, Arabic translations applied symmetrically across all dock tabs and task cards.
4. **Dossier Generation**: User selects "Export Goal Dossier"; Markdown generator formats goal analytics, task hierarchy, and streak history.
5. **Native Share Verification**: Native share sheet handler invoked with dossier markdown payload.

---

## 6. Acceptance Criteria Traceability Matrix

| Requirement | Acceptance Criterion | Test Verification Method | E2E Test Suite File |
|---|---|---|---|
| **R1. Legacy Cleanup** | `capacitor.config.ts`, `android/`, `app-debug.apk`, `www/`, `build-mobile.sh` removed | Filesystem existence assertions, git tracked check | `m1-legacy-cleanup-speckit.test.mjs`, `acceptance-criteria.test.mjs` |
| **R2. RN Expo Mobile App** | Expo SDK 52+, Expo Router v4, clean `mobile/` structure | Manifest inspection, package dependency checks | `m2-rn-foundation-auth.test.mjs`, `acceptance-criteria.test.mjs` |
| **R2. Type Checking** | Zero TypeScript compilation errors (`tsc --noEmit`) | Subprocess execution of `npx tsc --noEmit` in `mobile/` | `m5-settings-build-quality.test.mjs`, `acceptance-criteria.test.mjs` |
| **R2. Linting** | Zero ESLint errors | Subprocess execution of `npx eslint` in `mobile/` | `m5-settings-build-quality.test.mjs`, `acceptance-criteria.test.mjs` |
| **R2. Bundle Export** | Production bundle export succeeds (`npx expo export`) | Subprocess execution of `npx expo export` in `mobile/` | `m5-settings-build-quality.test.mjs`, `acceptance-criteria.test.mjs` |
| **R2. Screen & Feature Parity** | 28 primary web pages, components, and workflows ported | Component exports, navigation routes, UI contracts | `m3-app-shell-tracking.test.mjs`, `m4-goals-wizards-dashboard.test.mjs`, `m5-settings-build-quality.test.mjs` |
| **R3. Spec Kit SDD** | Spec Kit constitution, specs, plan, tasks created via `specify-cli` | `.specify/` and `specs/001-mobile-conversion/` artifact validation | `m1-legacy-cleanup-speckit.test.mjs`, `acceptance-criteria.test.mjs` |

---

## 7. Execution & Continuous Verification

All tests are verified via the automated test runner:
```bash
./tests/e2e/run-all.sh
```

The runner exits with code `0` only when all executed tests pass. All failures are logged with exact assertion diagnostics, expected vs actual values, and source line numbers.
