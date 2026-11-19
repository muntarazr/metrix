# Graph Report - METRIX  (2026-11-18)

## Corpus Check
- 433 files · ~321,146 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 6, .css 3, .ico 2)

## Summary
- 2534 nodes · 6890 edges · 139 communities (111 shown, 28 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 165 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ab0f767b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- challenge/index.ts
- answer-helpers.ts
- DayCalendarGrid.tsx
- lucide-react-native
- cn
- gemini/index.ts
- mobile/package.json
- class-variance-authority
- build_svg.py
- METRIX
- TaskAppearancePicker.tsx
- date-fns
- create-goal/index.tsx
- test-utils.mjs
- ManualTasksStep.tsx
- next
- common.sh
- METRIX Goal & Accountability Engine
- GoalsList.tsx
- progress-log-actions.ts
- expo
- milestone/route.ts
- steps
- react-native
- ActivityCard.tsx
- Dashboard.tsx
- package.json
- Language
- تدقيق إعادة هيكلة METRIX — التقرير الموحّد
- lib/daily-focus.ts
- OrbitDock.tsx
- Tasks: [FEATURE NAME]
- m4-adversarial-probe-1.test.mjs
- daily-log-feedback.ts
- with
- runM5AdversarialProbes
- goal-edit-types.tsx
- requireUser
- home/page.tsx
- TaskFocusMode.tsx
- CLAUDE.md
- goal-exporter.test.ts
- assertFileExists
- GoalCreatorPage.tsx
- @supabase/ssr
- قاعدة بيانات ماتريكس
- SubTaskItem.tsx
- runM4AdversarialProbes
- components.json
- goals.tsx
- compilerOptions
- compilerOptions
- devDependencies
- android-assets.js
- goal/[id].tsx
- milestone-image-prompt.ts
- E2E Test Infrastructure & Test Philosophy
- @radix-ui/react-popover
- useTranslation.ts
- ProgressLogDialog.tsx
- User Scenarios & Testing
- next.config.ts
- TaskEditDialog.tsx
- src/lib/translations.ts
- utils.ts
- matrix-orb.tsx
- weekly-review/route.ts
- 📋 جدول المهام الساعية (Hourly Execution Ledger)
- Feature Specification: [FEATURE NAME]
- app/page.tsx
- SubTaskItem.tsx
- goal-creator-types.ts
- mobile/src/lib/goal-exporter.ts
- image/route.ts
- FocusTimerHarness
- 📅 The 7-Day Campaign Blueprint
- Core Principles
- Tasks: METRIX React Native Mobile Conversion
- by-goal/route.ts
- ActivityCard.tsx
- lucide-react
- scenarios.test.mjs
- runM3AdversarialProbes
- Brand
- Implementation Plan: METRIX React Native Mobile Conversion
- testsprite
- Product
- Project: METRIX Mobile (React Native Expo & Spec Kit)
- Core Principles
- Implementation Plan: [FEATURE]
- Core Entities & Schemas
- TaskColorKey
- ManualGoalCreatorPage.tsx
- AvatarModalHarness
- m6-2-challenger-remediation-stress.test.mjs
- Button
- formatNumberEn
- TEST READY: METRIX Mobile E2E Test Suite
- Design
- scripts
- scripts
- metrix-goal-engine/package.json
- layout.tsx
- AnalyzingScreen.tsx
- @capacitor/browser
- Endpoints
- Quickstart Guide: METRIX Mobile Development
- قوالب رسائل ماتريكس
- 🤖 T3 Code Automated Schedule Prompt for METRIX Marketing Campaign
- devDependencies
- createClient
- [CHECKLIST TYPE] Checklist: [FEATURE NAME]
- utils.ts
- PULL_REQUEST_TEMPLATE.md
- check-db.sh
- deploy-vercel.sh
- git-push-with-token.sh
- run-all.sh
- day1-curl-test.sh
- CAMPAIGN_LOG.md
- Architecture
- ref_node_assert
- scroll-area.tsx
- clsx
- @dnd-kit/core
- @dnd-kit/sortable
- @google/genai
- @radix-ui/react-dialog
- postcss.config.mjs
- build.sh
- fonts/README.md
- @radix-ui/react-tooltip
- react-confetti-boom
- react-dom@19.2.3

## God Nodes (most connected - your core abstractions)
1. `cn()` - 243 edges
2. `react` - 156 edges
3. `lucide-react` - 94 edges
4. `Language` - 86 edges
5. `📋 جدول المهام الساعية (Hourly Execution Ledger)` - 67 edges
6. `requireUser()` - 53 edges
7. `Button` - 41 edges
8. `next` - 41 edges
9. `createClient()` - 39 edges
10. `assertFileExists()` - 36 edges

## Surprising Connections (you probably didn't know these)
- `Data model` --references--> `main()`  [INFERRED]
  CLAUDE.md → tests/e2e/runner.mjs
- `2.2 ~2,384 سطر غير مُودَع في مكان واحد فقط` --references--> `main()`  [INFERRED]
  REFACTOR-AUDIT.md → tests/e2e/runner.mjs
- `المرحلة 4 — التكرار في الواجهة (5 أيام) — **أعلى مكسب / متوسط مخاطرة**` --references--> `ProgressLogDialog()`  [INFERRED]
  REFACTOR-AUDIT.md → src/components/progress/ProgressLogDialog.tsx
- `🟢 P3 — تحسينات بنيوية` --references--> `DayCalendarGrid()`  [INFERRED]
  REFACTOR-AUDIT.md → src/components/dashboard/DayCalendarGrid.tsx
- `ثلاث مصائد تفشل صامتة` --references--> `getRpcHttpStatus()`  [INFERRED]
  supabase/migrations/README.md → src/app/api/goal/milestone/route.ts

## Import Cycles
- None detected.

## Communities (139 total, 28 thin omitted)

### Community 0 - "challenge/index.ts"
Cohesion: 0.14
Nodes (31): BoardCard(), BoardCardProps, cardClass, ChallengeHistoryItem, ChallengePerson, ChallengeSnapshot, ChallengeTabProps, compactCopy (+23 more)

### Community 1 - "answer-helpers.ts"
Cohesion: 0.07
Nodes (58): CURRENCY_UNITS, DISTANCE_UNITS, durationValueToMinutes(), formatDurationMinutes(), formatWeekdaysLabel(), isFrequencyUnit(), isHoursUnit(), isPeriodUnit() (+50 more)

### Community 2 - "DayCalendarGrid.tsx"
Cohesion: 0.08
Nodes (42): CalendarCell, DayCalendarTooltipData, getDayBadgeLabel(), HEAT_SURFACE, HEAT_TEXT, HEAT_TIERS, HEAT_TODAY_RING, HeatTier (+34 more)

### Community 3 - "lucide-react-native"
Cohesion: 0.11
Nodes (32): AuthCallback(), styles, ProgressLogModal(), styles, TaskItem, HomeScreen(), styles, CoachPersona (+24 more)

### Community 4 - "cn"
Cohesion: 0.08
Nodes (37): radix-ui@^1.4.3, radix-ui, Accordion(), AccordionContent(), AccordionItem(), AccordionTrigger(), Alert(), AlertDescription() (+29 more)

### Community 5 - "gemini/index.ts"
Cohesion: 0.13
Nodes (40): clamp(), DAILY_FOCUS_ANGLES, generateDailyFocus(), hashSeed(), pickDailyFocusAngle(), clamp(), convertMainTasksToRows(), evaluateDailyLog() (+32 more)

### Community 6 - "mobile/package.json"
Cohesion: 0.05
Nodes (54): MetrixAppIndex(), NativeWebView, styles, RootLayout(), RootNavigation(), styles, dependencies, expo@58.0.23 (+46 more)

### Community 8 - "build_svg.py"
Cohesion: 0.06
Nodes (18): paths_of(), bbox(), bezier_pts(), fmt(), icon(), lockup(), parse(), svg() (+10 more)

### Community 9 - "METRIX"
Cohesion: 0.04
Nodes (44): Code of Conduct, Contributing to METRIX, Development Setup, Prerequisites, Pull Request Guidelines, Quality Checks & Testing, Quick Setup, الأهداف: (+36 more)

### Community 10 - "TaskAppearancePicker.tsx"
Cohesion: 0.14
Nodes (24): المرحلة 1 — استرجاع ما سقط (يوم واحد) — **الأولوية المطلقة**, DayCalendarHeaderProps, MonthPickerItem, SKIP_REASONS, TaskSkipPopover(), TaskSkipPopoverProps, getGoalIcon(), GoalIconPicker() (+16 more)

### Community 12 - "create-goal/index.tsx"
Cohesion: 0.07
Nodes (28): CreateGoalAiWizard(), styles, WizardStep, ManualGoalRoute(), styles, CATEGORIES, DIFFICULTIES, ManualGoalCreator() (+20 more)

### Community 13 - "test-utils.mjs"
Cohesion: 0.17
Nodes (21): runAcceptanceCriteriaTests(), assert(), assertContains(), assertDirectoryExists(), assertFileMissing(), assertGreaterThanOrEqual(), AssertionError, assertJsonValid() (+13 more)

### Community 14 - "ManualTasksStep.tsx"
Cohesion: 0.26
Nodes (12): DifficultyLevel, CUSTOM_CATEGORIES_STORAGE_KEY, DOMAINS, DRAFT_STORAGE_KEY, ManualTaskDraft, SavedDraft, SIMPLE_DIFFICULTIES, TIME_PRESETS (+4 more)

### Community 15 - "next"
Cohesion: 0.19
Nodes (25): next, المرحلة 6 — ملف العملاق `gemini.ts` (5 أيام) — **الأعلى مخاطرة، أخيراً**, POST(), POST(), POST(), POST(), POST(), POST() (+17 more)

### Community 16 - "common.sh"
Cohesion: 0.11
Nodes (30): check-prerequisites.sh script, check_dir(), check_file(), find_specify_root(), format_speckit_command(), get_current_branch(), get_feature_paths(), get_invoke_separator() (+22 more)

### Community 17 - "METRIX Goal & Accountability Engine"
Cohesion: 0.05
Nodes (33): 1. 📁 Local Workspace Vault (Default & Zero-Config), 2. 🗄️ Database Connector (Supabase / Postgres / SQLite), 3. 📄 Cloud Docs & Note Connectors (Google Docs, Sheets, Notion, Obsidian), 🔍 Connector Discovery Protocol, METRIX Connectors & Persistent Storage Engine, 🔌 Supported Storage Adapters (Connectors), Core Evaluator Directive, LLM System Evaluation Prompt (+25 more)

### Community 18 - "GoalsList.tsx"
Cohesion: 0.15
Nodes (27): DashboardHeader(), Goal, MainTaskCardMenu(), SubTaskItem(), TaskScheduleDaysPicker(), ToastNotification(), ToastNotificationProps, ToastType (+19 more)

### Community 19 - "progress-log-actions.ts"
Cohesion: 0.15
Nodes (26): GoalCompletionCelebration(), GoalCompletionCelebrationProps, EvaluationResultsModal(), EvaluationResultsModalProps, countDistinctLoggedDays(), EvaluationApiResponse, EvaluationResult, formatLocalizedNumber() (+18 more)

### Community 20 - "expo"
Cohesion: 0.06
Nodes (32): backgroundColor, foregroundImage, adaptiveIcon, package, userInterfaceStyle, typedRoutes, expo, android (+24 more)

### Community 21 - "milestone/route.ts"
Cohesion: 0.14
Nodes (31): ALLOWED_ACCENT_COLORS, ALLOWED_ASPECT_RATIOS, ALLOWED_TIERS, badRequest(), buildFallbackSuggestions(), clamp(), computeScoreForTier(), CreateMilestonePayload (+23 more)

### Community 22 - "steps"
Cohesion: 0.06
Nodes (30): args, inputs, integration, spec, default, prompt, type, any (+22 more)

### Community 23 - "react-native"
Cohesion: 0.09
Nodes (36): styles, LoginScreen(), styles, ResetPasswordScreen(), styles, SignupScreen(), styles, DuelScreen() (+28 more)

### Community 24 - "ActivityCard.tsx"
Cohesion: 0.28
Nodes (15): EndChallengeDialog(), EndChallengeDialogProps, DailyFocusQuestionDialog(), DashboardDialogs(), TaskEditDialog(), weightScale(), GoalEditDialog(), AvatarDialog() (+7 more)

### Community 25 - "Dashboard.tsx"
Cohesion: 0.16
Nodes (23): Dashboard(), TaskInsights(), fetchHistory(), ActivityLog, BreakdownRow, DailyLogBreakdownRow, DashboardProps, DashboardTab (+15 more)

### Community 26 - "package.json"
Cohesion: 0.06
Nodes (35): dependencies, @base-ui/react@^1.8.0, canvas-confetti@^1.9.4, @capacitor/app@^7.1.2, @capacitor/core@^7.6.7, @dnd-kit/utilities@^3.2.2, lucide-react@^0.563.0, motion@^13.4.4 (+27 more)

### Community 27 - "Language"
Cohesion: 0.09
Nodes (32): DashboardHeaderProps, DayCalendarGridProps, DayLogDetailsModalProps, GoalEditDialogProps, ManualGoalCreatorPageProps, EmailAuthFormProps, copy, MatrixManifestoDialog() (+24 more)

### Community 28 - "تدقيق إعادة هيكلة METRIX — التقرير الموحّد"
Cohesion: 0.07
Nodes (29): 10. كيف تتحقّق من هذا التقرير, 1. الخلاصة التنفيذية, 2.1 ثلاث ميزات سقطت بصمت من `FocusTab`, 2.2 ~2,384 سطر غير مُودَع في مكان واحد فقط, 2. 🔴 P0 — اكتُشف أثناء التدقيق: انحدار feature + خطر فقدان عمل, 3.1 الأدوات المتاحة, 3.2 خط أساس lint الحقيقي (تصحيح رقم `CLAUDE.md`), 3.3 فخّ صامت في `npm test` (+21 more)

### Community 29 - "lib/daily-focus.ts"
Cohesion: 0.06
Nodes (48): DailyFocusHistorySection(), DailyFocusHistorySectionProps, DailyFocusQuestionSectionProps, DailyFocusSuggestionsList(), DailyFocusSuggestionsListProps, DailyFocusPanel(), DailyFocusPanelProps, DailyFocusQuestionDialogProps (+40 more)

### Community 30 - "OrbitDock.tsx"
Cohesion: 0.09
Nodes (32): 1. Mobile Framework Selection: Expo vs. Bare React Native, 2. Navigation Architecture: Expo Router v4 & Orbit Dock, 3. Persistent Supabase Authentication & Storage, 4. Bilingual Support & Native RTL Handling, 5. Visual Theme & Brand Consistency, Technical Research & Architecture Decisions: METRIX Mobile, GoalTitleReveal(), GoalTitleRevealProps (+24 more)

### Community 31 - "Tasks: [FEATURE NAME]"
Cohesion: 0.07
Nodes (26): Dependencies & Execution Order, Format: `[ID] [P?] [Story] Description`, Implementation for User Story 1, Implementation for User Story 2, Implementation for User Story 3, Implementation Strategy, Incremental Delivery, MVP First (User Story 1 Only) (+18 more)

### Community 32 - "m4-adversarial-probe-1.test.mjs"
Cohesion: 0.14
Nodes (4): assertDeepEqual(), runM4AdversarialProbes(), StreakFreezeHookHarness, TaskTreeHarness

### Community 33 - "daily-log-feedback.ts"
Cohesion: 0.15
Nodes (22): analyzeDailyPerformance(), AnalyzeDailyPerformanceParams, buildCoachMessage(), buildComparisonMessage(), buildDailyLogBreakdown(), buildFeedbackSnapshot(), buildWarningMessage(), clamp() (+14 more)

### Community 34 - "with"
Cohesion: 0.08
Nodes (23): runs-on, steps, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_SUPABASE_URL, jobs, build, name, on (+15 more)

### Community 35 - "runM5AdversarialProbes"
Cohesion: 0.15
Nodes (6): colors, evaluateStorageFolderRLS(), loadTranspiledModule(), ProfileDisplayNameHarness, runM5AdversarialProbes(), SettingsPreferencesHarness

### Community 36 - "goal-edit-types.tsx"
Cohesion: 0.19
Nodes (19): react-day-picker, getGoalEditAiLabels(), getGoalEditLabels(), dateInputToDate(), dateInputToStableIso(), DatePopoverField(), DatePopoverFieldProps, EditableGoal (+11 more)

### Community 37 - "requireUser"
Cohesion: 0.21
Nodes (17): getOpenGoalChallenge(), POST(), POST(), POST(), POST(), ChallengeRpcCode, getChallengeProfileSnapshot(), getErrorMessage() (+9 more)

### Community 38 - "home/page.tsx"
Cohesion: 0.16
Nodes (16): faqs, features, LandingPage(), steps, formatPrice(), Plan, plans, PricingSection() (+8 more)

### Community 39 - "TaskFocusMode.tsx"
Cohesion: 0.16
Nodes (17): playFocusChime(), INPUT_WIDTHS, MAX_HOURS, MAX_ZOOM, STORAGE_KEY_TIMER, STORAGE_KEY_ZOOM, TIMER_FONT_SIZES, FocusClockDisplay() (+9 more)

### Community 40 - "CLAUDE.md"
Cohesion: 0.22
Nodes (7): Auth email templates, Brand, Commands, Conventions, Environment, Product and design constraints, This is NOT the Next.js you know

### Community 41 - "goal-exporter.test.ts"
Cohesion: 0.12
Nodes (24): @supabase/supabase-js@^2.49.1, @supabase/supabase-js, IMAGEKIT_AUTH, migrateAll(), required, supabase, uploadToImageKit(), computeGoalExportAnalytics() (+16 more)

### Community 42 - "assertFileExists"
Cohesion: 0.18
Nodes (12): typescript, assertEqual(), assertFileExists(), expoLinkingParse(), runM2AdversarialProbes(), loadGoalExporterModule(), runM5AdversarialProbe2Tests(), validateMarkdownTables() (+4 more)

### Community 43 - "GoalCreatorPage.tsx"
Cohesion: 0.26
Nodes (16): getUnitDisplayLabel(), getUnitOptionsForQuestion(), periodUnitsForText(), extractDurationDaysFromAnswers(), extractFlatTasks(), isApiErrorResponse(), isArabicText(), isInvestigationResult() (+8 more)

### Community 44 - "@supabase/ssr"
Cohesion: 0.29
Nodes (5): @supabase/ssr@^0.8.0, @supabase/ssr, config, corsHeaders(), proxy()

### Community 45 - "قاعدة بيانات ماتريكس"
Cohesion: 0.29
Nodes (6): الطريقة الأسرع — ملف واحد, اللي ما يكشفه الكود, الملفات المنفصلة, ثلاث مصائد تفشل صامتة, قاعدة بيانات ماتريكس, نقطة تحتاج قرارك

### Community 46 - "SubTaskItem.tsx"
Cohesion: 0.12
Nodes (20): animateLayoutChanges(), dropAnimationConfig, getIsMounted(), getIsMountedOnServer(), IsOverlayContext, KEYBOARD_SENSOR_OPTIONS, MEASURING_CONFIG, MOUSE_SENSOR_OPTIONS (+12 more)

### Community 47 - "runM4AdversarialProbes"
Cohesion: 0.16
Nodes (6): assertMatch(), DuelRoomHarness, GoalsListHarness, GrowthChartHarness, HeatmapCalendarHarness, runM4AdversarialProbes()

### Community 48 - "components.json"
Cohesion: 0.10
Nodes (19): aliases, components, hooks, lib, ui, utils, iconLibrary, registries (+11 more)

### Community 49 - "goals.tsx"
Cohesion: 0.16
Nodes (16): CATEGORIES, GoalsScreen(), styles, GoalCard(), GoalCardProps, styles, GoalsAggregateStats(), GoalsAggregateStatsProps (+8 more)

### Community 50 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 51 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, baseUrl, esModuleInterop, isolatedModules, jsx, module, moduleResolution (+10 more)

### Community 52 - "devDependencies"
Cohesion: 0.12
Nodes (23): devDependencies, babel-plugin-react-compiler@1.0.0, eslint@^9, tailwindcss@^4, @tailwindcss/postcss@^4, @types/canvas-confetti@^1.9.0, @types/node@^20, @types/react@^19 (+15 more)

### Community 53 - "android-assets.js"
Cohesion: 0.12
Nodes (11): sharp@^0.35.3, sharp, fs, markSvg, path, sharp, vb, fs (+3 more)

### Community 54 - "goal/[id].tsx"
Cohesion: 0.09
Nodes (35): GoalDetailScreen(), styles, DEFAULT_SAMPLE_DATA, GrowthChart(), GrowthChartProps, GrowthDataPoint, styles, TimeRange (+27 more)

### Community 56 - "milestone-image-prompt.ts"
Cohesion: 0.26
Nodes (12): buildMilestoneImagePrompt(), BuildMilestoneImagePromptParams, buildMilestonePromptContext(), cleanText(), getGoalSummary(), MilestoneImagePromptContext, normalizePromptStyle(), normalizePromptTasks() (+4 more)

### Community 57 - "E2E Test Infrastructure & Test Philosophy"
Cohesion: 0.12
Nodes (16): 1.1 Opaque-Box, Requirement-Driven Testing, 1.2 Anti-Facade & Forensic Integrity Mandate, 1. Test Philosophy & Principles, 2. Multi-Tier Testing Pyramid & Coverage Thresholds, 3. Feature Inventory & Coverage Mapping, 4.1 Test Runner Invocation, 4. Test Architecture & Directory Layout, 5. Tier 4: Real-World Application Scenarios (+8 more)

### Community 58 - "@radix-ui/react-popover"
Cohesion: 0.20
Nodes (6): emoji-picker-react@^4.18.0, @google/generative-ai@^0.24.1, @radix-ui/react-popover@^1.1.15, emoji-picker-react, @google/generative-ai, @radix-ui/react-popover

### Community 59 - "useTranslation.ts"
Cohesion: 0.24
Nodes (9): defaultContext, TranslationContext, TranslationContextValue, ar, en, TranslationKey, Translations, translations (+1 more)

### Community 60 - "ProgressLogDialog.tsx"
Cohesion: 0.22
Nodes (22): useTaskOperations(), WeeklyReviewCard(), LogModeSelectScreen(), calculateUpdatesSnapshot(), submitMilestoneLog(), submitMultiGoalLog(), submitSingleGoalDailyLog(), syncTaskCheckins() (+14 more)

### Community 61 - "User Scenarios & Testing"
Cohesion: 0.12
Nodes (15): Assumptions, Edge Cases, Feature Specification: METRIX React Native Mobile Conversion, Functional Requirements, Key Entities, Measurable Outcomes, Requirements, Success Criteria (+7 more)

### Community 64 - "TaskEditDialog.tsx"
Cohesion: 0.16
Nodes (16): DashboardDialogsProps, MINUTE_PRESETS, TaskEditDialogProps, TaskPatch, Goal, UseTaskOperationsOptions, LogItem, TaskColorPicker() (+8 more)

### Community 65 - "src/lib/translations.ts"
Cohesion: 0.16
Nodes (19): BreakdownRow, copy, DailyLogRow, TaskAggregate, TaskCheckinRow, TaskInsightsProps, TopTaskItem, DailyFocusRequestPayload (+11 more)

### Community 66 - "utils.ts"
Cohesion: 0.17
Nodes (13): WeeklyReviewCardProps, WeeklyReviewRow, GoalInvestigatingStepProps, DURATION_PRESETS, ManualBasicsStep(), ManualBasicsStepProps, ManualDurationStep(), ManualDurationStepProps (+5 more)

### Community 67 - "matrix-orb.tsx"
Cohesion: 0.19
Nodes (13): GoalGeneratingStep(), GoalGeneratingStepProps, envelope(), intensityOf(), LABELS, MatrixOrb(), MatrixOrbProps, MatrixOrbState (+5 more)

### Community 68 - "weekly-review/route.ts"
Cohesion: 0.21
Nodes (11): CheckinRow, POST(), WEEKDAY_KEYS, computeGoalProjection(), daysBetween(), GoalProjection, GoalProjectionInput, PaceTone (+3 more)

### Community 69 - "📋 جدول المهام الساعية (Hourly Execution Ledger)"
Cohesion: 0.17
Nodes (17): 💬 أرشيف التوجيهات والملاحظات من Telegram, 📋 جدول المهام الساعية (Hourly Execution Ledger), 🚀 سجل التحديثات والأتمتة الساعية لمشروع METRIX (METRIX Autopilot Engine), 🛠️ سجل تقييم واختبار المهارات (Skills Audit Log), 📌 لوحة الحالة العامة (Status Dashboard), FocusModals(), FocusTabHeader(), FocusTaskList() (+9 more)

### Community 70 - "Feature Specification: [FEATURE NAME]"
Cohesion: 0.15
Nodes (12): Assumptions, Edge Cases, Feature Specification: [FEATURE NAME], Functional Requirements, Key Entities *(include if feature involves data)*, Measurable Outcomes, Requirements *(mandatory)*, Success Criteria *(mandatory)* (+4 more)

### Community 71 - "app/page.tsx"
Cohesion: 0.12
Nodes (27): Web and mobile share one codebase, @capacitor/app, Goal, Home(), PendingNavigation, OrbitShell(), OrbitShellProps, ConfirmModal() (+19 more)

### Community 72 - "SubTaskItem.tsx"
Cohesion: 0.21
Nodes (16): canvas-confetti, FocusTaskListProps, UseFocusReorderProps, MainTaskCard(), MainTaskCardProps, MainTaskCardMenuProps, SubTaskItemProps, TaskProgressInfo (+8 more)

### Community 73 - "goal-creator-types.ts"
Cohesion: 0.13
Nodes (15): TaskScheduleDaysPickerProps, DIFFICULTY_RATES, DIFFICULTY_TIERS, GoalCreatorPageProps, GoalCreatorStep, GoalUnderstanding, InvestigationQuestion, InvestigationResult (+7 more)

### Community 74 - "mobile/src/lib/goal-exporter.ts"
Cohesion: 0.26
Nodes (11): computeGoalExportAnalytics(), exportAndShareGoal(), exportGoalMarkdownDirect(), fetchFullGoalExportData(), FullGoalExportData, generateGoalMarkdownDossier(), GoalExportAnalytics, shareGoalDossier() (+3 more)

### Community 75 - "image/route.ts"
Cohesion: 0.27
Nodes (10): ALLOWED_IMAGE_MIME_TYPES, extractStorageFilename(), getExtensionFromMimeType(), isAllowedMimeType(), isRecord(), POST(), removeMilestoneImage(), PATCH() (+2 more)

### Community 77 - "📅 The 7-Day Campaign Blueprint"
Cohesion: 0.18
Nodes (10): Day 1 (Monday): The Hook — "Why Most Productivity Apps Fail", Day 2 (Tuesday): The Agent Skill Launch — `metrix-goal-engine` on skills.sh, Day 3 (Wednesday): Under the Hood — Architecture & Open Source Stack, Day 4 (Thursday): The Ruthless AI Evaluator Demo, Day 5 (Friday): Gamified Discipline — 1v1 Duels & Challenges, Day 6 (Saturday): Open Source Call for Contributors, Day 7 (Sunday): Weekly Sprint Review & Next Milestones, 🚀 METRIX & metrix-goal-engine — 7-Day Social Distribution & Launch Campaign (+2 more)

### Community 78 - "Core Principles"
Cohesion: 0.18
Nodes (10): Core Principles, Governance, [PRINCIPLE_1_NAME], [PRINCIPLE_2_NAME], [PRINCIPLE_3_NAME], [PRINCIPLE_4_NAME], [PRINCIPLE_5_NAME], [PROJECT_NAME] Constitution (+2 more)

### Community 79 - "Tasks: METRIX React Native Mobile Conversion"
Cohesion: 0.17
Nodes (11): Phase 10: Full-Fidelity In-App Web Integration & Convergence (Priority: P1), Phase 1: Setup & Legacy Cleanup, Phase 2: Foundational (Core Infrastructure), Phase 3: User Story 1 - Authentication & Session (Priority: P1), Phase 4: User Story 2 - Dashboard & Task Check-ins (Priority: P1), Phase 5: User Story 3 - Daily Progress Logging & AI Evaluation (Priority: P2), Phase 6: User Story 4 - Goal Creation & Management (Priority: P2), Phase 7: User Story 5 - Challenges & Leaderboards (Priority: P3) (+3 more)

### Community 80 - "by-goal/route.ts"
Cohesion: 0.29
Nodes (10): buildParticipantScore(), getRecentEvents(), maxIso(), noneSnapshot(), ParticipantRow, POST(), ScoreSlice, startOfUtcDay() (+2 more)

### Community 81 - "ActivityCard.tsx"
Cohesion: 0.19
Nodes (14): AccentColor, accentConfig, ActivityCard(), ActivityCardProps, EditMode, getTierLabel(), InlineEditor(), MilestoneTier (+6 more)

### Community 82 - "lucide-react"
Cohesion: 0.32
Nodes (9): lucide-react, FlatTask, GoalReviewStep(), GoalReviewStepProps, ReviewTaskCard(), ReviewTaskCardProps, TaskReplaceDialog(), TaskReplaceDialogProps (+1 more)

### Community 83 - "scenarios.test.mjs"
Cohesion: 0.35
Nodes (8): DESIGN_TOKENS, SAMPLE_DAILY_LOG, SAMPLE_DUEL, SAMPLE_GOAL, SAMPLE_SUB_LAYERS, validateGoalSchema(), validateTaskLayerSchema(), runScenarioTests()

### Community 85 - "Brand"
Cohesion: 0.20
Nodes (9): Asset set, Brand, Clear space and minimum size, Colour, Don't, Lockup, Regenerating, The mark (+1 more)

### Community 86 - "Implementation Plan: METRIX React Native Mobile Conversion"
Cohesion: 0.20
Nodes (9): Complexity Tracking, Constitution Check, Documentation (`specs/001-mobile-conversion/`), Implementation Plan: METRIX React Native Mobile Conversion, Project Structure, Source Code (`/Users/wbtio/Desktop/METRIX/mobile`), Structure Decision, Summary (+1 more)

### Community 87 - "testsprite"
Cohesion: 0.22
Nodes (8): API_KEY, mcp, testsprite, $schema, command, enabled, env, type

### Community 88 - "Product"
Cohesion: 0.22
Nodes (8): Accessibility & Inclusion, Anti-references, Brand Personality, Design Principles, Product, Product Purpose, Register, Users

### Community 89 - "Project: METRIX Mobile (React Native Expo & Spec Kit)"
Cohesion: 0.22
Nodes (8): Architecture, Code Layout, Data Models (`supabase/setup.sql`), Feature Inventory, Interface Contracts, Milestones, Project: METRIX Mobile (React Native Expo & Spec Kit), Web / Supabase Backend ↔ Mobile Client

### Community 90 - "Core Principles"
Cohesion: 0.22
Nodes (8): Core Principles, Governance, I. Full Parity & Design Fidelity, II. Native Bilingual & RTL Excellence, III. Strict Build & Code Quality (NON-NEGOTIABLE), IV. Direct Supabase & API Integration, METRIX Mobile Project Constitution, V. Offline Resilience & Graceful Error Handling

### Community 91 - "Implementation Plan: [FEATURE]"
Cohesion: 0.22
Nodes (8): Complexity Tracking, Constitution Check, Documentation (this feature), Implementation Plan: [FEATURE], Project Structure, Source Code (repository root), Summary, Technical Context

### Community 92 - "Core Entities & Schemas"
Cohesion: 0.22
Nodes (8): 1. Goal (`goals`), 2. SubLayer / Task Hierarchy (`sub_layers`), 3. Task Check-in (`task_checkins`), 4. Daily Progress Log (`daily_logs`), 5. Challenge & Duel Room (`challenges` & `challenge_participants`), Core Entities & Schemas, Data Model: METRIX Mobile Application, Storage Buckets

### Community 93 - "TaskColorKey"
Cohesion: 0.21
Nodes (10): FocusModalsProps, FocusModeTaskData, TaskAddModal(), TaskAddModalInner(), TaskAddModalProps, TaskCriteriaDialogProps, TaskDeleteConfirmDialogProps, TaskAddPayload (+2 more)

### Community 94 - "ManualGoalCreatorPage.tsx"
Cohesion: 0.35
Nodes (8): formatDurationLabel(), GoalLaunchCelebrationModal(), GoalLaunchCelebrationModalProps, ManualReviewStep(), ManualReviewStepProps, ManualTasksStep(), ManualGoalCreatorPage(), persistGoalWithTaskTree()

### Community 96 - "m6-2-challenger-remediation-stress.test.mjs"
Cohesion: 0.22
Nodes (7): dailyFocusPath, dailyFocusSrc, milestoneModalPath, milestoneModalSrc, progressLogPath, progressLogSrc, scanDir()

### Community 97 - "Button"
Cohesion: 0.35
Nodes (8): SettingsSubscriptionTab(), Button, buttonVariants, Calendar(), CalendarChevron(), CalendarMonthCaption(), CalendarNav(), CalendarProps

### Community 98 - "formatNumberEn"
Cohesion: 0.38
Nodes (8): DayCalendarLog, DayLogDetailsModal(), LogEvaluationModal(), LogEvaluationModalProps, getDailyPerformanceLabel(), formatNumberEn(), hasArabicText(), textDirectionFor()

### Community 99 - "TEST READY: METRIX Mobile E2E Test Suite"
Cohesion: 0.25
Nodes (7): 1. Test Readiness Declaration, 2. Test Suite Architecture & Inventory, 3. How to Run the Tests, 4. Progressive Testability Status, 5. Forensic Integrity & Anti-Facade Certification, Command Line Invocations, TEST READY: METRIX Mobile E2E Test Suite

### Community 100 - "Design"
Cohesion: 0.29
Nodes (6): Design, Elevation, Motion, Palette, Rules, Typography

### Community 101 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, android, ios, lint, start, typecheck, web

### Community 102 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 103 - "metrix-goal-engine/package.json"
Cohesion: 0.29
Nodes (6): author, description, keywords, license, name, version

### Community 104 - "layout.tsx"
Cohesion: 0.29
Nodes (4): fontArabic, fontLatin, metadata, viewport

### Community 105 - "AnalyzingScreen.tsx"
Cohesion: 0.43
Nodes (5): AnalyzingScreen(), AnalyzingScreenProps, countWords(), ThoughtLine(), ThoughtLineProps

### Community 107 - "Endpoints"
Cohesion: 0.33
Nodes (5): 1. Goal Plan Generation, 2. Daily Progress AI Evaluation, 3. Voice Note Audio Transcription, API Contracts: METRIX Mobile Client ↔ Backend Server, Endpoints

### Community 108 - "Quickstart Guide: METRIX Mobile Development"
Cohesion: 0.33
Nodes (5): 1. Prerequisites, 2. Environment Variables, 3. Development Commands, 4. Verification & Quality Gates, Quickstart Guide: METRIX Mobile Development

### Community 109 - "قوالب رسائل ماتريكس"
Cohesion: 0.33
Nodes (5): التركيب, المتغيّرات, قوالب رسائل ماتريكس, ملاحظات تصميم, مهم

### Community 110 - "🤖 T3 Code Automated Schedule Prompt for METRIX Marketing Campaign"
Cohesion: 0.40
Nodes (4): 📝 Initial Campaign Log File (`docs/CAMPAIGN_LOG.md`), ⚙️ Schedule Configuration in T3 Code, 🤖 T3 Code Automated Schedule Prompt for METRIX Marketing Campaign, 📋 The Exact Schedule Prompt to Copy & Paste

### Community 111 - "devDependencies"
Cohesion: 0.17
Nodes (11): eslintConfig, devDependencies, @babel/core@^7.25.2, eslint@^9.20.0, @types/react@~19.3.0, typescript@~5.9.0, eslint-config-next@^16.3.2, @babel/core (+3 more)

### Community 112 - "createClient"
Cohesion: 0.14
Nodes (20): Language, copy, UpdatePasswordPage(), copy, LoginPage(), PrivacyPolicyPage(), TermsPage(), BrandLockup() (+12 more)

### Community 113 - "[CHECKLIST TYPE] Checklist: [FEATURE NAME]"
Cohesion: 0.40
Nodes (4): [Category 1], [Category 2], [CHECKLIST TYPE] Checklist: [FEATURE NAME], Notes

### Community 114 - "utils.ts"
Cohesion: 0.21
Nodes (20): voice-glow, GoalTaskStats, DailyFocusQuestionSection(), GoalsListProps, getIconComponent(), HomeGoalsSection(), HomeGoalsSectionProps, HomeInputSection() (+12 more)

### Community 115 - "PULL_REQUEST_TEMPLATE.md"
Cohesion: 0.50
Nodes (3): Checklist, Description, Type of Change

### Community 116 - "check-db.sh"
Cohesion: 0.83
Nodes (3): probe_column(), probe_rpc(), check-db.sh script

### Community 122 - "Architecture"
Cohesion: 0.33
Nodes (6): AI, Architecture, Auth boundary, Data model, One page, many views, AppView

### Community 123 - "ref_node_assert"
Cohesion: 0.15
Nodes (5): PlanArchitectService, PlanPhase, PlanStrategyResult, PlanTaskItem, SequentialPlanOutput

### Community 124 - "scroll-area.tsx"
Cohesion: 0.60
Nodes (3): ScrollArea, ScrollBar, useIsTouchDevice()

## Knowledge Gaps
- **3 isolated node(s):** `PATH`, `NODE_ENV`, `expo/tsconfig.base`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 862 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react-native` to `challenge/index.ts`, `DayCalendarGrid.tsx`, `lucide-react-native`, `cn`, `mobile/package.json`, `TaskAppearancePicker.tsx`, `create-goal/index.tsx`, `ManualTasksStep.tsx`, `GoalsList.tsx`, `progress-log-actions.ts`, `ActivityCard.tsx`, `Dashboard.tsx`, `Language`, `lib/daily-focus.ts`, `OrbitDock.tsx`, `goal-edit-types.tsx`, `home/page.tsx`, `TaskFocusMode.tsx`, `GoalCreatorPage.tsx`, `SubTaskItem.tsx`, `goals.tsx`, `goal/[id].tsx`, `useTranslation.ts`, `ProgressLogDialog.tsx`, `TaskEditDialog.tsx`, `src/lib/translations.ts`, `utils.ts`, `matrix-orb.tsx`, `📋 جدول المهام الساعية (Hourly Execution Ledger)`, `app/page.tsx`, `SubTaskItem.tsx`, `goal-creator-types.ts`, `ActivityCard.tsx`, `lucide-react`, `TaskColorKey`, `ManualGoalCreatorPage.tsx`, `Button`, `formatNumberEn`, `AnalyzingScreen.tsx`, `createClient`, `utils.ts`, `scroll-area.tsx`?**
  _High betweenness centrality (0.192) - this node is a cross-community bridge._
- **Are the 66 inferred relationships involving `📋 جدول المهام الساعية (Hourly Execution Ledger)` (e.g. with `icon()` and `LoginPage()`) actually correct?**
  _`📋 جدول المهام الساعية (Hourly Execution Ledger)` has 66 INFERRED edges - model-reasoned connections that need verification._
- **What connects `PATH`, `NODE_ENV`, `expo/tsconfig.base` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `challenge/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13847780126849896 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `cn` to `challenge/index.ts`, `answer-helpers.ts`, `DayCalendarGrid.tsx`, `TaskAppearancePicker.tsx`, `ManualTasksStep.tsx`, `GoalsList.tsx`, `progress-log-actions.ts`, `ActivityCard.tsx`, `Dashboard.tsx`, `Language`, `lib/daily-focus.ts`, `OrbitDock.tsx`, `goal-edit-types.tsx`, `TaskFocusMode.tsx`, `GoalCreatorPage.tsx`, `SubTaskItem.tsx`, `ProgressLogDialog.tsx`, `TaskEditDialog.tsx`, `src/lib/translations.ts`, `utils.ts`, `matrix-orb.tsx`, `📋 جدول المهام الساعية (Hourly Execution Ledger)`, `app/page.tsx`, `SubTaskItem.tsx`, `goal-creator-types.ts`, `ActivityCard.tsx`, `lucide-react`, `TaskColorKey`, `ManualGoalCreatorPage.tsx`, `Button`, `formatNumberEn`, `AnalyzingScreen.tsx`, `createClient`, `utils.ts`, `scroll-area.tsx`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Should `answer-helpers.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07039337474120083 - nodes in this community are weakly interconnected._
- **Why does `📋 جدول المهام الساعية (Hourly Execution Ledger)` connect `📋 جدول المهام الساعية (Hourly Execution Ledger)` to `challenge/index.ts`, `cn`, `build_svg.py`, `TaskAppearancePicker.tsx`, `ManualTasksStep.tsx`, `GoalsList.tsx`, `progress-log-actions.ts`, `ActivityCard.tsx`, `Dashboard.tsx`, `Language`, `lib/daily-focus.ts`, `OrbitDock.tsx`, `goal-edit-types.tsx`, `TaskFocusMode.tsx`, `ProgressLogDialog.tsx`, `TaskEditDialog.tsx`, `matrix-orb.tsx`, `app/page.tsx`, `SubTaskItem.tsx`, `ActivityCard.tsx`, `lucide-react`, `TaskColorKey`, `ManualGoalCreatorPage.tsx`, `AvatarModalHarness`, `Button`, `formatNumberEn`, `AnalyzingScreen.tsx`, `createClient`, `utils.ts`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._