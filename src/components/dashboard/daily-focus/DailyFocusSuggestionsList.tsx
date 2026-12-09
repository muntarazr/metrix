"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  Clock,
  Flame,
  ListTodo,
  Loader2,
  Plus,
  RotateCcw,
  Target,
  Wrench,
  X,
} from "lucide-react";
import { translations, type Language } from "@/lib/translations";
import {
  DAILY_FOCUS_REQUIRED_DAYS,
  type DailyFocusSession,
  type DailyFocusSuggestion,
} from "@/lib/daily-focus";
import { cn } from "@/lib/utils";
import { AiChipIcon } from "@/components/ui/AiChipIcon";

interface DailyFocusSuggestionsListProps {
  language?: Language;
  isArabic: boolean;
  dailyFocus: DailyFocusSession | null;
  tasks?: Array<{
    id: string;
    task_description: string;
    completion_criteria?: string | null;
    time_required_minutes?: number | null;
    frequency?: string | null;
    impact_weight?: number | null;
    schedule_days?: number[] | null;
  }>;
  addingSuggestionId: string | null;
  onAddSuggestion: (suggestionId: string) => void;
  onRejectSuggestion?: (suggestionId: string, reason: string) => void;
  onUndoRejectSuggestion?: (suggestionId: string) => void;
  onNavigateToSection?: (section: "tasks" | "suggestions" | "questions") => void;
  isSuggestionsLocked?: boolean;
  daysUntilSuggestionsUnlock?: number;
  daysPassedSinceGoalCreation?: number;
  loggedDaysWithPointsCount?: number;
  answeredFocusQuestionsCount?: number;
  requiredDays?: number;
}

export function DailyFocusSuggestionsList({
  language = "ar",
  isArabic,
  dailyFocus,
  tasks = [],
  addingSuggestionId,
  onAddSuggestion,
  onRejectSuggestion,
  onUndoRejectSuggestion,
  onNavigateToSection,
  isSuggestionsLocked = false,
  daysPassedSinceGoalCreation = 0,
  loggedDaysWithPointsCount,
  answeredFocusQuestionsCount,
  requiredDays,
}: DailyFocusSuggestionsListProps) {
  const t = translations[language];
  const [expandedSuggestion, setExpandedSuggestion] = useState<string | null>(null);
  const [showRejected, setShowRejected] = useState(false);
  const [rejectingSuggestionId, setRejectingSuggestionId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const allSuggestions = dailyFocus?.suggestions ?? [];
  const suggestionsUnlocked = Boolean(dailyFocus?.suggestions_unlocked);

  const appliedIds = dailyFocus?.appliedSuggestionIds || dailyFocus?.addedSuggestionIds || [];
  const rejectedIds = dailyFocus?.rejectedSuggestionIds || [];

  const activeSuggestions = allSuggestions.filter(
    (s) => !rejectedIds.includes(s.id) && s.status !== "rejected",
  );
  const rejectedSuggestions = allSuggestions.filter(
    (s) => rejectedIds.includes(s.id) || s.status === "rejected",
  );

  if (isSuggestionsLocked) {
    const requiredCount =
      requiredDays ?? dailyFocus?.required_answer_days ?? DAILY_FOCUS_REQUIRED_DAYS;
    const loggedDays = Math.min(
      requiredCount,
      Math.max(
        0,
        loggedDaysWithPointsCount ??
          dailyFocus?.logged_days_count ??
          daysPassedSinceGoalCreation ??
          0,
      ),
    );
    const answeredQuestions = Math.min(
      requiredCount,
      Math.max(
        0,
        answeredFocusQuestionsCount ?? dailyFocus?.answered_days_count ?? 0,
      ),
    );
    const loggedPercent = Math.min(100, Math.round((loggedDays / requiredCount) * 100));
    const answeredPercent = Math.min(100, Math.round((answeredQuestions / requiredCount) * 100));

    return (
      <div
        className="flex min-h-0 flex-1 flex-col items-center justify-center p-2 sm:p-4 my-auto"
        dir={isArabic ? "rtl" : "ltr"}
      >
        <div className="flex w-full max-w-md sm:max-w-xl lg:max-w-3xl flex-col items-center rounded-2xl border border-border/60 bg-card p-4 sm:p-5 lg:p-6 text-center shadow-sm gap-3.5 sm:gap-4">
          {/* Header Section: Clean Large Icon + Title & Description (compact) */}
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="flex h-12 w-12 sm:h-13 sm:w-13 shrink-0 items-center justify-center rounded-2xl border border-border/70 bg-muted/40 text-primary">
              <AiChipIcon className="size-6 sm:size-7" />
            </div>

            <div className="max-w-md sm:max-w-xl">
              <h3 className="text-base sm:text-lg lg:text-xl font-bold text-foreground tracking-tight leading-snug">
                {t.suggestionsLockedDaysTitle || (isArabic ? "معايرة التوصيات الذكية" : "Calibrating Recommendations")}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-snug">
                {isArabic
                  ? `تُفتح التوصيات الذكية بعد إكمال ${requiredCount} أيام تسجيل بنقاط وإجابة ${requiredCount} أسئلة تركيز يومية.`
                  : `Smart recommendations unlock after ${requiredCount} logged days with points and ${requiredCount} answered daily focus questions.`}
              </p>
            </div>
          </div>

          {/* Dual 5+5 Progress Grid (compact, side-by-side on wider screens, no effects/animations) */}
          <div className="grid w-full grid-cols-1 md:grid-cols-2 gap-2.5">
            {/* Condition 1: Logged days with points */}
            <div className="flex flex-col gap-1.5 rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5 text-start">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">
                  {isArabic ? "أيام التسجيل بنقاط" : "Logged days with points"}
                </span>
                <span className="font-bold text-primary tabular-nums text-xs shrink-0">
                  {loggedDays}/{requiredCount} · {loggedPercent}%
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: requiredCount }).map((_, idx) => {
                  const isCompleted = idx < loggedDays;
                  return (
                    <div
                      key={idx}
                      className={cn(
                        "h-1.5 flex-1 rounded-full",
                        isCompleted
                          ? "bg-primary"
                          : "bg-muted-foreground/20",
                      )}
                    />
                  );
                })}
              </div>
            </div>

            {/* Condition 2: Answered daily focus questions */}
            <div className="flex flex-col gap-1.5 rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5 text-start">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">
                  {isArabic ? "أسئلة التركيز المجابة" : "Answered focus questions"}
                </span>
                <span className="font-bold text-primary tabular-nums text-xs shrink-0">
                  {answeredQuestions}/{requiredCount} · {answeredPercent}%
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: requiredCount }).map((_, idx) => {
                  const isCompleted = idx < answeredQuestions;
                  return (
                    <div
                      key={idx}
                      className={cn(
                        "h-1.5 flex-1 rounded-full",
                        isCompleted
                          ? "bg-primary"
                          : "bg-muted-foreground/20",
                      )}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* How it works & what to focus on guide (collapsible dropdown) */}
          <details className="group w-full rounded-xl border border-border/60 bg-muted/20 text-start">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-bold text-foreground select-none [&::-webkit-details-marker]:hidden">
              <span>
                {isArabic ? "كيف تعمل التوصيات وعلى ماذا تركز؟" : "How it works & what to focus on"}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground group-open:rotate-180" />
            </summary>

            <div className="grid w-full grid-cols-1 sm:grid-cols-3 gap-2 border-t border-border/50 p-3">
              <div className="flex flex-col gap-1 rounded-lg border border-border/50 bg-card/60 p-2.5">
                <p className="text-[11px] font-bold text-foreground leading-snug">
                  {isArabic ? "1. سجّل تقدمك (5 أيام)" : "1. Log progress (5 days)"}
                </p>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  {isArabic
                    ? "اكتب تفاصيلك بوضوح لتحليل سرعتك والعوائق الحقيقية."
                    : "Write clear details so AI analyzes your pace and blockers."}
                </p>
              </div>

              <div className="flex flex-col gap-1 rounded-lg border border-border/50 bg-card/60 p-2.5">
                <p className="text-[11px] font-bold text-foreground leading-snug">
                  {isArabic ? "2. أجب أسئلة التركيز (5)" : "2. Answer focus (5)"}
                </p>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  {isArabic
                    ? "إجاباتك اليومية تحدد أولوياتك ومواضع احتياجك."
                    : "Daily answers define your priorities and where you need help."}
                </p>
              </div>

              <div className="flex flex-col gap-1 rounded-lg border border-border/50 bg-card/60 p-2.5">
                <p className="text-[11px] font-bold text-foreground leading-snug">
                  {isArabic ? "3. مهام جديدة + تعديلات" : "3. New tasks + edits"}
                </p>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  {isArabic
                    ? "تسرّع الهدف وتعدّل المهام، وسبب رفضك يحسّن الدقة."
                    : "Accelerates your goal and refines tasks from your rejection reasons."}
                </p>
              </div>
            </div>
          </details>

          {/* Action Button */}
          {onNavigateToSection && (
            <div className="w-full flex justify-center">
              <button
                type="button"
                onClick={() => onNavigateToSection("tasks")}
                className="inline-flex h-9 sm:h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground px-5 text-xs sm:text-sm font-semibold hover:bg-primary/90 cursor-pointer"
              >
                <ListTodo className="size-4 shrink-0" />
                <span>{isArabic ? "الانتقال لمهام اليوم" : "Go to Today's Tasks"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const handleStartReject = (suggestionId: string) => {
    setRejectingSuggestionId(suggestionId);
    setRejectionReason("");
  };

  const handleCancelReject = () => {
    setRejectingSuggestionId(null);
    setRejectionReason("");
  };

  const handleConfirmReject = (suggestionId: string) => {
    const trimmed = rejectionReason.trim();
    if (!trimmed || !onRejectSuggestion) return;
    onRejectSuggestion(suggestionId, trimmed);
    setRejectingSuggestionId(null);
    setRejectionReason("");
  };

  const renderSuggestionCard = (suggestion: DailyFocusSuggestion, isRejectedList: boolean = false) => {
    const isExpanded = expandedSuggestion === suggestion.id;
    const isRejecting = rejectingSuggestionId === suggestion.id;
    const isApplied = appliedIds.includes(suggestion.id) || suggestion.status === "applied";
    const isModification =
      suggestion.change_type === "modify_task" || suggestion.support_type === "task_adjustment";

    const matchedTask = suggestion.target_task_id
      ? tasks.find((t) => t.id === suggestion.target_task_id)
      : undefined;

    const displayTaskName =
      suggestion.target_task_title ||
      matchedTask?.task_description ||
      suggestion.title;

    const currentMinutes = matchedTask?.time_required_minutes ?? null;
    const proposedMinutes =
      suggestion.changes?.time_required_minutes ??
      suggestion.adjusted_time_required ??
      (suggestion.time_required_minutes || null);

    const hasTimeChange =
      isModification &&
      proposedMinutes !== null &&
      proposedMinutes !== undefined &&
      (currentMinutes === null || currentMinutes !== proposedMinutes);

    const currentCriteria = matchedTask?.completion_criteria?.trim() || "";
    const proposedCriteria =
      suggestion.changes?.completion_criteria?.trim() ||
      suggestion.completion_criteria?.trim() ||
      "";

    const hasCriteriaChange =
      isModification &&
      proposedCriteria.length > 0 &&
      currentCriteria !== proposedCriteria;

    const trimmedRejectionReason = rejectionReason.trim();

    return (
      <div
        key={suggestion.id}
        className={cn(
          "group rounded-xl border transition-all duration-200 shadow-sm overflow-hidden",
          isApplied
            ? "border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/10"
            : isRejectedList
              ? "border-border/50 bg-muted/20 opacity-75"
              : "border-border/50 bg-card hover:border-primary/40 hover:shadow-md",
        )}
      >
        {/* Card Header & Main Info */}
        <div className="p-3 sm:p-3.5">
          <div className="flex flex-wrap sm:flex-nowrap items-start gap-2.5 sm:gap-3">
            {/* Category Icon */}
            <div
              className={cn(
                "flex h-8 w-8 sm:h-8.5 sm:w-8.5 shrink-0 items-center justify-center rounded-xl border text-base shadow-2xs",
                isModification
                  ? "bg-sky-500/10 text-sky-600 border-sky-500/25 dark:text-sky-400"
                  : "bg-primary/10 text-primary border-primary/25",
              )}
            >
              {isModification ? <Wrench className="size-4 sm:size-4.5" /> : <Target className="size-4 sm:size-4.5" />}
            </div>

            {/* Core Details */}
            <div className="min-w-[calc(100%-3rem)] sm:min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                {/* Badge Type */}
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold shrink-0 shadow-2xs",
                    isModification
                      ? "border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300"
                      : "border-primary/30 bg-primary/12 text-primary",
                  )}
                >
                  {isModification ? (
                    <>
                      <span>{t.taskAdjustmentBadge || (isArabic ? "تعديل لمهمة حالية" : "Task Adjustment")}</span>
                    </>
                  ) : (
                    <>
                      <span>{t.newTaskBadge || (isArabic ? "مهمة جديدة مقترحة" : "New Proposed Task")}</span>
                    </>
                  )}
                </span>

                {isApplied && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    <Check className="size-3" />
                    <span>{t.taskAdjustmentApplied || (isArabic ? "تم تطبيق التعديل" : "Adjustment Applied")}</span>
                  </span>
                )}
              </div>

              {/* Task Name or Headline */}
              <h4 className="text-[13.5px] sm:text-sm font-bold text-foreground leading-snug">
                {isModification ? (
                  <span>
                    <span className="text-muted-foreground font-medium text-xs">
                      {isArabic ? "المهمة: " : "Task: "}
                    </span>
                    {displayTaskName}
                  </span>
                ) : (
                  suggestion.title
                )}
              </h4>

              {/* Action Summary if present */}
              {suggestion.action_summary && (
                <p className="mt-1 text-xs font-semibold text-primary/90 dark:text-primary leading-relaxed">
                  {suggestion.action_summary}
                </p>
              )}

              {/* Saved Rejection Reason on Rejected Card */}
              {isRejectedList && suggestion.rejection_reason && (
                <p className="mt-1.5 rounded-lg border border-destructive/20 bg-destructive/5 px-2.5 py-1.5 text-[11px] font-medium text-destructive">
                  <span className="font-bold">
                    {isArabic ? "سبب الرفض: " : "Rejection reason: "}
                  </span>
                  {suggestion.rejection_reason}
                </p>
              )}
            </div>

            {/* Action Buttons: Apply / Reject / Expand */}
            <div className="flex w-full sm:w-auto items-center justify-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t border-border/40 sm:border-0 sm:self-start">
              {!isRejectedList ? (
                <>
                  <button
                    type="button"
                    onClick={() => onAddSuggestion(suggestion.id)}
                    disabled={addingSuggestionId === suggestion.id || isApplied}
                    className={cn(
                      "inline-flex h-8 flex-1 sm:flex-initial justify-center items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all duration-150 cursor-pointer active:scale-95 shadow-xs touch-manipulation",
                      isApplied
                        ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400 cursor-default"
                        : "bg-primary text-primary-foreground border-transparent hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed",
                    )}
                  >
                    {addingSuggestionId === suggestion.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : isApplied ? (
                      <Check className="size-3.5" />
                    ) : isModification ? (
                      <Check className="size-3.5" />
                    ) : (
                      <Plus className="size-3.5" />
                    )}
                    <span>
                      {isApplied
                        ? isModification
                          ? t.taskAdjustmentApplied || (isArabic ? "تم التعديل" : "Applied")
                          : t.addedToFocus || (isArabic ? "تمت الإضافة" : "Added")
                        : isModification
                          ? t.applyTaskAdjustment || (isArabic ? "تطبيق التعديل" : "Apply Adjustment")
                          : t.addToFocus || (isArabic ? "إضافة للخطة" : "Add to Plan")}
                    </span>
                  </button>

                  {!isApplied && onRejectSuggestion && (
                    <button
                      type="button"
                      onClick={() =>
                        isRejecting
                          ? handleCancelReject()
                          : handleStartReject(suggestion.id)
                      }
                      className={cn(
                        "inline-flex h-8 w-8 items-center justify-center rounded-xl border bg-card transition-all duration-150 active:scale-95 shadow-xs cursor-pointer touch-manipulation",
                        isRejecting
                          ? "border-destructive/40 bg-destructive/10 text-destructive"
                          : "border-border/70 text-muted-foreground hover:text-destructive hover:border-destructive/30 hover:bg-destructive/10",
                      )}
                      title={t.rejectSuggestion || (isArabic ? "رفض الاقتراح" : "Reject Suggestion")}
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </>
              ) : (
                onUndoRejectSuggestion && (
                  <button
                    type="button"
                    onClick={() => onUndoRejectSuggestion(suggestion.id)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border/80 bg-card px-2.5 text-xs font-semibold text-foreground transition-all duration-150 hover:bg-muted active:scale-95 shadow-xs cursor-pointer touch-manipulation"
                  >
                    <RotateCcw className="size-3" />
                    <span>{t.restoreSuggestion || (isArabic ? "استعادة" : "Restore")}</span>
                  </button>
                )
              )}

              <button
                type="button"
                aria-expanded={isExpanded}
                aria-label={isArabic ? "التفاصيل" : "Details"}
                onClick={() => setExpandedSuggestion(isExpanded ? null : suggestion.id)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground transition-all duration-150 hover:text-foreground hover:bg-muted/70 active:scale-95 touch-manipulation"
              >
                <ChevronDown
                  className={cn(
                    "size-4 transition-transform duration-200",
                    isExpanded && "rotate-180",
                  )}
                />
              </button>
            </div>
          </div>

          {/* Mandatory Written Rejection Reason Inline Form */}
          {!isRejectedList && isRejecting && onRejectSuggestion && (
            <div className="mt-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 space-y-2">
              <label
                htmlFor={`reject-reason-${suggestion.id}`}
                className="block text-xs font-bold text-foreground"
              >
                {isArabic
                  ? "سبب رفض الاقتراح (إلزامي):"
                  : "Reason for rejecting this suggestion (required):"}
              </label>
              <textarea
                id={`reject-reason-${suggestion.id}`}
                rows={2}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder={
                  isArabic
                    ? "اكتب لماذا لا يناسبك هذا الاقتراح الآن..."
                    : "Write why this suggestion does not fit your plan right now..."
                }
                className="w-full rounded-xl border border-border/80 bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-destructive/30 resize-none"
              />
              {trimmedRejectionReason.length === 0 && (
                <p className="text-[11px] font-medium text-destructive">
                  {isArabic
                    ? "يرجى كتابة سبب واضح للرفض لتفعيل زر التأكيد وتحسين الاقتراحات القادمة."
                    : "Please enter a written rejection reason to enable confirmation and improve future suggestions."}
                </p>
              )}
              <div className="flex items-center justify-end gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleCancelReject}
                  className="inline-flex h-8 items-center justify-center rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  {isArabic ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="button"
                  disabled={trimmedRejectionReason.length === 0}
                  onClick={() => handleConfirmReject(suggestion.id)}
                  className="inline-flex h-8 items-center justify-center rounded-xl bg-destructive px-3.5 text-xs font-bold text-destructive-foreground transition-all hover:bg-destructive/90 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isArabic ? "تأكيد الرفض" : "Confirm Reject"}
                </button>
              </div>
            </div>
          )}

          {/* Quick Metrics comparison chips row */}
          {isModification && (hasTimeChange || hasCriteriaChange) && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2.5 border-t border-border/50">
              {hasTimeChange && (
                <div className="flex items-center justify-between rounded-xl bg-muted/40 border border-border/60 px-3 py-1.5 text-xs">
                  <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
                    <Clock className="size-3.5 text-sky-500" />
                    <span>{t.timeComparisonTitle || (isArabic ? "الوقت:" : "Time:")}</span>
                  </span>
                  <div className="flex items-center gap-1.5 font-bold">
                    <span className="text-muted-foreground line-through text-[11px]">
                      {currentMinutes ? `${currentMinutes} د` : (isArabic ? "غير محدد" : "None")}
                    </span>
                    <span className="text-sky-600 dark:text-sky-400">➔</span>
                    <span className="text-foreground">
                      {proposedMinutes} {isArabic ? "دقيقة" : "min"}
                    </span>
                  </div>
                </div>
              )}

              {suggestion.changes?.impact_weight && (
                <div className="flex items-center justify-between rounded-xl bg-muted/40 border border-border/60 px-3 py-1.5 text-xs">
                  <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
                    <Flame className="size-3.5 text-amber-500" />
                    <span>{t.impactComparisonTitle || (isArabic ? "الأهمية:" : "Weight:")}</span>
                  </span>
                  <div className="flex items-center gap-1.5 font-bold">
                    {matchedTask?.impact_weight && (
                      <>
                        <span className="text-muted-foreground line-through text-[11px]">
                          {matchedTask.impact_weight}
                        </span>
                        <span className="text-amber-500">➔</span>
                      </>
                    )}
                    <span className="text-foreground">{suggestion.changes.impact_weight}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Expanded Details Panel: Before vs After & Reason */}
        <div
          className="grid transition-[grid-template-rows] duration-200 ease-out-quart"
          style={{ gridTemplateRows: isExpanded ? "1fr" : "0fr" }}
        >
          <div className="overflow-hidden">
            <div className="border-t border-border/60 bg-muted/25 px-3.5 py-3 sm:px-4 space-y-3">
              {/* Detailed Reason Analysis */}
              {suggestion.reason && (
                <div className="space-y-1">
                  <p className="text-[10px] font-bold ltr:uppercase ltr:tracking-wider rtl:tracking-normal rtl:normal-case text-muted-foreground">
                    {isArabic ? "تحليل السبب والتشخيص:" : "Reason & Coaching:"}
                  </p>
                  <p className="text-xs leading-relaxed text-foreground/90 font-medium bg-card/60 border border-border/50 rounded-xl p-2.5">
                    {suggestion.reason}
                  </p>
                </div>
              )}

              {/* Completion criteria comparison if changed */}
              {proposedCriteria && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold ltr:uppercase ltr:tracking-wider rtl:tracking-normal rtl:normal-case text-primary">
                    {isModification
                      ? isArabic
                        ? "معيار الإنجاز المقترح:"
                        : "Proposed Completion Criteria:"
                      : isArabic
                        ? "معيار إنجاز المهمة:"
                        : "Completion Criteria:"}
                  </p>
                  <div className="rounded-xl border border-primary/25 bg-primary/10 p-2.5">
                    <p className="text-xs font-bold text-foreground leading-relaxed">
                      {proposedCriteria}
                    </p>
                    {isModification && currentCriteria && currentCriteria !== proposedCriteria && (
                      <p className="mt-1 pt-1.5 border-t border-primary/15 text-[11px] text-muted-foreground">
                        <span className="font-semibold">{isArabic ? "المعيار السابق: " : "Previous: "}</span>
                        {currentCriteria}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Cadence info badge */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1 font-bold border border-border/60 shadow-2xs">
                  {suggestion.frequency === "daily"
                    ? t.daily || (isArabic ? "يومي" : "Daily")
                    : t.weekly || (isArabic ? "أسبوعي" : "Weekly")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1 font-bold border border-border/60 shadow-2xs">
                  {isArabic
                    ? `الأهمية: ${suggestion.impact_weight}`
                    : `Impact: ${suggestion.impact_weight}`}
                </span>
                {proposedMinutes !== null && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1 font-bold border border-border/60 shadow-2xs">
                    {isArabic ? `${proposedMinutes} دقيقة` : `${proposedMinutes} min`}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col" dir={isArabic ? "rtl" : "ltr"}>
      {activeSuggestions.length === 0 && rejectedSuggestions.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-border/70 bg-card/40 p-6 sm:p-10 text-center my-2 sm:my-auto max-w-sm sm:max-w-md md:max-w-lg mx-auto w-full">
          <span className="text-3xl sm:text-4xl opacity-75">🎯</span>
          <p className="text-sm sm:text-base font-bold text-foreground">
            {suggestionsUnlocked ? t.suggestionEmpty : t.suggestionsLocked}
          </p>
          <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground max-w-sm sm:max-w-md">
            {suggestionsUnlocked
              ? t.suggestionEmptyDescription
              : t.suggestionsLockedDescription}
          </p>
          {!suggestionsUnlocked && onNavigateToSection && (
            <button
              type="button"
              onClick={() => onNavigateToSection("questions")}
              className="mt-2 inline-flex items-center gap-1.5 rounded-xl sm:rounded-2xl bg-primary px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-primary-foreground shadow-xs transition-all duration-150 hover:bg-primary/90 active:scale-95 cursor-pointer"
            >
              <span>
                {isArabic
                  ? "الإجابة على سؤال اليوم لفتح الاقتراحات"
                  : "Answer today's question to unlock suggestions"}
              </span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3 pb-4">
          {/* Active Suggestions List */}
          {activeSuggestions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/70 bg-card/30 p-5 text-center">
              <p className="text-xs font-semibold text-muted-foreground">
                {t.noActiveSuggestions || (isArabic ? "لا توجد اقتراحات نشطة حالياً." : "No active suggestions right now.")}
              </p>
            </div>
          ) : (
            activeSuggestions.map((s) => renderSuggestionCard(s, false))
          )}

          {/* Rejected Suggestions Collapsible Section */}
          {rejectedSuggestions.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowRejected((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform duration-200",
                    showRejected && "rotate-180",
                  )}
                />
                <span>
                  {showRejected
                    ? t.hideRejectedSuggestions || (isArabic ? "إخفاء الاقتراحات المرفوضة" : "Hide rejected suggestions")
                    : `${t.showRejectedSuggestions || (isArabic ? "عرض الاقتراحات المرفوضة" : "Show rejected suggestions")} (${rejectedSuggestions.length})`}
                </span>
              </button>

              {showRejected && (
                <div className="mt-2.5 space-y-2 border-t border-border/40 pt-2.5">
                  {rejectedSuggestions.map((s) => renderSuggestionCard(s, true))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
