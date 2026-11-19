'use client';

import { Flag, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface EndChallengeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  busyAction: 'create' | 'join' | 'end' | null;
  isArabic: boolean;
  t: {
    challengeEndConfirmTitle: string;
    challengeEndConfirmDesc: string;
    challengeEndConfirmCancel: string;
    challengeEndConfirmAction: string;
  };
}

export function EndChallengeDialog({
  open,
  onOpenChange,
  onConfirm,
  busyAction,
  isArabic,
  t,
}: EndChallengeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.5rem)] sm:max-w-[420px] rounded-2xl p-4 sm:p-6" dir={isArabic ? 'rtl' : 'ltr'}>
        <DialogHeader className="text-start sm:text-start">
          <DialogTitle>{t.challengeEndConfirmTitle}</DialogTitle>
          <DialogDescription className="leading-relaxed">{t.challengeEndConfirmDesc}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:pb-0">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-10 flex-1 sm:flex-initial rounded-xl border border-border bg-background px-4 text-sm font-semibold hover:bg-muted active:scale-[0.98] transition-all touch-manipulation cursor-pointer"
          >
            {t.challengeEndConfirmCancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busyAction !== null}
            className="flex h-10 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-destructive/45 bg-destructive/12 px-4 text-sm font-semibold text-destructive hover:bg-destructive/20 active:scale-[0.98] transition-all disabled:opacity-60 touch-manipulation cursor-pointer"
          >
            {busyAction === 'end' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
            {t.challengeEndConfirmAction}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
