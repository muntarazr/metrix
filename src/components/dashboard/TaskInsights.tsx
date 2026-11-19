'use client';

import { useEffect, useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { type Language } from '@/lib/translations';
import { parseDailyLogBreakdown } from '@/lib/daily-log-feedback';
import { getScorableTasks, type TaskRow } from '@/lib/task-hierarchy';
import { cn, formatNumberEn } from '@/lib/utils';
import { PANEL_SURFACE } from '@/lib/surfaces';
import { getPeriodStart } from '@/lib/task-periods';

interface TaskInsightsProps {
  goalId: string;
  tasks: TaskRow[];
  language?: Language;
}

interface TaskCheckinRow {
  task_id: string;
  completed_at: string | null;
  period_start: string;
  points?: number;
}

interface DailyLogRow {
  created_at: string;
  breakdown: unknown;
}

interface BreakdownRow {
  task_id: string;
  points?: number;
  status?: string;
}

interface TaskAggregate {
  id: string;
  label: string;
  impactWeight: number;
  frequency: string;
  completionCount: number;
  totalPoints: number;
  lastCompletedAt: string | null;
}

interface TopTaskItem {
  id: string;
  fullName: string;
  completions: number;
  totalPoints: number;
  lastCompletedAt: string | null;
}

const copy = {
  en: {
    title: 'Most Frequent Skills',
    loading: 'Loading skill insights...',
    empty: 'Complete a few tasks first, and your most frequent skills will be mapped here.',
    points: 'pts',
  },
  ar: {
    title: 'المهارات الأكثر تكرارًا',
    loading: 'جارِ تحميل إحصائيات المهارات...',
    empty: 'أنجز بعض المهام أولاً، وسيظهر هنا تلقائياً ترتيب المهارات الأكثر تكراراً والتزاماً.',
    points: 'نقطة',
  },
} as const;

export default function TaskInsights({ goalId, tasks, language = 'ar' }: TaskInsightsProps) {
  const supabase = useMemo(() => createClient(), []);
  const isArabic = language === 'ar';
  const text = copy[language];
  const [history, setHistory] = useState<TaskCheckinRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function fetchHistory() {
      setLoading(true);
      const [{ data: checkinData }, { data: logData }] = await Promise.all([
        supabase
          .from('task_checkins')
          .select('task_id, completed_at, period_start')
          .eq('goal_id', goalId)
          .eq('completed', true)
          .order('completed_at', { ascending: false }),
        supabase
          .from('daily_logs')
          .select('created_at, breakdown')
          .eq('goal_id', goalId)
          .not('breakdown', 'is', null)
          .order('created_at', { ascending: false }),
      ]);

      const mergedHistory = new Map<string, TaskCheckinRow>();

      for (const row of ((checkinData as TaskCheckinRow[] | null) || [])) {
        if (!row.task_id) continue;
        const periodStart = row.period_start || (row.completed_at ? row.completed_at.slice(0, 10) : 'unknown');
        const key = `${row.task_id}:${periodStart}`;
        mergedHistory.set(key, {
          ...row,
          period_start: periodStart,
        });
      }

      for (const log of ((logData as DailyLogRow[] | null) || [])) {
        if (!log.created_at) continue;
        const logDate = new Date(log.created_at);

        for (const item of parseDailyLogBreakdown(log.breakdown).items.map((entry) => ({
          task_id: entry.task_id,
          points: Number(entry.points) || 0,
          status: entry.status,
        } satisfies BreakdownRow))) {
          const hasProgress = (item.points || 0) > 0 || item.status === 'done' || item.status === 'partial';
          if (!hasProgress) continue;

          const task = tasks.find((t) => t.id === item.task_id);
          const periodStart = getPeriodStart(task?.frequency || 'daily', logDate);
          const key = `${item.task_id}:${periodStart}`;
          const existing = mergedHistory.get(key);

          const points = item.points && item.points > 0
            ? Math.max(existing?.points || 0, item.points)
            : existing?.points;

          mergedHistory.set(key, {
            task_id: item.task_id,
            completed_at: log.created_at || existing?.completed_at || null,
            period_start: periodStart,
            points: points !== undefined ? points : (existing?.points ?? 0),
          });
        }
      }

      if (mounted) {
        setHistory(
          Array.from(mergedHistory.values()).sort(
            (a, b) => (b.completed_at || '').localeCompare(a.completed_at || ''),
          ),
        );
        setLoading(false);
      }
    }

    fetchHistory();

    return () => {
      mounted = false;
    };
  }, [goalId, supabase, tasks]);

  const analytics = useMemo(() => {
    const scorableTasks = getScorableTasks(tasks);
    const taskMap = new Map(
      tasks.map((task) => [
        task.id,
        {
          label: task.task_description,
          impactWeight: Number(task.impact_weight) || 1,
          frequency: task.frequency || 'daily',
        },
      ]),
    );

    const baseAggregates = new Map<string, TaskAggregate>();

    // 1. Seed scorable tasks
    for (const task of scorableTasks) {
      const source = taskMap.get(task.id);
      baseAggregates.set(task.id, {
        id: task.id,
        label: source?.label || task.task_description,
        impactWeight: Number(task.impact_weight) || source?.impactWeight || 1,
        frequency: task.frequency,
        completionCount: 0,
        totalPoints: 0,
        lastCompletedAt: null,
      });
    }

    // 2. Also ensure any tasks from tasks are seeded so checkins aren't lost
    for (const task of tasks) {
      if (!baseAggregates.has(task.id)) {
        baseAggregates.set(task.id, {
          id: task.id,
          label: task.task_description,
          impactWeight: Number(task.impact_weight) || 1,
          frequency: task.frequency || 'daily',
          completionCount: 0,
          totalPoints: 0,
          lastCompletedAt: null,
        });
      }
    }

    // 3. Accumulate completion count and points
    for (const row of history) {
      const aggregate = baseAggregates.get(row.task_id);
      if (!aggregate) continue;

      const stamp = row.completed_at || `${row.period_start}T00:00:00.000Z`;
      aggregate.completionCount += 1;
      aggregate.totalPoints += row.points ?? aggregate.impactWeight;

      if (!aggregate.lastCompletedAt || stamp > aggregate.lastCompletedAt) {
        aggregate.lastCompletedAt = stamp;
      }
    }

    const aggregates = Array.from(baseAggregates.values());
    const completedTasks = aggregates.filter((item) => item.completionCount > 0);

    // 4. Sort strictly descending by frequency (completions), then points, then recency
    const topTasks: TopTaskItem[] = [...completedTasks]
      .sort((a, b) => {
        // Highest completions first
        if (b.completionCount !== a.completionCount) {
          return b.completionCount - a.completionCount;
        }
        // Highest points first
        if (b.totalPoints !== a.totalPoints) {
          return b.totalPoints - a.totalPoints;
        }
        // Most recently completed first
        if (b.lastCompletedAt && a.lastCompletedAt) {
          return b.lastCompletedAt.localeCompare(a.lastCompletedAt);
        }
        if (b.lastCompletedAt) return -1;
        if (a.lastCompletedAt) return 1;
        return a.label.localeCompare(b.label, isArabic ? 'ar' : 'en');
      })
      .map((item) => ({
        id: item.id,
        fullName: item.label,
        completions: item.completionCount,
        totalPoints: item.totalPoints,
        lastCompletedAt: item.lastCompletedAt,
      }));

    return {
      aggregates,
      topTasks,
      totalCompleted: completedTasks.reduce((sum, item) => sum + item.completionCount, 0),
    };
  }, [history, tasks, isArabic]);

  if (loading) {
    return (
      <div
        className={cn(PANEL_SURFACE, "rounded-2xl p-2.5 sm:p-3 transition-all duration-300 h-full min-h-[160px]")}
        dir={isArabic ? 'rtl' : 'ltr'}
      >
        <div className="flex items-center gap-2 pb-2 mb-2 border-b border-border/50">
          <div className="h-6 w-6 rounded-lg bg-muted/60 animate-pulse shrink-0" />
          <div className="h-4 w-28 rounded bg-muted/60 animate-pulse" />
        </div>
        <div className="flex flex-col gap-1.5 min-w-0">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-xl border border-border/60 bg-card/60 p-2.5 gap-2"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="h-4 w-5 rounded bg-muted/50 animate-pulse" />
                <div className="h-3.5 w-28 rounded bg-muted/60 animate-pulse" />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="h-4 w-6 rounded bg-muted/50 animate-pulse" />
                <div className="h-3.5 w-12 rounded bg-muted/40 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!analytics.aggregates.length || analytics.totalCompleted === 0) {
    return (
      <div
        className={cn(
          PANEL_SURFACE,
          "rounded-2xl p-2.5 sm:p-3 transition-all duration-300 h-full flex flex-col justify-between min-h-[160px]",
        )}
        dir={isArabic ? 'rtl' : 'ltr'}
      >
        <div className="flex items-center gap-2 pb-2 mb-2 border-b border-border/50">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
            <TrendingUp className="h-3.5 w-3.5" />
          </span>
          <h3 className="truncate text-xs sm:text-sm font-extrabold text-foreground">
            {text.title}
          </h3>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center text-center py-3 px-2">
          <p className="text-xs text-muted-foreground/85 leading-relaxed max-w-xs font-medium">
            {text.empty}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        PANEL_SURFACE,
        "rounded-2xl p-2.5 sm:p-3 transition-all duration-300 flex flex-col h-full min-h-[160px]",
      )}
      dir={isArabic ? 'rtl' : 'ltr'}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-border/50">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
            <TrendingUp className="h-3.5 w-3.5" />
          </span>
          <h3 className="truncate text-xs sm:text-sm font-extrabold text-foreground">
            {text.title}
          </h3>
        </div>
      </div>

      {/* Skills List: sorted descending so #1 is always at the top */}
      <div className="flex flex-col gap-1.5 min-w-0">
        {analytics.topTasks.slice(0, 4).map((task, idx) => {
          const isTop = idx === 0;
          return (
            <div
              key={task.id}
              className={cn(
                "flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-start transition-all duration-150",
                isTop
                  ? "border-primary/30 bg-primary/[0.04]"
                  : "border-border/70 bg-card/60",
              )}
            >
              {/* Rank Badge + Skill Name */}
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span
                  className={cn(
                    "inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md px-1.5 text-[10px] font-black tabular-nums border",
                    isTop
                      ? "bg-primary/15 text-primary border-primary/30"
                      : "bg-muted/60 text-muted-foreground border-border/70",
                  )}
                >
                  #{idx + 1}
                </span>
                <span
                  className="text-xs sm:text-[13px] font-bold text-foreground truncate"
                  title={task.fullName}
                >
                  {task.fullName}
                </span>
              </div>

              {/* Count (e.g. 1×) + Points (e.g. +3 نقطة) */}
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="inline-flex shrink-0 items-center rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[11px] font-black text-primary tabular-nums"
                  dir="ltr"
                >
                  {formatNumberEn(task.completions)}×
                </span>
                <span className="text-[11px] font-bold text-muted-foreground tabular-nums">
                  +{formatNumberEn(task.totalPoints)} {text.points}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
