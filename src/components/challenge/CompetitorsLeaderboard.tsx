'use client';

import { CalendarCheck2, Flame, Hourglass, Lock, RefreshCw } from 'lucide-react';
import type { CompetitorEntry, CompetitorsResponseData } from '@/app/api/competitors/types';
import { cn } from '@/lib/utils';
import { PlayerAvatar } from './PlayerAvatar';

interface CompetitorsLeaderboardProps {
  data: CompetitorsResponseData | null;
  loading: boolean;
  error: string | null;
  isArabic: boolean;
  numberFormatter: Intl.NumberFormat;
  onRetry: () => void;
  embedded?: boolean;
}

function CompetitorStatPill({
  icon: Icon,
  label,
  value,
  toneClass,
}: {
  icon: typeof CalendarCheck2;
  label: string;
  value: string;
  toneClass?: string;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-border/50 bg-muted/25 px-1.5 py-1 text-center">
      <div className="flex items-center justify-center gap-0.5 text-[9.5px] font-medium text-muted-foreground leading-tight">
        <Icon className="h-2.5 w-2.5 shrink-0 opacity-75" />
        <span className="truncate">{label}</span>
      </div>
      <div className={cn('mt-0.5 truncate text-xs font-bold tabular-nums text-foreground leading-tight', toneClass)}>
        {value}
      </div>
    </div>
  );
}

function BlurredGoalBadge({
  hasGoal,
  goalIndex,
  userGoalCount,
  isArabic,
}: {
  hasGoal: boolean;
  goalIndex: number;
  userGoalCount: number;
  isArabic: boolean;
}) {
  if (!hasGoal) {
    return (
      <span className="inline-flex items-center rounded-md border border-border/50 bg-muted/30 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground leading-none">
        {isArabic ? 'بدون هدف' : 'No goal'}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground leading-none"
      title={isArabic ? 'الهدف مخفي للخصوصية' : 'Goal hidden for privacy'}
    >
      <Lock className="h-2.5 w-2.5 shrink-0 text-muted-foreground/80" />
      <span
        className="select-none pointer-events-none blur-[4px] opacity-75 tracking-widest"
        aria-hidden="true"
      >
        ••••••••
      </span>
      {userGoalCount > 1 && goalIndex > 0 && (
        <span className="text-[9.5px] font-semibold tabular-nums text-muted-foreground/90">
          #{goalIndex}
        </span>
      )}
      <span className="sr-only">
        {isArabic ? 'هدف مخفي للخصوصية' : 'Private goal hidden'}
      </span>
    </span>
  );
}

function CompetitorRow({
  entry,
  isArabic,
  numberFormatter,
}: {
  entry: CompetitorEntry;
  isArabic: boolean;
  numberFormatter: Intl.NumberFormat;
}) {
  const rankBadgeClass =
    entry.rank === 1
      ? 'border-amber-500/35 bg-amber-500/15 text-amber-600 dark:text-amber-400'
      : entry.rank === 2
        ? 'border-slate-400/35 bg-slate-400/15 text-slate-600 dark:text-slate-300'
        : entry.rank === 3
          ? 'border-orange-500/35 bg-orange-500/15 text-orange-600 dark:text-orange-400'
          : 'border-border/70 bg-muted/50 text-muted-foreground';

  const completedValue = `${numberFormatter.format(entry.completedDays)} ${isArabic ? 'ي' : 'd'}`;
  const remainingValue =
    entry.remainingDays !== null
      ? `${numberFormatter.format(entry.remainingDays)} ${isArabic ? 'ي' : 'd'}`
      : '—';
  const recentPointsValue = `+${numberFormatter.format(entry.recentPoints)}`;

  return (
    <div
      className={cn(
        'rounded-xl border px-2.5 py-2 sm:px-3 transition-all',
        entry.isCurrentUser
          ? 'border-primary/35 bg-primary/[0.04]'
          : 'border-border/60 bg-background hover:border-border',
      )}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2">
          <div
            className={cn(
              'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-[11px] font-extrabold tabular-nums',
              rankBadgeClass,
            )}
          >
            {numberFormatter.format(entry.rank)}
          </div>

          <PlayerAvatar
            avatarUrl={entry.avatarUrl}
            displayName={entry.displayName}
            className="h-8 w-8 rounded-lg text-xs"
          />

          <div className="min-w-0 flex-1 flex flex-wrap items-center gap-1.5">
            <span className="truncate text-xs sm:text-sm font-bold tracking-tight text-foreground max-w-[140px] sm:max-w-[180px]">
              {entry.displayName}
            </span>
            {entry.isCurrentUser && (
              <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 text-[9.5px] font-bold text-primary leading-none">
                {isArabic ? 'أنت' : 'You'}
              </span>
            )}
            <BlurredGoalBadge
              hasGoal={entry.hasGoal}
              goalIndex={entry.goalIndex}
              userGoalCount={entry.userGoalCount}
              isArabic={isArabic}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1 sm:w-[228px] shrink-0">
          <CompetitorStatPill
            icon={CalendarCheck2}
            label={isArabic ? 'منجزة' : 'Done'}
            value={completedValue}
            toneClass="text-chart-2"
          />
          <CompetitorStatPill
            icon={Hourglass}
            label={isArabic ? 'متبقية' : 'Left'}
            value={remainingValue}
          />
          <CompetitorStatPill
            icon={Flame}
            label={isArabic ? 'جديدة' : 'New'}
            value={recentPointsValue}
            toneClass="text-primary"
          />
        </div>
      </div>
    </div>
  );
}

export function CompetitorsLeaderboard({
  data,
  loading,
  error,
  isArabic,
  numberFormatter,
  onRetry,
  embedded = false,
}: CompetitorsLeaderboardProps) {
  const wrapperClass = embedded
    ? 'p-2 sm:p-2.5'
    : 'rounded-xl border border-border/50 bg-card p-2 sm:p-2.5 shadow-sm';

  if (loading) {
    return (
      <section className={cn(wrapperClass, !embedded && 'p-2.5 sm:p-3', 'space-y-2 animate-pulse')}>
        <div className="flex items-center justify-between">
          <div className="h-4 w-36 rounded bg-muted/60" />
          <div className="h-4 w-12 rounded-full bg-muted/40" />
        </div>
        <div className="h-12 rounded-xl bg-muted/30" />
        <div className="h-12 rounded-xl bg-muted/25" />
        <div className="h-12 rounded-xl bg-muted/25" />
      </section>
    );
  }

  if (error) {
    return (
      <section className={cn(wrapperClass, !embedded && 'p-3 sm:p-4', 'text-center space-y-2.5 py-3')}>
        <div className="text-xs sm:text-sm font-semibold text-destructive">{error}</div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-border/70 bg-muted/50 px-3 text-xs font-semibold text-foreground hover:bg-muted transition-all cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {isArabic ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </section>
    );
  }

  const competitors = data?.competitors ?? [];

  return (
    <section className={wrapperClass}>
      {competitors.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 px-3 py-5 text-center text-xs text-muted-foreground">
          {isArabic ? 'لا يوجد منافسون لعرضهم حالياً.' : 'No competitors to display yet.'}
        </div>
      ) : (
        <div className="space-y-1.5">
          {competitors.map((entry) => (
            <CompetitorRow
              key={entry.id}
              entry={entry}
              isArabic={isArabic}
              numberFormatter={numberFormatter}
            />
          ))}
        </div>
      )}
    </section>
  );
}
