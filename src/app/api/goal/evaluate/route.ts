import { NextResponse, type NextRequest } from 'next/server';
import { requireUser } from '@/lib/api-auth';
import { GeminiService, GeminiQuotaError } from '@/lib/gemini';
import { requireAiQuota } from '@/lib/ai-quota';
import { rejectIfContentLengthTooLarge, rejectIfJsonBodyTooLarge } from '@/lib/request-limits';

export async function POST(req: NextRequest) {
    try {
        const auth = await requireUser(req);
        if (auth.error) return auth.error;

        const sizeGuard = rejectIfContentLengthTooLarge(req);
        if (sizeGuard) return sizeGuard;

        const body = await req.json();
        const bodyGuard = rejectIfJsonBodyTooLarge(body);
        if (bodyGuard) return bodyGuard;

        const {
            tasks,
            mainTasks = [],
            log,
            previousLogs = [],
            goalContext = {},
            calculateTimeBonus = false,
        } = body;
        const quotaResponse = await requireAiQuota(auth.supabase, 'gemini', 'evaluate');
        if (quotaResponse) return quotaResponse;

        const goalId = goalContext?.goalId || body.goalId;
        let savedAchievements: Array<{
            id: string;
            title: string;
            description?: string | null;
            points?: number | null;
        }> = [];

        if (goalId) {
            const { data: suggestions, error: suggestionsError } = await auth.supabase
                .from('goal_user_suggestions')
                .select('id, title, description, points')
                .eq('goal_id', goalId)
                .eq('user_id', auth.user.id)
                .eq('status', 'active');

            if (!suggestionsError && Array.isArray(suggestions)) {
                savedAchievements = suggestions;
            }
        }

        const result = await GeminiService.evaluateDailyLog(
            tasks,
            log,
            previousLogs,
            goalContext,
            mainTasks,
            calculateTimeBonus,
            savedAchievements,
        );
        return NextResponse.json(result);
    } catch (error: unknown) {
        if (error instanceof GeminiQuotaError) {
            return NextResponse.json({
                error: 'quota_exceeded',
                message_ar: `تم تجاوز حد الاستخدام اليومي. حاول مرة أخرى بعد ${Math.ceil(error.retryAfterSeconds / 60)} دقيقة.`,
                message_en: `Daily usage limit exceeded. Please try again in ${Math.ceil(error.retryAfterSeconds / 60)} minute(s).`,
                retryAfterSeconds: error.retryAfterSeconds
            }, { status: 429 });
        }
        console.error('API /api/goal/evaluate error:', error);
        const message = error instanceof Error ? error.message : 'Failed to evaluate log';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
