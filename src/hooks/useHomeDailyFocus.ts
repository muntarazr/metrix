"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { apiUrl } from "@/lib/api";
import { getLocalDateKey } from "@/lib/task-periods";
import {
  normalizeDailyFocusEntryRow,
  normalizeDailyFocusResult,
  buildDailyFocusSessionFromRow,
  DAILY_FOCUS_REQUIRED_DAYS,
  type DailyFocusEntryRow,
  type DailyFocusSession,
  type DailyFocusGoalContext,
} from "@/lib/daily-focus";
import type { Goal } from "@/components/home/HomeTypes";
import type { Language } from "@/lib/translations";

interface UseHomeDailyFocusOptions {
  goals: Goal[];
  supabase: SupabaseClient;
  language?: Language;
}

export function useHomeDailyFocus({
  goals,
  supabase,
  language = "ar",
}: UseHomeDailyFocusOptions) {
  const isArabic = language === "ar";
  const [todayDateKey, setTodayDateKey] = useState(() => getLocalDateKey());

  // Determine active goal: first pinned goal or first goal, restored from storage if valid
  const defaultGoal = useMemo(() => {
    return goals.find((g) => g.is_pinned) || goals[0] || null;
  }, [goals]);

  const [activeGoalId, setActiveGoalIdState] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("metrix:home_active_goal_id");
        if (saved) return saved;
      } catch {}
    }
    return null;
  });

  const setActiveGoalId = useCallback((id: string) => {
    setActiveGoalIdState(id);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("metrix:home_active_goal_id", id);
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (
      defaultGoal &&
      (!activeGoalId || !goals.some((g) => g.id === activeGoalId))
    ) {
      setActiveGoalId(defaultGoal.id);
    }
  }, [defaultGoal, activeGoalId, goals, setActiveGoalId]);

  const activeGoal = useMemo(() => {
    return goals.find((g) => g.id === activeGoalId) || defaultGoal;
  }, [goals, activeGoalId, defaultGoal]);

  const [dailyFocusRows, setDailyFocusRows] = useState<DailyFocusEntryRow[]>([]);
  const [dailyFocusRowsLoaded, setDailyFocusRowsLoaded] = useState(false);
  const [dailyFocus, setDailyFocus] = useState<DailyFocusSession | null>(null);
  const [dailyFocusAnswer, setDailyFocusAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Keep track of which goal:date combinations have already been generated to avoid duplicate calls
  const generatedForDateRef = useRef<Record<string, boolean>>({});

  const dailyFocusGoal = useMemo<DailyFocusGoalContext | null>(() => {
    if (!activeGoal) return null;
    return {
      id: activeGoal.id,
      title: activeGoal.title,
      ai_summary: activeGoal.ai_summary || "",
      created_at: activeGoal.created_at,
      current_points: activeGoal.current_points,
      target_points: activeGoal.target_points,
    };
  }, [activeGoal]);

  const todayRow = useMemo(() => {
    return dailyFocusRows.find((r) => r.prompt_date === todayDateKey) || null;
  }, [dailyFocusRows, todayDateKey]);

  // Fetch rows for the active goal from Supabase
  const fetchGoalFocus = useCallback(
    async (goalId: string, options?: { silent?: boolean }) => {
      if (!options?.silent) {
        setLoading(true);
      }
      setError(null);

      try {
        const { data, error: fetchErr } = await supabase
          .from("daily_focus_answers")
          .select(
            "id, goal_id, user_id, prompt_date, angle_label, question, question_why, answer, answer_coaching, suggestions, created_at, updated_at, answered_at"
          )
          .eq("goal_id", goalId)
          .order("prompt_date", { ascending: false })
          .limit(20);

        if (fetchErr) {
          console.error("Error fetching daily focus rows:", fetchErr);
          setDailyFocusRowsLoaded(true);
          return;
        }

        const rows = (data || [])
          .map((r) => normalizeDailyFocusEntryRow(r))
          .filter((r): r is DailyFocusEntryRow => Boolean(r));

        setDailyFocusRows(rows);
        setDailyFocusRowsLoaded(true);

        const currentTodayKey = getLocalDateKey();
        const foundToday = rows.find((r) => r.prompt_date === currentTodayKey);

        if (foundToday) {
          const answeredCount = rows.filter((r) =>
            Boolean((r.answer || "").trim() && r.answered_at)
          ).length;
          const session = buildDailyFocusSessionFromRow(foundToday, {
            answeredDaysCount: answeredCount,
            requiredAnswerDays: DAILY_FOCUS_REQUIRED_DAYS,
          });

          setDailyFocus(session);
          setDailyFocusAnswer(session.answer || "");

          // Mark as handled so auto-generation will not re-trigger
          generatedForDateRef.current[`${goalId}:${currentTodayKey}`] = true;
        } else {
          setDailyFocus(null);
          setDailyFocusAnswer("");
        }
      } catch (err) {
        console.error("fetchGoalFocus failed:", err);
        setDailyFocusRowsLoaded(true);
      } finally {
        if (!options?.silent) {
          setLoading(false);
        }
      }
    },
    [supabase]
  );

  // When active goal changes, clear session state and load rows
  useEffect(() => {
    if (activeGoal?.id) {
      setDailyFocusRowsLoaded(false);
      setDailyFocus(null);
      setDailyFocusAnswer("");
      setError(null);
      fetchGoalFocus(activeGoal.id);
    } else {
      setDailyFocus(null);
      setDailyFocusRows([]);
      setDailyFocusRowsLoaded(false);
      setDailyFocusAnswer("");
    }
  }, [activeGoal?.id, fetchGoalFocus]);

  // Generate question if not present today
  const generateFocusQuestion = useCallback(
    async (options?: { force?: boolean }) => {
      if (!dailyFocusGoal || loading || submitting) return;

      const currentKey = getLocalDateKey();

      // 1. If not forcing, check if today's row already exists or is already answered
      if (!options?.force) {
        if (todayRow && (todayRow.answer || todayRow.answered_at)) {
          // Already answered today! Do not regenerate or overwrite!
          return;
        }
        if (todayRow && todayRow.question) {
          // Question already exists today, keep the exact question!
          return;
        }
      }

      setLoading(true);
      setError(null);

      try {
        // 2. Direct database pre-check to eliminate any race condition with Goal page
        const { data: directData } = await supabase
          .from("daily_focus_answers")
          .select(
            "id, goal_id, user_id, prompt_date, angle_label, question, question_why, answer, answer_coaching, suggestions, created_at, updated_at, answered_at"
          )
          .eq("goal_id", dailyFocusGoal.id)
          .eq("prompt_date", currentKey)
          .maybeSingle();

        if (directData) {
          const directRow = normalizeDailyFocusEntryRow(directData);
          if (directRow) {
            // If already answered or not forcing, adopt the row immediately without generating a new question
            if (directRow.answered_at || directRow.answer || !options?.force) {
              const session = buildDailyFocusSessionFromRow(directRow);
              setDailyFocus(session);
              setDailyFocusAnswer(session.answer || "");
              setDailyFocusRows((prev) => [
                directRow,
                ...prev.filter((r) => r.prompt_date !== currentKey),
              ]);
              generatedForDateRef.current[`${dailyFocusGoal.id}:${currentKey}`] = true;
              return;
            }
          }
        }

        // Under no circumstances should we overwrite an answered question
        if (directData?.answered_at || directData?.answer) {
          return;
        }

        // 3. Fetch tasks & logs for context
        const [tasksRes, logsRes] = await Promise.all([
          supabase
            .from("sub_layers")
            .select(
              "id, goal_id, parent_task_id, task_description, frequency, time_required_minutes, impact_weight, sort_order, schedule_days, completion_criteria"
            )
            .eq("goal_id", dailyFocusGoal.id)
            .order("sort_order", { ascending: true }),
          supabase
            .from("daily_logs")
            .select("id, goal_id, created_at, user_input, ai_score, ai_feedback")
            .eq("goal_id", dailyFocusGoal.id)
            .order("created_at", { ascending: false })
            .limit(5),
        ]);

        const tasks = tasksRes.data || [];
        const logs = logsRes.data || [];

        const history = dailyFocusRows.map((r) => ({
          prompt_date: r.prompt_date,
          question: r.question,
          answer: r.answer || "",
          answer_coaching: r.answer_coaching,
          answered_at: r.answered_at,
        }));

        const res = await fetch(apiUrl("/api/goal/daily-focus"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            goal: dailyFocusGoal,
            tasks,
            logs,
            history,
            date: currentKey,
            language,
          }),
        });

        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            data?.error === "quota_exceeded"
              ? isArabic
                ? data?.message_ar
                : data?.message_en
              : isArabic
                ? "تعذر توليد سؤال اليوم حالياً."
                : "Could not generate today's question."
          );
        }

        const normalized = normalizeDailyFocusResult(data, currentKey);
        if (!normalized || normalized.status === "refused") {
          throw new Error(
            normalized?.safe_redirection?.message ||
              (isArabic
                ? "تعذر إنشاء سؤال مناسب لليوم."
                : "Could not generate question for today.")
          );
        }

        // Upsert into daily_focus_answers
        const suggestionsPayload = {
          items: normalized.suggestions || [],
          quick_options: normalized.quick_options || [],
          applied_ids: [],
          rejected_ids: [],
        };

        const { data: savedData, error: upsertErr } = await supabase
          .from("daily_focus_answers")
          .upsert(
            {
              goal_id: dailyFocusGoal.id,
              prompt_date: currentKey,
              angle_label: normalized.angle_label,
              question: normalized.question,
              question_why: normalized.question_why,
              answer: null,
              answer_coaching: normalized.answer_coaching || null,
              suggestions: suggestionsPayload,
              answered_at: null,
            },
            { onConflict: "goal_id,prompt_date" }
          )
          .select()
          .single();

        if (upsertErr) throw upsertErr;

        const savedRow = normalizeDailyFocusEntryRow(savedData);
        if (savedRow) {
          const session = buildDailyFocusSessionFromRow(savedRow);
          setDailyFocus(session);
          setDailyFocusAnswer("");
          setDailyFocusRows((prev) => [
            savedRow,
            ...prev.filter((r) => r.prompt_date !== currentKey),
          ]);
          generatedForDateRef.current[`${dailyFocusGoal.id}:${currentKey}`] = true;
        }
      } catch (err: unknown) {
        console.error("Failed to generate focus question:", err);
        const errMsg = err instanceof Error ? err.message : String(err);
        setError(
          errMsg ||
            (isArabic
              ? "حدث خطأ أثناء تحميل سؤال اليوم."
              : "Error loading question.")
        );
      } finally {
        setLoading(false);
      }
    },
    [
      dailyFocusGoal,
      loading,
      submitting,
      todayRow,
      supabase,
      dailyFocusRows,
      language,
      isArabic,
    ]
  );

  // Every-other-day schedule ("كل يوم وترك"): Day 0 (creation) has a question, Day 1 does not, Day 2 has, etc.
  const isQuestionDay = useMemo(() => {
    if (!activeGoal) return false;
    const createdDate = new Date(activeGoal.created_at || Date.now());
    const today = new Date(todayDateKey);
    const dayDiff = Math.max(
      0,
      Math.floor(
        (today.setHours(0, 0, 0, 0) - createdDate.setHours(0, 0, 0, 0)) /
          (1000 * 60 * 60 * 24)
      )
    );
    return dayDiff % 2 === 0;
  }, [activeGoal, todayDateKey]);

  const isRestDay = Boolean(
    activeGoal?.id && dailyFocusRowsLoaded && !todayRow && !isQuestionDay
  );

  // Automatically generate question ONLY if:
  // 1) Rows have finished loading from DB
  // 2) No question row exists for today
  // 3) Today is a question day
  // 4) Not already generated for this goal & date
  useEffect(() => {
    if (!activeGoal?.id || goals.length === 0) return;
    if (!dailyFocusRowsLoaded || loading || submitting || error) return;

    if (todayRow) return;
    if (!isQuestionDay) return;

    const genKey = `${activeGoal.id}:${todayDateKey}`;
    if (generatedForDateRef.current[genKey]) return;
    generatedForDateRef.current[genKey] = true;

    generateFocusQuestion();
  }, [
    activeGoal?.id,
    goals.length,
    dailyFocusRowsLoaded,
    loading,
    submitting,
    error,
    todayRow,
    isQuestionDay,
    todayDateKey,
    generateFocusQuestion,
  ]);

  // Handle answer submit
  const handleAnswerSubmit = useCallback(async () => {
    if (
      !dailyFocusGoal ||
      !dailyFocus ||
      !dailyFocusAnswer.trim() ||
      submitting
    )
      return;

    setSubmitting(true);
    setError(null);

    try {
      const submittedAnswer = dailyFocusAnswer.trim();

      // Call API to evaluate / coach the answer
      const res = await fetch(apiUrl("/api/goal/daily-focus"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal: dailyFocusGoal,
          tasks: [],
          logs: [],
          history: [],
          answer: submittedAnswer,
          existingQuestion: dailyFocus.question,
          date: todayDateKey,
          language,
        }),
      });

      const data = await res.json().catch(() => null);
      const normalized = res.ok
        ? normalizeDailyFocusResult(data, todayDateKey)
        : null;
      const answerCoaching =
        normalized?.answer_coaching || dailyFocus.answer_coaching || null;

      const answeredAt = new Date().toISOString();

      const existingSuggestions = {
        items:
          normalized?.suggestions && normalized.suggestions.length > 0
            ? normalized.suggestions
            : dailyFocus.suggestions || [],
        quick_options:
          normalized?.quick_options && normalized.quick_options.length > 0
            ? normalized.quick_options
            : dailyFocus.quick_options || [],
        applied_ids: dailyFocus.appliedSuggestionIds || [],
        rejected_ids: dailyFocus.rejectedSuggestionIds || [],
      };

      const { data: savedData, error: upsertErr } = await supabase
        .from("daily_focus_answers")
        .upsert(
          {
            goal_id: dailyFocusGoal.id,
            prompt_date: todayDateKey,
            angle_label: dailyFocus.angle_label || "",
            question: dailyFocus.question,
            question_why: dailyFocus.question_why || "",
            answer: submittedAnswer,
            answer_coaching: answerCoaching,
            suggestions: existingSuggestions,
            answered_at: answeredAt,
          },
          { onConflict: "goal_id,prompt_date" }
        )
        .select()
        .single();

      if (upsertErr) throw upsertErr;

      // Increment points matching Goal page behavior
      await supabase.rpc("increment_goal_points", {
        goal_uuid: dailyFocusGoal.id,
        points_to_add: 2,
      });

      const savedRow = normalizeDailyFocusEntryRow(savedData);
      if (savedRow) {
        const session = buildDailyFocusSessionFromRow(savedRow);
        setDailyFocus(session);
        setDailyFocusRows((prev) => [
          savedRow,
          ...prev.filter((r) => r.prompt_date !== todayDateKey),
        ]);
        generatedForDateRef.current[`${dailyFocusGoal.id}:${todayDateKey}`] = true;
      }

      // Dispatch event so other components sync immediately
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("metrix:daily-focus-updated", {
            detail: { goalId: dailyFocusGoal.id, date: todayDateKey },
          })
        );
      }
    } catch (err: unknown) {
      console.error("Failed to submit daily focus answer:", err);
      const errMsg = err instanceof Error ? err.message : String(err);
      setError(
        errMsg ||
          (isArabic
            ? "تعذر حفظ إجابتك، يرجى المحاولة مرة أخرى."
            : "Failed to save answer.")
      );
    } finally {
      setSubmitting(false);
    }
  }, [
    dailyFocusGoal,
    dailyFocus,
    dailyFocusAnswer,
    submitting,
    todayDateKey,
    language,
    supabase,
    isArabic,
  ]);

  const handleAppendTranscript = useCallback((text: string) => {
    setDailyFocusAnswer((prev) => (prev ? `${prev} ${text}`.trim() : text.trim()));
  }, []);

  // Sync on window focus, visibility change, and custom event to guarantee cross-page consistency
  useEffect(() => {
    const handleSync = () => {
      const currentKey = getLocalDateKey();
      if (currentKey !== todayDateKey) {
        setTodayDateKey(currentKey);
      }
      if (activeGoal?.id) {
        fetchGoalFocus(activeGoal.id, { silent: true });
      }
    };

    window.addEventListener("focus", handleSync);
    document.addEventListener("visibilitychange", handleSync);
    window.addEventListener("metrix:daily-focus-updated", handleSync);

    return () => {
      window.removeEventListener("focus", handleSync);
      document.removeEventListener("visibilitychange", handleSync);
      window.removeEventListener("metrix:daily-focus-updated", handleSync);
    };
  }, [activeGoal?.id, fetchGoalFocus, todayDateKey]);

  // Realtime subscription: sync immediately whenever daily_focus_answers is updated (e.g. on Goal page)
  useEffect(() => {
    if (!activeGoal?.id) return;

    const channel = supabase
      .channel(`daily_focus_answers:${activeGoal.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "daily_focus_answers",
          filter: `goal_id=eq.${activeGoal.id}`,
        },
        () => {
          fetchGoalFocus(activeGoal.id, { silent: true });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeGoal?.id, fetchGoalFocus, supabase]);

  return {
    activeGoal,
    activeGoalId: activeGoal?.id || null,
    setActiveGoalId,
    dailyFocus,
    dailyFocusAnswer,
    setDailyFocusAnswer,
    loading,
    submitting,
    error,
    isQuestionDay,
    isRestDay,
    generateFocusQuestion,
    handleAnswerSubmit,
    handleAppendTranscript,
  };
}
