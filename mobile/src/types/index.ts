// mobile/src/types/index.ts
import type { User as SupabaseUser, Session as SupabaseSession } from '@supabase/supabase-js';

export type User = SupabaseUser;
export type Session = SupabaseSession;

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  category: string;
  total_points: number;
  current_points: number;
  target_date: string;
  is_pinned: boolean;
  created_at: string;
  updated_at?: string;
  streak_count?: number;
  icon?: string;
}

export interface SubLayer {
  id: string;
  goal_id: string;
  title: string;
  weight: number;
  order_index: number;
  period?: 'daily' | 'weekly' | 'custom';
  parent_task_id?: string | null;
  frequency?: string;
  is_two_minute_task?: boolean;
}

export interface TaskCheckin {
  id: string;
  goal_id: string;
  task_id: string;
  checkin_date: string;
  period_key: string;
  points_earned: number;
  status: 'completed' | 'skipped' | 'partial';
  skip_reason?: string;
  created_at: string;
}

export interface DailyLog {
  id: string;
  user_id: string;
  goal_id?: string;
  log_date: string;
  completed_task_ids?: string[];
  points_awarded?: number;
  voice_note_url?: string;
  text_content?: string;
  ai_evaluation?: {
    score?: number;
    feedback?: string;
    streak_held?: boolean;
    [key: string]: unknown;
  };
}

export interface Duel {
  id: string;
  code: string;
  creator_id: string;
  opponent_id?: string;
  goal_id: string;
  creator_points: number;
  opponent_points: number;
  status: 'pending' | 'active' | 'completed' | 'declined';
  created_at: string;
}
