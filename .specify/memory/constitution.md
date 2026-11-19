# METRIX Mobile Project Constitution

## Core Principles

### I. Full Parity & Design Fidelity
The React Native mobile application must achieve 100% functional, visual, and behavioral parity with the existing METRIX web application. It must faithfully reproduce the "Cosmic & Futuristic" dark theme, deep teal highlights (`#0097b2`), tabular numerics, fast transitions, and precise state-change animations while respecting `prefers-reduced-motion`.

### II. Native Bilingual & RTL Excellence
METRIX treats Arabic and English as co-equal, first-class locales. All layouts, navigation hierarchies, gestures, inputs, and typography must render natively in RTL for Arabic and LTR for English. Text direction and layout mirroring must be resilient across iOS and Android without broken clipping or reversed icon placements.

### III. Strict Build & Code Quality (NON-NEGOTIABLE)
All mobile code in `/Users/wbtio/Desktop/METRIX/mobile` must:
1. Pass TypeScript type checking with zero errors (`npx tsc --noEmit`).
2. Pass ESLint with zero errors.
3. Pass production bundle export (`npx expo export`) with zero errors.
No dead code, stub implementations, or unhandled promise rejections are permitted in production builds.

### IV. Direct Supabase & API Integration
The mobile application communicates directly with Supabase for authentication, database operations, and storage, using secure persistent storage (`@react-native-async-storage/async-storage`). Authentication flows must support email/password, session restoration, and deep-link OAuth callbacks. AI routes (Gemini goal generation, progress evaluation, transcribe) must be accessed via authenticated API calls.

### V. Offline Resilience & Graceful Error Handling
Network latency or transient disconnections must never crash the application. Mutations (task check-ins, progress logs) must offer optimistic feedback or clear error reporting. Storage caches must guard against unauthenticated reads.

## Governance
This Constitution supersedes informal guidelines. Every task, pull request, and phase verification must explicitly validate compliance against these principles. Complexity must be justified.

**Version**: 1.0.0 | **Ratified**: 2026-11-07
