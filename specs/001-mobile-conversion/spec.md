# Feature Specification: METRIX React Native Mobile Conversion

**Feature Directory**: `specs/001-mobile-conversion`
**Status**: Approved
**Input**: Convert existing METRIX web application into a complete, production-ready React Native mobile application using Expo and Spec Kit, and remove obsolete legacy Capacitor files.

## User Scenarios & Testing

### User Story 1 - Authentication & Session Management (Priority: P1) 🎯 MVP
As a METRIX user, I want to authenticate via email/password, stay logged in across application restarts, and securely log out.

**Why this priority**: Authentication is the gatekeeper for all user data, goal tracking, and personalized state.

**Independent Test**: Launch mobile app, sign in with valid credentials, restart app to verify session persistence, navigate to settings, and log out.

**Acceptance Scenarios**:
1. **Given** unauthenticated state, **When** user enters valid credentials and submits, **Then** user is authenticated and redirected to Dashboard.
2. **Given** authenticated user, **When** app is closed and reopened, **Then** session is restored without re-prompting login.
3. **Given** invalid credentials, **When** login is submitted, **Then** a localized bilingual error message is displayed.

---

### User Story 2 - Core Dashboard & Task Check-ins (Priority: P1) 🎯 MVP
As an accountable individual, I want to view my active goals, explore main and sub-tasks, check off daily/weekly tasks, and observe my streak and points update.

**Why this priority**: Daily task execution and point feedback form the core loop of METRIX.

**Independent Test**: Load Dashboard, view goals, toggle a task check-in, verify points and streak counters update in real time.

**Acceptance Scenarios**:
1. **Given** active goal with tasks, **When** Dashboard renders, **Then** main tasks and sub-tasks are displayed with period indicators and point badges.
2. **Given** an incomplete task, **When** user taps check-in, **Then** check-in is recorded in Supabase, points increment, and streak updates.
3. **Given** completed task, **When** user unchecks, **Then** points decrement and status reverts.

---

### User Story 3 - Daily Progress Logging & AI Evaluation (Priority: P2)
As a disciplined user, I want to log my daily progress reflections and receive structured AI evaluation and scoring from Gemini.

**Why this priority**: Progress journaling and AI coaching provide accountability depth beyond binary check-ins.

**Independent Test**: Open progress modal, enter daily log text, submit for AI evaluation, verify feedback score and criteria breakdown are displayed and saved.

**Acceptance Scenarios**:
1. **Given** user with active goals, **When** daily progress log is submitted, **Then** AI evaluates progress against scorable tasks and awards points.
2. **Given** milestone log, **When** milestone is achieved, **Then** celebration modal displays and milestone entry is saved.

---

### User Story 4 - Goal Creation & Management (Priority: P2)
As a goal setter, I want to create goals manually or through the interactive AI Plan Architect wizard.

**Why this priority**: Users must be able to establish new commitments directly from their mobile device.

**Independent Test**: Complete manual goal creation flow, verify new goal appears in Dashboard and Supabase `goals` table.

**Acceptance Scenarios**:
1. **Given** Goal Creator page, **When** user fills title, duration, and tasks, **Then** goal is persisted and becomes selectable.
2. **Given** AI Wizard, **When** user answers clarifying questions, **Then** AI generates task hierarchy and saves the goal.

---

### User Story 5 - Competitive Challenges & Leaderboards (Priority: P3)
As a competitive user, I want to join goal challenges, see participant rankings, and track competitive progress.

**Why this priority**: Social pressure and gamification boost user retention.

**Independent Test**: Navigate to Challenge tab, join or view challenge room, verify participant scores and rankings.

**Acceptance Scenarios**:
1. **Given** active challenge, **When** user opens challenge details, **Then** leaderboard lists all participants ordered by points.

---

### User Story 6 - Settings, Profile & Bilingual Localization (Priority: P3)
As a bilingual user, I want to toggle between Arabic and English, update profile information, and configure notification preferences.

**Why this priority**: Complete Arabic RTL support is a foundational requirement of METRIX.

**Independent Test**: Open Settings, switch language to English/Arabic, verify interface changes language and layout direction (RTL/LTR) immediately.

**Acceptance Scenarios**:
1. **Given** Arabic mode (default), **When** toggled to English, **Then** typography, alignment, and navigation reflect LTR English.

---

## Edge Cases

- **Offline / Flaky Connection**: Mobile client shows offline indicator and queues non-critical UI updates.
- **Session Expiry**: When refresh token is invalidated, user is gracefully redirected to login without state corruption.
- **Deep-Link Cold Start**: App opened via `com.metrix.app://auth` when cold parses auth code and transitions to authenticated session.
- **Extreme Text Lengths**: Arabic text with diacritics or long task titles wrap properly without horizontal viewport overflow.

## Requirements

### Functional Requirements

- **FR-001**: Mobile project MUST be initialized inside `/Users/wbtio/Desktop/METRIX/mobile` using Expo SDK and Expo Router.
- **FR-002**: Obsolete Capacitor files (`capacitor.config.ts`, `android/`, `app-debug.apk`, `www/`) MUST be completely removed before Expo initialization.
- **FR-003**: Supabase mobile client MUST use `@react-native-async-storage/async-storage` for persistent session management.
- **FR-004**: System MUST support email/password authentication and deep-link OAuth callback handling.
- **FR-005**: System MUST render Dashboard with active goal selection, streak calculation, and task hierarchy (main and sub layers).
- **FR-006**: System MUST persist task check-ins with optimistic UI feedback and Supabase synchronization.
- **FR-007**: System MUST provide daily progress logging with AI evaluation modal matching web functionality.
- **FR-008**: System MUST support bilingual localization (Arabic RTL and English LTR) with instant switching.
- **FR-009**: System MUST support Challenge rooms, leaderboards, and activity feeds.
- **FR-010**: System MUST pass TypeScript type checking (`npx tsc --noEmit`) with zero errors.
- **FR-011**: System MUST pass production bundle export (`npx expo export`) with zero errors.

### Key Entities

- **Goal**: Core commitment entity (`id`, `user_id`, `title`, `category`, `total_points`, `current_points`, `target_date`, `is_pinned`).
- **SubLayer**: Goal task layer (`id`, `goal_id`, `title`, `weight`, `order_index`).
- **TaskCheckin**: Check-in event (`id`, `goal_id`, `task_id`, `checkin_date`, `points_earned`, `status`).
- **DailyLog**: Daily reflection log (`id`, `user_id`, `log_date`, `voice_note_url`, `text_content`, `ai_evaluation`).

## Success Criteria

### Measurable Outcomes

- **SC-001**: `npx tsc --noEmit` exits with code 0 (zero errors).
- **SC-002**: `npx expo export` exports web/iOS/Android production bundle with zero errors.
- **SC-003**: 100% screen parity achieved for Home, Dashboard, Goals, Progress, Challenges, and Settings.
- **SC-004**: Zero legacy Capacitor artifacts remain in `mobile/`.
- **SC-005**: Supabase authentication and session persistence verified on device storage.

## Assumptions

- Target mobile platforms are iOS 16+ and Android 10+.
- Supabase project remains identical and shares tables with the web application.
- Hosted API endpoints on Vercel are reachable for AI evaluation and transcription.
