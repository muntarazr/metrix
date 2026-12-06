'use client';

import { Swords } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { ChallengeHistoryItem, ChallengeSnapshot } from './challenge-types';
import { FeedbackBanner } from './FeedbackBanner';
import { HeaderCard } from './HeaderCard';
import { HistoryCard } from './HistoryCard';

interface ChallengeFriendsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  snapshot: ChallengeSnapshot;
  leadText: string;
  isPendingGuest: boolean;
  busyAction: 'create' | 'join' | 'end' | null;
  joinCode: string;
  copied: boolean;
  locale: string;
  isArabic: boolean;
  numberFormatter: Intl.NumberFormat;
  feedback: { type: 'success' | 'error'; text: string } | null;
  history: ChallengeHistoryItem[];
  historyLoading: boolean;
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
    historyTitle: string;
    archiveEmpty: string;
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
    challengeLoading: string;
    challengeYou: string;
    challengeOpponent: string;
    challengeVs: string;
  };
  onCreate: () => void;
  onJoin: () => void;
  onJoinCodeChange: (value: string) => void;
  onCopyInvite: () => void;
  onRequestEnd: () => void;
  onCancelPending: () => void;
}

export function ChallengeFriendsDialog({
  open,
  onOpenChange,
  snapshot,
  leadText,
  isPendingGuest,
  busyAction,
  joinCode,
  copied,
  locale,
  isArabic,
  numberFormatter,
  feedback,
  history,
  historyLoading,
  ui,
  t,
  onCreate,
  onJoin,
  onJoinCodeChange,
  onCopyInvite,
  onRequestEnd,
  onCancelPending,
}: ChallengeFriendsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="w-[calc(100vw-1.5rem)] sm:max-w-[540px] rounded-2xl p-4 sm:p-6"
        dir={isArabic ? 'rtl' : 'ltr'}
      >
        <DialogHeader className="text-start sm:text-start">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary shadow-2xs">
              <Swords className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base sm:text-lg font-bold tracking-tight">
                {isArabic ? 'تحدي مع الأصدقاء' : 'Challenge with Friends'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {isArabic
                  ? 'أنشئ تحدياً جديداً، انضم بكود الدعوة، أو راجع تحدياتك النشطة والسابقة.'
                  : 'Create a new duel, join with an invite code, or review active and previous challenges.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3">
          <FeedbackBanner feedback={feedback} />

          <HeaderCard
            snapshot={snapshot}
            leadText={leadText}
            isPendingGuest={isPendingGuest}
            busyAction={busyAction}
            joinCode={joinCode}
            copied={copied}
            locale={locale}
            numberFormatter={numberFormatter}
            ui={ui}
            t={t}
            onCreate={onCreate}
            onJoin={onJoin}
            onJoinCodeChange={onJoinCodeChange}
            onCopyInvite={onCopyInvite}
            onRequestEnd={onRequestEnd}
            onCancelPending={onCancelPending}
            embedded
          />

          <div className="h-px bg-border/60" />

          <HistoryCard
            history={history}
            historyLoading={historyLoading}
            locale={locale}
            ui={ui}
            t={t}
            embedded
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
