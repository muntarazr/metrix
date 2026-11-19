// tests/e2e/helpers/fixtures.mjs

export const DESIGN_TOKENS = {
  colors: {
    darkCanvas: '#060606',
    raisedSurface: '#121215',
    cardSurface: '#17171c',
    primaryAccent: '#0097b2',
    accentHover: '#00b4d8',
    successAccent: '#00df81',
    dangerAccent: '#ff4a6e',
    mutedText: '#8e8ea0',
    primaryText: '#f4f4f5',
    borderDefault: '#26262a',
  },
  typography: {
    fontArabic: 'IBM Plex Sans Arabic',
    fontEnglish: 'Plus Jakarta Sans',
  },
  spacing: {
    orbitDockHeight: 64,
    touchTargetMin: 44,
  },
};

export const SAMPLE_GOAL = {
  id: 'goal-e2e-001',
  user_id: 'usr-e2e-456',
  title: 'Master React Native Architecture',
  category: 'tech',
  total_points: 1000,
  current_points: 150,
  target_date: '2026-12-31',
  is_pinned: true,
  created_at: new Date().toISOString(),
};

export const SAMPLE_SUB_LAYERS = [
  {
    id: 'layer-main-1',
    goal_id: 'goal-e2e-001',
    title: 'Core Expo Router Navigation',
    weight: 10,
    order_index: 0,
    parent_task_id: null,
    frequency: 'daily',
  },
  {
    id: 'layer-sub-1',
    goal_id: 'goal-e2e-001',
    title: 'Implement Orbit Dock tab routes',
    weight: 5,
    order_index: 0,
    parent_task_id: 'layer-main-1',
    frequency: 'daily',
  },
  {
    id: 'layer-sub-2',
    goal_id: 'goal-e2e-001',
    title: 'Configure auth gate redirect',
    weight: 4,
    order_index: 1,
    parent_task_id: 'layer-main-1',
    frequency: 'daily',
  },
  {
    id: 'layer-mini-1',
    goal_id: 'goal-e2e-001',
    title: 'Test deep link URL scheme',
    weight: 2,
    order_index: 2,
    parent_task_id: 'layer-main-1',
    frequency: 'daily',
    is_two_minute_task: true,
  },
];

export const SAMPLE_DAILY_LOG = {
  id: 'log-e2e-001',
  user_id: 'usr-e2e-456',
  goal_id: 'goal-e2e-001',
  log_date: new Date().toISOString().split('T')[0],
  completed_task_ids: ['layer-sub-1', 'layer-mini-1'],
  points_awarded: 7,
  voice_note_url: 'https://xxx.supabase.co/storage/v1/object/public/voice-notes/sample.m4a',
  text_content: 'Successfully built the Orbit Dock navigation bar with safe-area support.',
  ai_evaluation: {
    score: 85,
    feedback: 'High momentum! Great architecture consistency.',
    streak_held: true,
  },
};

export const SAMPLE_DUEL = {
  id: 'duel-e2e-001',
  code: 'METRIX7799',
  creator_id: 'usr-e2e-456',
  opponent_id: 'usr-e2e-789',
  goal_id: 'goal-e2e-001',
  creator_points: 45,
  opponent_points: 30,
  status: 'active',
  created_at: new Date().toISOString(),
};

export function validateGoalSchema(goal) {
  const required = ['id', 'user_id', 'title', 'category', 'total_points', 'current_points', 'target_date'];
  for (const field of required) {
    if (goal[field] === undefined || goal[field] === null) {
      return { valid: false, error: `Missing required field: ${field}` };
    }
  }
  if (typeof goal.total_points !== 'number' || goal.total_points <= 0) {
    return { valid: false, error: 'total_points must be a positive number' };
  }
  return { valid: true };
}

export function validateTaskLayerSchema(layer) {
  const required = ['id', 'goal_id', 'title', 'weight', 'order_index'];
  for (const field of required) {
    if (layer[field] === undefined || layer[field] === null) {
      return { valid: false, error: `Missing required field: ${field}` };
    }
  }
  if (typeof layer.weight !== 'number' || layer.weight <= 0) {
    return { valid: false, error: 'weight must be a positive number' };
  }
  return { valid: true };
}
