"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Trophy,
  Trash2,
  AlertTriangle,
  Loader2,
  MoreVertical,
  Pencil,
  FileText,
  Palette,
  ChevronDown,
  ChevronUp,
  X,
  Check,
  Sparkles,
  RefreshCw,
  History,
  Mic,
  MicOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ChallengeEvent } from "./challenge-types";
import { formatNumericDate, formatTime } from "./challenge-utils";
import { apiUrl } from "@/lib/api";

interface ActivityCardProps {
  goalId?: string;
  recentEvents: ChallengeEvent[];
  visibleEvents: ChallengeEvent[];
  canToggleEvents: boolean;
  showAllEvents: boolean;
  onToggleShowAll: () => void;
  meName: string;
  opponentName: string;
  meGoalTitle?: string;
  opponentGoalTitle?: string;
  locale: string;
  numberFormatter: Intl.NumberFormat;
  ui: {
    recentTitle: string;
    activityEmpty: string;
  };
  t: {
    challengeShowLess: string;
    challengeShowMore: string;
  };
}

type AccentColor = "emerald" | "violet" | "amber" | "rose" | "sky" | "slate";
type MilestoneTier = "minor" | "major" | "legendary";

interface SuggestedMilestone {
  id: string;
  name: string;
  description: string;
  shortDescription: string;
  tier: MilestoneTier;
  points: number;
  accentColor: AccentColor;
}

interface RejectedSuggestionItem {
  name: string;
  description?: string;
  reason: string;
}

const accentConfig: Record<
  AccentColor,
  {
    label: { ar: string; en: string };
    swatch: string;
    card: string;
    border: string;
    icon: string;
  }
> = {
  /* The keys are the values already stored on existing challenges, so they stay.
     What they render is now a single monochrome ramp — teal is the one opt-in
     colour, everything else is a tone of the neutral scale. */
  emerald: {
    label: { ar: "فيروزي", en: "Teal" },
    swatch: "bg-primary",
    card: "from-primary/12 to-primary/12",
    border: "border-primary/25",
    icon: "text-primary",
  },
  violet: {
    label: { ar: "فحمي", en: "Charcoal" },
    swatch: "bg-foreground",
    card: "from-foreground/12 to-foreground/12",
    border: "border-foreground/25",
    icon: "text-foreground",
  },
  amber: {
    label: { ar: "رمادي", en: "Graphite" },
    swatch: "bg-foreground/60",
    card: "from-foreground/12 to-foreground/12",
    border: "border-foreground/15",
    icon: "text-foreground/75",
  },
  rose: {
    label: { ar: "فضي", en: "Silver" },
    swatch: "bg-muted-foreground",
    card: "from-muted/60 to-muted/20",
    border: "border-border",
    icon: "text-muted-foreground",
  },
  sky: {
    label: { ar: "ضبابي", en: "Mist" },
    swatch: "bg-muted-foreground/60",
    card: "from-muted/60 to-transparent",
    border: "border-border",
    icon: "text-muted-foreground/75",
  },
  slate: {
    label: { ar: "حبري", en: "Ink" },
    swatch: "bg-foreground/90",
    card: "from-foreground/12 to-foreground/12",
    border: "border-foreground/25",
    icon: "text-foreground/90",
  },
};

function normalizeAccentColor(value: unknown): AccentColor {
  return typeof value === "string" && value in accentConfig
    ? (value as AccentColor)
    : "violet";
}

function getTierLabel(tier: MilestoneTier | undefined, isArabic: boolean) {
  switch (tier) {
    case "legendary":
      return isArabic ? "إنجاز أسطوري" : "Legendary";
    case "major":
      return isArabic ? "إنجاز رئيسي" : "Major";
    case "minor":
    default:
      return isArabic ? "محطة مرحلية" : "Milestone";
  }
}

type EditMode = null | {
  logId: string;
  field: "name" | "description";
  value: string;
};

export function ActivityCard({
  goalId,
  recentEvents,
  locale,
  ui,
}: ActivityCardProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState<EditMode>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  // Suggested milestones state
  const [suggestions, setSuggestions] = useState<SuggestedMilestone[]>([]);
  const [rejectedHistory, setRejectedHistory] = useState<RejectedSuggestionItem[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"suggestions" | "history">("suggestions");
  const [confirmingSuggestion, setConfirmingSuggestion] = useState<SuggestedMilestone | null>(null);
  const [claimNote, setClaimNote] = useState("");
  const [dailyRefreshCount, setDailyRefreshCount] = useState<number>(0);

  // User custom proposal focus
  const [customFocus, setCustomFocus] = useState("");
  const customFocusKey = goalId ? `metrix:milestone_custom_focus:${goalId}` : null;

  useEffect(() => {
    if (!customFocusKey || typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem(customFocusKey);
      if (stored) {
        setCustomFocus(stored);
      }
    } catch {
      // Ignore storage errors
    }
  }, [customFocusKey]);

  const handleCustomFocusChange = (val: string) => {
    setCustomFocus(val);
    if (!customFocusKey || typeof window === "undefined") return;
    try {
      if (val.trim()) {
        localStorage.setItem(customFocusKey, val);
      } else {
        localStorage.removeItem(customFocusKey);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const isArabic = locale === "ar" || locale?.startsWith("ar");
  const milestoneEvents = recentEvents.filter((e) => e.milestone);

  const [isListening, setIsListening] = useState(false);

  const toggleSpeechRecognition = useCallback(() => {
    if (typeof window === "undefined") return;
    const SpeechRecognitionClass =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      setErrorMessage(
        isArabic
          ? "ميزة تحويل الصوت إلى نص غير مدعومة في هذا المتصفح"
          : "Speech-to-text is not supported in this browser",
      );
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognitionClass();
      recognition.lang = isArabic ? "ar-SA" : "en-US";
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          const nextVal = customFocus.trim() ? `${customFocus.trim()} ${transcript}` : transcript;
          handleCustomFocusChange(nextVal);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
    }
  }, [isArabic, isListening, customFocus]);

  const getTodayDateKey = () => new Date().toISOString().slice(0, 10);
  const dailyRefreshKey = goalId ? `metrix:milestone_refresh_limit:${goalId}` : null;

  useEffect(() => {
    if (!dailyRefreshKey || typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem(dailyRefreshKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.date === getTodayDateKey()) {
          setDailyRefreshCount(Number(parsed?.count) || 0);
          return;
        }
      }
    } catch {
      // Ignore parse errors
    }
    setDailyRefreshCount(0);
  }, [dailyRefreshKey]);

  const persistDailyRefresh = useCallback((nextCount: number) => {
    if (!dailyRefreshKey || typeof window === "undefined") return;
    try {
      localStorage.setItem(
        dailyRefreshKey,
        JSON.stringify({
          date: getTodayDateKey(),
          count: nextCount,
        }),
      );
    } catch {
      // Ignore storage errors
    }
  }, [dailyRefreshKey]);

  const quickRejectReasons = isArabic
    ? [
        "صعب أو كبير جداً حالياً",
        "يحتاج وقت أطول من المتاح",
        "غير مناسب لتركيزي الحالي",
        "أنجزته سابقاً",
      ]
    : [
        "Too big or hard right now",
        "Takes too much time",
        "Not aligned with current focus",
        "Already completed this",
      ];


  const storageKey = goalId
    ? `metrix:milestone_suggestions:v1:${goalId}`
    : null;

  const persistSuggestionsState = useCallback(
    (
      nextSuggestions: SuggestedMilestone[],
      nextRejected: RejectedSuggestionItem[],
    ) => {
      if (!storageKey || typeof window === "undefined") return;
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({
            suggestions: nextSuggestions,
            rejected: nextRejected,
            updatedAt: Date.now(),
          }),
        );
      } catch {
        // Ignore storage errors
      }
    },
    [storageKey],
  );

  const fetchSuggestionsFromApi = useCallback(
    async (options?: {
      count?: number;
      rejectedList?: RejectedSuggestionItem[];
      currentNames?: string[];
      customPrompt?: string;
    }): Promise<SuggestedMilestone[]> => {
      if (!goalId) return [];
      const response = await fetch(apiUrl("/api/goal/milestone"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "suggest",
          goalId,
          language: isArabic ? "ar" : "en",
          count: options?.count ?? 2,
          rejectedSuggestions: options?.rejectedList ?? [],
          currentNames: options?.currentNames ?? [],
          customPrompt: options?.customPrompt?.trim() || undefined,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(data?.suggestions)) {
        throw new Error(
          data?.message ||
            data?.error ||
            (isArabic
              ? "تعذر جلب الإنجازات المقترحة"
              : "Could not load suggested milestones"),
        );
      }
      return data.suggestions as SuggestedMilestone[];
    },
    [goalId, isArabic],
  );

  useEffect(() => {
    if (!goalId || !storageKey) return;
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const cachedRaw =
          typeof window !== "undefined" ? localStorage.getItem(storageKey) : null;
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          if (
            Array.isArray(parsed?.suggestions) &&
            parsed.suggestions.length > 0
          ) {
            setSuggestions(parsed.suggestions);
            setRejectedHistory(
              Array.isArray(parsed?.rejected) ? parsed.rejected : [],
            );
            return;
          }
        }
      } catch {
        // Ignore cache parse issues
      }

      // Only auto-fetch if user has entered a custom focus
      if (!customFocus.trim()) {
        return;
      }

      setLoadingSuggestions(true);
      try {
        const fresh = await fetchSuggestionsFromApi({ count: 2, customPrompt: customFocus });
        if (!cancelled) {
          setSuggestions(fresh);
          persistSuggestionsState(fresh, []);
        }
      } catch (err) {
        console.warn("Initial milestone suggestions failed:", err);
      } finally {
        if (!cancelled) {
          setLoadingSuggestions(false);
        }
      }
    };

    void loadInitial();

    return () => {
      cancelled = true;
    };
  }, [goalId, storageKey, fetchSuggestionsFromApi, persistSuggestionsState]);

  const refresh = () => {
    if (goalId) {
      window.dispatchEvent(
        new CustomEvent("challenge-log-updated", { detail: { goalId } }),
      );
    }
  };

  const handleRefreshSuggestions = async (promptOverride?: string) => {
    if (!goalId || loadingSuggestions) return;
    if (dailyRefreshCount >= 2) {
      setErrorMessage(
        isArabic
          ? "وصلت للحد الأقصى للتحديث اليومي (مرتان باليوم فقط)."
          : "Daily refresh limit reached (maximum 2 per day).",
      );
      return;
    }
    setLoadingSuggestions(true);
    setErrorMessage(null);
    try {
      const activePrompt =
        typeof promptOverride === "string" ? promptOverride : customFocus;
      const fresh = await fetchSuggestionsFromApi({
        count: 2,
        rejectedList: rejectedHistory,
        currentNames: suggestions.map((s) => s.name),
        customPrompt: activePrompt,
      });
      setSuggestions(fresh);
      persistSuggestionsState(fresh, rejectedHistory);
      const nextCount = dailyRefreshCount + 1;
      setDailyRefreshCount(nextCount);
      persistDailyRefresh(nextCount);
    } catch (e) {
      setErrorMessage(
        e instanceof Error
          ? e.message
          : isArabic
            ? "تعذر تحديث الاقتراحات"
            : "Could not refresh suggestions",
      );
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleRejectSuggestion = async (suggestion: SuggestedMilestone) => {
    const trimmedReason = rejectReason.trim();
    if (!trimmedReason || !goalId) return;

    setReplacingId(suggestion.id);
    setErrorMessage(null);

    const nextRejected: RejectedSuggestionItem[] = [
      ...rejectedHistory,
      {
        name: suggestion.name,
        description: suggestion.description,
        reason: trimmedReason,
      },
    ].slice(-10);

    try {
      const remainingNames = suggestions
        .filter((s) => s.id !== suggestion.id)
        .map((s) => s.name);

      const replacements = await fetchSuggestionsFromApi({
        count: 1,
        rejectedList: nextRejected,
        currentNames: [...remainingNames, suggestion.name],
        customPrompt: customFocus,
      });

      const nextSuggestions = suggestions.map((item) =>
        item.id === suggestion.id && replacements[0] ? replacements[0] : item,
      ).filter((item) =>
        replacements[0] ? true : item.id !== suggestion.id,
      );

      setRejectedHistory(nextRejected);
      setSuggestions(nextSuggestions);
      persistSuggestionsState(nextSuggestions, nextRejected);
      setRejectingId(null);
      setRejectReason("");
    } catch (e) {
      setErrorMessage(
        e instanceof Error
          ? e.message
          : isArabic
            ? "تعذر استبدال المقترح"
            : "Could not replace suggestion",
      );
    } finally {
      setReplacingId(null);
    }
  };

  const handleClaimSuggested = async (
    suggestion: SuggestedMilestone,
    userNote?: string,
  ) => {
    if (!goalId || claimingId) return;
    setClaimingId(suggestion.id);
    setErrorMessage(null);

    try {
      const response = await fetch(apiUrl("/api/goal/milestone"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "claim_suggested",
          goalId,
          name: suggestion.name,
          description: suggestion.description,
          shortDescription: suggestion.shortDescription,
          tier: suggestion.tier,
          points: suggestion.points,
          accentColor: suggestion.accentColor,
          language: isArabic ? "ar" : "en",
          userNote: userNote?.trim() || undefined,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          data?.message ||
            data?.error ||
            (isArabic
              ? "تعذر إضافة الإنجاز"
              : "Could not add milestone"),
        );
      }

      const remaining = suggestions.filter((s) => s.id !== suggestion.id);
      setSuggestions(remaining);
      persistSuggestionsState(remaining, rejectedHistory);
      refresh();
      setConfirmingSuggestion(null);
      setClaimNote("");

      // Switch to history tab automatically so the user immediately sees their achievement!
      setActiveTab("history");

      // If no suggestions remain, quietly fetch one more in background
      if (remaining.length === 0) {
        fetchSuggestionsFromApi({
          count: 2,
          rejectedList: rejectedHistory,
          currentNames: [suggestion.name],
          customPrompt: customFocus,
        })
          .then((fresh) => {
            setSuggestions(fresh);
            persistSuggestionsState(fresh, rejectedHistory);
          })
          .catch(() => {});
      }
    } catch (e) {
      console.error(e);
      setErrorMessage(
        e instanceof Error
          ? e.message
          : isArabic
            ? "تعذر تسجيل الإنجاز"
            : "Could not claim milestone",
      );
    } finally {
      setClaimingId(null);
    }
  };

  const handleDelete = async (logId: string) => {
    if (!goalId) return;
    setBusyId(logId);
    setErrorMessage(null);
    try {
      const response = await fetch(apiUrl("/api/goal/milestone"), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logId, goalId }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          data?.message ||
            data?.error ||
            (isArabic ? "تعذر حذف الإنجاز" : "Could not delete milestone"),
        );
      }
      refresh();
      setConfirmDeleteId(null);
    } catch (e) {
      console.error(e);
      setErrorMessage(
        e instanceof Error
          ? e.message
          : isArabic
            ? "تعذر حذف الإنجاز"
            : "Could not delete milestone",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handlePatch = async (
    logId: string,
    payload: {
      name?: string;
      description?: string;
      accentColor?: AccentColor;
    },
  ) => {
    if (!goalId) return false;
    setBusyId(logId);
    setErrorMessage(null);
    try {
      const response = await fetch(apiUrl("/api/goal/milestone"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logId, goalId, ...payload }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          data?.message ||
            data?.error ||
            (isArabic ? "تعذر تحديث الإنجاز" : "Could not update milestone"),
        );
      }
      refresh();
      setEditMode(null);
      return true;
    } catch (e) {
      console.error(e);
      setErrorMessage(
        e instanceof Error
          ? e.message
          : isArabic
            ? "تعذر تحديث الإنجاز"
            : "Could not update milestone",
      );
      return false;
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-border/70 bg-card p-2.5 min-[380px]:p-3 sm:p-4 shadow-xs">
      {/* Header with Title and Unified Toolbar */}
      <div
        className={cn(
          "flex items-center justify-between gap-1.5 sm:gap-2.5 transition-all",
          !collapsed ? "pb-2 sm:pb-2.5 border-b border-border/50" : "",
        )}
      >
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink">
          <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary shadow-xs">
            <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="text-xs sm:text-sm font-bold tracking-tight text-foreground truncate">
              {ui.recentTitle}
            </span>
            {collapsed && (
              <div className="flex items-center gap-1.5 shrink-0">
                {suggestions.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 border border-primary/20 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[10.5px] font-bold text-primary tabular-nums">
                    <Sparkles className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    <span>
                      {suggestions.length} {isArabic ? "مقترح" : "suggested"}
                    </span>
                  </span>
                )}
                {milestoneEvents.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted/80 border border-border/60 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                    <History className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      {milestoneEvents.length} {isArabic ? "منجز" : "completed"}
                    </span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* If collapsed, show the expand toggle on the other side */}
        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="inline-flex h-8 w-8 shrink-0 touch-manipulation select-none items-center justify-center rounded-xl border border-border/60 bg-muted/60 text-muted-foreground transition-all hover:bg-muted/90 hover:text-foreground active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background cursor-pointer"
            aria-expanded={false}
            aria-label={isArabic ? "إظهار قسم الإنجازات الكبيرة" : "Expand achievements"}
            title={isArabic ? "إظهار" : "Show"}
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        )}

        {/* Tab Switcher & Unified Action Toolbar (Clean tabs and clean action button) */}
        {!collapsed && (
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <div className="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 p-0.5">
              <button
                type="button"
                onClick={() => setActiveTab("suggestions")}
                className={cn(
                  "inline-flex items-center gap-1 sm:gap-1.5 rounded-md px-2 sm:px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer touch-manipulation select-none",
                  activeTab === "suggestions"
                    ? "bg-background text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <span>{isArabic ? "المقترحات" : "Suggestions"}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("history")}
                className={cn(
                  "inline-flex items-center gap-1 sm:gap-1.5 rounded-md px-2 sm:px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer touch-manipulation select-none",
                  activeTab === "history"
                    ? "bg-background text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Trophy className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{isArabic ? "السجل" : "Log"}</span>
              </button>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5">
              {goalId && activeTab === "suggestions" && (
                <button
                  type="button"
                  onClick={() => handleRefreshSuggestions()}
                  disabled={loadingSuggestions || dailyRefreshCount >= 2}
                  className={cn(
                    "inline-flex h-8 w-8 items-center justify-center shrink-0 rounded-xl border border-border/60 transition-all active:scale-[0.98] outline-none touch-manipulation select-none",
                    dailyRefreshCount >= 2
                      ? "border-border/40 bg-muted/20 text-muted-foreground/50 cursor-not-allowed"
                      : "border-border/60 bg-muted/60 text-muted-foreground hover:bg-muted/90 hover:text-foreground cursor-pointer",
                  )}
                  title={
                    dailyRefreshCount >= 2
                      ? (isArabic
                          ? "وصلت للحد الأقصى للتحديث اليومي"
                          : "Daily refresh limit reached")
                      : (isArabic
                          ? "تحديث المقترحات الذكية"
                          : "Refresh suggestions")
                  }
                  aria-label={
                    isArabic
                      ? "تحديث المقترحات"
                      : "Refresh suggestions"
                  }
                >
                  <RefreshCw
                    className={cn(
                      "h-3.5 w-3.5",
                      loadingSuggestions && "animate-spin text-primary",
                    )}
                  />
                </button>
              )}

              <button
                type="button"
                onClick={() => setCollapsed(true)}
                className="inline-flex h-8 w-8 shrink-0 touch-manipulation select-none items-center justify-center rounded-xl border border-border/60 bg-muted/60 text-muted-foreground transition-all hover:bg-muted/90 hover:text-foreground active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background cursor-pointer"
                aria-expanded={true}
                aria-label={isArabic ? "طي قسم الإنجازات الكبيرة" : "Collapse achievements"}
                title={isArabic ? "إخفاء" : "Hide"}
              >
                <ChevronUp className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {errorMessage ? (
        <div className="mt-2.5 sm:mt-3 flex items-start justify-between gap-2 rounded-xl border border-destructive/25 bg-destructive/12 px-3 py-2 text-xs font-semibold text-destructive">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="rounded-md p-0.5 hover:bg-destructive/12 cursor-pointer"
            aria-label={isArabic ? "إخفاء الخطأ" : "Dismiss error"}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {!collapsed && (
        <div className="mt-2.5 sm:mt-3.5">
          {/* TAB 1: SUGGESTED MILESTONES */}
          {activeTab === "suggestions" && (
            <div>
              {/* User Custom Direction / Proposals Input */}
              {goalId && (
                <div className="mb-3.5 rounded-2xl border border-border/70 bg-muted/20 p-2.5 sm:p-3.5 space-y-2.5 transition-all">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="text-xs font-bold text-foreground truncate">
                      {isArabic ? "توجيه نوعية المقترحات الذكية" : "Guide milestone direction"}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="relative flex-1 min-w-0">
                      <input
                        type="text"
                        value={customFocus}
                        onChange={(e) => handleCustomFocusChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            void handleRefreshSuggestions(customFocus);
                          }
                        }}
                        placeholder={
                          isArabic
                            ? "اكتب فكرة أو نوع الإنجاز الذي تريده (مثلاً: مشروع تطبيقي، ماراثون تركيز، إنهاء موديول معين...)"
                            : "Describe what kind of milestone you want (e.g. hands-on project, focus marathon, finish a module...)"
                        }
                        className="w-full h-11 sm:h-12 rounded-xl sm:rounded-2xl border border-border/80 bg-background px-3.5 pe-18 sm:pe-20 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                      />
                      <div className="absolute inset-y-0 end-2 flex items-center gap-1">
                        {customFocus && (
                          <button
                            type="button"
                            onClick={() => handleCustomFocusChange("")}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
                            title={isArabic ? "مسح" : "Clear"}
                            aria-label={isArabic ? "مسح النص" : "Clear input"}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={toggleSpeechRecognition}
                          className={cn(
                            "flex h-7 w-7 items-center justify-center rounded-lg transition-all cursor-pointer",
                            isListening
                              ? "bg-destructive text-destructive-foreground animate-pulse shadow-xs"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted/80",
                          )}
                          title={
                            isListening
                              ? (isArabic ? "جارٍ الاستماع... انقر للإيقاف" : "Listening... click to stop")
                              : (isArabic ? "تحويل الصوت إلى نص" : "Voice to text")
                          }
                          aria-label={isArabic ? "تحويل الصوت إلى نص" : "Voice to text"}
                        >
                          {isListening ? (
                            <MicOff className="h-3.5 w-3.5" />
                          ) : (
                            <Mic className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRefreshSuggestions(customFocus)}
                      disabled={loadingSuggestions || dailyRefreshCount >= 2 || !customFocus.trim()}
                      className={cn(
                        "inline-flex h-11 sm:h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl sm:rounded-2xl px-4 sm:px-5 text-xs sm:text-sm font-bold transition-all active:scale-[0.98] outline-none touch-manipulation select-none cursor-pointer",
                        dailyRefreshCount >= 2 || !customFocus.trim()
                          ? "border border-border/50 bg-muted/30 text-muted-foreground/50 cursor-not-allowed"
                          : "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
                      )}
                      title={
                        dailyRefreshCount >= 2
                          ? (isArabic
                              ? "وصلت للحد الأقصى للتحديث اليومي"
                              : "Daily refresh limit reached")
                          : (isArabic
                              ? "توليد مقترحات ذكية مخصصة بناءً على طلبك"
                              : "Generate tailored suggestions")
                      }
                    >
                      {loadingSuggestions ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      <span>
                        {isArabic ? "توليد حسب طلبي" : "Generate tailored"}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Suggestions Display Guard: Only show suggestions if user provided a custom idea */}
              {!customFocus.trim() ? (
                <div className="rounded-2xl border border-dashed border-border/80 bg-muted/15 px-4 py-8 text-center">
                  <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Sparkles className="h-4.5 w-4.5" />
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-foreground">
                    {isArabic ? "بانتظار تحديد فكرتك" : "Awaiting your milestone idea"}
                  </h4>
                  <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                    {isArabic
                      ? "اكتب نوع الإنجاز أو الفكرة التي تريدها في الحقل أعلاه واضغط على توليد لعرض المقترحات الذكية المناسبة لك."
                      : "Type your milestone idea or focus area above and generate tailored suggestions."}
                  </p>
                </div>
              ) : suggestions.length === 0 && !loadingSuggestions ? (
                <div className="rounded-2xl border border-dashed border-border/80 bg-muted/15 px-4 py-8 text-center">
                  <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Sparkles className="h-4.5 w-4.5" />
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-foreground">
                    {isArabic ? "لا توجد مقترحات حالية لهذا الطلب" : "No active suggestions for this prompt"}
                  </h4>
                  <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
                    {isArabic
                      ? "اضغط أدناه لتوليد مقترحات ذكية بناءً على الفكرة التي كتبتها."
                      : "Click below to generate suggestions based on your input."}
                  </p>
                  {goalId && (
                    <button
                      type="button"
                      onClick={() => handleRefreshSuggestions(customFocus)}
                      disabled={dailyRefreshCount >= 2}
                      className={cn(
                        "mt-3.5 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition shadow-xs active:scale-[0.98] cursor-pointer",
                        dailyRefreshCount >= 2
                          ? "bg-muted text-muted-foreground cursor-not-allowed"
                          : "bg-primary text-primary-foreground hover:bg-primary/90",
                      )}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{isArabic ? "توليد مقترحات حسب طلبي" : "Generate tailored suggestions"}</span>
                    </button>
                  )}
                </div>
              ) : (
                <div
                  className={cn(
                    "grid gap-3.5",
                    suggestions.length === 1
                      ? "grid-cols-1"
                      : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
                  )}
                >
                  {suggestions.map((suggestion) => {
                    const isRejecting = rejectingId === suggestion.id;
                    const isReplacing = replacingId === suggestion.id;
                    const isClaiming = claimingId === suggestion.id;

                    return (
                      <div
                        key={suggestion.id}
                        className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/70 bg-card hover:bg-muted/20 p-3.5 sm:p-4 shadow-2xs transition-all duration-200 hover:shadow-xs hover:border-primary/40"
                      >
                        <div>
                          {/* Top Row: Badges + Points */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap min-w-0">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/25 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                                <Sparkles className="h-3 w-3" />
                                <span>{isArabic ? "مقترح ذكي" : "Suggested"}</span>
                              </span>
                              <span className="inline-flex items-center rounded-full bg-muted/80 border border-border/50 px-2 py-0.5 text-[10.5px] font-semibold text-muted-foreground">
                                {getTierLabel(suggestion.tier, isArabic)}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 text-[11.5px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                <span>
                                  +{Intl.NumberFormat("en").format(suggestion.points)} {isArabic ? "نقطة" : "pts"}
                                </span>
                              </span>
                            </div>
                          </div>

                          {/* Title */}
                          <h4 className="mt-3 text-sm sm:text-base font-bold text-foreground leading-snug">
                            {suggestion.name}
                          </h4>

                          {/* Description */}
                          {(suggestion.description || suggestion.shortDescription) && (
                            <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-muted-foreground font-normal">
                              {suggestion.description || suggestion.shortDescription}
                            </p>
                          )}
                        </div>

                        {/* Bottom Actions or Replace Form */}
                        <div className="mt-4 pt-3 border-t border-border/50">
                          {isRejecting ? (
                            <div className="space-y-2.5 animate-in fade-in duration-150">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-bold text-foreground">
                                  {isArabic
                                    ? "لماذا تود استبدال هذا المقترح؟"
                                    : "Why replace this suggestion?"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectingId(null);
                                    setRejectReason("");
                                  }}
                                  disabled={isReplacing}
                                  className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              <div className="flex flex-wrap gap-1.5">
                                {quickRejectReasons.map((chip) => {
                                  const selected = rejectReason === chip;
                                  return (
                                    <button
                                      key={chip}
                                      type="button"
                                      onClick={() => setRejectReason(chip)}
                                      className={cn(
                                        "rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer",
                                        selected
                                          ? "border-primary bg-primary/10 text-primary font-semibold"
                                          : "border-border/70 bg-background text-muted-foreground hover:text-foreground hover:border-border",
                                      )}
                                    >
                                      {chip}
                                    </button>
                                  );
                                })}
                              </div>

                              <input
                                type="text"
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder={
                                  isArabic
                                    ? "أو اكتب السبب هنا..."
                                    : "Or type your reason..."
                                }
                                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                              />

                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleRejectSuggestion(suggestion)}
                                  disabled={isReplacing || !rejectReason.trim()}
                                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary py-2 px-3 text-xs font-bold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                                >
                                  {isReplacing ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <RefreshCw className="h-3.5 w-3.5" />
                                  )}
                                  <span>
                                    {isArabic
                                      ? "استبدال بمقترح آخر"
                                      : "Replace suggestion"}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectingId(null);
                                    setRejectReason("");
                                  }}
                                  disabled={isReplacing}
                                  className="rounded-xl border border-border bg-muted/60 px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-all cursor-pointer"
                                >
                                  {isArabic ? "إلغاء" : "Cancel"}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setClaimNote("");
                                  setConfirmingSuggestion(suggestion);
                                }}
                                disabled={isClaiming || isReplacing}
                                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-2.5 px-3.5 text-xs font-bold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                              >
                                {isClaiming ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-4 w-4" />
                                )}
                                <span>
                                  {isArabic
                                    ? `أنجزت هذا (+${suggestion.points} نقطة)`
                                    : `Claim (+${suggestion.points} pts)`}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingId(suggestion.id);
                                  setRejectReason("");
                                }}
                                disabled={isClaiming || isReplacing}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border/70 bg-muted/40 hover:bg-muted px-3 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                                title={isArabic ? "استبدال المقترح" : "Replace suggestion"}
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                                <span>{isArabic ? "استبدال" : "Replace"}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Skeleton card while loading */}
                  {loadingSuggestions && suggestions.length === 0 && (
                    <div className="flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-4 sm:p-5 min-h-[180px] animate-pulse">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <div className="h-5 w-24 rounded-full bg-muted" />
                          <div className="h-5 w-16 rounded-full bg-muted" />
                        </div>
                        <div className="h-5 w-16 rounded-full bg-muted" />
                      </div>
                      <div className="mt-3.5 space-y-2">
                        <div className="h-5 w-3/4 rounded-md bg-muted" />
                        <div className="h-4 w-full rounded-md bg-muted" />
                        <div className="h-4 w-2/3 rounded-md bg-muted" />
                      </div>
                      <div className="mt-4 pt-3 border-t border-border/50 flex gap-2">
                        <div className="h-9 flex-1 rounded-xl bg-muted" />
                        <div className="h-9 w-20 rounded-xl bg-muted" />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: COMPLETED MILESTONES HISTORY */}
          {activeTab === "history" && (
            <div>
              {milestoneEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border/80 bg-muted/15 px-4 py-10 text-center">
                  <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-muted/60 text-muted-foreground">
                    <Trophy className="h-5 w-5" />
                  </div>
                  <h4 className="text-sm font-bold text-foreground">
                    {isArabic ? "لا توجد إنجازات موثقة بعد" : "No completed milestones yet"}
                  </h4>
                  <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
                    {isArabic
                      ? "عندما تكمل أحد المقترحات الكبرى، سيتم توثيقها هنا في سجلك مع نقاطها وتاريخ إنجازها."
                      : "When you complete a major milestone, it will be recorded here in your achievements log."}
                  </p>
                  {suggestions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("suggestions")}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted transition cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      <span>
                        {isArabic ? "عرض المقترحات المتاحة" : "View available suggestions"}
                      </span>
                    </button>
                  )}
                </div>
              ) : (
                <div
                  className={cn(
                    "grid gap-3.5",
                    milestoneEvents.length === 1
                      ? "grid-cols-1"
                      : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
                  )}
                >
                  {milestoneEvents.map((event, index) => {
                    const actorIsMe = event.actor === "me";
                    const logId =
                      event.logId || `${event.actor}-${event.createdAt}-${index}`;
                    const accentKey = normalizeAccentColor(
                      event.milestone!.accentColor,
                    );
                    const accent = accentConfig[accentKey];
                    const isConfirmDelete = confirmDeleteId === logId;
                    const isBusy = busyId === logId;
                    const displayDesc =
                      event.milestone!.short_description?.trim() ||
                      event.milestone!.description;
                    const isEditingThisCard = editMode?.logId === logId;
                    const milestoneActionsMenu =
                      actorIsMe && event.logId ? (
                        <DropdownMenu dir={isArabic ? "rtl" : "ltr"}>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                              aria-label={
                                isArabic ? "خيارات الإنجاز" : "Milestone options"
                              }
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align={isArabic ? "start" : "end"}
                            side="bottom"
                            className="w-52 text-start"
                          >
                            <DropdownMenuItem
                              onClick={() =>
                                setEditMode({
                                  logId,
                                  field: "name",
                                  value: event.milestone!.name,
                                })
                              }
                              className="cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                              <span>{isArabic ? "تعديل الاسم" : "Edit name"}</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                setEditMode({
                                  logId,
                                  field: "description",
                                  value: event.milestone!.description,
                                })
                              }
                              className="cursor-pointer"
                            >
                              <FileText className="h-4 w-4" />
                              <span>{isArabic ? "تعديل الوصف" : "Edit text"}</span>
                            </DropdownMenuItem>
                            <div className="px-2 py-1.5 sm:hidden">
                              <div className="mb-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                                <Palette className="h-3.5 w-3.5" />
                                <span>
                                  {isArabic ? "تغيير اللون" : "Change color"}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-1.5">
                                {(Object.keys(accentConfig) as AccentColor[]).map(
                                  (color) => {
                                    const option = accentConfig[color];
                                    return (
                                      <button
                                        key={color}
                                        type="button"
                                        onClick={() =>
                                          handlePatch(logId, { accentColor: color })
                                        }
                                        className="flex h-7 w-7 items-center justify-center rounded-full border border-border/70 bg-muted/40 active:scale-95"
                                        title={
                                          isArabic
                                            ? option.label.ar
                                            : option.label.en
                                        }
                                      >
                                        <span
                                          className={cn(
                                            "h-4 w-4 rounded-full ring-1 ring-black/10",
                                            option.swatch,
                                          )}
                                        />
                                      </button>
                                    );
                                  },
                                )}
                              </div>
                            </div>
                            <div className="hidden sm:block">
                              <DropdownMenuSub>
                                <DropdownMenuSubTrigger className="cursor-pointer">
                                  <Palette className="h-4 w-4" />
                                  <span>
                                    {isArabic ? "تغيير اللون" : "Change color"}
                                  </span>
                                </DropdownMenuSubTrigger>
                                <DropdownMenuSubContent
                                  className="w-44 text-start"
                                >
                                  {(Object.keys(accentConfig) as AccentColor[]).map(
                                    (color) => {
                                      const option = accentConfig[color];
                                      return (
                                        <DropdownMenuItem
                                          key={color}
                                          onClick={() =>
                                            handlePatch(logId, {
                                              accentColor: color,
                                            })
                                          }
                                          className="cursor-pointer"
                                        >
                                          <span
                                            className={cn(
                                              "h-3.5 w-3.5 rounded-full ring-1 ring-black/10",
                                              option.swatch,
                                            )}
                                          />
                                          <span>
                                            {isArabic
                                              ? option.label.ar
                                              : option.label.en}
                                          </span>
                                        </DropdownMenuItem>
                                      );
                                    },
                                  )}
                                </DropdownMenuSubContent>
                              </DropdownMenuSub>
                            </div>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setConfirmDeleteId(logId)}
                              variant="destructive"
                              className="cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                              <span>{isArabic ? "حذف" : "Delete"}</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null;

                    return (
                      <div
                        key={logId}
                        className={cn(
                          "group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-background/80 hover:bg-background p-4 sm:p-5 shadow-xs transition-all duration-200 hover:shadow-sm",
                          accent.border,
                          isConfirmDelete && "min-h-[160px]",
                        )}
                      >
                        {/* Delete confirm overlay */}
                        {isConfirmDelete && (
                          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2.5 rounded-2xl bg-background/95 backdrop-blur-xs p-4 text-center animate-in fade-in duration-200">
                            <AlertTriangle className="h-6 w-6 text-destructive" />
                            <p className="max-w-60 text-xs font-bold leading-relaxed text-foreground">
                              {isArabic
                                ? "حذف هذا الإنجاز؟ سيتم خصم نقاطه من الهدف."
                                : "Delete this achievement? Its points will be deducted."}
                            </p>
                            <div className="flex w-full max-w-60 gap-2">
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                disabled={isBusy}
                                className="flex-1 h-10 sm:h-9 flex items-center justify-center rounded-xl border border-border bg-muted text-xs font-semibold text-muted-foreground transition hover:opacity-90 active:scale-[0.98] touch-manipulation cursor-pointer"
                              >
                                {isArabic ? "إلغاء" : "Cancel"}
                              </button>
                              <button
                                onClick={() =>
                                  event.logId && handleDelete(event.logId)
                                }
                                disabled={isBusy}
                                className="flex flex-1 h-10 sm:h-9 items-center justify-center rounded-xl bg-destructive text-xs font-bold text-destructive-foreground transition hover:opacity-90 active:scale-[0.98] touch-manipulation cursor-pointer"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : isArabic ? (
                                  "حذف"
                                ) : (
                                  "Delete"
                                )}
                              </button>
                            </div>
                          </div>
                        )}

                        <div>
                          {/* Top Bar: Badge + Date + Points */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap min-w-0">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                <Trophy className="h-3 w-3" />
                                <span>{isArabic ? "إنجاز موثّق" : "Completed"}</span>
                              </span>
                              <span className="text-[11px] text-muted-foreground font-medium">
                                {formatNumericDate(event.createdAt, isArabic ? "ar" : "en")} · {formatTime(event.createdAt, isArabic ? "ar" : "en")}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-[11px] font-bold text-primary tabular-nums">
                                <Sparkles className="h-2.5 w-2.5" />
                                <span>
                                  +{Intl.NumberFormat("en").format(event.points)} {isArabic ? "نقطة" : "pts"}
                                </span>
                              </span>
                              {milestoneActionsMenu}
                            </div>
                          </div>

                          {/* Title & Description */}
                          <div className="mt-3">
                            <h4 className="text-sm font-bold text-foreground leading-snug">
                              {event.milestone!.name}
                            </h4>
                            {displayDesc && (
                              <div className="mt-2 pt-2 border-t border-border/40">
                                {isEditingThisCard ? (
                                  <InlineEditor
                                    mode={editMode!}
                                    isArabic={isArabic}
                                    onCancel={() => setEditMode(null)}
                                    onSave={(value) =>
                                      event.logId &&
                                      handlePatch(event.logId, {
                                        [editMode!.field]: value,
                                      })
                                    }
                                    isBusy={isBusy}
                                  />
                                ) : (
                                  <p className="text-xs leading-relaxed text-muted-foreground font-normal whitespace-pre-line">
                                    {displayDesc}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Confirmation Dialog for Claiming a Milestone */}
      <Dialog
        open={confirmingSuggestion !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmingSuggestion(null);
            setClaimNote("");
          }
        }}
      >
        <DialogContent
          className="w-[calc(100vw-2rem)] sm:max-w-md rounded-2xl p-5"
          dir={isArabic ? "rtl" : "ltr"}
        >
          {confirmingSuggestion && (
            <div className="space-y-4">
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Trophy className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <DialogTitle className="text-sm sm:text-base font-bold text-foreground">
                      {isArabic ? "توثيق إنجاز المحطة" : "Confirm Milestone Completion"}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                      {isArabic
                        ? `سيتم احتساب +${confirmingSuggestion.points} نقطة وإضافتها فوراً لسجلك`
                        : `You will earn +${confirmingSuggestion.points} points`}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="rounded-xl border border-border/70 bg-muted/30 p-3.5 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-[10.5px] font-bold text-primary">
                    {getTierLabel(confirmingSuggestion.tier, isArabic)}
                  </span>
                  <span className="text-xs font-bold text-foreground">
                    {confirmingSuggestion.name}
                  </span>
                </div>
                {(confirmingSuggestion.description || confirmingSuggestion.shortDescription) && (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {confirmingSuggestion.description || confirmingSuggestion.shortDescription}
                  </p>
                )}
              </div>

              {/* Optional user note */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  {isArabic ? "ملاحظة أو تفصيل الإنجاز (اختياري):" : "Add note (optional):"}
                </label>
                <textarea
                  value={claimNote}
                  onChange={(e) => setClaimNote(e.target.value)}
                  placeholder={
                    isArabic
                      ? "أضف أي تفاصيل أو رابط أو كيف حققت هذا الإنجاز..."
                      : "Add any details or link about this accomplishment..."
                  }
                  rows={2}
                  className="w-full rounded-xl border border-border bg-background p-2.5 text-base sm:text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:pb-0">
                <button
                  type="button"
                  onClick={() => handleClaimSuggested(confirmingSuggestion, claimNote)}
                  disabled={claimingId === confirmingSuggestion.id}
                  className="flex flex-1 h-10 sm:h-9.5 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50 touch-manipulation cursor-pointer"
                >
                  {claimingId === confirmingSuggestion.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>
                    {isArabic
                      ? `نعم، أنجزته (+${confirmingSuggestion.points} نقطة)`
                      : `Yes, I completed this`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingSuggestion(null);
                    setClaimNote("");
                  }}
                  disabled={claimingId === confirmingSuggestion.id}
                  className="h-10 sm:h-9.5 rounded-xl border border-border bg-muted/60 px-4 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-all touch-manipulation cursor-pointer"
                >
                  {isArabic ? "إلغاء" : "Cancel"}
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function InlineEditor({
  mode,
  isArabic,
  onCancel,
  onSave,
  isBusy,
}: {
  mode: NonNullable<EditMode>;
  isArabic: boolean;
  onCancel: () => void;
  onSave: (value: string) => void;
  isBusy: boolean;
}) {
  const [value, setValue] = useState(mode.value);
  const isMultiline = mode.field === "description";

  return (
    <div className="mt-1.5">
      {isMultiline ? (
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-full resize-none rounded-lg border border-border bg-background p-2 text-base sm:text-xs leading-relaxed text-foreground focus:border-primary focus:outline-none"
          rows={3}
          placeholder={isArabic ? "الوصف..." : "Description..."}
          autoFocus
        />
      ) : (
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-full rounded-lg border border-border bg-background p-2 text-base sm:text-xs font-bold text-foreground focus:border-primary focus:outline-none"
          placeholder={isArabic ? "اسم الإنجاز..." : "Milestone name..."}
          autoFocus
        />
      )}
      <div className="mt-1.5 flex gap-1.5">
        <button
          onClick={() => onSave(value.trim())}
          disabled={isBusy || !value.trim()}
          className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-primary py-2 sm:py-1 text-xs font-bold text-primary-foreground shadow-sm transition hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
        >
          {isBusy ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Check className="h-3 w-3" />
          )}
          {isArabic ? "حفظ" : "Save"}
        </button>
        <button
          onClick={onCancel}
          disabled={isBusy}
          className="rounded-lg bg-muted px-3 py-2 sm:px-2 sm:py-1 text-xs font-semibold text-muted-foreground transition hover:opacity-90 active:scale-[0.98]"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
