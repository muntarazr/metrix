// mobile/src/hooks/useStreakFreeze.ts
import { useState, useMemo, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  computeStreak,
  freezesUsedThisWeek,
  hasFreezeBudget,
  getFreezableDate,
  parseStreakFreezes,
  FREEZES_PER_WEEK,
} from '../lib/streak';

export interface UseStreakFreezeProps {
  goalId: string;
  initialFreezes?: string[];
  loggedDateKeys?: Set<string>;
  onStreakUpdated?: (newFreezes: string[]) => void;
}

export function useStreakFreeze({
  goalId,
  initialFreezes = [],
  loggedDateKeys = new Set<string>(),
  onStreakUpdated,
}: UseStreakFreezeProps) {
  const [freezes, setFreezes] = useState<string[]>(() => parseStreakFreezes(initialFreezes));
  const [isFreezing, setIsFreezing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const usedThisWeek = useMemo(() => freezesUsedThisWeek(freezes), [freezes]);
  const budgetAvailable = useMemo(() => hasFreezeBudget(freezes), [freezes]);
  const freezableDate = useMemo(
    () => getFreezableDate(loggedDateKeys, freezes),
    [loggedDateKeys, freezes],
  );

  const streak = useMemo(
    () => computeStreak(loggedDateKeys, freezes),
    [loggedDateKeys, freezes],
  );

  const applyFreeze = useCallback(async (): Promise<boolean> => {
    if (!freezableDate || !budgetAvailable || isFreezing) {
      return false;
    }

    setIsFreezing(true);
    setError(null);

    const nextFreezes = [...freezes, freezableDate];
    try {
      if (goalId && !goalId.startsWith('sample-')) {
        const { error: dbError } = await supabase
          .from('goals')
          .update({ streak_freezes: nextFreezes })
          .eq('id', goalId);

        if (dbError) {
          console.warn('Could not persist streak freeze to database:', dbError.message);
          // Even if db update fails or column is missing, keep local state optimistic
        }
      }

      setFreezes(nextFreezes);
      onStreakUpdated?.(nextFreezes);
      return true;
    } catch (err) {
      console.error('Streak freeze error:', err);
      setError((err as Error).message);
      return false;
    } finally {
      setIsFreezing(false);
    }
  }, [freezableDate, budgetAvailable, isFreezing, freezes, goalId, onStreakUpdated]);

  return {
    freezes,
    freezesUsedThisWeek: usedThisWeek,
    hasFreezeBudget: budgetAvailable,
    weeklyBudget: FREEZES_PER_WEEK,
    freezableDate,
    streak,
    isFreezing,
    error,
    applyFreeze,
    setFreezes,
  };
}
