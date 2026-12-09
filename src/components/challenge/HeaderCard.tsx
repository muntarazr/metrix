'use client';

import {
  Check,
  Copy,
  Flag,
  Link2,
  Loader2,
  Plus,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { ChallengeSnapshot } from './challenge-types';
import { cardClass } from './challenge-types';
import { MetricBox } from './MetricBox';
import { formatDate } from './challenge-utils';

interface HeaderCardProps {
  snapshot: ChallengeSnapshot;
  leadText: string;
  isPendingGuest: boolean;
  busyAction: 'create' | 'join' | 'end' | null;
  joinCode: string;
  copied: boolean;
  locale: string;
  numberFormatter: Intl.NumberFormat;
  meName?: string;
  opponentName?: string;
  ui: {
    inviteLabel: string;
    noCode: string;
    inviteGuestHint: string;
    inviteOwnerHint: string;
    inviteReady: string;
    total: string;
    lead: string;
    endedAt: string;
    rematch: string;
  };
  t: {
    challengeTab: string;
    createChallenge: string;
    challengeCodePlaceholder: string;
    joinByCode: string;
    challengeCodeCopied: string;
    copyCode: string;
    challengeLiveNow: string;
    endChallenge: string;
    cancelChallenge: string;
    cancelChallengeConfirmTitle: string;
    cancelChallengeConfirmDesc: string;
    cancelChallengeConfirmAction: string;
    challengeEndConfirmCancel: string;
  };
  onCreate: () => void;
  onJoin: () => void;
  onJoinCodeChange: (value: string) => void;
  onCopyInvite: () => void;
  onRequestEnd: () => void;
  onCancelPending: () => void;
  embedded?: boolean;
}

export function HeaderCard({
  snapshot,
  leadText,
  isPendingGuest,
  busyAction,
  joinCode,
  copied,
  locale,
  numberFormatter,
  meName,
  opponentName,
  ui,
  t,
  onCreate,
  onJoin,
  onJoinCodeChange,
  onCopyInvite,
  onRequestEnd,
  onCancelPending,
  embedded = false,
}: HeaderCardProps) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const isArabic = locale.startsWith('ar');
  const resolvedMeName = meName || snapshot.me?.displayName || (isArabic ? 'أنت' : 'You');
  const resolvedOpponentName =
    opponentName || snapshot.opponent?.displayName || (isArabic ? 'المنافس' : 'Opponent');

  const shellClass =
    'overflow-hidden border-border bg-card shadow-sm shadow-black/[0.02]';
  const innerPanelClass =
    cn(
      'mt-3 rounded-xl border border-border/70 bg-background',
      embedded ? 'p-3' : 'p-3 sm:p-4',
    );

  return (
    <section className={cn(!embedded && cardClass, !embedded && shellClass)}>
      {snapshot.status === 'none' && (
        <div className={innerPanelClass}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <div className="text-sm font-bold tracking-tight text-foreground">{t.challengeTab}</div>
            <div className="text-xs font-semibold text-muted-foreground">{ui.inviteLabel}</div>
          </div>

          <button
            onClick={onCreate}
            disabled={busyAction !== null}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-xs shadow-primary/25 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] transition-all hover:bg-primary/90 active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background disabled:opacity-60 cursor-pointer"
          >
            {busyAction === 'create' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {t.createChallenge}
          </button>

          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              value={joinCode}
              onChange={(event) => onJoinCodeChange(event.target.value.toUpperCase())}
              placeholder={t.challengeCodePlaceholder}
              maxLength={8}
              className="h-10 w-full sm:w-auto sm:flex-1 min-w-0 rounded-xl border border-border/70 bg-card px-3 py-2.5 text-base sm:text-sm font-mono tracking-[0.18em] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background"
              dir="ltr"
            />
            <button
              onClick={onJoin}
              disabled={busyAction !== null || joinCode.trim().length < 8}
              className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border/70 bg-muted/60 px-3 text-xs font-semibold text-foreground transition-all hover:bg-muted active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background disabled:opacity-50 cursor-pointer"
            >
              {busyAction === 'join' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
              {t.joinByCode}
            </button>
          </div>
        </div>
      )}

      {snapshot.status === 'pending' && (
        <div className={innerPanelClass}>
          <div className="rounded-xl border border-border/70 bg-background p-3 sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-xs font-semibold ltr:uppercase ltr:tracking-[0.14em] rtl:tracking-normal rtl:normal-case text-muted-foreground">{ui.inviteLabel}</div>
                <div
                  className="mt-1 text-base font-bold tracking-[0.22em] text-foreground sm:text-lg"
                  dir="ltr"
                >
                  {snapshot.inviteCode || ui.noCode}
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <button
                  onClick={onCopyInvite}
                  disabled={!snapshot.inviteCode}
                  className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border/70 bg-muted/60 px-3 text-xs font-semibold text-foreground transition-all hover:bg-muted active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background disabled:opacity-50 cursor-pointer"
                >
                  {copied ? <Check className="h-4 w-4 text-chart-2" /> : <Copy className="h-4 w-4" />}
                  {copied ? t.challengeCodeCopied : t.copyCode}
                </button>
                <button
                  onClick={() => setConfirmCancel(true)}
                  disabled={busyAction !== null}
                  className="flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-destructive/25 bg-destructive/10 px-3 text-xs font-semibold text-destructive transition-all hover:bg-destructive/15 active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 ring-offset-background disabled:opacity-50 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  {t.cancelChallenge}
                </button>
              </div>
            </div>

            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              {isPendingGuest ? ui.inviteGuestHint : ui.inviteOwnerHint}
            </p>
          </div>

          {confirmCancel && (
            <div className="mt-2 rounded-xl border border-destructive/25 bg-destructive/12 px-3 py-2.5">
              <p className="text-xs font-bold text-destructive">{t.cancelChallengeConfirmTitle}</p>
              <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{t.cancelChallengeConfirmDesc}</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button
                  onClick={() => { setConfirmCancel(false); onCancelPending(); }}
                  disabled={busyAction !== null}
                  className="flex h-10 sm:h-9 items-center justify-center gap-1.5 rounded-xl bg-destructive px-3.5 text-xs font-semibold text-destructive-foreground transition-all hover:bg-destructive/90 active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 ring-offset-background disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === 'end' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  {t.cancelChallengeConfirmAction}
                </button>
                <button
                  onClick={() => setConfirmCancel(false)}
                  className="flex h-10 sm:h-9 items-center justify-center rounded-xl border border-border/70 bg-muted/60 px-3.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all hover:bg-muted active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background cursor-pointer"
                >
                  {t.challengeEndConfirmCancel}
                </button>
              </div>
            </div>
          )}

          {!confirmCancel && (
            <div className="mt-2 rounded-xl border border-dashed border-border/70 bg-muted/20 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
              {ui.inviteReady}
            </div>
          )}
        </div>
      )}

      {snapshot.status === 'active' && (
        <div className={innerPanelClass}>
          <div className={cn('grid gap-2', embedded ? 'grid-cols-2' : 'grid-cols-1 min-[420px]:grid-cols-3')}>
            <MetricBox label={resolvedMeName} value={numberFormatter.format(snapshot.scoreboard.me.total)} toneClass="text-chart-2" />
            <MetricBox label={resolvedOpponentName} value={numberFormatter.format(snapshot.scoreboard.opponent.total)} toneClass="text-primary" />
            {!embedded && <MetricBox label={ui.lead} value={leadText} />}
          </div>

          <div className={cn('flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between', embedded ? 'mt-2.5' : 'mt-3')}>
            <div className="inline-flex items-center gap-2 rounded-xl border border-border/50 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              <Zap className="h-3.5 w-3.5 text-primary" />
              {t.challengeLiveNow}
            </div>
            <button
              onClick={onRequestEnd}
              disabled={busyAction !== null}
              className="flex h-10 items-center justify-center gap-2 rounded-xl border border-destructive/25 bg-destructive/10 px-3.5 text-xs font-semibold text-destructive transition-all hover:bg-destructive/15 active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 ring-offset-background disabled:opacity-50 cursor-pointer"
            >
              {busyAction === 'end' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
              {t.endChallenge}
            </button>
          </div>
        </div>
      )}

      {snapshot.status === 'ended' && (
        <div className={innerPanelClass}>
          <div className={cn('grid gap-2', embedded ? 'grid-cols-2' : 'grid-cols-1 min-[420px]:grid-cols-3')}>
            <MetricBox label={resolvedMeName} value={numberFormatter.format(snapshot.scoreboard.me.total)} toneClass="text-chart-2" />
            <MetricBox label={resolvedOpponentName} value={numberFormatter.format(snapshot.scoreboard.opponent.total)} toneClass="text-primary" />
            {!embedded && <MetricBox label={ui.endedAt} value={formatDate(snapshot.endedAt, locale)} />}
          </div>

          <button
            onClick={onCreate}
            disabled={busyAction !== null}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-xs shadow-primary/25 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] transition-all hover:bg-primary/90 active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background disabled:opacity-60 cursor-pointer touch-manipulation select-none',
              embedded ? 'mt-2.5 h-9' : 'mt-3 h-10',
            )}
          >
            {busyAction === 'create' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {ui.rematch}
          </button>

          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              value={joinCode}
              onChange={(event) => onJoinCodeChange(event.target.value.toUpperCase())}
              placeholder={t.challengeCodePlaceholder}
              maxLength={8}
              className="h-10 w-full sm:w-auto sm:flex-1 min-w-0 rounded-xl border border-border/70 bg-card px-3 py-2.5 text-base sm:text-sm font-mono tracking-[0.18em] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background"
              dir="ltr"
            />
            <button
              onClick={onJoin}
              disabled={busyAction !== null || joinCode.trim().length < 8}
              className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border/70 bg-muted/60 px-3 text-xs font-semibold text-foreground transition-all hover:bg-muted active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background disabled:opacity-50 cursor-pointer"
            >
              {busyAction === 'join' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
              {t.joinByCode}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
