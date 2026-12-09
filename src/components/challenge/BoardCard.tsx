'use client';

import { Swords, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChallengeSnapshot } from './challenge-types';
import { formatDate } from './challenge-utils';
import { ScoreCard } from './ScoreCard';

interface BoardCardProps {
  snapshot: ChallengeSnapshot;
  isArabic: boolean;
  locale?: string;
  numberFormatter: Intl.NumberFormat;
  ui: {
    boardTitle: string;
    youLane: string;
    rivalLane: string;
    total: string;
    today: string;
    last7: string;
    tied?: string;
    endedAt?: string;
    points?: string;
  };
  t: {
    challengeYou: string;
    challengeOpponent: string;
  };
}

export function BoardCard({ snapshot, isArabic, locale, numberFormatter, ui, t }: BoardCardProps) {
  const resolvedLocale = locale || (isArabic ? 'ar-IQ' : 'en-US');
  const meTotal = snapshot.scoreboard.me.total;
  const oppTotal = snapshot.scoreboard.opponent.total;
  const combinedTotal = meTotal + oppTotal;
  const delta = meTotal - oppTotal;

  const mePercent = combinedTotal === 0 ? 50 : (meTotal / combinedTotal) * 100;
  const oppPercent = 100 - mePercent;

  const meName = snapshot.me?.displayName || t.challengeYou;
  const oppName = snapshot.opponent?.displayName || t.challengeOpponent;
  const ptsLabel = ui.points || (isArabic ? 'نقطة' : 'pts');
  const tiedLabel = ui.tied || (isArabic ? 'تعادل' : 'Tied');
  const endedAtLabel = ui.endedAt || (isArabic ? 'انتهى' : 'Ended');

  const isLive = snapshot.status === 'active';
  const isEnded = snapshot.status === 'ended';

  const winnerLabel =
    delta > 0
      ? isArabic
        ? `فوز ${meName}`
        : `${meName} won`
      : delta < 0
        ? isArabic
          ? `فوز ${oppName}`
          : `${oppName} won`
        : tiedLabel;

  const winnerClass =
    delta > 0
      ? 'border-chart-2/30 bg-chart-2/12 text-chart-2'
      : delta < 0
        ? 'border-primary/30 bg-primary/10 text-primary'
        : 'border-border/70 bg-muted/50 text-muted-foreground';

  const leadSummary =
    delta === 0
      ? tiedLabel
      : delta > 0
        ? isArabic
          ? `${meName} متقدم بـ ${numberFormatter.format(delta)} ${ptsLabel}`
          : `${meName} leads by ${numberFormatter.format(delta)} ${ptsLabel}`
        : isArabic
          ? `${oppName} متقدم بـ ${numberFormatter.format(Math.abs(delta))} ${ptsLabel}`
          : `${oppName} leads by ${numberFormatter.format(Math.abs(delta))} ${ptsLabel}`;

  return (
    <section className="rounded-xl border border-border/50 bg-card p-3 sm:p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary shadow-xs">
            <Swords className="h-4 w-4" />
          </div>
          <div className="text-sm font-bold tracking-tight text-foreground">{ui.boardTitle}</div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isLive && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-chart-2/30 bg-chart-2/12 px-2.5 py-1 text-[11px] font-semibold text-chart-2">
              <span className="h-1.5 w-1.5 rounded-full bg-chart-2 animate-pulse" />
              {isArabic ? 'مباشر' : 'Live'}
            </span>
          )}

          {isEnded && (
            <>
              <span className="inline-flex items-center rounded-full border border-border/70 bg-muted/50 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                {endedAtLabel} {formatDate(snapshot.endedAt, resolvedLocale)}
              </span>
              <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold', winnerClass)}>
                <Trophy className="h-3 w-3 shrink-0" />
                {winnerLabel}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="mb-3 rounded-xl border border-border/60 bg-muted/25 p-2.5 sm:p-3">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5 text-xs">
          <span className="font-bold text-chart-2 tabular-nums">
            {meName}: {numberFormatter.format(meTotal)}
          </span>
          <span className="rounded-full border border-border/60 bg-background px-2 py-0.5 text-[10.5px] font-semibold text-muted-foreground">
            {leadSummary}
          </span>
          <span className="font-bold text-primary tabular-nums">
            {oppName}: {numberFormatter.format(oppTotal)}
          </span>
        </div>

        <div
          className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted/70"
          role="progressbar"
          aria-valuenow={Math.round(mePercent)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={isArabic ? 'مقارنة التقدم المباشر' : 'Head-to-head progress'}
        >
          <div
            className="h-full bg-chart-2 transition-all duration-300"
            style={{ width: `${mePercent}%` }}
          />
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${oppPercent}%` }}
          />
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <ScoreCard
          person={snapshot.me}
          fallbackName={t.challengeYou}
          score={snapshot.scoreboard.me}
          laneLabel={ui.youLane}
          totalLabel={ui.total}
          todayLabel={ui.today}
          last7Label={ui.last7}
          badgeClass="bg-chart-2/12 text-chart-2"
          valueClass="text-chart-2"
          isArabic={isArabic}
          numberFormatter={numberFormatter}
        />
        <ScoreCard
          person={snapshot.opponent}
          fallbackName={t.challengeOpponent}
          score={snapshot.scoreboard.opponent}
          laneLabel={ui.rivalLane}
          totalLabel={ui.total}
          todayLabel={ui.today}
          last7Label={ui.last7}
          badgeClass="bg-primary/8 text-primary"
          valueClass="text-primary"
          isArabic={isArabic}
          numberFormatter={numberFormatter}
        />
      </div>
    </section>
  );
}
