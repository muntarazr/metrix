import type { TaskRow } from '@/lib/task-hierarchy';

export type DailyFocusSuggestionTarget = 'main' | 'sub';

export interface DailyFocusGoalContext {
  id: string;
  title: string;
  ai_summary?: string;
  created_at?: string;
  current_points?: number;
  target_points?: number;
}

export interface DailyFocusLogContext {
  created_at: string;
  user_input?: string | null;
  ai_score?: number | null;
  ai_feedback?: string | null;
  breakdown?: unknown;
}

export interface DailyFocusHistoryItem {
  prompt_date: string;
  question: string;
  answer: string;
  answer_coaching?: string | null;
  answered_at?: string | null;
}

export interface DailyFocusEntryRow {
  id: string;
  goal_id: string;
  user_id?: string;
  prompt_date: string;
  angle_label?: string | null;
  question: string;
  question_why?: string | null;
  answer?: string | null;
  answer_coaching?: string | null;
  suggestions?: unknown;
  created_at?: string;
  updated_at?: string;
  answered_at?: string | null;
}

export type DailyFocusSupportType = 'goal_task' | 'external_booster' | 'task_adjustment';
export type DailyFocusChangeType = 'modify_task' | 'add_task' | 'remove_task' | 'adjust_timeline';

export interface TaskFieldChanges {
  time_required_minutes?: number | null;
  completion_criteria?: string | null;
  frequency?: 'daily' | 'weekly' | null;
  schedule_days?: number[] | null;
  impact_weight?: number | null;
}

export interface DailyFocusSuggestion {
  id: string;
  change_type: DailyFocusChangeType;
  title: string;
  action_summary?: string;
  reason: string;
  completion_criteria?: string;
  emoji: string;
  frequency: 'daily' | 'weekly';
  impact_weight: number;
  target_type: DailyFocusSuggestionTarget;
  parent_task_id: string | null;
  target_task_id?: string | null;
  target_task_title?: string | null;
  support_type: DailyFocusSupportType;
  time_required_minutes?: number | null;
  adjusted_time_required?: number | null;
  changes?: TaskFieldChanges;
  status?: 'pending' | 'applied' | 'rejected';
  rejection_reason?: string;
}

export interface DailyFocusResult {
  status: 'ok' | 'refused';
  date: string;
  angle_label: string;
  question: string;
  question_why: string;
  answer_coaching: string;
  quick_options?: string[];
  suggestions: DailyFocusSuggestion[];
  suggestions_unlocked: boolean;
  answered_days_count: number;
  required_answer_days: number;
  logged_days_count?: number;
  required_logged_days?: number;
  safe_redirection?: {
    message?: string;
    alternatives?: string[];
  };
}

export interface DailyFocusSession extends DailyFocusResult {
  id?: string;
  answer: string;
  answered_at: string | null;
  addedSuggestionIds: string[];
  appliedSuggestionIds: string[];
  rejectedSuggestionIds: string[];
}

export interface DailyFocusRequestPayload {
  goal: DailyFocusGoalContext;
  tasks: TaskRow[];
  logs?: DailyFocusLogContext[];
  history?: DailyFocusHistoryItem[];
  answer?: string;
  existingQuestion?: string;
  date?: string;
}

const DAILY_FOCUS_ID_PREFIX = 'daily-focus';
export const DAILY_FOCUS_REQUIRED_DAYS = 5;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizeFrequency(value: unknown): 'daily' | 'weekly' {
  return value === 'weekly' ? 'weekly' : 'daily';
}

function normalizeSuggestion(
  value: unknown,
  index: number,
): DailyFocusSuggestion | null {
  if (!isRecord(value)) return null;

  const rawTargetType = value.target_type;
  const targetType: DailyFocusSuggestionTarget =
    rawTargetType === 'sub' ? 'sub' : 'main';

  const title =
    typeof value.title === 'string'
      ? value.title.trim()
      : typeof value.task === 'string'
        ? value.task.trim()
        : '';

  if (!title) return null;

  const rawWeight = Number(value.impact_weight) || Number(value.weight) || 1;
  const maxWeight = targetType === 'sub' ? 5 : 10;

  const rawChangeType = value.change_type;
  const changeType: DailyFocusChangeType =
    rawChangeType === 'modify_task' ||
    rawChangeType === 'add_task' ||
    rawChangeType === 'remove_task' ||
    rawChangeType === 'adjust_timeline'
      ? rawChangeType
      : (value.target_task_id || value.support_type === 'task_adjustment')
        ? 'modify_task'
        : 'add_task';

  const rawSupport = value.support_type;
  const supportType: DailyFocusSupportType =
    changeType === 'modify_task' || rawSupport === 'task_adjustment'
      ? 'task_adjustment'
      : rawSupport === 'external_booster'
        ? 'external_booster'
        : 'goal_task';

  const targetTaskId =
    typeof value.target_task_id === 'string' && value.target_task_id.trim()
      ? value.target_task_id.trim()
      : null;

  const targetTaskTitle =
    typeof value.target_task_title === 'string' && value.target_task_title.trim()
      ? value.target_task_title.trim()
      : null;

  const actionSummary =
    typeof value.action_summary === 'string' && value.action_summary.trim()
      ? value.action_summary.trim()
      : undefined;

  let changes: TaskFieldChanges | undefined;
  if (isRecord(value.changes)) {
    changes = {
      time_required_minutes:
        typeof value.changes.time_required_minutes === 'number'
          ? Math.max(0, value.changes.time_required_minutes)
          : null,
      completion_criteria:
        typeof value.changes.completion_criteria === 'string'
          ? value.changes.completion_criteria.trim()
          : null,
      frequency:
        value.changes.frequency === 'weekly' || value.changes.frequency === 'daily'
          ? value.changes.frequency
          : null,
      schedule_days: Array.isArray(value.changes.schedule_days)
        ? value.changes.schedule_days.filter((d): d is number => typeof d === 'number')
        : null,
      impact_weight:
        typeof value.changes.impact_weight === 'number'
          ? clamp(value.changes.impact_weight, 1, maxWeight)
          : null,
    };
  }

  const adjustedTime =
    typeof value.adjusted_time_required === 'number'
      ? value.adjusted_time_required
      : changes?.time_required_minutes ?? null;

  const rawStatus = value.status;
  const status: 'pending' | 'applied' | 'rejected' =
    rawStatus === 'applied' || rawStatus === 'rejected'
      ? rawStatus
      : 'pending';

  const rejectionReason =
    typeof value.rejection_reason === 'string' && value.rejection_reason.trim()
      ? value.rejection_reason.trim()
      : undefined;

  return {
    id:
      typeof value.id === 'string' && value.id.trim()
        ? value.id.trim()
        : `${DAILY_FOCUS_ID_PREFIX}-${index + 1}`,
    change_type: changeType,
    title,
    action_summary: actionSummary,
    reason:
      typeof value.reason === 'string'
        ? value.reason.trim()
        : typeof value.why === 'string'
          ? value.why.trim()
          : '',
    completion_criteria:
      typeof value.completion_criteria === 'string'
        ? value.completion_criteria.trim()
        : changes?.completion_criteria ?? undefined,
    emoji:
      typeof value.emoji === 'string' && value.emoji.trim()
        ? value.emoji.trim()
        : changeType === 'modify_task' || supportType === 'task_adjustment'
          ? '🛠️'
          : supportType === 'external_booster'
            ? '⚡'
            : '🎯',
    frequency: normalizeFrequency(changes?.frequency ?? value.frequency),
    impact_weight: clamp(changes?.impact_weight ?? rawWeight, 1, maxWeight),
    target_type: supportType === 'external_booster' ? 'main' : targetType,
    parent_task_id:
      supportType === 'external_booster'
        ? null
        : targetType === 'sub' && typeof value.parent_task_id === 'string'
          ? value.parent_task_id
          : null,
    target_task_id: targetTaskId,
    target_task_title: targetTaskTitle,
    support_type: supportType,
    time_required_minutes: adjustedTime,
    adjusted_time_required: adjustedTime,
    changes,
    status,
    rejection_reason: rejectionReason,
  };
}

export function normalizeDailyFocusResult(
  value: unknown,
  fallbackDate: string,
): DailyFocusResult | null {
  if (!isRecord(value)) return null;

  const status = value.status === 'refused' ? 'refused' : 'ok';
  const question =
    typeof value.question === 'string' ? value.question.trim() : '';

  if (!question && status === 'ok') return null;

  const suggestionsSource = Array.isArray(value.suggestions)
    ? value.suggestions
    : Array.isArray(value.suggested_tasks)
      ? value.suggested_tasks
      : isRecord(value.suggestions) && Array.isArray(value.suggestions.items)
        ? value.suggestions.items
        : [];

  const rawQuickOptions = Array.isArray(value.quick_options)
    ? value.quick_options
    : Array.isArray(value.options)
      ? value.options
      : isRecord(value.suggestions) && Array.isArray(value.suggestions.quick_options)
        ? value.suggestions.quick_options
        : [];

  const quick_options = rawQuickOptions
    .filter((opt): opt is string => typeof opt === 'string' && opt.trim().length > 0)
    .map((opt) => opt.trim());

  return {
    status,
    date:
      typeof value.date === 'string' && value.date.trim()
        ? value.date.trim()
        : fallbackDate,
    angle_label:
      typeof value.angle_label === 'string' ? value.angle_label.trim() : '',
    question,
    question_why:
      typeof value.question_why === 'string'
        ? value.question_why.trim()
        : typeof value.why_this_question === 'string'
          ? value.why_this_question.trim()
          : '',
    answer_coaching:
      typeof value.answer_coaching === 'string'
        ? value.answer_coaching.trim()
        : '',
    quick_options,
    suggestions_unlocked: Boolean(value.suggestions_unlocked),
    answered_days_count: Math.max(0, Number(value.answered_days_count) || 0),
    required_answer_days: Math.max(
      1,
      Number(value.required_answer_days) || DAILY_FOCUS_REQUIRED_DAYS,
    ),
    logged_days_count:
      typeof value.logged_days_count === 'number'
        ? Math.max(0, value.logged_days_count)
        : undefined,
    required_logged_days:
      typeof value.required_logged_days === 'number'
        ? Math.max(1, value.required_logged_days)
        : DAILY_FOCUS_REQUIRED_DAYS,
    suggestions: suggestionsSource
      .map((item, index) => normalizeSuggestion(item, index))
      .filter((item): item is DailyFocusSuggestion => Boolean(item)),
    safe_redirection: isRecord(value.safe_redirection)
      ? {
          message:
            typeof value.safe_redirection.message === 'string'
              ? value.safe_redirection.message
              : undefined,
          alternatives: Array.isArray(value.safe_redirection.alternatives)
            ? value.safe_redirection.alternatives.filter(
                (item): item is string => typeof item === 'string',
              )
            : undefined,
        }
      : undefined,
  };
}

export function normalizeDailyFocusSession(
  value: unknown,
): DailyFocusSession | null {
  if (!isRecord(value)) return null;

  const result = normalizeDailyFocusResult(value, '');
  if (!result) return null;

  const appliedIds = Array.isArray(value.appliedSuggestionIds)
    ? value.appliedSuggestionIds.filter(
        (item): item is string => typeof item === 'string',
      )
    : Array.isArray(value.addedSuggestionIds)
      ? value.addedSuggestionIds.filter(
          (item): item is string => typeof item === 'string',
        )
      : [];

  const rejectedIds = Array.isArray(value.rejectedSuggestionIds)
    ? value.rejectedSuggestionIds.filter(
        (item): item is string => typeof item === 'string',
      )
    : [];

  return {
    ...result,
    id: typeof value.id === 'string' ? value.id : undefined,
    answer: typeof value.answer === 'string' ? value.answer : '',
    answered_at:
      typeof value.answered_at === 'string' ? value.answered_at : null,
    addedSuggestionIds: appliedIds,
    appliedSuggestionIds: appliedIds,
    rejectedSuggestionIds: rejectedIds,
  };
}

export function normalizeDailyFocusEntryRow(
  value: unknown,
): DailyFocusEntryRow | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || typeof value.goal_id !== 'string') return null;
  if (typeof value.prompt_date !== 'string' || typeof value.question !== 'string') return null;

  return {
    id: value.id,
    goal_id: value.goal_id,
    user_id: typeof value.user_id === 'string' ? value.user_id : undefined,
    prompt_date: value.prompt_date,
    angle_label: typeof value.angle_label === 'string' ? value.angle_label : null,
    question: value.question,
    question_why: typeof value.question_why === 'string' ? value.question_why : null,
    answer: typeof value.answer === 'string' ? value.answer : null,
    answer_coaching:
      typeof value.answer_coaching === 'string' ? value.answer_coaching : null,
    suggestions: value.suggestions,
    created_at: typeof value.created_at === 'string' ? value.created_at : undefined,
    updated_at: typeof value.updated_at === 'string' ? value.updated_at : undefined,
    answered_at: typeof value.answered_at === 'string' ? value.answered_at : null,
  };
}

export function buildDailyFocusSessionFromRow(
  row: DailyFocusEntryRow,
  options?: {
    answeredDaysCount?: number;
    loggedDaysCount?: number;
    requiredAnswerDays?: number;
    requiredLoggedDays?: number;
  },
): DailyFocusSession {
  let rawSuggestions: unknown[] = [];
  let quickOptions: string[] = [];

  let appliedIds: string[] = [];
  let rejectedIds: string[] = [];
  let rejectedReasons: Record<string, string> = {};

  if (Array.isArray(row.suggestions)) {
    rawSuggestions = row.suggestions;
  } else if (isRecord(row.suggestions)) {
    if (Array.isArray(row.suggestions.items)) {
      rawSuggestions = row.suggestions.items;
    } else if (Array.isArray(row.suggestions.suggestions)) {
      rawSuggestions = row.suggestions.suggestions;
    }
    if (Array.isArray(row.suggestions.quick_options)) {
      quickOptions = row.suggestions.quick_options
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim());
    }
    if (Array.isArray(row.suggestions.applied_ids)) {
      appliedIds = row.suggestions.applied_ids.filter((item): item is string => typeof item === 'string');
    } else if (Array.isArray(row.suggestions.addedSuggestionIds)) {
      appliedIds = row.suggestions.addedSuggestionIds.filter((item): item is string => typeof item === 'string');
    }
    if (Array.isArray(row.suggestions.rejected_ids)) {
      rejectedIds = row.suggestions.rejected_ids.filter((item): item is string => typeof item === 'string');
    }
    if (isRecord(row.suggestions.rejected_reasons)) {
      rejectedReasons = Object.entries(row.suggestions.rejected_reasons).reduce<Record<string, string>>(
        (acc, [key, val]) => {
          if (typeof val === 'string' && val.trim()) {
            acc[key] = val.trim();
          }
          return acc;
        },
        {},
      );
    }
  }

  const normalizedSuggestions = rawSuggestions
    .map((item, index) => {
      const suggestion = normalizeSuggestion(item, index);
      if (!suggestion) return null;
      if (appliedIds.includes(suggestion.id)) {
        suggestion.status = 'applied';
      } else if (rejectedIds.includes(suggestion.id)) {
        suggestion.status = 'rejected';
        if (rejectedReasons[suggestion.id]) {
          suggestion.rejection_reason = rejectedReasons[suggestion.id];
        }
      }
      return suggestion;
    })
    .filter((item): item is DailyFocusSuggestion => Boolean(item));

  const requiredAnswerDays = Math.max(
    1,
    options?.requiredAnswerDays || DAILY_FOCUS_REQUIRED_DAYS,
  );
  const requiredLoggedDays = Math.max(
    1,
    options?.requiredLoggedDays || DAILY_FOCUS_REQUIRED_DAYS,
  );
  const answeredDaysCount = Math.max(0, options?.answeredDaysCount || 0);
  const loggedDaysCount = Math.max(0, options?.loggedDaysCount || 0);

  return {
    id: row.id,
    status: 'ok',
    date: row.prompt_date,
    angle_label: row.angle_label || '',
    question: row.question,
    question_why: row.question_why || '',
    answer_coaching: row.answer_coaching || '',
    quick_options: quickOptions,
    suggestions: normalizedSuggestions,
    suggestions_unlocked:
      answeredDaysCount >= requiredAnswerDays &&
      loggedDaysCount >= requiredLoggedDays,
    answered_days_count: answeredDaysCount,
    required_answer_days: requiredAnswerDays,
    logged_days_count: loggedDaysCount,
    required_logged_days: requiredLoggedDays,
    answer: row.answer || '',
    answered_at: row.answered_at || null,
    addedSuggestionIds: appliedIds,
    appliedSuggestionIds: appliedIds,
    rejectedSuggestionIds: rejectedIds,
  };
}

export function buildDailyFocusHistory(
  rows: DailyFocusEntryRow[],
): DailyFocusHistoryItem[] {
  return rows
    .filter((row) => row.answer && row.answered_at)
    .map((row) => ({
      prompt_date: row.prompt_date,
      question: row.question,
      answer: row.answer || '',
      answer_coaching: row.answer_coaching || null,
      answered_at: row.answered_at || null,
    }));
}

export function compactDailyFocusLogs(logs: DailyFocusLogContext[]) {
  return logs.slice(0, 8).map((log) => ({
    created_at: log.created_at,
    ai_score: log.ai_score ?? null,
    ai_feedback: log.ai_feedback ?? null,
    user_input: typeof log.user_input === 'string' ? log.user_input.slice(0, 400) : '',
  }));
}
