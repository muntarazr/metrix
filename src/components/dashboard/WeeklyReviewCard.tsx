"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarRange, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { apiUrl, getAuthHeaders } from "@/lib/api";
import { getLocalWeekStartMonday } from "@/lib/task-periods";
import { cn } from "@/lib/utils";
import { PANEL_SURFACE } from "@/lib/surfaces";
import type { Language } from "@/lib/translations";

interface WeeklyReviewRow {
  week_start: string;
  summary: string;
  patterns: { label: string; detail: string }[];
  suggestion: string;
}

interface WeeklyReviewCardProps {
  goalId: string;
  language?: Language;
}

/**
 * The week read back to the user.
 *
 * Generation is explicit rather than automatic: a review costs a Gemini call,
 * and a week nobody looks at does not need one. Once generated it is cached in
 * `weekly_reviews` and read straight from there on later visits.
 */
export default function WeeklyReviewCard({
  goalId,
  language = "ar",
}: WeeklyReviewCardProps) {
  const isArabic = language === "ar";
  const supabase = createClient();
  const weekStart = getLocalWeekStartMonday();

  const [review, setReview] = useState<WeeklyReviewRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCached = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from("weekly_reviews")
      .select("week_start, summary, patterns, suggestion")
      .eq("goal_id", goalId)
      .eq("week_start", weekStart)
      .maybeSingle();

    // The table only exists after supabase/migrations/0006_adaptive.sql runs;
    // until then the card simply shows its empty state.
    if (!fetchError && data) setReview(data as WeeklyReviewRow);
    setLoading(false);
  }, [goalId, supabase, weekStart]);

  useEffect(() => {
    setLoading(true);
    setReview(null);
    fetchCached();
  }, [fetchCached]);

  const generate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const response = await fetch(apiUrl("/api/goal/weekly-review"), {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ goalId, weekStart, language }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(
          data?.error === "schema_outdated"
            ? isArabic
              ? "قاعدة البيانات بحاجة لتحديث الجداول — شغّل supabase/migrations/0006_adaptive.sql"
              : "Database is missing columns — run supabase/migrations/0006_adaptive.sql"
            : isArabic
              ? data?.message_ar || "تعذر توليد المراجعة"
              : data?.message_en || "Could not generate the review",
        );
        return;
      }

      if (data?.empty) {
        setError(
          isArabic
            ? "لا توجد بيانات كافية لهذا الأسبوع بعد — سجّل بعض التقدم أولاً"
            : "Not enough activity this week yet — log some progress first",
        );
        return;
      }

      setReview({
        week_start: data.week_start || weekStart,
        summary: data.summary || "",
        patterns: Array.isArray(data.patterns) ? data.patterns : [],
        suggestion: data.suggestion || "",
      });
    } catch {
      setError(isArabic ? "تعذر الاتصال بالخادم، يرجى المحاولة لاحقاً" : "Could not reach the server");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div
      className={cn(
        PANEL_SURFACE,
        "rounded-2xl p-2.5 sm:p-3 transition-all duration-300 flex flex-col justify-between h-full min-h-[160px]",
      )}
      dir={isArabic ? "rtl" : "ltr"}
    >
      <div>
        {/* Card Header */}
        <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-border/50">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <CalendarRange className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex items-center gap-1.5">
              <h3 className="truncate text-xs sm:text-sm font-extrabold text-foreground">
                {isArabic ? "المراجعة الأسبوعية" : "Weekly Review"}
              </h3>
              {review && (
                <span className="hidden min-[400px]:inline-flex items-center rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[9.5px] font-bold text-primary">
                  {isArabic ? "نشطة" : "Active"}
                </span>
              )}
            </div>
          </div>

          <button
            onClick={generate}
            disabled={generating || loading}
            aria-label={
              review
                ? isArabic ? "تحديث المراجعة الأسبوعية" : "Refresh weekly review"
                : isArabic ? "توليد المراجعة الأسبوعية" : "Generate weekly review"
            }
            className={cn(
              "inline-flex h-7.5 sm:h-7 min-h-[30px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all duration-150 cursor-pointer active:scale-95 disabled:opacity-50 touch-manipulation select-none outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background",
              review
                ? "border border-border/70 bg-card text-foreground shadow-xs hover:bg-accent"
                : "bg-primary text-primary-foreground shadow-xs shadow-primary/20 hover:bg-primary/90",
            )}
          >
            {generating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : review ? (
              <RefreshCw className="h-3.5 w-3.5" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {generating
                ? isArabic ? "جارِ التحليل..." : "Analyzing..."
                : review
                  ? isArabic ? "تحديث" : "Refresh"
                  : isArabic ? "توليد المراجعة" : "Generate"}
            </span>
          </button>
        </div>

        {error && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-destructive/25 bg-destructive/10 p-2.5 text-[11px] font-semibold text-destructive">
            <span>{error}</span>
            <button
              type="button"
              onClick={generate}
              className="underline text-[10.5px] font-bold hover:text-destructive/80 cursor-pointer"
            >
              {isArabic ? "إعادة المحاولة" : "Retry"}
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-3 space-y-2.5">
            <div className="h-3.5 w-3/4 animate-pulse rounded-lg bg-muted/60" />
            <div className="h-3 w-1/2 animate-pulse rounded-lg bg-muted/40" />
            <div className="h-8 w-full animate-pulse rounded-xl bg-muted/20" />
          </div>
        ) : review ? (
          <div className="mt-2.5 space-y-2.5">
            {review.summary && (
              <p className="rounded-xl border border-border/60 bg-muted/20 p-2.5 text-[11.5px] leading-relaxed text-foreground font-medium sm:text-xs">
                {review.summary}
              </p>
            )}

            {review.patterns.length > 0 && (
              <ul className="space-y-1.5">
                {review.patterns.map((pattern, index) => (
                  <li
                    key={`${pattern.label}-${index}`}
                    className="rounded-xl border border-border/70 bg-surface/80 hover:bg-muted/30 hover:border-primary/30 p-2.5 shadow-2xs transition-all"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                      <p className="text-xs font-bold text-foreground">
                        {pattern.label}
                      </p>
                    </div>
                    {pattern.detail && (
                      <p className="mt-1 text-[11px] leading-snug text-muted-foreground font-medium ps-3">
                        {pattern.detail}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {review.suggestion && (
              <div className="rounded-xl border border-primary/25 bg-primary/10 p-2.5 text-xs leading-relaxed shadow-xs flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary border border-primary/25 mt-0.5">
                  <Sparkles className="h-3 w-3" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-black text-primary uppercase tracking-wide">
                    {isArabic ? "توجيه ذكي مقترح" : "Actionable Insight"}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-foreground dark:text-foreground/90">
                    {review.suggestion}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          !error && (
            <div className="flex flex-1 flex-col items-center justify-center text-center py-3.5 px-2">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                <Sparkles className="h-4 w-4" />
              </div>
              <p className="text-xs font-bold text-foreground">
                {isArabic ? "تحليل ذكي لأنماط أسبوعك" : "AI Habit & Performance Patterns"}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground max-w-sm">
                {isArabic
                  ? "تقرير موجز ودقيق يلخّص أداءك ويكتشف الأنماط غير المرئية لتطوير عاداتك وإنتاجيتك باستمرار."
                  : "A personalized AI debrief of your week that spotlights blind spots and actionable performance tips."}
              </p>
              <button
                type="button"
                onClick={generate}
                disabled={generating}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/20 hover:bg-primary/90 active:scale-[0.98] transition-all cursor-pointer touch-manipulation select-none disabled:opacity-50"
              >
                {generating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>
                  {generating
                    ? isArabic ? "جارِ التحليل والتوليد..." : "Analyzing..."
                    : isArabic ? "توليد المراجعة الذكية" : "Generate AI Review"}
                </span>
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
}
