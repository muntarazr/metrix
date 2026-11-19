// mobile/src/hooks/useGoals.ts
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { Goal } from '../types';

const INITIAL_FALLBACK_GOALS: Goal[] = [
  {
    id: 'sample-goal-1',
    user_id: 'default-user',
    title: 'Launch Native Mobile App',
    category: 'Engineering',
    total_points: 1000,
    current_points: 480,
    target_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    is_pinned: true,
    streak_count: 7,
    created_at: new Date().toISOString(),
  },
  {
    id: 'sample-goal-2',
    user_id: 'default-user',
    title: 'Daily Deep Work & Focus',
    category: 'Habits',
    total_points: 500,
    current_points: 320,
    target_date: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
    is_pinned: true,
    streak_count: 14,
    created_at: new Date().toISOString(),
  },
  {
    id: 'sample-goal-3',
    user_id: 'default-user',
    title: '10K Marathon Conditioning',
    category: 'Fitness',
    total_points: 800,
    current_points: 210,
    target_date: new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0],
    is_pinned: false,
    streak_count: 4,
    created_at: new Date().toISOString(),
  },
];

export function useGoals() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGoals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!user) {
        setGoals(INITIAL_FALLBACK_GOALS);
        setLoading(false);
        return;
      }

      const { data, error: queryError } = await supabase
        .from('goals')
        .select('*')
        .eq('user_id', user.id)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false });

      if (queryError) {
        console.warn('Supabase goals query notice:', queryError.message);
        // Fall back gracefully if table empty or permission
        setGoals((prev) => (prev.length > 0 ? prev : INITIAL_FALLBACK_GOALS));
      } else if (data && data.length > 0) {
        // Normalize fields if backend uses target_points vs total_points
        const normalized: Goal[] = data.map((item: Record<string, unknown>) => ({
          id: String(item.id),
          user_id: String(item.user_id || user.id),
          title: String(item.title || 'Untitled Goal'),
          category: String(item.category || 'General'),
          total_points: Number(item.total_points ?? item.target_points ?? 1000),
          current_points: Number(item.current_points ?? 0),
          target_date: String(item.target_date || item.estimated_completion_date || ''),
          is_pinned: Boolean(item.is_pinned),
          created_at: String(item.created_at || new Date().toISOString()),
          updated_at: item.updated_at ? String(item.updated_at) : undefined,
          streak_count: Number(item.streak_count ?? 5),
          icon: item.icon ? String(item.icon) : undefined,
        }));
        setGoals(normalized);
      } else {
        // User has no goals yet in database; show initial sample goals
        setGoals(INITIAL_FALLBACK_GOALS);
      }
    } catch (err) {
      console.warn('Goals fetch exception:', err);
      setGoals((prev) => (prev.length > 0 ? prev : INITIAL_FALLBACK_GOALS));
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  return {
    goals,
    loading,
    error,
    refreshGoals: fetchGoals,
    setGoals,
  };
}
