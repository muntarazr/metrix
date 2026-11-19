'use client';

import { cn } from '@/lib/utils';
import type { ChallengePerson, ScoreSlice } from './challenge-types';
import { PlayerAvatar } from './PlayerAvatar';
import { GoalTitleReveal } from './GoalTitleReveal';
import { MetricBox } from './MetricBox';

interface ScoreCardProps {
  person: ChallengePerson | null;
  fallbackName: string;
  score: ScoreSlice;
  laneLabel: string;
  totalLabel: string;
  todayLabel: string;
  last7Label: string;
  badgeClass: string;
  valueClass: string;
  isArabic: boolean;
  numberFormatter: Intl.NumberFormat;
}

export function ScoreCard({
  person,
  fallbackName,
  score,
  laneLabel,
  totalLabel,
  todayLabel,
  last7Label,
  badgeClass,
  valueClass,
  isArabic,
  numberFormatter,
}: ScoreCardProps) {
  const displayName = person?.displayName || fallbackName;

  return (
    <div className="min-w-0 rounded-xl border border-border/70 bg-muted/30 p-3 sm:p-4 shadow-2xs hover:border-border transition-all">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 flex items-center gap-2.5">
          <PlayerAvatar avatarUrl={person?.avatarUrl} displayName={displayName} />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold ltr:uppercase ltr:tracking-[0.14em] rtl:tracking-normal rtl:normal-case text-muted-foreground">{laneLabel}</div>
            <div className="truncate text-sm font-bold tracking-tight text-foreground">{displayName}</div>
            <GoalTitleReveal title={person?.goalTitle} isArabic={isArabic} />
          </div>
        </div>

        <div className={cn('shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold tabular-nums', badgeClass)}>
          {numberFormatter.format(score.total)} {totalLabel}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-1.5 sm:gap-2">
        <MetricBox label={todayLabel} value={numberFormatter.format(score.today)} toneClass={valueClass} />
        <MetricBox label={last7Label} value={numberFormatter.format(score.last7Days)} />
        <MetricBox label={totalLabel} value={numberFormatter.format(score.total)} />
      </div>
    </div>
  );
}
