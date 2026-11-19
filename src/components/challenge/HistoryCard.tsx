'use client';

import { useState } from 'react';
import { ChevronDown, History, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChallengeHistoryItem } from './challenge-types';
import { cardClass, softCardClass } from './challenge-types';
import { formatDate } from './challenge-utils';
import { PlayerAvatar } from './PlayerAvatar';

interface HistoryCardProps {
  history: ChallengeHistoryItem[];
  historyLoading: boolean;
  locale: string;
  ui: {
    historyTitle: string;
    archiveEmpty: string;
    endedAt: string;
  };
  t: {
    challengeLoading: string;
    challengeYou: string;
    challengeOpponent: string;
    challengeVs: string;
  };
  embedded?: boolean;
}

export function HistoryCard({ history, historyLoading, locale, ui, t, embedded = false }: HistoryCardProps) {
  const [collapsed, setCollapsed] = useState(true);
  const shellClass =
    'overflow-hidden border-border bg-card shadow-sm shadow-black/[0.02]';
  const innerPanelClass =
    'mt-3 rounded-xl border border-border/70 bg-background p-3 sm:p-4';
  const isArabic = locale.startsWith('ar');
  const historyMeta = isArabic
    ? `${history.length} ${history.length === 1 ? 'تحدٍ محفوظ' : 'تحديات محفوظة'}`
    : `${history.length} saved ${history.length === 1 ? 'duel' : 'duels'}`;
  const emptyMeta = isArabic ? 'سيظهر الأرشيف هنا' : 'Your archive will appear here';

  if (historyLoading) {
    return (
      <section className={cn(!embedded && cardClass, !embedded && shellClass)}>
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background rounded-xl cursor-pointer touch-manipulation select-none active:scale-[0.99] transition-all"
        >
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-muted/60 text-muted-foreground border border-border/50 shadow-xs">
              <History className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold tracking-tight text-foreground">{ui.historyTitle}</div>
              <div className="text-xs text-muted-foreground">{emptyMeta}</div>
            </div>
          </div>
          <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200', !collapsed && 'rotate-180')} />
        </button>

        {!collapsed && (
          <div className={innerPanelClass}>
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {t.challengeLoading}
            </div>
          </div>
        )}
      </section>
    );
  }

  if (history.length === 0) {
    return (
      <section className={cn(!embedded && cardClass, !embedded && shellClass)}>
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background rounded-xl cursor-pointer touch-manipulation select-none active:scale-[0.99] transition-all"
        >
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-muted/60 text-muted-foreground border border-border/50 shadow-xs">
              <History className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-foreground">{ui.historyTitle}</div>
              <div className="text-xs text-muted-foreground">{emptyMeta}</div>
            </div>
          </div>
          <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200', !collapsed && 'rotate-180')} />
        </button>

        {!collapsed && (
          <div className={innerPanelClass}>
            <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 px-3 py-6 text-center text-sm text-muted-foreground">
              {ui.archiveEmpty}
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className={cn(!embedded && cardClass, !embedded && shellClass)}>
      <button
        type="button"
        onClick={() => setCollapsed((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background rounded-xl cursor-pointer touch-manipulation select-none active:scale-[0.99] transition-all"
      >
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-muted/60 text-muted-foreground border border-border/50 shadow-xs">
            <History className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold tracking-tight text-foreground">{ui.historyTitle}</div>
            <div className="text-xs text-muted-foreground">{historyMeta}</div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="inline-flex h-fit items-center rounded-full border border-border/70 bg-muted/20 px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
            {history.length}
          </span>
          <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform duration-200', !collapsed && 'rotate-180')} />
        </div>
      </button>

      {!collapsed && (
        <div className={innerPanelClass}>
          <div className="space-y-2 max-h-[22rem] overflow-y-auto overscroll-contain pe-0.5 scrollbar-thin sm:max-h-[24rem] lg:max-h-[26rem]">
            {history.map((item) => (
              <div
                key={item.challengeId}
                className={cn(
                  softCardClass,
                  'rounded-xl border-border/70 bg-background px-3 py-2.5',
                )}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2 min-w-0">
                    <PlayerAvatar avatarUrl={item.me?.avatarUrl} displayName={item.me?.displayName || t.challengeYou} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 text-sm font-bold tracking-tight text-foreground">
                        <span className="truncate">{item.me?.displayName || t.challengeYou}</span>
                        <span className="shrink-0 text-muted-foreground">{t.challengeVs}</span>
                        <span className="truncate">{item.opponent?.displayName || '—'}</span>
                      </div>
                      <div className="mt-1 text-xs leading-5 text-muted-foreground sm:hidden">
                        {ui.endedAt} {formatDate(item.endedAt, locale)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:ms-auto sm:min-w-[11rem] sm:justify-end">
                    <div className="hidden text-xs text-muted-foreground sm:block">
                      {ui.endedAt} {formatDate(item.endedAt, locale)}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-xs font-semibold text-muted-foreground">{t.challengeOpponent}</div>
                      <PlayerAvatar
                        avatarUrl={item.opponent?.avatarUrl}
                        displayName={item.opponent?.displayName || t.challengeOpponent}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
