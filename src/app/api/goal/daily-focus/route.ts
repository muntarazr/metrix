import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/lib/api-auth";
import { GeminiQuotaError, GeminiService } from "@/lib/gemini";
import { requireAiQuota } from "@/lib/ai-quota";
import { rejectIfContentLengthTooLarge, rejectIfJsonBodyTooLarge } from "@/lib/request-limits";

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
      goal,
      tasks = [],
      logs = [],
      history = [],
      rejectedSuggestions = [],
      loggedDaysCount,
      answer,
      existingQuestion,
      date,
      language,
    } = body;

    const quotaResponse = await requireAiQuota(auth.supabase, "gemini", "daily_focus");
    if (quotaResponse) return quotaResponse;

    const result = await GeminiService.generateDailyFocus(goal, tasks, logs, {
      answer,
      existingQuestion,
      date,
      history,
      rejectedSuggestions,
      loggedDaysCount,
      language,
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    if (error instanceof GeminiQuotaError) {
      return NextResponse.json(
        {
          error: "quota_exceeded",
          message_ar: `تم تجاوز حد الاستخدام اليومي. حاول مرة أخرى بعد ${Math.ceil(error.retryAfterSeconds / 60)} دقيقة.`,
          message_en: `Daily usage limit exceeded. Please try again in ${Math.ceil(error.retryAfterSeconds / 60)} minute(s).`,
          retryAfterSeconds: error.retryAfterSeconds,
        },
        { status: 429 },
      );
    }

    return NextResponse.json(
      { error: "Failed to generate daily focus" },
      { status: 500 },
    );
  }
}
