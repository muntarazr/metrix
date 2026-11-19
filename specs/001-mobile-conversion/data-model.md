# Data Model: METRIX Mobile Application

**Feature**: `001-mobile-conversion`
**Database Engine**: Supabase (PostgreSQL 15+) with Row-Level Security (RLS)

## Core Entities & Schemas

### 1. Goal (`goals`)
Represents an individual user's high-level commitment or project.
```typescript
interface Goal {
  id: string; // UUID primary key
  user_id: string; // Supabase auth.users UUID
  title: string; // Goal title (e.g. "Launch Mobile App")
  category: string; // e.g. "Tech", "Fitness", "Career"
  total_points: number; // Target point ceiling (default: 1000)
  current_points: number; // Accrued points earned through check-ins
  target_date: string; // ISO 8601 date string (YYYY-MM-DD)
  is_pinned: boolean; // Flag for top-level dock/dashboard pinning
  created_at: string; // ISO 8601 timestamp
  updated_at?: string; // ISO 8601 timestamp
}
```

### 2. SubLayer / Task Hierarchy (`sub_layers`)
Represents intermediate tasks, milestones, or categories subordinate to a goal.
```typescript
interface SubLayer {
  id: string; // UUID primary key
  goal_id: string; // Foreign key to goals.id
  title: string; // Layer/Task title
  weight: number; // Relative weight / points multiplier
  order_index: number; // Display ordering index
  period?: 'daily' | 'weekly' | 'custom';
}
```

### 3. Task Check-in (`task_checkins`)
Records completion status and points awarded for a given task period.
```typescript
interface TaskCheckin {
  id: string; // UUID primary key
  goal_id: string; // Foreign key to goals.id
  task_id: string; // Identifier of specific task or sub-layer
  checkin_date: string; // Date of execution (YYYY-MM-DD)
  period_key: string; // e.g. "2026-W45" or "2026-11-07"
  points_earned: number; // Points granted for check-in
  status: 'completed' | 'skipped' | 'partial';
  skip_reason?: string; // Optional reason if skipped
  created_at: string;
}
```

### 4. Daily Progress Log (`daily_logs`)
Captures user's qualitative daily progress reflections and AI evaluations.
```typescript
interface DailyLog {
  id: string; // UUID primary key
  user_id: string; // Foreign key to auth.users
  goal_id?: string; // Optional foreign key if single-goal focused
  log_date: string; // Date of entry (YYYY-MM-DD)
  text_content: string; // Markdown / plain text log reflection
  voice_note_url?: string; // Supabase storage URL if voice recorded
  ai_evaluation?: {
    score: number; // 0-100 evaluation score
    summary: string; // Bilingual summary
    criteria_breakdown: Array<{
      criterion: string;
      met: boolean;
      comment: string;
    }>;
    suggested_adjustments?: string[];
  };
  created_at: string;
}
```

### 5. Challenge & Duel Room (`challenges` & `challenge_participants`)
Facilitates 1v1 and group competitive tracking.
```typescript
interface Challenge {
  id: string; // UUID primary key
  invite_code: string; // 10-character unique room code
  title: string;
  creator_id: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

interface ChallengeParticipant {
  id: string;
  challenge_id: string;
  user_id: string;
  display_name: string;
  avatar_url?: string;
  total_score: number;
  rank: number;
  joined_at: string;
}
```

## Storage Buckets
- `avatars`: User profile photos (max 2MB, public read, owner write).
- `milestones`: Milestone celebration images (max 5MB, authenticated read/write).
- `voice-notes`: Audio files uploaded for AI transcription (m4a, webm, mp3).
