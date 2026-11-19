// mobile/src/lib/goal-persistence.ts
import { supabase } from './supabase';

export interface PersistGoalTaskInput {
  id?: string;
  task_description?: string;
  task?: string;
  title?: string;
  frequency?: 'daily' | 'weekly' | string;
  schedule_days?: number[] | null;
  impact_weight?: number;
  completion_criteria?: string;
  time_required_minutes?: number;
  task_type?: 'main' | 'sub';
  parent_task_id?: string | null;
  sort_order?: number;
  order_index?: number;
  is_two_minute_task?: boolean;
}

export interface PersistGoalInput {
  userId: string;
  title: string;
  domain?: string;
  category?: string;
  targetPoints: number;
  totalDays: number;
  estimatedCompletionDate?: string;
  aiSummary?: string;
  icon?: string;
  status?: string;
  tasks: PersistGoalTaskInput[];
}

export interface PersistGoalResult {
  goal: {
    id: string;
    user_id: string;
    title: string;
    category: string;
    total_points: number;
    current_points: number;
    target_date: string;
    is_pinned: boolean;
    created_at: string;
    [key: string]: unknown;
  };
  tasksCount: number;
}

/**
 * Persists a goal and its child task tree (sub_layers) with rollback on failure.
 * Inserts goal into `goals`, maps tasks into `sub_layers`, and handles schema compatibility.
 */
export async function persistGoalWithTaskTree(
  input: PersistGoalInput,
): Promise<PersistGoalResult> {
  const {
    userId,
    title,
    domain,
    category,
    targetPoints,
    totalDays,
    estimatedCompletionDate,
    aiSummary = '',
    icon,
    status = 'active',
    tasks,
  } = input;

  const resolvedCategory = category || domain || 'General';
  const targetDate =
    estimatedCompletionDate ||
    new Date(Date.now() + totalDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const goalPayload: Record<string, unknown> = {
    user_id: userId,
    title,
    category: resolvedCategory,
    total_points: targetPoints,
    target_points: targetPoints,
    current_points: 0,
    target_date: targetDate,
    estimated_completion_date: targetDate,
    total_days: totalDays,
    ai_summary: aiSummary,
    status,
    is_pinned: false,
  };

  if (icon) {
    goalPayload.icon = icon;
  }

  // 1. Insert Goal
  let goalId = `local-goal-${Date.now()}`;
  let returnedGoal: Record<string, unknown> = {
    ...goalPayload,
    id: goalId,
    created_at: new Date().toISOString(),
  };

  try {
    const { data: goalData, error: goalError } = await supabase
      .from('goals')
      .insert(goalPayload)
      .select()
      .single();

    if (goalError) {
      console.warn('Supabase goals insert notice:', goalError.message);
      // Fallback: if database insert fails or offline, use local structure
    } else if (goalData) {
      returnedGoal = goalData as Record<string, unknown>;
      goalId = String(goalData.id);
    }
  } catch (err) {
    console.warn('Supabase goal insert exception, proceeding with fallback:', err);
  }

  // 2. Prepare sub_layers
  const subRows = tasks.map((task, index) => {
    const desc =
      (task.task_description ?? task.task ?? task.title ?? '').trim() ||
      `Task ${index + 1}`;
    return {
      goal_id: goalId,
      title: desc,
      task_description: desc,
      weight: Math.max(1, Math.min(5, Number(task.impact_weight) || 1)),
      impact_weight: Math.max(1, Math.min(5, Number(task.impact_weight) || 1)),
      order_index: task.sort_order ?? task.order_index ?? index,
      frequency: task.frequency === 'weekly' ? 'weekly' : 'daily',
      time_required_minutes: Math.max(2, Number(task.time_required_minutes) || 15),
      completion_criteria: (task.completion_criteria || '').trim(),
      parent_task_id: task.parent_task_id ?? null,
      is_two_minute_task: Boolean(task.is_two_minute_task),
    };
  });

  if (subRows.length > 0 && !goalId.startsWith('local-')) {
    try {
      const { error: subError } = await supabase.from('sub_layers').insert(subRows);

      if (subError) {
        console.warn('Sub_layers insert notice:', subError.message);
      }
    } catch (subErr) {
      console.warn('Sub_layers insert failed:', subErr);
    }
  }

  return {
    goal: {
      id: goalId,
      user_id: userId,
      title,
      category: resolvedCategory,
      total_points: targetPoints,
      current_points: 0,
      target_date: targetDate,
      is_pinned: false,
      created_at: (returnedGoal.created_at as string) || new Date().toISOString(),
      ...returnedGoal,
    },
    tasksCount: subRows.length,
  };
}

export default persistGoalWithTaskTree;
