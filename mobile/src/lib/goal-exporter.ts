// mobile/src/lib/goal-exporter.ts
import { Share } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface FullGoalExportData {
  goal: {
    id: string;
    user_id: string;
    title: string;
    category?: string | null;
    domain?: string | null;
    ai_summary?: string | null;
    icon?: string | null;
    status?: string;
    current_points?: number;
    target_points?: number;
    total_points?: number;
    total_days?: number | null;
    estimated_completion_date?: string | null;
    target_date?: string | null;
    is_pinned?: boolean;
    created_at: string;
    streak_freezes?: Array<{ date: string; used_at: string }> | null;
  };
  tasks: Array<{
    id: string;
    goal_id: string;
    parent_task_id?: string | null;
    task_description: string;
    task_type?: 'main' | 'sub';
    frequency?: 'daily' | 'weekly';
    schedule_days?: number[] | null;
    impact_weight?: number | null;
    completion_criteria?: string | null;
    time_required_minutes?: number | null;
    sort_order?: number;
    icon?: string | null;
    accent_color?: string | null;
    is_pinned?: boolean;
    mini_version?: string | null;
    created_at?: string;
  }>;
  checkins: Array<{
    id: string;
    goal_id: string;
    task_id: string;
    period_type?: 'daily' | 'weekly';
    period_start?: string;
    checkin_date?: string;
    completed: boolean;
    completed_at?: string | null;
    skip_reason?: 'no_time' | 'too_hard' | 'unclear' | 'no_mood' | string | null;
    completed_mode?: 'full' | 'mini' | string | null;
    created_at?: string;
  }>;
  dailyLogs?: Array<{
    id: string;
    goal_id?: string;
    user_input?: string | null;
    ai_score?: number | null;
    ai_feedback?: string | null;
    coaching_message?: string | null;
    breakdown?: unknown;
    created_at: string;
  }>;
  dailyFocusAnswers?: Array<{
    id: string;
    goal_id?: string;
    prompt_date: string;
    angle_label?: string | null;
    question: string;
    question_why?: string | null;
    answer?: string | null;
    answer_coaching?: string | null;
    suggestions?: unknown;
    created_at?: string;
  }>;
  weeklyReviews?: Array<{
    id: string;
    goal_id?: string;
    week_start: string;
    summary: string;
    patterns?: unknown;
    suggestion: string;
    stats?: unknown;
    created_at?: string;
  }>;
  reminders?: Array<{
    id: string;
    goal_id: string;
    reminder_time: string;
    reminder_count?: number;
    enabled: boolean;
    created_at?: string;
  }>;
  challenges?: Array<{
    id: string;
    challenge_id: string;
    role: string;
    joined_at: string;
    room?: {
      invite_code?: string;
      created_at?: string;
      ended_at?: string | null;
    } | null;
  }>;
}

export interface GoalExportAnalytics {
  timeline: {
    startDate: string;
    targetDate: string | null;
    totalDays: number;
    daysElapsed: number;
    daysRemaining: number;
    timeProgressPercent: number;
    paceStatus: 'ahead' | 'on_track' | 'behind' | 'stalled' | 'completed';
    pointsVelocityActual: number;
    pointsVelocityRequired: number;
  };
  points: {
    current: number;
    target: number;
    progressPercent: number;
    isCompleted: boolean;
  };
  tasksSummary: {
    totalTasks: number;
    mainTasksCount: number;
    subtasksCount: number;
    dailyMinutesCommitment: number;
    weeklyMinutesCommitment: number;
  };
  checkinsSummary: {
    totalCheckins: number;
    completedTotal: number;
    completedFull: number;
    completedMini: number;
    skippedTotal: number;
    overallAdherenceRate: number;
    skipReasons: {
      no_time: number;
      too_hard: number;
      unclear: number;
      no_mood: number;
      other: number;
    };
    perTaskStats: Array<{
      taskId: string;
      description: string;
      frequency: string;
      total: number;
      completed: number;
      full: number;
      mini: number;
      skipped: number;
      adherenceRate: number;
    }>;
  };
  logsSummary: {
    totalLogs: number;
    averageScore: number;
    highestScore: number;
    lowestScore: number;
  };
  focusSummary: {
    totalQuestions: number;
    answeredCount: number;
    pendingCount: number;
  };
  reviewsSummary: {
    totalReviews: number;
    positivePatterns: string[];
    warningPatterns: string[];
  };
}

export const WEEKDAY_NAMES_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const WEEKDAY_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Computes deep analytics across all goal data dimensions.
 */
export function computeGoalExportAnalytics(data: FullGoalExportData): GoalExportAnalytics {
  const { goal, tasks = [], checkins = [], dailyLogs = [], dailyFocusAnswers = [], weeklyReviews = [] } = data;

  const startMs = new Date(goal.created_at || Date.now()).getTime();
  const nowMs = Date.now();
  const rawElapsedDays = Math.max(1, Math.ceil((nowMs - startMs) / (1000 * 60 * 60 * 24)));
  const totalDays = goal.total_days && goal.total_days > 0 ? goal.total_days : 30;
  const daysElapsed = Math.min(totalDays, rawElapsedDays);
  const daysRemaining = Math.max(0, totalDays - daysElapsed);
  const timeProgressPercent = Math.min(100, Math.round((daysElapsed / totalDays) * 100));

  const currentPoints = goal.current_points ?? 0;
  const targetPoints = goal.target_points ?? goal.total_points ?? 1000;
  const pointsProgressPercent = Math.min(100, Math.round((currentPoints / (targetPoints || 1)) * 100));
  const isCompleted = pointsProgressPercent >= 100 || goal.status === 'completed';

  const pointsVelocityActual = Math.round(currentPoints / Math.max(1, daysElapsed));
  const pointsVelocityRequired = Math.round(targetPoints / Math.max(1, totalDays));

  let paceStatus: GoalExportAnalytics['timeline']['paceStatus'] = 'on_track';
  if (isCompleted) {
    paceStatus = 'completed';
  } else if (currentPoints === 0 && daysElapsed > 3) {
    paceStatus = 'stalled';
  } else if (pointsVelocityActual >= pointsVelocityRequired * 1.1) {
    paceStatus = 'ahead';
  } else if (pointsVelocityActual < pointsVelocityRequired * 0.75) {
    paceStatus = 'behind';
  }

  const mainTasks = tasks.filter((t) => (t.task_type || 'main') === 'main');
  const subTasks = tasks.filter((t) => t.task_type === 'sub');
  let dailyMinutes = 0;
  let weeklyMinutes = 0;

  tasks.forEach((t) => {
    const mins = t.time_required_minutes || 0;
    if (t.frequency === 'daily') {
      dailyMinutes += mins;
    } else if (t.frequency === 'weekly') {
      weeklyMinutes += mins;
    }
  });

  let completedFull = 0;
  let completedMini = 0;
  let skippedTotal = 0;
  const skipReasons = {
    no_time: 0,
    too_hard: 0,
    unclear: 0,
    no_mood: 0,
    other: 0,
  };

  const taskStatsMap = new Map<string, { total: number; completed: number; full: number; mini: number; skipped: number }>();

  checkins.forEach((c) => {
    const stat = taskStatsMap.get(c.task_id) || { total: 0, completed: 0, full: 0, mini: 0, skipped: 0 };
    stat.total += 1;

    if (c.completed) {
      if (c.completed_mode === 'mini') {
        completedMini += 1;
        stat.mini += 1;
      } else {
        completedFull += 1;
        stat.full += 1;
      }
      stat.completed += 1;
    } else {
      skippedTotal += 1;
      stat.skipped += 1;
      if (c.skip_reason === 'no_time') skipReasons.no_time += 1;
      else if (c.skip_reason === 'too_hard') skipReasons.too_hard += 1;
      else if (c.skip_reason === 'unclear') skipReasons.unclear += 1;
      else if (c.skip_reason === 'no_mood') skipReasons.no_mood += 1;
      else if (c.skip_reason) skipReasons.other += 1;
    }

    taskStatsMap.set(c.task_id, stat);
  });

  const completedTotal = completedFull + completedMini;
  const overallAdherenceRate = checkins.length > 0
    ? Math.round((completedTotal / checkins.length) * 100)
    : 0;

  const perTaskStats = tasks.map((t) => {
    const stat = taskStatsMap.get(t.id) || { total: 0, completed: 0, full: 0, mini: 0, skipped: 0 };
    const rate = stat.total > 0 ? Math.round((stat.completed / stat.total) * 100) : 0;
    return {
      taskId: t.id,
      description: t.task_description,
      frequency: t.frequency || 'daily',
      total: stat.total,
      completed: stat.completed,
      full: stat.full,
      mini: stat.mini,
      skipped: stat.skipped,
      adherenceRate: rate,
    };
  });

  const scores = (dailyLogs || [])
    .map((l) => l.ai_score)
    .filter((s): s is number => typeof s === 'number' && !isNaN(s));

  const totalLogs = (dailyLogs || []).length;
  const averageScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const highestScore = scores.length > 0 ? Math.max(...scores) : 0;
  const lowestScore = scores.length > 0 ? Math.min(...scores) : 0;

  const answeredCount = (dailyFocusAnswers || []).filter((a) => !!a.answer && a.answer.trim().length > 0).length;
  const pendingCount = (dailyFocusAnswers || []).length - answeredCount;

  const positivePatterns: string[] = [];
  const warningPatterns: string[] = [];

  (weeklyReviews || []).forEach((r) => {
    if (Array.isArray(r.patterns)) {
      r.patterns.forEach((p: unknown) => {
        const pObj = typeof p === 'object' && p !== null ? (p as Record<string, unknown>) : null;
        const text = typeof p === 'string' ? p : (typeof pObj?.pattern === 'string' ? pObj.pattern : null);
        const type = typeof pObj?.type === 'string' ? pObj.type : 'positive';
        if (text) {
          if (type === 'warning') warningPatterns.push(text);
          else positivePatterns.push(text);
        }
      });
    }
  });

  return {
    timeline: {
      startDate: new Date(goal.created_at || Date.now()).toISOString().split('T')[0],
      targetDate: goal.estimated_completion_date || goal.target_date || null,
      totalDays,
      daysElapsed,
      daysRemaining,
      timeProgressPercent,
      paceStatus,
      pointsVelocityActual,
      pointsVelocityRequired,
    },
    points: {
      current: currentPoints,
      target: targetPoints,
      progressPercent: pointsProgressPercent,
      isCompleted,
    },
    tasksSummary: {
      totalTasks: tasks.length,
      mainTasksCount: mainTasks.length,
      subtasksCount: subTasks.length,
      dailyMinutesCommitment: dailyMinutes,
      weeklyMinutesCommitment: weeklyMinutes,
    },
    checkinsSummary: {
      totalCheckins: checkins.length,
      completedTotal,
      completedFull,
      completedMini,
      skippedTotal,
      overallAdherenceRate,
      skipReasons,
      perTaskStats,
    },
    logsSummary: {
      totalLogs,
      averageScore,
      highestScore,
      lowestScore,
    },
    focusSummary: {
      totalQuestions: (dailyFocusAnswers || []).length,
      answeredCount,
      pendingCount,
    },
    reviewsSummary: {
      totalReviews: (weeklyReviews || []).length,
      positivePatterns: Array.from(new Set(positivePatterns)),
      warningPatterns: Array.from(new Set(warningPatterns)),
    },
  };
}

/**
 * Fetches all data related to a goal from Supabase tables.
 */
export async function fetchFullGoalExportData(
  supabase: SupabaseClient,
  goalId: string
): Promise<FullGoalExportData> {
  const { data: goal, error: goalError } = await supabase
    .from('goals')
    .select('*')
    .eq('id', goalId)
    .single();

  if (goalError || !goal) {
    throw new Error(goalError?.message || 'Goal not found');
  }

  const { data: tasks } = await supabase
    .from('sub_layers')
    .select('*')
    .eq('goal_id', goalId)
    .order('sort_order', { ascending: true });

  const normalizedTasks = (tasks || []).map((t: Record<string, unknown>) => ({
    id: String(t.id),
    goal_id: String(t.goal_id),
    parent_task_id: t.parent_task_id ? String(t.parent_task_id) : null,
    task_description: String(t.task_description || t.title || 'Task'),
    task_type: (t.task_type === 'sub' ? 'sub' : 'main') as 'main' | 'sub',
    frequency: (t.frequency === 'weekly' ? 'weekly' : 'daily') as 'daily' | 'weekly',
    schedule_days: Array.isArray(t.schedule_days) ? (t.schedule_days as number[]) : null,
    impact_weight: Number(t.impact_weight ?? t.weight ?? 1),
    completion_criteria: t.completion_criteria ? String(t.completion_criteria) : null,
    time_required_minutes: Number(t.time_required_minutes ?? 15),
    sort_order: Number(t.sort_order ?? t.order_index ?? 0),
    icon: t.icon ? String(t.icon) : null,
    accent_color: t.accent_color ? String(t.accent_color) : null,
    is_pinned: Boolean(t.is_pinned),
    mini_version: t.mini_version ? String(t.mini_version) : null,
    created_at: String(t.created_at || new Date().toISOString()),
  }));

  const { data: checkins } = await supabase
    .from('task_checkins')
    .select('*')
    .eq('goal_id', goalId)
    .order('created_at', { ascending: false });

  const normalizedCheckins = (checkins || []).map((c: Record<string, unknown>) => ({
    id: String(c.id),
    goal_id: String(c.goal_id),
    task_id: String(c.task_id),
    period_type: (c.period_type === 'weekly' ? 'weekly' : 'daily') as 'daily' | 'weekly',
    period_start: String(c.period_start || c.checkin_date || new Date().toISOString().split('T')[0]),
    checkin_date: String(c.checkin_date || c.period_start || new Date().toISOString().split('T')[0]),
    completed: Boolean(c.completed || c.status === 'completed'),
    completed_at: c.completed_at ? String(c.completed_at) : null,
    skip_reason: c.skip_reason ? String(c.skip_reason) : null,
    completed_mode: c.completed_mode ? String(c.completed_mode) : null,
    created_at: String(c.created_at || new Date().toISOString()),
  }));

  const { data: dailyLogs } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('goal_id', goalId)
    .order('created_at', { ascending: false });

  const { data: dailyFocusAnswers } = await supabase
    .from('daily_focus_answers')
    .select('*')
    .eq('goal_id', goalId)
    .order('prompt_date', { ascending: false });

  const { data: weeklyReviews } = await supabase
    .from('weekly_reviews')
    .select('*')
    .eq('goal_id', goalId)
    .order('week_start', { ascending: false });

  const { data: reminders } = await supabase
    .from('goal_reminders')
    .select('*')
    .eq('goal_id', goalId)
    .order('created_at', { ascending: true });

  return {
    goal: {
      id: String(goal.id),
      user_id: String(goal.user_id),
      title: String(goal.title || 'Goal'),
      category: goal.category ? String(goal.category) : null,
      domain: goal.domain ? String(goal.domain) : (goal.category ? String(goal.category) : null),
      ai_summary: goal.ai_summary ? String(goal.ai_summary) : null,
      icon: goal.icon ? String(goal.icon) : null,
      status: String(goal.status || 'in_progress'),
      current_points: Number(goal.current_points ?? 0),
      target_points: Number(goal.target_points ?? goal.total_points ?? 1000),
      total_points: Number(goal.total_points ?? goal.target_points ?? 1000),
      total_days: goal.total_days ? Number(goal.total_days) : 30,
      estimated_completion_date: goal.estimated_completion_date ? String(goal.estimated_completion_date) : null,
      target_date: goal.target_date ? String(goal.target_date) : null,
      is_pinned: Boolean(goal.is_pinned),
      created_at: String(goal.created_at || new Date().toISOString()),
      streak_freezes: Array.isArray(goal.streak_freezes) ? goal.streak_freezes : null,
    },
    tasks: normalizedTasks,
    checkins: normalizedCheckins,
    dailyLogs: (dailyLogs || []).map((l: Record<string, unknown>) => ({
      id: String(l.id),
      goal_id: l.goal_id ? String(l.goal_id) : undefined,
      user_input: l.user_input || l.text_content ? String(l.user_input || l.text_content) : null,
      ai_score: typeof l.ai_score === 'number' ? l.ai_score : (typeof (l.ai_evaluation as Record<string, unknown>)?.score === 'number' ? (l.ai_evaluation as Record<string, unknown>).score as number : null),
      ai_feedback: l.ai_feedback ? String(l.ai_feedback) : (typeof (l.ai_evaluation as Record<string, unknown>)?.feedback === 'string' ? (l.ai_evaluation as Record<string, unknown>).feedback as string : null),
      coaching_message: l.coaching_message ? String(l.coaching_message) : null,
      breakdown: l.breakdown,
      created_at: String(l.created_at || l.log_date || new Date().toISOString()),
    })),
    dailyFocusAnswers: (dailyFocusAnswers || []).map((a: Record<string, unknown>) => ({
      id: String(a.id),
      goal_id: a.goal_id ? String(a.goal_id) : undefined,
      prompt_date: String(a.prompt_date || new Date().toISOString().split('T')[0]),
      angle_label: a.angle_label ? String(a.angle_label) : null,
      question: String(a.question || ''),
      question_why: a.question_why ? String(a.question_why) : null,
      answer: a.answer ? String(a.answer) : null,
      answer_coaching: a.answer_coaching ? String(a.answer_coaching) : null,
      suggestions: a.suggestions,
      created_at: String(a.created_at || new Date().toISOString()),
    })),
    weeklyReviews: (weeklyReviews || []).map((w: Record<string, unknown>) => ({
      id: String(w.id),
      goal_id: w.goal_id ? String(w.goal_id) : undefined,
      week_start: String(w.week_start || new Date().toISOString().split('T')[0]),
      summary: String(w.summary || ''),
      patterns: w.patterns,
      suggestion: String(w.suggestion || ''),
      stats: w.stats,
      created_at: String(w.created_at || new Date().toISOString()),
    })),
    reminders: (reminders || []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      goal_id: String(r.goal_id),
      reminder_time: String(r.reminder_time || '09:00'),
      reminder_count: Number(r.reminder_count ?? 1),
      enabled: Boolean(r.enabled),
      created_at: String(r.created_at || new Date().toISOString()),
    })),
    challenges: [],
  };
}

/**
 * Generates an exhaustive 8-section Markdown dossier for a goal.
 * Supports both signatures:
 * - generateGoalMarkdownDossier(data: FullGoalExportData, isArabic?: boolean)
 * - generateGoalMarkdownDossier(goal, tasks, checkins, isArabic)
 */
export function generateGoalMarkdownDossier(
  dataOrGoal: FullGoalExportData | Record<string, unknown>,
  tasksOrIsArabic?: Array<Record<string, unknown>> | boolean,
  checkinsArg?: Array<Record<string, unknown>>,
  isArabicArg?: boolean
): string {
  let data: FullGoalExportData;
  let isArabic = true;

  if (Array.isArray(tasksOrIsArabic)) {
    const rawGoal = (dataOrGoal || {}) as Record<string, unknown>;
    const tasks = (tasksOrIsArabic || []).map((t) => ({
      id: String(t.id || Math.random()),
      goal_id: String(t.goal_id || rawGoal.id || ''),
      parent_task_id: t.parent_task_id ? String(t.parent_task_id) : null,
      task_description: String(t.task_description || t.title || 'Task'),
      task_type: (t.task_type === 'sub' ? 'sub' : 'main') as 'main' | 'sub',
      frequency: (t.frequency === 'weekly' ? 'weekly' : 'daily') as 'daily' | 'weekly',
      schedule_days: Array.isArray(t.schedule_days) ? (t.schedule_days as number[]) : null,
      impact_weight: Number(t.impact_weight ?? t.weight ?? 1),
      completion_criteria: t.completion_criteria ? String(t.completion_criteria) : null,
      time_required_minutes: Number(t.time_required_minutes ?? 15),
      sort_order: Number(t.sort_order ?? t.order_index ?? 0),
      icon: t.icon ? String(t.icon) : null,
      accent_color: t.accent_color ? String(t.accent_color) : null,
      is_pinned: Boolean(t.is_pinned),
      mini_version: t.mini_version ? String(t.mini_version) : null,
      created_at: String(t.created_at || new Date().toISOString()),
    }));

    const checkins = (checkinsArg || []).map((c) => ({
      id: String(c.id || Math.random()),
      goal_id: String(c.goal_id || rawGoal.id || ''),
      task_id: String(c.task_id || ''),
      period_type: (c.period_type === 'weekly' ? 'weekly' : 'daily') as 'daily' | 'weekly',
      period_start: String(c.period_start || c.checkin_date || new Date().toISOString().split('T')[0]),
      checkin_date: String(c.checkin_date || c.period_start || new Date().toISOString().split('T')[0]),
      completed: Boolean(c.completed || c.status === 'completed'),
      completed_at: c.completed_at ? String(c.completed_at) : null,
      skip_reason: c.skip_reason ? String(c.skip_reason) : null,
      completed_mode: c.completed_mode ? String(c.completed_mode) : null,
      created_at: String(c.created_at || new Date().toISOString()),
    }));

    data = {
      goal: {
        id: String(rawGoal.id || 'goal-1'),
        user_id: String(rawGoal.user_id || 'user-1'),
        title: String(rawGoal.title || 'Goal'),
        category: rawGoal.category ? String(rawGoal.category) : null,
        domain: rawGoal.domain ? String(rawGoal.domain) : (rawGoal.category ? String(rawGoal.category) : null),
        ai_summary: rawGoal.ai_summary ? String(rawGoal.ai_summary) : null,
        icon: rawGoal.icon ? String(rawGoal.icon) : null,
        status: String(rawGoal.status || 'in_progress'),
        current_points: Number(rawGoal.current_points ?? 0),
        target_points: Number(rawGoal.target_points ?? rawGoal.total_points ?? 1000),
        total_points: Number(rawGoal.total_points ?? rawGoal.target_points ?? 1000),
        total_days: rawGoal.total_days ? Number(rawGoal.total_days) : 30,
        estimated_completion_date: rawGoal.estimated_completion_date ? String(rawGoal.estimated_completion_date) : null,
        target_date: rawGoal.target_date ? String(rawGoal.target_date) : null,
        is_pinned: Boolean(rawGoal.is_pinned),
        created_at: String(rawGoal.created_at || new Date().toISOString()),
        streak_freezes: Array.isArray(rawGoal.streak_freezes) ? (rawGoal.streak_freezes as Array<{ date: string; used_at: string }>) : null,
      },
      tasks,
      checkins,
      dailyLogs: [],
      dailyFocusAnswers: [],
      weeklyReviews: [],
      reminders: [],
      challenges: [],
    };
    isArabic = isArabicArg ?? true;
  } else {
    data = dataOrGoal as FullGoalExportData;
    isArabic = typeof tasksOrIsArabic === 'boolean' ? tasksOrIsArabic : true;
  }

  const {
    goal,
    tasks = [],
    checkins = [],
    dailyLogs = [],
    dailyFocusAnswers = [],
    weeklyReviews = [],
    reminders = [],
    challenges = [],
  } = data;

  const analytics = computeGoalExportAnalytics(data);

  const exportDateStr = new Date().toLocaleDateString(isArabic ? 'ar-SA' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const formatPaceLabel = (pace: GoalExportAnalytics['timeline']['paceStatus']) => {
    if (isArabic) {
      switch (pace) {
        case 'completed': return '🏆 تم إنجاز الهدف بنجاح!';
        case 'ahead': return '⚡ متقدم على الجدول الزمني (أداء استثنائي)';
        case 'on_track': return '🎯 على المسار الصحيح تماماً';
        case 'behind': return '⚠️ متأخر قليلاً عن المعدل المطلوب';
        case 'stalled': return '🛑 متوقف أو يحتاج لإعادة إشعال الحافز';
      }
    } else {
      switch (pace) {
        case 'completed': return '🏆 Goal successfully completed!';
        case 'ahead': return '⚡ Ahead of schedule (exceptional pace)';
        case 'on_track': return '🎯 Perfectly on track';
        case 'behind': return '⚠️ Slightly behind required pace';
        case 'stalled': return '🛑 Stalled / needs reactivation';
      }
    }
  };

  const formatDomainLabel = (domain?: string | null) => {
    if (!domain) return isArabic ? 'عام' : 'General';
    if (isArabic) {
      switch (domain) {
        case 'skills': return 'تعلّم ومهارات';
        case 'health': return 'صحة ولياقة';
        case 'career': return 'عمل ومشاريع';
        case 'habits': return 'عادات ونمط حياة';
        default: return domain;
      }
    }
    return domain;
  };

  const formatWeekdays = (days?: number[] | null) => {
    if (!days || days.length === 0) return isArabic ? 'يومياً بدون انقطاع' : 'Every day';
    const names = isArabic ? WEEKDAY_NAMES_AR : WEEKDAY_NAMES_EN;
    return days.map((d) => names[d]).filter(Boolean).join('، ');
  };

  let md = '';

  // HEADER & TITLE
  md += `# 🎯 ${goal.title}\n\n`;
  md += `> **${isArabic ? 'تقرير الأداء الشامل والتوثيق المعماري الكامل للهدف' : 'Comprehensive Goal Dossier & Architectural Blueprint'}**\n`;
  md += `> **${isArabic ? 'تاريخ التصدير' : 'Exported At'}**: ${exportDateStr} | **${isArabic ? 'المعرّف' : 'Goal ID'}**: \`${goal.id}\`\n\n`;
  md += `---\n\n`;

  // 1. EXECUTIVE KPIS TABLE
  md += `## 📌 ${isArabic ? '١. بطاقة تعريف الهدف والمؤشرات الأساسية' : '1. Executive Summary & KPIs'}\n\n`;
  md += `| ${isArabic ? 'المؤشر' : 'Metric'} | ${isArabic ? 'القيمة والتفاصيل' : 'Value & Details'} |\n`;
  md += `| :--- | :--- |\n`;
  md += `| **${isArabic ? 'عنوان الهدف' : 'Goal Title'}** | ${goal.title} |\n`;
  md += `| **${isArabic ? 'المجال / التصنيف' : 'Category / Domain'}** | ${formatDomainLabel(goal.domain || goal.category)} |\n`;
  md += `| **${isArabic ? 'حالة الهدف' : 'Current Status'}** | ${goal.status || 'in_progress'} |\n`;
  md += `| **${isArabic ? 'تاريخ البدء' : 'Start Date'}** | ${analytics.timeline.startDate} |\n`;
  md += `| **${isArabic ? 'تاريخ الإنجاز المستهدف' : 'Target Completion Date'}** | ${analytics.timeline.targetDate || (isArabic ? 'غير محدد' : 'Unspecified')} |\n`;
  md += `| **${isArabic ? 'المدة المخططة' : 'Planned Duration'}** | ${analytics.timeline.totalDays} ${isArabic ? 'يوماً' : 'days'} |\n`;
  md += `| **${isArabic ? 'الأيام المنقضية / المتبقية' : 'Days Elapsed / Remaining'}** | ${analytics.timeline.daysElapsed} ${isArabic ? 'مضت' : 'elapsed'} / ${analytics.timeline.daysRemaining} ${isArabic ? 'متبقية' : 'remaining'} |\n`;
  md += `| **${isArabic ? 'نسبة مرور الوقت' : 'Timeline Progress'}** | ${analytics.timeline.timeProgressPercent}% |\n`;
  md += `| **${isArabic ? 'النقاط المحققة / المستهدفة' : 'Points Earned / Target'}** | **+${analytics.points.current.toLocaleString()}** / ${analytics.points.target.toLocaleString()} pts (**${analytics.points.progressPercent}%**) |\n`;
  md += `| **${isArabic ? 'السرعة الفعلية / السرعة المطلوبة' : 'Pace: Actual vs Required'}** | ${analytics.timeline.pointsVelocityActual} ${isArabic ? 'نقطة/يوم' : 'pts/day'} (${isArabic ? 'المطلوب:' : 'Required:'} ${analytics.timeline.pointsVelocityRequired} ${isArabic ? 'نقطة/يوم' : 'pts/day'}) |\n`;
  md += `| **${isArabic ? 'تقييم وتيرة الإنجاز' : 'Pace Evaluation'}** | **${formatPaceLabel(analytics.timeline.paceStatus)}** |\n`;

  const freezesUsed = goal.streak_freezes ? goal.streak_freezes.length : 0;
  md += `| **${isArabic ? 'تجميدات السلسلة المستخدمة' : 'Streak Freezes Used'}** | ${freezesUsed} ${isArabic ? 'تجميد' : 'freezes'} |\n`;

  if (reminders.length > 0) {
    const r = reminders[0];
    md += `| **${isArabic ? 'إعدادات التذكير اليومي' : 'Daily Reminder Setting'}** | ${r.reminder_time} (${r.enabled ? (isArabic ? 'مفعّل' : 'Active') : (isArabic ? 'معطّل' : 'Disabled')}) |\n`;
  }

  md += `\n---\n\n`;

  // 2. STRATEGIC VISION & AI SUMMARY
  md += `## 🧭 ${isArabic ? '٢. الرؤية الاستراتيجية وخطة الذكاء الاصطناعي' : '2. Strategic Vision & AI Plan'}\n\n`;
  if (goal.ai_summary && goal.ai_summary.trim()) {
    md += `> 💡 **${isArabic ? 'الرؤية المعمارية للهدف:' : 'Architectural Overview:'}**\n>\n`;
    md += `> ${goal.ai_summary.trim().replace(/\n/g, '\n> ')}\n\n`;
  } else {
    md += `*${isArabic ? 'لم يتم تسجيل ملخص استراتيجي نصي لهذا الهدف.' : 'No text summary was recorded for this goal.'}*\n\n`;
  }
  md += `---\n\n`;

  // 3. FULL TASK HIERARCHY
  md += `## 🏗️ ${isArabic ? '٣. الهيكل التنفيذي للمهام وشروط الإنجاز (من الألف إلى الياء)' : '3. Complete Task Architecture & Hierarchy'}\n\n`;
  md += `> **${isArabic ? 'ملخص الالتزام الزمني:' : 'Time Commitment Summary:'}** ` +
    `${analytics.tasksSummary.mainTasksCount} ${isArabic ? 'مهام رئيسية' : 'Main tasks'} | ` +
    `${analytics.tasksSummary.subtasksCount} ${isArabic ? 'مهام فرعية' : 'Subtasks'} | ` +
    `${analytics.tasksSummary.dailyMinutesCommitment} ${isArabic ? 'دقيقة يومياً' : 'daily minutes'} | ` +
    `${analytics.tasksSummary.weeklyMinutesCommitment} ${isArabic ? 'دقيقة أسبوعياً' : 'weekly minutes'}\n\n`;

  const mainTasks = tasks.filter((t) => (t.task_type || 'main') === 'main');
  const subTasksByParent = tasks.reduce<Record<string, typeof tasks>>((acc, t) => {
    if (t.parent_task_id) {
      if (!acc[t.parent_task_id]) acc[t.parent_task_id] = [];
      acc[t.parent_task_id].push(t);
    }
    return acc;
  }, {});

  if (mainTasks.length === 0 && tasks.length === 0) {
    md += `*${isArabic ? 'لا توجد مهام محددة لهذا الهدف.' : 'No tasks defined for this goal.'}*\n\n`;
  } else {
    const listToRender = mainTasks.length > 0 ? mainTasks : tasks;
    listToRender.forEach((mt, idx) => {
      const taskStat = analytics.checkinsSummary.perTaskStats.find((s) => s.taskId === mt.id);
      const subs = subTasksByParent[mt.id] || [];
      const freqLabel = mt.frequency === 'weekly' ? (isArabic ? 'أسبوعية' : 'Weekly') : (isArabic ? 'يومية' : 'Daily');
      const scheduleText = formatWeekdays(mt.schedule_days);

      md += `### ${idx + 1}. ${mt.task_description}\n\n`;
      md += `- **${isArabic ? 'النوع والدورية' : 'Type & Frequency'}**: ${isArabic ? 'مهمة رئيسية' : 'Main Task'} [${freqLabel}]\n`;
      md += `- **${isArabic ? 'أيام التنفيذ المجدولة' : 'Scheduled Days'}**: ${scheduleText}\n`;
      md += `- **${isArabic ? 'الوزن النسبي والأثر' : 'Impact Weight'}**: ${mt.impact_weight || 1} / 5\n`;
      md += `- **${isArabic ? 'الوقت المقدر' : 'Estimated Time'}**: ${mt.time_required_minutes || 0} ${isArabic ? 'دقيقة' : 'minutes'}\n`;

      if (mt.completion_criteria && mt.completion_criteria.trim()) {
        md += `- **${isArabic ? 'معيار وشروط الإنجاز الدقيقة' : 'Completion Criteria'}**: ${mt.completion_criteria}\n`;
      }

      if (mt.mini_version && mt.mini_version.trim()) {
        md += `- **${isArabic ? 'النسخة المصغرة للأيام الصعبة (Mini Version)' : 'Emergency Mini Version'}**: ⚡ *${mt.mini_version}*\n`;
      }

      if (taskStat && taskStat.total > 0) {
        md += `- **${isArabic ? 'إحصائيات إنجاز هذه المهمة' : 'Task Execution Stats'}**: ` +
          `${isArabic ? 'أُنجزت' : 'Completed'} **${taskStat.completed}** / ${taskStat.total} ${isArabic ? 'مرة' : 'times'} ` +
          `(${taskStat.adherenceRate}%) | ` +
          `${isArabic ? 'كاملة:' : 'Full:'} ${taskStat.full} | ` +
          `${isArabic ? 'مصغرة:' : 'Mini:'} ${taskStat.mini} | ` +
          `${isArabic ? 'تخطي:' : 'Skipped:'} ${taskStat.skipped}\n`;
      }

      if (subs.length > 0) {
        md += `\n**${isArabic ? 'المهام الفرعية التابعة:' : 'Subtasks under this task:'}**\n`;
        subs.forEach((st) => {
          const sFreq = st.frequency === 'weekly' ? (isArabic ? 'أسبوعي' : 'Weekly') : (isArabic ? 'يومي' : 'Daily');
          const sTime = st.time_required_minutes ? ` (~${st.time_required_minutes} ${isArabic ? 'دقيقة' : 'min'})` : '';
          md += `  - [ ] **${st.task_description}** [${sFreq}${sTime}]\n`;
          if (st.completion_criteria) {
            md += `    - *${isArabic ? 'المعيار' : 'Criteria'}*: ${st.completion_criteria}\n`;
          }
          if (st.mini_version) {
            md += `    - *${isArabic ? 'النسخة المصغرة' : 'Mini version'}*: ⚡ ${st.mini_version}\n`;
          }
        });
      }

      md += `\n`;
    });
  }

  md += `---\n\n`;

  // 4. CHECK-INS & EXECUTION ANALYTICS
  md += `## 📊 ${isArabic ? '٤. سجل التحقق والتنفيذ الميداني' : '4. Check-ins & Execution Analytics'}\n\n`;
  md += `- **${isArabic ? 'إجمالي تسجيلات التحقق' : 'Total Check-in Records'}**: ${analytics.checkinsSummary.totalCheckins}\n`;
  md += `- **${isArabic ? 'المهام المنجزة بنجاح' : 'Tasks Completed'}**: **${analytics.checkinsSummary.completedTotal}** ` +
    `(${analytics.checkinsSummary.overallAdherenceRate}% ${isArabic ? 'معدل الالتزام العام' : 'Overall Adherence'})\n`;
  md += `  - ${isArabic ? 'وضع الإنجاز الكامل (Full):' : 'Full Mode completions:'} ${analytics.checkinsSummary.completedFull}\n`;
  md += `  - ${isArabic ? 'وضع الإنجاز المصغر (Mini):' : 'Mini Mode completions:'} ${analytics.checkinsSummary.completedMini}\n`;
  md += `- **${isArabic ? 'إجمالي مرات التخطي' : 'Total Tasks Skipped'}**: ${analytics.checkinsSummary.skippedTotal}\n`;

  if (analytics.checkinsSummary.skippedTotal > 0) {
    md += `\n**${isArabic ? 'تحليل أسباب التخطي المسجلة:' : 'Skip Reasons Breakdown:'}**\n`;
    md += `| ${isArabic ? 'السبب' : 'Reason'} | ${isArabic ? 'العدد' : 'Count'} |\n`;
    md += `| :--- | :--- |\n`;
    md += `| ${isArabic ? 'ضيق الوقت (no_time)' : 'No time'} | ${analytics.checkinsSummary.skipReasons.no_time} |\n`;
    md += `| ${isArabic ? 'المهمة صعبة أو شاقة (too_hard)' : 'Too hard'} | ${analytics.checkinsSummary.skipReasons.too_hard} |\n`;
    md += `| ${isArabic ? 'المعيار غير واضح (unclear)' : 'Unclear criteria'} | ${analytics.checkinsSummary.skipReasons.unclear} |\n`;
    md += `| ${isArabic ? 'انعدام الرغبة أو المزاج (no_mood)' : 'No mood'} | ${analytics.checkinsSummary.skipReasons.no_mood} |\n`;
  }

  if (checkins.length > 0) {
    md += `\n### ${isArabic ? 'جدول آخر التحققات اليومية المسجلة:' : 'Recent Recorded Check-ins:'}\n\n`;
    md += `| ${isArabic ? 'التاريخ' : 'Date'} | ${isArabic ? 'المهمة' : 'Task'} | ${isArabic ? 'الحالة' : 'Status'} | ${isArabic ? 'الوضع' : 'Mode'} | ${isArabic ? 'سبب التخطي' : 'Skip Reason'} |\n`;
    md += `| :--- | :--- | :--- | :--- | :--- |\n`;
    checkins.slice(0, 25).forEach((c) => {
      const taskObj = tasks.find((t) => t.id === c.task_id);
      const taskTitle = taskObj ? taskObj.task_description : c.task_id.slice(0, 8);
      const statusStr = c.completed ? (isArabic ? '✅ منجز' : '✅ Done') : (isArabic ? '❌ تخطي' : '❌ Skipped');
      const modeStr = c.completed_mode === 'mini' ? (isArabic ? '⚡ مصغر' : '⚡ Mini') : (c.completed ? (isArabic ? 'كامل' : 'Full') : '-');
      const reasonStr = c.skip_reason || '-';
      md += `| ${c.period_start || c.checkin_date} | ${taskTitle} | ${statusStr} | ${modeStr} | ${reasonStr} |\n`;
    });
  } else {
    md += `\n*${isArabic ? 'لم يتم تسجيل تحققات يومية بعد لهذا الهدف.' : 'No check-in records have been logged yet for this goal.'}*\n`;
  }

  md += `\n---\n\n`;

  // 5. ALL DAILY LOGS & PROGRESS EVALUATIONS
  md += `## 📝 ${isArabic ? '٥. أرشيف السجلات اليومية وتقييمات الذكاء الاصطناعي (من اليوم الأول إلى النهاية)' : '5. Complete Daily Progress Logs & AI Evaluations'}\n\n`;
  md += `> **${isArabic ? 'إحصائيات السجلات:' : 'Logs Statistics:'}** ` +
    `${analytics.logsSummary.totalLogs} ${isArabic ? 'تقارير يومية مسجلة' : 'Daily logs recorded'} | ` +
    `${isArabic ? 'متوسط التقييم:' : 'Average Score:'} **${analytics.logsSummary.averageScore} / 100** | ` +
    `${isArabic ? 'أعلى تقييم:' : 'Highest:'} ${analytics.logsSummary.highestScore} / 100\n\n`;

  if (dailyLogs.length === 0) {
    md += `*${isArabic ? 'لم يتم تسجيل تقارير يومية لهذا الهدف بعد.' : 'No daily logs recorded yet for this goal.'}*\n\n`;
  } else {
    dailyLogs.forEach((log, lIdx) => {
      const dateStr = new Date(log.created_at).toLocaleDateString(isArabic ? 'ar-SA' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
      const scoreLabel = log.ai_score !== null && log.ai_score !== undefined
        ? `${log.ai_score} / 100`
        : (isArabic ? 'بدون تقييم' : 'Unrated');

      md += `### 📅 ${dateStr} (#${dailyLogs.length - lIdx}) — ${scoreLabel}\n\n`;

      if (log.user_input && log.user_input.trim()) {
        md += `**${isArabic ? 'تقرير المستخدم المكتوب:' : 'User Daily Report:'}**\n`;
        md += `> ${log.user_input.trim().replace(/\n/g, '\n> ')}\n\n`;
      }

      if (log.ai_feedback && log.ai_feedback.trim()) {
        md += `**${isArabic ? 'تقييم وتحليل الذكاء الاصطناعي:' : 'AI Evaluation & Feedback:'}**\n`;
        md += `> 🤖 ${log.ai_feedback.trim().replace(/\n/g, '\n> ')}\n\n`;
      }

      if (log.coaching_message && log.coaching_message.trim()) {
        md += `**${isArabic ? 'توجيه الكوتش الذكي:' : 'AI Coaching Insight:'}**\n`;
        md += `> 💬 *${log.coaching_message.trim().replace(/\n/g, '\n> ')}*\n\n`;
      }

      md += `---\n\n`;
    });
  }

  // 6. DAILY STRATEGIC FOCUS SESSIONS
  md += `## 🎯 ${isArabic ? '٦. سجل جلسات التركيز والاستشارات الاستراتيجية اليومية' : '6. Daily Strategic Focus & Coaching Log'}\n\n`;
  md += `> **${isArabic ? 'ملخص الجلسات:' : 'Focus Sessions Summary:'}** ` +
    `${analytics.focusSummary.totalQuestions} ${isArabic ? 'أسئلة توجيهية' : 'Questions'} | ` +
    `${analytics.focusSummary.answeredCount} ${isArabic ? 'تمت الإجابة عليها' : 'Answered'} | ` +
    `${analytics.focusSummary.pendingCount} ${isArabic ? 'قيد الانتظار' : 'Pending'}\n\n`;

  if (dailyFocusAnswers.length === 0) {
    md += `*${isArabic ? 'لا توجد جلسات تركيز مسجلة لهذا الهدف.' : 'No daily focus sessions recorded for this goal.'}*\n\n`;
  } else {
    dailyFocusAnswers.forEach((fa) => {
      md += `### 💡 ${fa.prompt_date} — ${fa.angle_label || (isArabic ? 'محور التركيز' : 'Focus Angle')}\n\n`;
      md += `**${isArabic ? 'السؤال الاستراتيجي:' : 'Strategic Question:'}**\n`;
      md += `> ${fa.question.replace(/\n/g, '\n> ')}\n\n`;

      if (fa.question_why) {
        md += `*${isArabic ? 'أهمية السؤال:' : 'Why it matters:'}* ${fa.question_why}\n\n`;
      }

      if (fa.answer && fa.answer.trim()) {
        md += `**${isArabic ? 'إجابة وتأملات المستخدم:' : 'User Answer & Reflections:'}**\n`;
        md += `> ✍️ ${fa.answer.trim().replace(/\n/g, '\n> ')}\n\n`;
      }

      if (fa.answer_coaching && fa.answer_coaching.trim()) {
        md += `**${isArabic ? 'توجيه الكوتش الاستراتيجي:' : 'Strategic AI Coaching:'}**\n`;
        md += `> 🧭 ${fa.answer_coaching.trim().replace(/\n/g, '\n> ')}\n\n`;
      }

      md += `\n`;
    });
  }

  md += `---\n\n`;

  // 7. WEEKLY REVIEWS & PATTERNS
  md += `## 🔄 ${isArabic ? '٧. المراجعات الأسبوعية والتطور الدوري' : '7. Weekly Retrospectives & Pattern Analysis'}\n\n`;

  if (weeklyReviews.length === 0) {
    md += `*${isArabic ? 'لم تكتمل أية مراجعة أسبوعية لهذا الهدف حتى الآن.' : 'No weekly reviews completed yet for this goal.'}*\n\n`;
  } else {
    if (analytics.reviewsSummary.positivePatterns.length > 0) {
      md += `**${isArabic ? '✨ الأنماط الإيجابية المكتشفة دورياً:' : '✨ Recurring Positive Patterns:'}**\n`;
      analytics.reviewsSummary.positivePatterns.forEach((p) => {
        md += `- ${p}\n`;
      });
      md += `\n`;
    }

    if (analytics.reviewsSummary.warningPatterns.length > 0) {
      md += `**${isArabic ? '⚠️ نقاط الاحتكاك ومناطق التحذير المكتشفة:' : '⚠️ Recurring Bottlenecks & Warnings:'}**\n`;
      analytics.reviewsSummary.warningPatterns.forEach((p) => {
        md += `- ${p}\n`;
      });
      md += `\n`;
    }

    weeklyReviews.forEach((wr) => {
      md += `### 🗓️ ${isArabic ? 'أسبوع' : 'Week of'} ${wr.week_start}\n\n`;
      if (wr.summary) {
        md += `**${isArabic ? 'الملخص:' : 'Summary:'}**\n> ${wr.summary.replace(/\n/g, '\n> ')}\n\n`;
      }
      if (wr.suggestion) {
        md += `**${isArabic ? 'توصيات الأسبوع القادم:' : 'Actionable Advice:'}**\n> 🎯 ${wr.suggestion.replace(/\n/g, '\n> ')}\n\n`;
      }
    });
  }

  md += `---\n\n`;

  // 8. CHALLENGES & MULTIPLAYER
  if (challenges.length > 0) {
    md += `## 🏆 ${isArabic ? '٨. المشاركة في التحديات الجماعية' : '8. Challenges & Multiplayer Context'}\n\n`;
    challenges.forEach((ch) => {
      md += `- **${isArabic ? 'الدور' : 'Role'}**: ${ch.role} | ` +
        `**${isArabic ? 'كود الغرفة' : 'Room Code'}**: \`${ch.room?.invite_code || '-'}\` | ` +
        `**${isArabic ? 'تاريخ الانضمام' : 'Joined'}**: ${new Date(ch.joined_at).toLocaleDateString(isArabic ? 'ar-SA' : 'en-US')}\n`;
    });
    md += `\n---\n\n`;
  }

  // FOOTER
  md += `*${isArabic ? 'تم إنشاء وتصدير هذا التقرير الشامل تلقائياً بواسطة نظام METRIX لإدارة الأهداف والإنتاجية.' : 'This comprehensive dossier was automatically generated by METRIX Goal Performance System.'}*\n`;

  return md;
}

/**
 * Triggers native sharing sheet with the Markdown dossier.
 */
export async function shareGoalDossier(
  markdownContent: string,
  goalTitle?: string
) {
  const cleanTitle = (goalTitle || 'METRIX-Goal')
    .trim()
    .replace(/[/\\?%*:|"<>]/g, '-')
    .slice(0, 50);

  return await Share.share({
    title: `${cleanTitle} - METRIX Dossier`,
    message: markdownContent,
  });
}

/**
 * Alias for sharing goal markdown.
 */
export async function shareGoalMarkdown(
  goalTitle: string,
  markdownContent: string
) {
  return shareGoalDossier(markdownContent, goalTitle);
}

/**
 * Direct export pipeline: fetches from Supabase, generates dossier, and opens native share sheet.
 */
export async function exportGoalMarkdownDirect(
  supabase: SupabaseClient,
  goal: { id: string; title: string },
  isArabic: boolean = true
) {
  const fullData = await fetchFullGoalExportData(supabase, goal.id);
  const markdown = generateGoalMarkdownDossier(fullData, isArabic);
  return await shareGoalDossier(markdown, goal.title);
}

/**
 * Alias combining export and share.
 */
export async function exportAndShareGoal(
  supabase: SupabaseClient,
  goal: { id: string; title: string },
  isArabic: boolean = true
) {
  return exportGoalMarkdownDirect(supabase, goal, isArabic);
}
