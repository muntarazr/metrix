// Set this to the deployment date when releasing 1.05.
export const ONBOARDING_RELEASE_DATE = '2026-12-02T00:00:00.000Z';
export const ONBOARDING_STAGE_KEY = 'metrix_onboarding_stage_105';
export type OnboardingStage = 'tour' | 'founder' | 'done';

const ORDER: Record<OnboardingStage, number> = { tour: 0, founder: 1, done: 2 };

export function isOnboardingStage(value: unknown): value is OnboardingStage {
  return value === 'tour' || value === 'founder' || value === 'done';
}

export function onboardingStorageKey(userId: string): string {
  return `${ONBOARDING_STAGE_KEY}:${userId}`;
}

export function resolveOnboardingStage(
  createdAt: string | undefined,
  metadata: Record<string, unknown> | undefined,
  localStage: unknown,
): OnboardingStage {
  const remoteStage = metadata?.[ONBOARDING_STAGE_KEY];
  if (isOnboardingStage(remoteStage) || isOnboardingStage(localStage)) {
    const remote = isOnboardingStage(remoteStage) ? remoteStage : 'tour';
    const local = isOnboardingStage(localStage) ? localStage : 'tour';
    return ORDER[remote] >= ORDER[local] ? remote : local;
  }
  if (metadata?.onboarding_seen) return 'done';
  const created = createdAt ? Date.parse(createdAt) : NaN;
  return Number.isFinite(created) && created >= Date.parse(ONBOARDING_RELEASE_DATE) ? 'tour' : 'done';
}
