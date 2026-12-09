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
  Bookmark,
  Lock,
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
import { formatNumericDate, formatTime, getJSON, postJSON } from "./challenge-utils";
import { getLocalDateKey } from "@/lib/task-periods";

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
    savedSuggestions: string;
    saveSuggestion: string;
    deleteSuggestion: string;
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

interface UnlockStatus {
  isLocked: boolean;
  requiredDays: number;
  loggedDaysCount: number;
  answeredDaysCount: number;
}

interface UserSuggestion {
  id: string;
  goalId: string;
  userId: string;
  title: string;
  description: string;
  tier: MilestoneTier;
  points: number;
  accentColor: AccentColor;
  source: "user" | "generated";
  status: "active" | "claimed";
  origin: Record<string, unknown>;
  claimedLogId: string | null;
  createdAt: string;
}

interface ClaimableSuggestion extends SuggestedMilestone {
  source?: "user" | "generated";
  sourceId?: string;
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
  numberFormatter,
  ui,
  t,
}: ActivityCardProps) {
  const isArabic = locale === "ar" || locale?.startsWith("ar");

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState<EditMode>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  const [userSuggestions, setUserSuggestions] = useState<UserSuggestion[]>([]);
  const [unlockStatus, setUnlockStatus] = useState<UnlockStatus>({
    isLocked: false,
    requiredDays: 5,
    loggedDaysCount: 0,
    answeredDaysCount: 0,
  });

  const [savingSuggestionId, setSavingSuggestionId] = useState<string | null>(null);
  const [deletingSuggestionId, setDeletingSuggestionId] = useState<string | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"suggestions" | "history">("suggestions");
  const [confirmingSuggestion, setConfirmingSuggestion] = useState<ClaimableSuggestion | null>(null);
  const [claimNote, setClaimNote] = useState("");
  const [loadingMilestone, setLoadingMilestone] = useState(false);

  const isArabicLang = isArabic;
  const milestoneEvents = recentEvents.filter((e) => e.milestone && e.actor === "me");

  // Fetch unlock status and user suggestions on mount
  useEffect(() => {
    if (!goalId) return;
    let cancelled = false;

    const loadMilestoneData = async () => {
      setLoadingMilestone(true);
      setErrorMessage(null);
      try {
        const cacheKey = `metrix:milestone_data:${goalId}:${isArabicLang ? "ar" : "en"}`;
        const response = await getJSON<Record<string, any>>(
          `/api/goal/milestone?goalId=${encodeURIComponent(goalId)}&language=${isArabicLang ? "ar" : "en"}`,
        );

        if (!cancelled) {
          if (response?.unlockStatus) {
            setUnlockStatus(response.unlockStatus);
          }
          if (Array.isArray(response?.suggestions)) {
            setUserSuggestions(response.suggestions);
          }
          // Cache the response
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(
                cacheKey,
                JSON.stringify({
                  data: response,
                  timestamp: Date.now(),
                }),
              );
            } catch {
              // Ignore storage errors
            }
          }
        }
      } catch (err) {
        console.warn("Failed to load milestone data:", err);
        if (!cancelled) {
          setErrorMessage(
            isArabicLang
              ? "تعذر جلب بيانات المحطات"
              : "Could not load milestone data",
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingMilestone(false);
        }
      }
    };

    void loadMilestoneData();
    return () => {
      cancelled = true;
    };
  }, [goalId, isArabicLang]);

  const handleSaveSuggestion = async (input: {
    title: string;
    description?: string;
  }) => {
    if (!goalId) return;
    const title = input.title.trim();
    if (!title || title.length > 120) {
      setErrorMessage(
        isArabicLang
          ? "عنوان الاقتراح يجب ألا يتجاوز 120 حرفاً"
          : "Suggestion title must be 120 characters or less",
      );
      return;
    }

    setSavingSuggestionId(title);
    setErrorMessage(null);

    try {
      const response = await postJSON<Record<string, any>>("/api/goal/milestone", {
        action: "save_user_suggestion",
        goalId,
        title,
        description: input.description?.trim() || undefined,
        language: isArabicLang ? "ar" : "en",
      });

      if (!response?.suggestion) {
        throw new Error(
          response?.message ||
            response?.error ||
            (isArabicLang ? "تعذر حفظ الاقتراح" : "Could not save suggestion"),
        );
      }

      const saved = response.suggestion as UserSuggestion;
      setUserSuggestions((prev) => {
        const exists = prev.some((s) => s.id === saved.id);
        return exists ? prev.map((s) => (s.id === saved.id ? saved : s)) : [saved, ...prev];
      });
    } catch (e) {
      console.error(e);
      setErrorMessage(
        e instanceof Error
          ? e.message
          : isArabicLang
            ? "تعذر حفظ الاقتراح"
            : "Could not save suggestion",
      );
    } finally {
      setSavingSuggestionId(null);
    }
  };

  const handleDeleteSaved = async (suggestionId: string) => {
    if (!goalId) return;
    setDeletingSuggestionId(suggestionId);
    setErrorMessage(null);
    try {
      const response = await postJSON<Record<string, any>>("/api/goal/milestone", {
        action: "delete_user_suggestion",
        goalId,
        suggestionId,
        language: isArabicLang ? "ar" : "en",
      });

      if (!response?.ok && response?.error !== "suggestion_claimed") {
        throw new Error(
          response?.message ||
            response?.error ||
            (isArabicLang ? "تعذر حذف الاقتراح" : "Could not delete suggestion"),
        );
      }

      setUserSuggestions((prev) => prev.filter((s) => s.id !== suggestionId));
    } catch (e) {
      console.error(e);
      setErrorMessage(
        e instanceof Error
          ? e.message
          : isArabicLang
            ? "تعذر حذف الاقتراح"
            : "Could not delete suggestion",
      );
    } finally {
      setDeletingSuggestionId(null);
    }
  };

  const handleClaimSaved = (suggestion: UserSuggestion) => {
    setConfirmingSuggestion({
      id: suggestion.id,
      name: suggestion.title,
      description: suggestion.description || suggestion.title,
      shortDescription: suggestion.description || suggestion.title,
      tier: suggestion.tier,
      points: suggestion.points,
      accentColor: suggestion.accentColor,
      source: "user",
      sourceId: suggestion.id,
    });
  };

  const handleClaimSuggestion = async (
    suggestion: ClaimableSuggestion,
    userNote?: string,
  ) => {
    if (!goalId || claimingId) return;
    const suggestionKey = suggestion.sourceId ?? suggestion.id;
    setClaimingId(suggestionKey);
    setErrorMessage(null);

    try {
      const response = await postJSON<Record<string, any>>("/api/goal/milestone", {
        action: "save_user_suggestion",
        goalId,
        title: suggestion.name,
        description: suggestion.description,
        tier: suggestion.tier,
        points: suggestion.points,
        accentColor: suggestion.accentColor,
        language: isArabicLang ? "ar" : "en",
        userNote: userNote?.trim() || undefined,
      });

      if (!response?.suggestion) {
        throw new Error(
          response?.message ||
            response?.error ||
            (isArabicLang ? "تعذر حفظ الإنجاز" : "Could not save milestone"),
        );
      }

      setUserSuggestions((prev) => {
        const saved = response.suggestion as UserSuggestion;
        const exists = prev.some((s) => s.id === saved.id);
        const next = exists
          ? prev.map((s) => (s.id === saved.id ? saved : s))
          : [saved, ...prev];
        return next;
      });

      setConfirmingSuggestion(null);
      setClaimNote("");
    } catch (e) {
      console.error(e);
      setErrorMessage(
        e instanceof Error
          ? e.message
          : isArabicLang
            ? "تعذر حفظ الإنجاز"
            : "Could not save milestone",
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
      const response = await postJSON<Record<string, any>>("/api/goal/milestone", {
        action: "delete_milestone",
        logId,
        goalId,
        language: isArabicLang ? "ar" : "en",
      });

      if (!response?.ok) {
        throw new Error(
          response?.message ||
            response?.error ||
            (isArabicLang ? "تعذر حذف الإنجاز" : "Could not delete milestone"),
        );
      }

      setConfirmDeleteId(null);
    } catch (e) {
      console.error(e);
      setErrorMessage(
        e instanceof Error
          ? e.message
          : isArabicLang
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
    if (!goalId) return;
    setBusyId(logId);
    setErrorMessage(null);
    try {
      const response = await postJSON<Record<string, any>>("/api/goal/milestone", {
        action: "update_milestone",
        logId,
        goalId,
        ...payload,
        language: isArabicLang ? "ar" : "en",
      });

      if (!response?.ok) {
        throw new Error(
          response?.message ||
            response?.error ||
            (isArabicLang ? "تعذر تحديث الإنجاز" : "Could not update milestone"),
        );
      }

      setEditMode(null);
    } catch (e) {
      console.error(e);
      setErrorMessage(
        e instanceof Error
          ? e.message
          : isArabicLang
            ? "تعذر تحديث الإنجاز"
            : "Could not update milestone",
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-xl border border-border/60 bg-card/80 p-2 sm:p-2.5 shadow-xs">
      {/* Top Row: Segmented Switcher */}
      <div
        className={cn(
          "flex items-center justify-between gap-2 transition-all",
          !collapsed ? "pb-2 border-b border-border/50" : "",
        )}
      >
        <div
          role="tablist"
          aria-label={
            isArabicLang
              ? "التبديل بين المقترحات والسجل"
              : "Switch between Suggestions and Log"
          }
          className="grid flex-1 sm:flex-initial grid-cols-2 sm:inline-flex items-center gap-1 rounded-xl border border-border/60 bg-muted/50 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "suggestions"}
            onClick={() => {
              setActiveTab("suggestions");
              if (collapsed) setCollapsed(false);
            }}
            className={cn(
              "flex h-7 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer touch-manipulation select-none",
              activeTab === "suggestions"
                ? "bg-card text-foreground shadow-xs border border-border/60"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {isArabicLang ? "المقترحات" : "Suggestions"}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "history"}
            onClick={() => {
              setActiveTab("history");
              if (collapsed) setCollapsed(false);
            }}
            className={cn(
              "flex h-7 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer touch-manipulation select-none",
              activeTab === "history"
                ? "bg-card text-foreground shadow-xs border border-border/60"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Trophy className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {isArabicLang ? "السجل" : "Log"}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="inline-flex h-7 w-7 shrink-0 touch-manipulation select-none items-center justify-center rounded-lg border border-border/60 bg-muted/60 text-muted-foreground transition-all hover:bg-muted/90 hover:text-foreground active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background cursor-pointer"
          aria-expanded={!collapsed}
          aria-label={
            collapsed
              ? isArabicLang
                ? "إظهار قسم المقترحات والسجل"
                : "Expand Suggestions & Log"
              : isArabicLang
                ? "طي قسم المقترحات والسجل"
                : "Collapse Suggestions & Log"
          }
        >
          {collapsed ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {errorMessage && (
        <div className="mt-2 flex items-start justify-between gap-2 rounded-xl border border-destructive/25 bg-destructive/12 px-3 py-2 text-xs font-semibold text-destructive">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="rounded-md p-0.5 hover:bg-destructive/12 cursor-pointer"
            aria-label={isArabicLang ? "إخفاء الخطأ" : "Dismiss error"}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {!collapsed && (
        <div className="mt-2">
          {/* TAB 1: SUGGESTIONS */}
          {activeTab === "suggestions" && (
            <div className="space-y-2">
              {/* Unlock Status Card (compact) */}
              {unlockStatus.isLocked && (
                <div className="rounded-xl border border-border/60 bg-card p-3 sm:p-4 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/40 text-primary">
                      <Lock className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                        {isArabicLang
                          ? "مقترحات الإنجازات مقفلة حاليًا"
                          : "Achievement suggestions locked"}
                      </h3>
                      <p className="text-[11px] text-muted-foreground leading-snug">
                        {isArabicLang
                          ? `تُفتح بعد ${unlockStatus.requiredDays} أيام نقاط و${unlockStatus.requiredDays} أسئلة تركيز.`
                          : `Unlocks after ${unlockStatus.requiredDays} logged days and ${unlockStatus.requiredDays} focus answers.`}
                      </p>
                    </div>
                  </div>

                  {/* 2-Column 5+5 Progress Grid (compact, no effects) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1.5 rounded-lg border border-border/60 bg-muted/25 px-3 py-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-foreground">
                          {isArabicLang ? "أيام التسجيل بنقاط" : "Logged days with points"}
                        </span>
                        <span className="font-bold text-primary tabular-nums">
                          {unlockStatus.loggedDaysCount}/{unlockStatus.requiredDays}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: unlockStatus.requiredDays }).map((_, idx) => (
                          <div
                            key={idx}
                            className={cn(
                              "h-1.5 flex-1 rounded-full",
                              idx < unlockStatus.loggedDaysCount
                                ? "bg-primary"
                                : "bg-muted-foreground/20",
                            )}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 rounded-lg border border-border/60 bg-muted/25 px-3 py-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-foreground">
                          {isArabicLang ? "أسئلة التركيز المجابة" : "Answered focus questions"}
                        </span>
                        <span className="font-bold text-primary tabular-nums">
                          {unlockStatus.answeredDaysCount}/{unlockStatus.requiredDays}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: unlockStatus.requiredDays }).map((_, idx) => (
                          <div
                            key={idx}
                            className={cn(
                              "h-1.5 flex-1 rounded-full",
                              idx < unlockStatus.answeredDaysCount
                                ? "bg-primary"
                                : "bg-muted-foreground/20",
                            )}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 3-Point Guide (collapsible dropdown) */}
                  <details className="group rounded-lg border border-border/60 bg-muted/20">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-[11px] font-bold text-foreground select-none [&::-webkit-details-marker]:hidden">
                      <span>
                        {isArabicLang ? "كيف تعمل الإنجازات والمقترحات؟" : "How achievements & suggestions work"}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-open:rotate-180" />
                    </summary>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-border/50 p-2.5">
                      <div className="rounded-md border border-border/50 bg-card/60 p-2 space-y-0.5">
                        <p className="text-[11px] font-bold text-foreground leading-snug">
                          {isArabicLang ? "1. معايرة 5 + 5" : "1. 5 + 5 Calibration"}
                        </p>
                        <p className="text-[10.5px] text-muted-foreground leading-snug">
                          {isArabicLang
                            ? "يعتمد على 5 أيام والأسئلة وإنجازاتك خلالها وأسباب الرفض."
                            : "Uses 5-day logs, focus answers, earned milestones, and rejection reasons."}
                        </p>
                      </div>
                      <div className="rounded-md border border-border/50 bg-card/60 p-2 space-y-0.5">
                        <p className="text-[11px] font-bold text-foreground leading-snug">
                          {isArabicLang ? "2. الحفظ ≠ الإنجاز" : "2. Save ≠ Completed"}
                        </p>
                        <p className="text-[10.5px] text-muted-foreground leading-snug">
                          {isArabicLang
                            ? "قبول المقترح يحفظه كهدف مستهدف فقط بدون نقاط فورية."
                            : "Accepting saves a pending target only without instant points."}
                        </p>
                      </div>
                      <div className="rounded-md border border-border/50 bg-card/60 p-2 space-y-0.5">
                        <p className="text-[11px] font-bold text-foreground leading-snug">
                          {isArabicLang ? "3. التحقق بالتسجيل" : "3. Verified on log"}
                        </p>
                        <p className="text-[10.5px] text-muted-foreground leading-snug">
                          {isArabicLang
                            ? "التسجيل اليومي يتحقق من المحفوظ أو يكتشف الجديد، والسجل ظاهر دائمًا."
                            : "Daily logging verifies targets or detects new milestones; History stays visible."}
                        </p>
                      </div>
                    </div>
                  </details>
                </div>
              )}

              {/* User Saved Suggestions */}
              {!unlockStatus.isLocked && userSuggestions.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Bookmark className="h-3.5 w-3.5 text-primary" />
                    <h4 className="text-xs font-bold text-foreground">
                      {t.savedSuggestions}
                    </h4>
                  </div>
                  <div className="grid gap-2.5 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                    {userSuggestions.map((s) => {
                      const isDeleting = deletingSuggestionId === s.id;
                      const isClaiming = claimingId === s.id;

                      return (
                        <div
                          key={s.id}
                          className="rounded-xl border border-border/70 bg-card p-2.5 sm:p-3 flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center rounded-full bg-muted/80 border border-border/50 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                                {getTierLabel(s.tier, isArabicLang)}
                              </span>
                              <span className="inline-flex items-center rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                                +{numberFormatter.format(s.points)} {isArabicLang ? "نقطة" : "pts"}
                              </span>
                            </div>

                            <h4 className="mt-1.5 text-[13px] font-bold text-foreground leading-snug line-clamp-2">
                              {s.title}
                            </h4>

                            {s.description && (
                              <p className="mt-1 text-xs leading-relaxed text-muted-foreground font-normal line-clamp-2">
                                {s.description}
                              </p>
                            )}
                          </div>

                          <div className="mt-2 pt-2 border-t border-border/50 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleClaimSaved(s)}
                              disabled={isClaiming}
                              className="flex flex-1 h-7.5 items-center justify-center gap-1.5 rounded-lg bg-primary px-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                            >
                              {isClaiming ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {isArabicLang
                                  ? `أنجزت (+${s.points})`
                                  : `Claim (+${s.points})`}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSaved(s.id)}
                              disabled={isDeleting}
                              className="inline-flex h-7.5 items-center justify-center gap-1 rounded-lg border border-border/70 bg-muted/40 hover:bg-muted px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                            >
                              {isDeleting ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                              <span>{t.deleteSuggestion}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2.5 text-[11px] text-muted-foreground leading-relaxed">
                    {isArabicLang
                      ? "النقاط والإنجاز يتم احتسابهما تلقائياً عند تسجيل التقدم اليومي."
                      : "Points and completion are awarded automatically during daily progress logging."}
                  </div>
                </div>
              )}

              {/* Empty State */}
              {!unlockStatus.isLocked && userSuggestions.length === 0 && (
                <div className="rounded-xl border border-dashed border-border/70 bg-muted/15 px-4 py-5 text-center space-y-2">
                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-foreground">
                    {isArabicLang
                      ? "لا توجد أهداف إنجاز محفوظة بعد"
                      : "No saved achievement targets yet"}
                  </h4>
                  <p className="text-[11px] text-muted-foreground max-w-md mx-auto leading-relaxed">
                    {isArabicLang
                      ? "احفظ أي مقترح ذكي أعجبك ليبقى كهدف مستهدف، وعند تسجيل تقدمك اليومي سيتحقق النظام من إنجازه أو يكتشف إنجازات جديدة ويمنحك نقاطها تلقائيًا."
                      : "Save any smart suggestion as a target; when you log daily progress, the system verifies completion or detects new achievements automatically."}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: HISTORY */}
          {activeTab === "history" && (
            <div>
              {milestoneEvents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border/80 bg-muted/15 px-3 py-5 text-center">
                  <div className="mx-auto mb-2 flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Trophy className="h-4 w-4" />
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-foreground">
                    {isArabicLang
                      ? "لا توجد إنجازات موثقة بعد"
                      : "No completed milestones yet"}
                  </h4>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground max-w-sm mx-auto">
                    {isArabicLang
                      ? "عندما تكمل أحد الأهداف، سيتم توثيقها هنا مع نقاطها."
                      : "When you complete a target, it will be recorded here with its points."}
                  </p>
                </div>
              ) : (
                <div className="grid gap-3.5 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                  {milestoneEvents.map((event, index) => {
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

                    const milestoneActionsMenu = event.logId ? (
                      <DropdownMenu dir={isArabicLang ? "rtl" : "ltr"}>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                            aria-label={
                              isArabicLang ? "خيارات الإنجاز" : "Milestone options"
                            }
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align={isArabicLang ? "start" : "end"}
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
                            <span>
                              {isArabicLang ? "تعديل الاسم" : "Edit name"}
                            </span>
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
                            <span>
                              {isArabicLang ? "تعديل الوصف" : "Edit text"}
                            </span>
                          </DropdownMenuItem>
                          <div className="px-2 py-1.5 sm:hidden">
                            <div className="mb-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                              <Palette className="h-3.5 w-3.5" />
                              <span>
                                {isArabicLang
                                  ? "تغيير اللون"
                                  : "Change color"}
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
                                        handlePatch(logId, {
                                          accentColor: color,
                                        })
                                      }
                                      className="flex h-7 w-7 items-center justify-center rounded-full border border-border/70 bg-muted/40 active:scale-95"
                                      title={
                                        isArabicLang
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
                                  {isArabicLang
                                    ? "تغيير اللون"
                                    : "Change color"}
                                </span>
                              </DropdownMenuSubTrigger>
                              <DropdownMenuSubContent className="w-44 text-start">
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
                                          {isArabicLang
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
                            <span>{isArabicLang ? "حذف" : "Delete"}</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null;

                    return (
                      <div
                        key={logId}
                        className={cn(
                          "group relative flex flex-col justify-between overflow-hidden rounded-xl border border-border/80 bg-background/80 hover:bg-background p-3 shadow-xs transition-all duration-200 hover:shadow-sm",
                          accent.border,
                          isConfirmDelete && "min-h-[140px]",
                        )}
                      >
                        {isConfirmDelete && (
                          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 rounded-xl bg-background/95 backdrop-blur-xs p-3 text-center animate-in fade-in duration-200">
                            <AlertTriangle className="h-5 w-5 text-destructive" />
                            <p className="max-w-60 text-xs font-bold leading-relaxed text-foreground">
                              {isArabicLang
                                ? "حذف هذا الإنجاز؟ سيتم خصم نقاطه من الهدف."
                                : "Delete this achievement? Its points will be deducted."}
                            </p>
                            <div className="flex w-full max-w-60 gap-2">
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                disabled={isBusy}
                                className="flex-1 h-8 flex items-center justify-center rounded-lg border border-border bg-muted text-xs font-semibold text-muted-foreground transition hover:opacity-90 active:scale-[0.98] touch-manipulation cursor-pointer"
                              >
                                {isArabicLang ? "إلغاء" : "Cancel"}
                              </button>
                              <button
                                onClick={() =>
                                  event.logId && handleDelete(event.logId)
                                }
                                disabled={isBusy}
                                className="flex flex-1 h-8 items-center justify-center rounded-lg bg-destructive text-xs font-bold text-destructive-foreground transition hover:opacity-90 active:scale-[0.98] touch-manipulation cursor-pointer"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : isArabicLang ? (
                                  "حذف"
                                ) : (
                                  "Delete"
                                )}
                              </button>
                            </div>
                          </div>
                        )}

                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-muted-foreground font-medium truncate">
                              {formatNumericDate(
                                event.createdAt,
                                isArabicLang ? "ar" : "en",
                              )}{" "}
                              ·{" "}
                              {formatTime(
                                event.createdAt,
                                isArabicLang ? "ar" : "en",
                              )}
                            </span>

                            <div className="flex items-center gap-1 shrink-0">
                              <span className="inline-flex items-center rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                +{numberFormatter.format(event.points)}{" "}
                                {isArabicLang ? "نقطة" : "pts"}
                              </span>
                              {milestoneActionsMenu}
                            </div>
                          </div>

                          <div className="mt-2">
                            <h4 className="text-sm font-bold text-foreground leading-snug line-clamp-2">
                              {event.milestone!.name}
                            </h4>
                            {displayDesc && (
                              <div className="mt-2 pt-2 border-t border-border/40">
                                {isEditingThisCard ? (
                                  <InlineEditor
                                    mode={editMode!}
                                    isArabic={isArabicLang}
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
                                  <p className="text-xs leading-relaxed text-muted-foreground font-normal whitespace-pre-line line-clamp-2">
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

      {/* Confirmation Dialog for Claiming */}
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
          dir={isArabicLang ? "rtl" : "ltr"}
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
                      {isArabicLang
                        ? "حفظ كهدف إنجاز"
                        : "Save as Target"}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                      {isArabicLang
                        ? "سيتم حفظ هذا الهدف. النقاط والإنجاز يتم احتسابهما تلقائياً."
                        : "Target will be saved. Completion and points are automatic."}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="rounded-xl border border-border/70 bg-muted/30 p-3.5 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-[10.5px] font-bold text-primary">
                    {getTierLabel(confirmingSuggestion.tier, isArabicLang)}
                  </span>
                  <span className="text-xs font-bold text-foreground line-clamp-2">
                    {confirmingSuggestion.name}
                  </span>
                </div>
                {(confirmingSuggestion.description ||
                  confirmingSuggestion.shortDescription) && (
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                    {confirmingSuggestion.description ||
                      confirmingSuggestion.shortDescription}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  {isArabicLang ? "ملاحظة (اختياري):" : "Add note (optional):"}
                </label>
                <textarea
                  value={claimNote}
                  onChange={(e) => setClaimNote(e.target.value)}
                  placeholder={
                    isArabicLang
                      ? "أضف أي تفاصيل إضافية..."
                      : "Add any details..."
                  }
                  rows={2}
                  className="w-full rounded-xl border border-border bg-background p-2.5 text-base sm:text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:pb-0">
                <button
                  type="button"
                  onClick={() =>
                    handleClaimSuggestion(confirmingSuggestion, claimNote)
                  }
                  disabled={
                    claimingId === (confirmingSuggestion.sourceId ?? confirmingSuggestion.id)
                  }
                  className="flex flex-1 h-10 sm:h-9.5 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50 touch-manipulation cursor-pointer"
                >
                  {claimingId ===
                  (confirmingSuggestion.sourceId ?? confirmingSuggestion.id) ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>
                    {isArabicLang ? "حفظ كهدف إنجاز" : "Save target"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingSuggestion(null);
                    setClaimNote("");
                  }}
                  disabled={
                    claimingId === (confirmingSuggestion.sourceId ?? confirmingSuggestion.id)
                  }
                  className="h-10 sm:h-9.5 rounded-xl border border-border bg-muted/60 px-4 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-all touch-manipulation cursor-pointer disabled:opacity-50"
                >
                  {isArabicLang ? "إلغاء" : "Cancel"}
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
