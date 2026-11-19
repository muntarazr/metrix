'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/client';
import { BrandLockup } from '@/components/brand/Logo';
import { ArrowLeft, ArrowRight, ListChecks, Sparkles, Swords, TrendingUp } from 'lucide-react';
import type { Language } from '@/lib/translations';

const STORAGE_KEY = 'metrix_onboarding_seen';

interface Slide {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}

const SLIDES: Record<Language, Slide[]> = {
  ar: [
    {
      title: 'أهلاً بك في ماتريكس',
      body: 'المكان اللي تحوّل بيه أي هدف — تعلّم مهارة، بناء عادة، إنجاز مشروع — إلى خطة واضحة تتابعها خطوة بخطوة. خلّينا نوريك شلون تشتغل بدقيقة.',
    },
    {
      icon: Sparkles,
      title: 'خطتك تنبني تلقائياً',
      body: 'اكتب هدفك بكلماتك العادية، والذكاء الاصطناعي يبني لك خطة كاملة مقسّمة على أيام وأسابيع. وإذا عندك خطة جاهزة، تكدر تضيفها بنفسك يدوياً.',
    },
    {
      icon: ListChecks,
      title: 'سجّل تقدّمك',
      body: 'كل يوم — أو كل أسبوع حسب نوع خطتك — تسجّل شنو أنجزت. كل مهمة تخلّصها تزيد نقاطك وتبني سلسلة أيامك المتواصلة.',
    },
    {
      icon: TrendingUp,
      title: 'شوف أرقامك',
      body: 'لوحة تعرض لك نقاطك الكلية، سلسلة أيامك، ومسار تقدّمك نحو الهدف. تعرف بالضبط وين واصل، مو بالإحساس، بالأرقام.',
    },
    {
      icon: Swords,
      title: 'تحدّى صديقك',
      body: 'تكدر تسوي تحدّي ثنائي وترسل كود الدعوة لصديقك، وتتنافسون بالنقاط. لا شي يحفّز مثل منافسة حقيقية.',
    },
  ],
  en: [
    {
      title: 'Welcome to METRIX',
      body: 'This is where any goal — learning a skill, building a habit, finishing a project — becomes a clear plan you can actually follow. Here is a one-minute tour.',
    },
    {
      icon: Sparkles,
      title: 'Your plan builds itself',
      body: 'Describe your goal in plain words and AI builds a full plan broken down into days and weeks. Already have a plan? Add it manually instead.',
    },
    {
      icon: ListChecks,
      title: 'Log your progress',
      body: 'Every day — or every week, depending on your plan — log what you got done. Each completed task earns points and builds your streak.',
    },
    {
      icon: TrendingUp,
      title: 'See your numbers',
      body: 'A dashboard shows your total points, your current streak, and your trajectory toward the goal. You know exactly where you stand.',
    },
    {
      icon: Swords,
      title: 'Challenge a friend',
      body: 'Start a 1v1 duel, send an invite code, and compete on points. Nothing motivates like real competition.',
    },
  ],
};

const COPY = {
  ar: { skip: 'تخطّي', next: 'التالي', back: 'السابق', start: 'يلا نبدأ', step: 'خطوة' },
  en: { skip: 'Skip', next: 'Next', back: 'Back', start: "Let's go", step: 'Step' },
} as const;

interface WelcomeDialogProps {
  language?: Language;
  user?: User | null;
  goalsCount?: number;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Whether the tour has already been dismissed on this device.
 *
 * Read through useSyncExternalStore rather than a setState-in-effect: the
 * server snapshot reports "already seen", so the markup matches on hydration
 * and the tour never flashes for a returning user.
 */
function useTourSeen() {
  return useSyncExternalStore(
    () => () => {},
    () => localStorage.getItem(STORAGE_KEY) !== null,
    () => true,
  );
}

export default function WelcomeDialog({
  language = 'ar',
  user: userProp,
  goalsCount,
  onOpenChange,
}: WelcomeDialogProps) {
  const seen = useTourSeen();
  const [dismissed, setDismissed] = useState(false);
  const [accountChecked, setAccountChecked] = useState(seen);
  const [accountSeen, setAccountSeen] = useState(false);
  const [step, setStep] = useState(0);
  const isVisible = accountChecked && !accountSeen && !seen && !dismissed;

  // Notify parent of visibility changes so the navigation bar can be hidden
  // while the 5 onboarding steps are active, and displayed once completed or skipped.
  useEffect(() => {
    onOpenChange?.(isVisible);
    return () => {
      onOpenChange?.(false);
    };
  }, [isVisible, onOpenChange]);

  // Completion is tied to the account, not just this device: a returning
  // user on a new browser or someone signing in again should never see the onboarding tour.
  useEffect(() => {
    if (seen) return;

    let cancelled = false;
    const supabase = createClient();

    const evaluateUser = async () => {
      try {
        let currentUser = userProp;
        if (!currentUser) {
          const { data } = await supabase.auth.getUser();
          currentUser = data.user;
        }

        if (cancelled) return;

        if (!currentUser) {
          // If no user is logged in, don't show the onboarding tour
          setAccountSeen(true);
          setAccountChecked(true);
          return;
        }

        // Check if user is returning based on metadata, goalsCount, or account age (> 2 minutes)
        let isExisting = Boolean(currentUser.user_metadata?.onboarding_seen);

        if (!isExisting && typeof goalsCount === 'number' && goalsCount > 0) {
          isExisting = true;
        }

        if (!isExisting && currentUser.created_at) {
          const accountAgeMs = Date.now() - new Date(currentUser.created_at).getTime();
          if (accountAgeMs > 2 * 60 * 1000) {
            isExisting = true;
          }
        }

        // Double-check database for existing goals if still undecided
        if (!isExisting) {
          const { count } = await supabase
            .from('goals')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', currentUser.id);

          if (count && count > 0) {
            isExisting = true;
          }
        }

        if (isExisting) {
          try {
            localStorage.setItem(STORAGE_KEY, 'true');
          } catch {}
          setAccountSeen(true);
          setAccountChecked(true);

          if (!currentUser.user_metadata?.onboarding_seen) {
            supabase.auth.updateUser({
              data: { onboarding_seen: true },
            }).catch(() => {});
          }
        } else {
          setAccountSeen(false);
          setAccountChecked(true);
        }
      } catch {
        if (!cancelled) {
          setAccountSeen(false);
          setAccountChecked(true);
        }
      }
    };

    evaluateUser();

    return () => {
      cancelled = true;
    };
  }, [seen, userProp, goalsCount]);

  const slides = SLIDES[language] ?? SLIDES.ar;
  const copy = COPY[language] ?? COPY.ar;
  const isRtl = language === 'ar';
  const isLast = step === slides.length - 1;

  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, 'true');
    } catch {}
    setDismissed(true);
    onOpenChange?.(false);

    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!data.user) return;
        return supabase.auth.updateUser({
          data: { onboarding_seen: true },
        });
      })
      .catch(() => {
        // Keep the device-level fallback; the account flag can be retried on
        // a future visit without blocking dismissal.
      });
  }, [onOpenChange]);

  // Lock background scrolling only while the tour is on screen.
  useEffect(() => {
    if (!isVisible) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isVisible]);

  // Keyboard navigation: Escape to dismiss, Arrow keys to navigate slides
  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismiss();
      } else if (e.key === 'ArrowRight') {
        if (isRtl) {
          // In RTL, ArrowRight moves backward
          setStep((s) => Math.max(0, s - 1));
        } else {
          // In LTR, ArrowRight moves forward
          setStep((s) => (s < slides.length - 1 ? s + 1 : s));
        }
      } else if (e.key === 'ArrowLeft') {
        if (isRtl) {
          // In RTL, ArrowLeft moves forward
          setStep((s) => (s < slides.length - 1 ? s + 1 : s));
        } else {
          // In LTR, ArrowLeft moves backward
          setStep((s) => Math.max(0, s - 1));
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, isRtl, slides.length, dismiss]);

  if (!isVisible) return null;

  const current = slides[step];
  const Icon = current.icon;
  const NextArrow = isRtl ? ArrowLeft : ArrowRight;
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 min-[380px]:p-4 sm:p-6"
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
    >
      <div
        className="absolute inset-0 bg-background/60 backdrop-blur-2xl cursor-pointer"
        onClick={dismiss}
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col w-full max-w-lg sm:max-w-xl max-h-[calc(100dvh-2rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] rounded-[var(--radius-2xl)] border border-border bg-card/90 shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-500 overflow-hidden"
      >
        {/* Top Header: Step Indicator & Skip */}
        <div className="shrink-0 flex items-center justify-between px-5 pt-4 pb-2 sm:px-7 sm:pt-5 sm:pb-3 border-b border-border/40">
          <p className="text-xs text-muted-foreground font-semibold tabular-nums">
            {copy.step} {step + 1} / {slides.length}
          </p>
          <button
            type="button"
            onClick={dismiss}
            className="text-xs font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline py-1 px-2.5 -me-2 rounded-lg touch-manipulation cursor-pointer"
          >
            {copy.skip}
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-5 min-[380px]:px-6 sm:px-8 sm:py-6 flex flex-col items-center text-center scrollbar-thin">
          {/* Logo on the opening slide, feature icon on the rest */}
          {step === 0 ? (
            <div className="mb-5 sm:mb-6 flex h-11 w-36 min-[380px]:w-40 items-center justify-center shrink-0">
              <BrandLockup className="h-auto w-full text-foreground" />
            </div>
          ) : (
            Icon && (
              <div className="mb-5 sm:mb-6 flex size-12 sm:size-14 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 shadow-xs shrink-0">
                <Icon className="size-6 sm:size-7 text-primary" />
              </div>
            )
          )}

          <div key={step} className="min-h-[140px] sm:min-h-[160px] animate-in fade-in slide-in-from-bottom-2 duration-300 flex flex-col justify-center">
            <h2 className="mb-2 sm:mb-2.5 text-lg min-[380px]:text-xl sm:text-2xl font-bold tracking-tight text-foreground [text-wrap:balance]">
              {current.title}
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-muted-foreground [text-wrap:pretty] max-w-md mx-auto">
              {current.body}
            </p>
          </div>

          {/* Progress dots */}
          <div className="mt-4 sm:mt-5 flex items-center gap-2 shrink-0">
            {slides.map((_, i) => (
              <span
                key={i}
                aria-hidden
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === step ? 'w-6 bg-primary' : 'w-1.5 bg-border'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Fixed Action Footer */}
        <div className="shrink-0 border-t border-border/70 bg-card/95 px-5 py-3 sm:px-7 sm:py-3.5 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:pb-3.5">
          <div className="flex w-full items-center gap-2.5 sm:gap-3">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex min-h-[44px] h-11 items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-border px-4 sm:px-5 text-xs sm:text-sm font-semibold text-foreground transition-all hover:bg-muted active:scale-[0.98] touch-manipulation cursor-pointer"
              >
                <BackArrow className="size-4" />
                {copy.back}
              </button>
            )}

            <button
              type="button"
              onClick={isLast ? dismiss : () => setStep((s) => s + 1)}
              className="inline-flex flex-1 min-h-[44px] h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 sm:px-6 text-xs sm:text-sm font-bold text-primary-foreground shadow-xs shadow-primary/20 transition-all hover:bg-primary/90 active:scale-[0.98] touch-manipulation cursor-pointer"
            >
              {isLast ? copy.start : copy.next}
              {!isLast && <NextArrow className="size-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
