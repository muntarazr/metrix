'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Award, ChevronDown, ChevronUp, Swords, Trophy } from 'lucide-react';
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

type ChallengeSection = 'competitors' | 'friends' | 'achievements';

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

  const eventTimeFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }),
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

  const handleSectionChange = (nextSection: ChallengeSection) => {
    setActiveSection(nextSection);
    setFeedback(null);
  };

  const handleFriendsDialogOpenChange = (open: boolean) => {
    setFriendsDialogOpen(open);
    if (!open) {
      setFeedback(null);
    }
  };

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
  const showDuelFeed = hasHeadToHead && (snapshot.status === 'active' || snapshot.status === 'ended');

  const leadText =
    snapshot.status === 'pending'
      ? ui.waiting
      : totalDelta === 0
        ? ui.tied
        : `${numberFormatter.format(Math.abs(totalDelta))} ${ui.points}`;

  const formatEventDate = (iso: string) => {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '—' : eventTimeFormatter.format(date);
  };

  return (
    <div className="h-full min-h-0 flex flex-col gap-2 sm:gap-2.5" dir={isArabic ? 'rtl' : 'ltr'}>
      <FeedbackBanner feedback={!friendsDialogOpen ? feedback : null} />

      <ScrollArea className="flex-1 min-h-0" dir={isArabic ? 'rtl' : 'ltr'}>
        <div className="space-y-2 pe-0.5 pb-1">
          <div className="rounded-xl border border-border/50 bg-card shadow-sm overflow-clip">
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between border-b border-border/50 px-2 py-1.5 sm:px-2.5 sm:py-2">
              <div
                role="tablist"
                aria-label={isArabic ? 'تنقل قسم المنافسات' : 'Competitions navigation'}
                className="grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-xl border border-border/60 bg-muted/50 p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSection === 'competitors'}
                  onClick={() => handleSectionChange('competitors')}
                  className={cn(
                    'flex h-7.5 items-center justify-center gap-1.5 rounded-lg px-2 sm:px-2.5 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer touch-manipulation select-none',
                    activeSection === 'competitors'
                      ? 'bg-card text-foreground shadow-xs border border-border/60'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Trophy className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{isArabic ? 'الترتيب العام' : 'Leaderboard'}</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSection === 'friends'}
                  onClick={() => handleSectionChange('friends')}
                  className={cn(
                    'flex h-7.5 items-center justify-center gap-1.5 rounded-lg px-2 sm:px-2.5 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer touch-manipulation select-none',
                    activeSection === 'friends'
                      ? 'bg-card text-foreground shadow-xs border border-border/60'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Swords className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{isArabic ? 'تحدي مع الأصدقاء' : 'Challenge with Friends'}</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSection === 'achievements'}
                  onClick={() => handleSectionChange('achievements')}
                  className={cn(
                    'flex h-7.5 items-center justify-center gap-1.5 rounded-lg px-2 sm:px-2.5 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer touch-manipulation select-none',
                    activeSection === 'achievements'
                      ? 'bg-card text-foreground shadow-xs border border-border/60'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Award className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{isArabic ? 'الإنجازات' : 'Achievements'}</span>
                </button>
              </div>

              {activeSection === 'friends' && hasHeadToHead && (
                <button
                  type="button"
                  onClick={() => setFriendsDialogOpen(true)}
                  className="flex h-7.5 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-muted/40 px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted/70 outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer touch-manipulation select-none"
                >
                  <Swords className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{isArabic ? 'إدارة التحدي' : 'Manage Duel'}</span>
                </button>
              )}
            </div>

            {activeSection === 'competitors' && (
              <CompetitorsLeaderboard
                data={competitorsData}
                loading={competitorsLoading}
                error={competitorsError}
                isArabic={isArabic}
                numberFormatter={numberFormatter}
                onRetry={() => fetchCompetitors(false)}
                currentGoalId={goalId}
                embedded
              />
            )}

            {activeSection === 'friends' && (
              loading ? (
                <div className="p-2 sm:p-2.5">
                  <LoadingSkeleton />
                </div>
              ) : hasHeadToHead ? (
                <div className="space-y-2.5 p-2 sm:p-2.5">
                  <BoardCard
                    snapshot={snapshot}
                    isArabic={isArabic}
                    locale={locale}
                    numberFormatter={numberFormatter}
                    ui={ui}
                    t={t}
                  />

                  {showDuelFeed && (
                    <section className="rounded-xl border border-border/50 bg-card p-3 sm:p-4 shadow-sm">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-muted-foreground">
                            <Activity className="h-3.5 w-3.5" />
                          </div>
                          <h3 className="text-xs sm:text-sm font-bold tracking-tight text-foreground">
                            {isArabic ? 'نشاط التحدي' : 'Duel Activity Feed'}
                          </h3>
                        </div>

                        <span className="rounded-full border border-border/60 bg-muted/30 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
                          {numberFormatter.format(snapshot.recentEvents.length)}
                        </span>
                      </div>

                      {visibleEvents.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 px-3 py-4 text-center text-xs text-muted-foreground">
                          {isArabic ? 'لا توجد نقاط مسجلة في هذا التحدي بعد.' : 'No duel activity recorded yet.'}
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {visibleEvents.map((event, idx) => {
                            const isMe = event.actor === 'me';
                            const actorName = isMe ? meName : opponentName;

                            return (
                              <div
                                key={`${event.logId ?? event.createdAt}-${idx}`}
                                className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/25 px-2.5 py-2"
                              >
                                <div className="min-w-0 flex items-center gap-2">
                                  <span
                                    className={cn(
                                      'h-2 w-2 shrink-0 rounded-full',
                                      isMe ? 'bg-chart-2' : 'bg-primary',
                                    )}
                                  />
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="truncate text-xs font-bold text-foreground">
                                        {actorName}
                                      </span>
                                      {event.milestone?.name && (
                                        <span className="truncate rounded-md border border-border/60 bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground max-w-[160px]">
                                          {event.milestone.name}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[10.5px] text-muted-foreground">
                                      {formatEventDate(event.createdAt)}
                                    </div>
                                  </div>
                                </div>

                                <span
                                  className={cn(
                                    'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
                                    isMe
                                      ? 'bg-chart-2/12 text-chart-2'
                                      : 'bg-primary/10 text-primary',
                                  )}
                                >
                                  +{numberFormatter.format(event.points)} {ui.points}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {canToggleEvents && (
                        <button
                          type="button"
                          onClick={() => setShowAllEvents((prev) => !prev)}
                          className="mt-2.5 flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-border/60 bg-muted/30 text-xs font-semibold text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors cursor-pointer"
                        >
                          {showAllEvents ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5" />
                              <span>{isArabic ? 'عرض أقل' : 'Show less'}</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" />
                              <span>
                                {isArabic
                                  ? `عرض كل الأحداث (${numberFormatter.format(snapshot.recentEvents.length)})`
                                  : `Show all (${numberFormatter.format(snapshot.recentEvents.length)})`}
                              </span>
                            </>
                          )}
                        </button>
                      )}
                    </section>
                  )}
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
              )
            )}

            {activeSection === 'achievements' && (
              <div className="p-2 sm:p-2.5">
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
            )}
          </div>
        </div>
      </ScrollArea>

      <ChallengeFriendsDialog
        open={friendsDialogOpen}
        onOpenChange={handleFriendsDialogOpenChange}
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
