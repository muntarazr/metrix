"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
// Components
import Dashboard from "@/components/dashboard/Dashboard";
import GoalsList from "@/components/goal/GoalsList";
import HomePage from "@/components/HomePage";
import GoalCreatorPage from "@/components/goal/GoalCreatorPage";
import ManualGoalCreatorPage from "@/components/goal/ManualGoalCreatorPage";
import OrbitShell from "@/components/OrbitShell";
import OrbitDock from "@/components/OrbitDock";
import SettingsPage from "@/components/settings/SettingsPage";
import ConfirmModal from "@/components/shared/ConfirmModal";
import ReleaseNotesDialog from "@/components/shared/ReleaseNotesDialog";
import WelcomeDialog from "@/components/shared/WelcomeDialog";
import { createClient } from "@/utils/supabase/client";
import { translations, type Language } from "@/lib/translations";
import { applyDocumentLanguage, readStoredLanguage } from "@/lib/language";
import { getLocalDateKey, getLocalWeekStartMonday } from "@/lib/task-periods";
import { setAccessToken, isNativeApp } from "@/lib/api";
import { useCapacitorAuth } from "@/hooks/useCapacitorAuth";
import { cn } from "@/lib/utils";
import { getCachedItem, setCachedItem, STORAGE_KEYS } from "@/lib/storage-cache";
import type { User } from "@supabase/supabase-js";

type AppView = "home" | "dashboard" | "settings" | "goals" | "create-goal" | "create-goal-manual";

export interface GoalTaskStats {
  completed: number;
  total: number;
}

interface Goal {
  id: string;
  title: string;
  current_points: number;
  target_points: number;
  status: string;
  created_at: string;
  estimated_completion_date: string;
  total_days: number;
  ai_summary: string;
  icon?: string;
  is_pinned?: boolean;
  user_id?: string;
}

interface PendingNavigation {
  view: AppView;
  selectedGoalId?: string | null;
}

export default function Home() {
  const router = useRouter();
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<AppView>("home");
  const [createGoalText, setCreateGoalText] = useState("");
  const [goals, setGoals] = useState<Goal[]>([]);
  const [taskStatsMap, setTaskStatsMap] = useState<
    Record<string, GoalTaskStats>
  >({});
  const [loading, setLoading] = useState(true);

  // Sync cached data on client mount after hydration to prevent HTML mismatch
  useEffect(() => {
    queueMicrotask(() => {
      const cached = getCachedItem<Goal[]>(STORAGE_KEYS.GOALS);
      if (cached && cached.length > 0) {
        setGoals(cached);
        setLoading(false);
      }
      const cachedStats = getCachedItem<Record<string, GoalTaskStats>>(STORAGE_KEYS.TASK_STATS);
      if (cachedStats) {
        setTaskStatsMap(cachedStats);
      }
    });
  }, []);
  const [language, setLanguage] = useState<Language>("ar");
  const [user, setUser] = useState<User | null>(null);
  const [supabase] = useState(() => createClient());
  const [isAiGoalCreationGuardActive, setIsAiGoalCreationGuardActive] =
    useState(false);
  const [isProgressLogOpen, setIsProgressLogOpen] = useState(false);
  const [isWelcomeTourOpen, setIsWelcomeTourOpen] = useState(false);
  const [homeBoxMode, setHomeBoxMode] = useState<"new" | "log" | null>(null);
  const [homeFocusSignal, setHomeFocusSignal] = useState(0);
  const [pendingNavigation, setPendingNavigation] =
    useState<PendingNavigation | null>(null);

  const t = translations[language];

  const fetchTaskStats = useCallback(
    async (goalIds: string[]) => {
      if (goalIds.length === 0) {
        setTaskStatsMap({});
        return;
      }

      const todayKey = getLocalDateKey();
      const weekKey = getLocalWeekStartMonday();

      const [{ data: tasks }, { data: checkins }] = await Promise.all([
        supabase
          .from("sub_layers")
          .select("id, goal_id, frequency")
          .in("goal_id", goalIds),
        supabase
          .from("task_checkins")
          .select("task_id, goal_id")
          .eq("completed", true)
          .in("goal_id", goalIds)
          .in("period_start", [todayKey, weekKey]),
      ]);

      const completedSet = new Set(checkins?.map((c) => c.task_id) || []);
      const statsMap: Record<string, GoalTaskStats> = {};

      for (const task of tasks || []) {
        if (!statsMap[task.goal_id])
          statsMap[task.goal_id] = { completed: 0, total: 0 };
        statsMap[task.goal_id].total++;
        if (completedSet.has(task.id)) statsMap[task.goal_id].completed++;
      }

      setTaskStatsMap(statsMap);
      setCachedItem(STORAGE_KEYS.TASK_STATS, statsMap);
    },
    [supabase],
  );

  const fetchGoals = useCallback(
    async (userId?: string) => {
      let currentUserId = userId;
      if (!currentUserId) {
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();
        currentUserId = authUser?.id;
      }

      if (!currentUserId) return;

      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .eq("user_id", currentUserId)
        .order("is_pinned", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error);
      } else {
        const goalsList = data || [];
        setGoals(goalsList);
        setCachedItem(STORAGE_KEYS.GOALS, goalsList);
        setSelectedGoalId(
          (currentGoalId) =>
            currentGoalId ?? (goalsList.length > 0 ? goalsList[0].id : null),
        );
        fetchTaskStats(goalsList.map((g) => g.id));
      }

      setLoading(false);
    },
    [supabase, fetchTaskStats],
  );

  // Deep link listener for Capacitor OAuth callback + cold-start launch URL check
  const { checkLaunchUrl } = useCapacitorAuth(() => {
    const refresh = async () => {
      const {
        data: { user: u },
      } = await supabase.auth.getUser();
      setUser(u);
      if (u) fetchGoals(u.id);
    };
    refresh();
  });

  useEffect(() => {
    const initData = async () => {
      // Cold-start: check if app was launched from a deep link (OAuth callback)
      if (isNativeApp()) {
        await checkLaunchUrl();
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      if (user) {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.access_token) {
          setAccessToken(session.access_token);
        }
        fetchGoals(user.id);
      } else if (isNativeApp()) {
        router.push("/login");
        return;
      } else {
        setLoading(false);
      }
    };

    initData();
  }, [fetchGoals, router, supabase, checkLaunchUrl]);

  // Load persisted language from localStorage after hydration
  useEffect(() => {
    const savedLang = readStoredLanguage();
    queueMicrotask(() => {
      setLanguage(savedLang);
    });
  }, []);

  useEffect(() => {
    applyDocumentLanguage(language);
  }, [language]);

  const resetAiGoalCreationState = useCallback(() => {
    setCreateGoalText("");
    setIsAiGoalCreationGuardActive(false);
    setPendingNavigation(null);
  }, []);

  const executeNavigation = useCallback(
    (navigation: PendingNavigation, options?: { discardAiDraft?: boolean }) => {
      if (options?.discardAiDraft) {
        resetAiGoalCreationState();
      }

      if (
        navigation.view === "dashboard" &&
        navigation.selectedGoalId !== undefined
      ) {
        setSelectedGoalId(navigation.selectedGoalId);
      }

      setCurrentView(navigation.view);
    },
    [resetAiGoalCreationState],
  );

  const requestNavigation = useCallback(
    (navigation: PendingNavigation) => {
      const shouldGuardNavigation =
        (currentView === "create-goal" || currentView === "create-goal-manual") &&
        isAiGoalCreationGuardActive &&
        navigation.view !== currentView;

      if (shouldGuardNavigation) {
        setPendingNavigation(navigation);
        return;
      }

      executeNavigation(navigation);
    },
    [
      currentView,
      executeNavigation,
      isAiGoalCreationGuardActive,
    ],
  );

  useEffect(() => {
    const shouldWarnBeforeUnload =
      (currentView === "create-goal" || currentView === "create-goal-manual") &&
      isAiGoalCreationGuardActive;

    if (!shouldWarnBeforeUnload) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [currentView, isAiGoalCreationGuardActive]);

  const refetchUser = async () => {
    const {
      data: { user: u },
    } = await supabase.auth.getUser();
    setUser(u);
  };

  const handleGoalCreationComplete = useCallback(() => {
    fetchGoals();
    resetAiGoalCreationState();

    setTimeout(async () => {
      const { data } = await supabase
        .from("goals")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1);

      if (data && data[0]) {
        setSelectedGoalId(data[0].id);
        setCurrentView("dashboard");
      } else {
        setCurrentView("home");
      }
    }, 500);
  }, [fetchGoals, resetAiGoalCreationState, supabase]);

  const handleConfirmPendingNavigation = useCallback(() => {
    if (!pendingNavigation) return;
    executeNavigation(pendingNavigation, { discardAiDraft: true });
  }, [executeNavigation, pendingNavigation]);

  const selectedGoal = goals.find((g) => g.id === selectedGoalId);
  const isDashboardView = currentView === "dashboard" && !!selectedGoal;

  return (
    <OrbitShell user={user}>
      <WelcomeDialog
        language={language}
        user={user}
        onOpenChange={setIsWelcomeTourOpen}
      />
      <ReleaseNotesDialog
        user={user}
        language={language}
        disabled={isWelcomeTourOpen}
      />
      <div
        className={`mx-auto flex min-h-0 w-full max-w-7xl 2xl:max-w-[1600px] flex-col items-center px-2 min-[360px]:px-2.5 min-[400px]:px-3 sm:px-6 lg:px-8 lg:ps-24 xl:ps-28 lg:pe-6
          ${
            currentView === "home"
              ? "pt-[max(1.25rem,calc(env(safe-area-inset-top)+0.75rem))] sm:pt-4 lg:pt-6"
              : "pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-4 lg:pt-6"
          }
          ${
            currentView === "home" || isDashboardView || currentView === "goals" || currentView === "settings"
              ? "h-[calc(100dvh_-_4.5rem_-_env(safe-area-inset-bottom))] min-h-0 lg:min-h-0 shrink-0 overflow-hidden pb-1 sm:h-[calc(100dvh_-_6rem_-_env(safe-area-inset-bottom))] sm:pb-2 lg:h-[100dvh] lg:pb-5"
              : "min-h-[100dvh] flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))] sm:pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-8"
          }
          ${loading ? "justify-center" : "justify-start"}`}
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center animate-pulse gap-4">
            <div className="w-16 h-16 rounded-full border-4 border-primary/25 border-t-primary animate-spin" />
            <p className="text-primary/50 font-medium tracking-widest text-sm">
              {t.loadingOrbit}
            </p>
          </div>
        ) : (
          <>
            {/* Persistent Home View (Kept mounted to eliminate remount delay and flicker) */}
            <div
              className={cn(
                "w-full min-w-0 flex-1 min-h-0",
                currentView === "home" ? "flex flex-col h-full" : "hidden"
              )}
            >
              <HomePage
                goals={goals}
                taskStatsMap={taskStatsMap}
                activeBoxMode={homeBoxMode}
                onBoxModeChange={setHomeBoxMode}
                focusInputSignal={homeFocusSignal}
                onSelectGoal={(id) => {
                  setSelectedGoalId(id);
                  setCurrentView("dashboard");
                }}
                onNavigateToCreate={(goalText, mode) => {
                  setPendingNavigation(null);
                  setIsAiGoalCreationGuardActive(false);
                  setCreateGoalText(goalText);
                  if (mode === "manual") {
                    setCurrentView("create-goal-manual");
                  } else {
                    setCurrentView("create-goal");
                  }
                }}
                onGoalUpdated={fetchGoals}
                language={language}
              />
            </div>

            {/* Other Views (Rendered on demand) */}
            {currentView === "create-goal" ? (
              <div
                className="w-full min-w-0 max-w-2xl lg:max-w-3xl xl:max-w-4xl mx-auto my-auto sm:my-auto flex flex-col justify-start sm:justify-center py-2 sm:py-4"
              >
                <GoalCreatorPage
                  initialGoalText={createGoalText}
                  language={language}
                  onGuardStateChange={setIsAiGoalCreationGuardActive}
                  onComplete={handleGoalCreationComplete}
                  onCancel={() => requestNavigation({ view: "home" })}
                />
              </div>
            ) : currentView === "create-goal-manual" ? (
              <div
                className="w-full min-w-0 max-w-3xl lg:max-w-4xl xl:max-w-5xl mx-auto my-auto sm:my-auto flex flex-col justify-start sm:justify-center py-2 sm:py-4"
              >
                <ManualGoalCreatorPage
                  initialGoalText={createGoalText}
                  language={language}
                  onGuardStateChange={setIsAiGoalCreationGuardActive}
                  onComplete={handleGoalCreationComplete}
                  onCancel={() => requestNavigation({ view: "goals" })}
                />
              </div>
            ) : currentView === "goals" ? (
              <GoalsList
                goals={goals}
                taskStatsMap={taskStatsMap}
                selectedGoalId={selectedGoalId}
                onSelectGoal={(id) => {
                  setSelectedGoalId(id);
                  setCurrentView("dashboard");
                }}
                onGoalChanged={() => {
                  fetchGoals();
                  if (
                    selectedGoalId &&
                    !goals.find((g) => g.id === selectedGoalId)
                  ) {
                    setSelectedGoalId(null);
                    setCurrentView("home");
                  }
                }}
                onNavigateToCreate={() => {
                  setPendingNavigation(null);
                  setIsAiGoalCreationGuardActive(false);
                  setCreateGoalText("");
                  setHomeBoxMode("new");
                  setHomeFocusSignal((prev) => prev + 1);
                  setCurrentView("home");
                }}
                language={language}
              />
            ) : currentView === "settings" ? (
              <SettingsPage
                user={user}
                language={language}
                setLanguage={setLanguage}
                goals={goals}
                onProfileUpdated={refetchUser}
                onSelectGoal={(id) => {
                  setSelectedGoalId(id);
                  setCurrentView("dashboard");
                }}
                onNavigateToCreate={() => {
                  setPendingNavigation(null);
                  setIsAiGoalCreationGuardActive(false);
                  setCreateGoalText("");
                  setHomeBoxMode("new");
                  setHomeFocusSignal((prev) => prev + 1);
                  setCurrentView("home");
                }}
                onGoalsDeleted={() => {
                  fetchGoals();
                  setSelectedGoalId(null);
                  setCurrentView("home");
                }}
              />
            ) : null}

            {/* Persistent Dashboard View (Kept mounted to eliminate remount delay, flicker, and keep focus timer ticking) */}
            {selectedGoal && (
              <div
                className={cn(
                  "flex min-h-0 min-w-0 w-full flex-1",
                  currentView === "dashboard" ? "flex flex-col" : "hidden"
                )}
              >
                <Dashboard
                  key={selectedGoal.id}
                  goal={selectedGoal}
                  language={language}
                  onGoalUpdated={fetchGoals}
                  onLogModalChange={setIsProgressLogOpen}
                  isActive={currentView === "dashboard"}
                />
              </div>
            )}
          </>
        )}
      </div>

      {!isProgressLogOpen && !isWelcomeTourOpen && (
        <OrbitDock
          goals={goals}
          selectedGoalId={selectedGoalId}
          onSelectGoal={(id) => {
            requestNavigation({ view: "dashboard", selectedGoalId: id });
          }}
          activeTab={currentView}
          onTabChange={(tab) => requestNavigation({ view: tab as AppView })}
          language={language}
        />
      )}

      <ConfirmModal
        isOpen={!!pendingNavigation}
        title={t.leaveGoalCreationTitle}
        message={t.leaveGoalCreationMessage}
        confirmLabel={t.leaveGoalCreation}
        cancelLabel={t.stayOnGoalCreation}
        variant="danger"
        language={language}
        onConfirm={handleConfirmPendingNavigation}
        onCancel={() => setPendingNavigation(null)}
      />
    </OrbitShell>
  );
}
