'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Swords, Trophy } from 'lucide-react';
import type { CompetitorsApiResponse, CompetitorsResponseData } from '@/app/api/competitors/types';
import { translations } from '@/lib/translations';
import { cn } from '@/lib/utils';
import type { ChallengeSnapshot, ChallengeHistoryItem, ChallengeTabProps } from './challenge/challenge-types';
import { EMPTY_SNAPSHOT, compactCopy } from './challenge/challenge-types';
import { getJSON, postJSON, getErrorMessage } from './challenge/challenge-utils';
import { BoardCard } from './challenge/BoardCard';
import { ActivityCard } from './challenge/ActivityCard';
import { EndChallengeDialog } from './challenge/EndChallengeDialog';
import { ChallengeFriendsDialog } from './challenge/ChallengeFriendsDialog';
import { CompetitorsLeaderboard } from './challenge/CompetitorsLeaderboard';
import { LoadingSkeleton } from './challenge/LoadingSkeleton';
import { FeedbackBanner } from './challenge/FeedbackBanner';
import { ScrollArea } from '@/components/ui/scroll-area';

type ChallengeSection = 'competitors' | 'friends';

export default function ChallengeTab({ goalId, language = 'ar' }: ChallengeTabProps) {
  const t = translations[language];
  const ui = compactCopy[language];
  const isArabic = language === 'ar';
  const locale = isArabic ? 'ar-IQ' : 'en-US';

  const [activeSection, setActiveSection] = useState<ChallengeSection>('competitors');
  const [friendsDialogOpen, setFriendsDialogOpen] = useState(false);

  const [snapshot, setSnapshot] = useState<ChallengeSnapshot>(EMPTY_SNAPSHOT);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<'create' | 'join' | 'end' | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [history, setHistory] = useState<ChallengeHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [competitorsData, setCompetitorsData] = useState<CompetitorsResponseData | null>(null);
  const [competitorsLoading, setCompetitorsLoading] = useState(true);
  const [competitorsError, setCompetitorsError] = useState<string | null>(null);

  const actionLockRef = useRef<'create' | 'join' | 'end' | null>(null);

  const numberFormatter = useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }),
    [locale],
  );

  const getLocalMidnightIso = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  };

  const fetchSnapshot = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      const localMidnightUtc = getLocalMidnightIso();

      try {
        const payload = await postJSON<{ data: ChallengeSnapshot }>('/api/challenges/by-goal', { goalId, localMidnightUtc });
        setSnapshot(payload.data || EMPTY_SNAPSHOT);
      } catch (error: unknown) {
        setFeedback({ type: 'error', text: getErrorMessage(error, 'Failed to load challenge') });
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [goalId],
  );

  const fetchCompetitors = useCallback(async (silent = false) => {
    if (!silent) setCompetitorsLoading(true);
    setCompetitorsError(null);
    const localMidnightUtc = getLocalMidnightIso();

    try {
      const params = new URLSearchParams({
        localMidnightUtc,
        limit: '50',
      });
      const payload = await getJSON<CompetitorsApiResponse>(`/api/competitors?${params.toString()}`);
      setCompetitorsData(payload.data ?? null);
    } catch (error: unknown) {
      if (!silent) {
        setCompetitorsError(
          getErrorMessage(error, isArabic ? 'تعذر تحميل لوحة المنافسين' : 'Failed to load competitors'),
        );
      }
    } finally {
      if (!silent) setCompetitorsLoading(false);
    }
  }, [isArabic]);

  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const payload = await postJSON<{ data: ChallengeHistoryItem[] }>('/api/challenges/history', { goalId });
      setHistory(payload.data || []);
    } catch {
      // Archive is optional.
    } finally {
      setHistoryLoading(false);
    }
  }, [goalId]);

  const beginAction = useCallback((action: 'create' | 'join' | 'end') => {
    if (actionLockRef.current !== null) {
      return false;
    }

    actionLockRef.current = action;
    setBusyAction(action);
    return true;
  }, []);

  const endAction = useCallback(() => {
    actionLockRef.current = null;
    setBusyAction(null);
  }, []);

  useEffect(() => {
    fetchSnapshot();
    fetchCompetitors();
    fetchHistory();

    // Refresh only when user returns to the tab (not on a fixed 20s timer)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchSnapshot(true);
        fetchCompetitors(true);
      }
    };

    const onLogSaved = (event: Event) => {
      const custom = event as CustomEvent<{ goalId?: string }>;
      if (!custom.detail?.goalId || custom.detail.goalId === goalId) {
        fetchSnapshot(true);
        fetchCompetitors(true);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('challenge-log-updated', onLogSaved as EventListener);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('challenge-log-updated', onLogSaved as EventListener);
    };
  }, [fetchSnapshot, fetchCompetitors, fetchHistory, goalId]);

  useEffect(() => {
    if (snapshot.status === 'none' || snapshot.status === 'ended') {
      fetchHistory();
    }
  }, [snapshot.status, fetchHistory]);

  useEffect(() => {
    setShowAllEvents(false);
  }, [snapshot.challengeId, snapshot.status]);

  const handleCreate = async () => {
    if (!beginAction('create')) return;
    setFeedback(null);

    try {
      await postJSON('/api/challenges/create', { goalId });
      setFeedback({ type: 'success', text: t.challengeCreated });
      await fetchSnapshot(true);
    } catch (error: unknown) {
      setFeedback({ type: 'error', text: getErrorMessage(error, t.challengeActionFailed) });
    } finally {
      endAction();
    }
  };

  const handleJoin = async () => {
    const inviteCode = joinCode.trim().toUpperCase();
    if (!inviteCode) return;

    if (!beginAction('join')) return;
    setFeedback(null);

    try {
      await postJSON('/api/challenges/join', { goalId, inviteCode });
      setFeedback({ type: 'success', text: t.challengeJoined });
      setJoinCode('');
      await fetchSnapshot(true);
    } catch (error: unknown) {
      setFeedback({ type: 'error', text: getErrorMessage(error, t.challengeActionFailed) });
    } finally {
      endAction();
    }
  };

  const handleEnd = async () => {
    if (!snapshot.challengeId) return;

    if (!beginAction('end')) return;
    setFeedback(null);

    try {
      await postJSON('/api/challenges/end', { challengeId: snapshot.challengeId });
      setFeedback({ type: 'success', text: t.challengeEnded });
      await fetchSnapshot(true);
    } catch (error: unknown) {
      setFeedback({ type: 'error', text: getErrorMessage(error, t.challengeActionFailed) });
    } finally {
      endAction();
    }
  };

  const confirmEndChallenge = async () => {
    setConfirmEndOpen(false);
    await handleEnd();
  };

  const handleCopyInvite = async () => {
    if (!snapshot.inviteCode) return;

    try {
      await navigator.clipboard.writeText(snapshot.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1300);
    } catch {
      setFeedback({ type: 'error', text: t.challengeCopyFailed });
    }
  };

  const visibleEvents = useMemo(
    () => (showAllEvents ? snapshot.recentEvents : snapshot.recentEvents.slice(0, 4)),
    [showAllEvents, snapshot.recentEvents],
  );

  const meName = snapshot.me?.displayName || t.challengeYou;
  const opponentName = snapshot.opponent?.displayName || t.challengeOpponent;
  const totalDelta = snapshot.scoreboard.me.total - snapshot.scoreboard.opponent.total;
  const canToggleEvents = snapshot.recentEvents.length > 4;
  const hasHeadToHead = Boolean(snapshot.me && snapshot.opponent);
  const isPendingGuest = snapshot.status === 'pending' && snapshot.me?.role === 'guest';

  const leadText =
    snapshot.status === 'pending'
      ? ui.waiting
      : totalDelta === 0
        ? ui.tied
        : `${numberFormatter.format(Math.abs(totalDelta))} ${ui.points}`;

  if (loading && competitorsLoading) {
    return (
      <div className="h-full min-h-0" dir={isArabic ? 'rtl' : 'ltr'}>
        <LoadingSkeleton />
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 flex flex-col gap-2 sm:gap-2.5" dir={isArabic ? 'rtl' : 'ltr'}>
      <FeedbackBanner feedback={feedback} />

      <ScrollArea className="flex-1 min-h-0" dir={isArabic ? 'rtl' : 'ltr'}>
        <div className="space-y-2 pe-0.5 pb-1">
          {/* Unified Column Card: Tab Navigation + Competitors / Friends View */}
          <div className="rounded-xl border border-border/50 bg-card shadow-sm overflow-hidden">
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between border-b border-border/50 px-2 py-1.5 sm:px-2.5 sm:py-2">
              <div
                role="tablist"
                aria-label={isArabic ? 'تنقل قسم المنافسات' : 'Competitions navigation'}
                className="grid grid-cols-2 sm:inline-flex items-center gap-1 rounded-xl border border-border/60 bg-muted/50 p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSection === 'competitors'}
                  onClick={() => setActiveSection('competitors')}
                  className={cn(
                    'flex h-7.5 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer touch-manipulation select-none',
                    activeSection === 'competitors'
                      ? 'bg-card text-foreground shadow-xs border border-border/60'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Trophy className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{isArabic ? 'لوحة التقدم للمنافسين' : 'Competitors Progress'}</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSection === 'friends'}
                  onClick={() => setActiveSection('friends')}
                  className={cn(
                    'flex h-7.5 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer touch-manipulation select-none',
                    activeSection === 'friends'
                      ? 'bg-card text-foreground shadow-xs border border-border/60'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Swords className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{isArabic ? 'تحدي مع الأصدقاء' : 'Challenge with Friends'}</span>
                </button>
              </div>

              {activeSection === 'friends' && (
                <button
                  type="button"
                  onClick={() => setFriendsDialogOpen(true)}
                  className="flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-xs shadow-primary/25 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] transition-all hover:bg-primary/90 active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background cursor-pointer touch-manipulation select-none"
                >
                  <Swords className="h-3.5 w-3.5 shrink-0" />
                  <span>{isArabic ? 'تحدي مع الأصدقاء' : 'Challenge with Friends'}</span>
                </button>
              )}
            </div>

            {activeSection === 'competitors' ? (
              <CompetitorsLeaderboard
                data={competitorsData}
                loading={competitorsLoading}
                error={competitorsError}
                isArabic={isArabic}
                numberFormatter={numberFormatter}
                onRetry={() => fetchCompetitors(false)}
                embedded
              />
            ) : hasHeadToHead ? (
              <div className="p-2 sm:p-2.5">
                <BoardCard
                  snapshot={snapshot}
                  isArabic={isArabic}
                  numberFormatter={numberFormatter}
                  ui={ui}
                  t={t}
                />
              </div>
            ) : (
              <section className="p-3.5 sm:p-4 text-center space-y-2">
                <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary">
                  <Swords className="h-4.5 w-4.5" />
                </div>
                <div className="space-y-0.5">
                  <h3 className="text-sm font-bold text-foreground">
                    {snapshot.status === 'pending'
                      ? ui.pendingSummary
                      : isArabic
                        ? 'لا يوجد تحدٍ نشط مع صديق حالياً'
                        : 'No active friend duel right now'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {snapshot.status === 'pending'
                      ? isPendingGuest
                        ? ui.pendingGuestSummary
                        : ui.pendingHostSummary
                      : ui.noneSummary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFriendsDialogOpen(true)}
                  className="inline-flex h-8.5 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs shadow-primary/25 transition-all hover:bg-primary/90 active:scale-[0.98] cursor-pointer"
                >
                  <Swords className="h-3.5 w-3.5" />
                  <span>{isArabic ? 'تحدي مع الأصدقاء' : 'Challenge with Friends'}</span>
                </button>
              </section>
            )}
          </div>

          <ActivityCard
            goalId={goalId}
            recentEvents={snapshot.recentEvents}
            visibleEvents={visibleEvents}
            canToggleEvents={canToggleEvents}
            showAllEvents={showAllEvents}
            onToggleShowAll={() => setShowAllEvents((prev) => !prev)}
            meName={meName}
            opponentName={opponentName}
            meGoalTitle={snapshot.me?.goalTitle}
            opponentGoalTitle={snapshot.opponent?.goalTitle}
            locale={locale}
            numberFormatter={numberFormatter}
            ui={ui}
            t={t}
          />
        </div>
      </ScrollArea>

      <ChallengeFriendsDialog
        open={friendsDialogOpen}
        onOpenChange={setFriendsDialogOpen}
        snapshot={snapshot}
        leadText={leadText}
        isPendingGuest={isPendingGuest}
        busyAction={busyAction}
        joinCode={joinCode}
        copied={copied}
        locale={locale}
        isArabic={isArabic}
        numberFormatter={numberFormatter}
        feedback={feedback}
        history={history}
        historyLoading={historyLoading}
        ui={ui}
        t={t}
        onCreate={handleCreate}
        onJoin={handleJoin}
        onJoinCodeChange={setJoinCode}
        onCopyInvite={handleCopyInvite}
        onRequestEnd={() => setConfirmEndOpen(true)}
        onCancelPending={handleEnd}
      />

      <EndChallengeDialog
        open={confirmEndOpen}
        onOpenChange={setConfirmEndOpen}
        onConfirm={confirmEndChallenge}
        busyAction={busyAction}
        isArabic={isArabic}
        t={t}
      />
    </div>
  );
}
