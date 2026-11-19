# Quickstart Guide: METRIX Mobile Development

**Feature**: `001-mobile-conversion`
**Path**: `/Users/wbtio/Desktop/METRIX/mobile`

## 1. Prerequisites
- Node.js v20+ (v24.19.0 recommended)
- npm or npx
- Expo CLI (`npx expo`)
- iOS Simulator (macOS Xcode) or Android Emulator (Android Studio)
- Physical testing via Expo Go app or development builds

## 2. Environment Variables
Create `/Users/wbtio/Desktop/METRIX/mobile/.env`:
```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
EXPO_PUBLIC_API_URL=https://metrix-ruddy.vercel.app
```

## 3. Development Commands
Navigate to the mobile directory:
```bash
cd /Users/wbtio/Desktop/METRIX/mobile

# Start Expo Development Server
npx expo start

# Run on iOS Simulator
npx expo start --ios

# Run on Android Emulator
npx expo start --android

# Run Web Preview in browser
npx expo start --web
```

## 4. Verification & Quality Gates
Every change must satisfy all three quality gates:
```bash
# 1. Strict TypeScript check (zero errors required)
npx tsc --noEmit

# 2. Linting (zero warnings/errors)
npx expo lint

# 3. Production bundle export test
npx expo export
```
