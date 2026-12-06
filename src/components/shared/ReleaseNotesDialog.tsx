'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { BellRing, Sparkles, Wrench, X } from 'lucide-react';
import {
  LAST_SEEN_RELEASE_METADATA_KEY,
  RELEASES,
  hasSeenRelease,
  seenReleaseStorageKey,
} from '@/lib/about-metrix';
import type { Language } from '@/lib/translations';
import { createClient } from '@/utils/supabase/client';

interface ReleaseNotesDialogProps {
  language?: Language;
  user?: User | null;
  disabled?: boolean;
}

const COPY = {
  ar: {
    title: 'تحديث جديد',
    subtitle: 'إليك أبرز الإضافات والتحسينات في هذا الإصدار',
    features: 'الميزات',
    improvements: 'التحسينات',
    fixes: 'الإصلاحات',
    acknowledge: 'حسناً',
    close: 'إغلاق',
  },
  en: {
    title: 'What’s New',
    subtitle: 'Here is what’s new and improved in this release',
    features: 'Features',
    improvements: 'Improvements',
    fixes: 'Fixes',
    acknowledge: 'Got it',
    close: 'Close',
  },
} as const;

export default function ReleaseNotesDialog({
  language = 'ar',
  user,
  disabled = false,
}: ReleaseNotesDialogProps) {
  const latestRelease = RELEASES[0];
  const [dismissedState, setDismissedState] = useState<{ userId: string; version: string } | null>(null);
  const [eligibleState, setEligibleState] = useState<{ userId: string; version: string; seen: boolean } | null>(null);
  const pendingWrite = useRef<Promise<void>>(Promise.resolve());
  const activeUserId = useRef<string | null>(null);

  const persistSeen = useCallback((userId: string, version: string) => {
    try {
      localStorage.setItem(seenReleaseStorageKey(userId), version);
    } catch (error) {
      console.warn('Could not cache seen release:', error);
    }
    pendingWrite.current = pendingWrite.current
      .then(async () => {
        const supabase = createClient();
        const { data: session } = await supabase.auth.getUser();
        if (activeUserId.current !== userId || session.user?.id !== userId) return;
        const { error } = await supabase.auth.updateUser({
          data: { [LAST_SEEN_RELEASE_METADATA_KEY]: version },
        });
        if (error) console.warn('Could not save seen release:', error.message);
      })
      .catch((error) => {
        console.warn('Could not save seen release:', error);
      });
  }, []);

  useEffect(() => {
    activeUserId.current = user?.id ?? null;
    if (!user || !latestRelease) return;

    let localSeen: string | null = null;
    try {
      localSeen = localStorage.getItem(seenReleaseStorageKey(user.id));
    } catch {}

    const seen = hasSeenRelease(latestRelease.version, user.user_metadata, localSeen);
    setEligibleState({ userId: user.id, version: latestRelease.version, seen });

    if (localSeen === latestRelease.version && user.user_metadata?.[LAST_SEEN_RELEASE_METADATA_KEY] !== latestRelease.version) {
      persistSeen(user.id, latestRelease.version);
    }

    return () => {
      activeUserId.current = null;
    };
  }, [user?.id, user?.user_metadata, latestRelease, persistSeen]);

  const isDismissed =
    Boolean(user && latestRelease && dismissedState?.userId === user.id && dismissedState?.version === latestRelease.version);

  const isEligible =
    Boolean(
      user &&
        latestRelease &&
        !disabled &&
        !isDismissed &&
        eligibleState?.userId === user.id &&
        eligibleState?.version === latestRelease.version &&
        !eligibleState.seen,
    );

  const dismiss = useCallback(() => {
    if (!user || !latestRelease) return;
    setDismissedState({ userId: user.id, version: latestRelease.version });
    setEligibleState({ userId: user.id, version: latestRelease.version, seen: true });
    persistSeen(user.id, latestRelease.version);
  }, [user, latestRelease, persistSeen]);

  useEffect(() => {
    if (!isEligible) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isEligible]);

  useEffect(() => {
    if (!isEligible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEligible, dismiss]);

  if (!isEligible || !latestRelease) return null;

  const copy = COPY[language] ?? COPY.ar;
  const isRtl = language === 'ar';
  const sections = (
    [
      { key: 'features', label: copy.features, icon: Sparkles, items: latestRelease.features[language] },
      { key: 'improvements', label: copy.improvements, icon: BellRing, items: latestRelease.improvements[language] },
      { key: 'fixes', label: copy.fixes, icon: Wrench, items: latestRelease.fixes[language] },
    ] as const
  ).filter((section) => section.items.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 min-[380px]:p-4 sm:p-6"
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="release-notes-dialog-title"
    >
      <div
        className="absolute inset-0 bg-background/60 backdrop-blur-2xl cursor-pointer"
        onClick={dismiss}
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col w-full max-w-md sm:max-w-lg max-h-[calc(100dvh-2rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] rounded-[var(--radius-2xl)] border border-border bg-card/95 shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-300 overflow-hidden"
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 pt-4 pb-3 sm:px-6 border-b border-border/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <BellRing aria-hidden className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 id="release-notes-dialog-title" className="text-sm sm:text-base font-bold text-foreground truncate">
                  {copy.title}
                </h2>
                <span
                  dir="ltr"
                  className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-primary"
                >
                  {latestRelease.version}
                </span>
              </div>
              <p className="text-xs text-muted-foreground truncate">{copy.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={dismiss}
            aria-label={copy.close}
            className="shrink-0 flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 space-y-4 scrollbar-thin">
          {sections.map(({ key, label, icon: Icon, items }) => (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Icon aria-hidden className="size-3.5 text-primary shrink-0" />
                <span>{label}</span>
              </div>
              <ul className="list-disc space-y-1.5 ps-5 text-xs sm:text-[13px] leading-relaxed text-muted-foreground">
                {items.map((entry) => (
                  <li key={entry}>{entry}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="shrink-0 border-t border-border/60 bg-card/95 px-5 py-3 sm:px-6 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:pb-3.5">
          <button
            type="button"
            onClick={dismiss}
            className="inline-flex w-full min-h-[42px] h-10 items-center justify-center rounded-xl bg-primary px-5 text-xs sm:text-sm font-bold text-primary-foreground shadow-xs shadow-primary/20 transition-all hover:bg-primary/90 active:scale-[0.98] touch-manipulation cursor-pointer"
          >
            {copy.acknowledge}
          </button>
        </div>
      </div>
    </div>
  );
}
