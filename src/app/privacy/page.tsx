"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Database, Cpu, Lock, Download, Cookie, Mail, Sparkles } from "lucide-react";
import {
  applyDocumentLanguage,
  readStoredLanguage,
} from "@/lib/language";
import type { Language } from "@/lib/translations";

/**
 * Public route for METRIX Privacy Policy (/privacy).
 * Accessible without authentication.
 */
export default function PrivacyPolicyPage() {
  const [language, setLanguage] = useState<Language>("ar");

  useEffect(() => {
    const stored = readStoredLanguage();
    queueMicrotask(() => setLanguage(stored));
  }, []);

  useEffect(() => {
    applyDocumentLanguage(language);
  }, [language]);

  const isArabic = language === "ar";

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="mx-auto max-w-3xl px-4 sm:px-6 pt-[max(2rem,calc(env(safe-area-inset-top)+1rem))] pb-[max(2.5rem,calc(env(safe-area-inset-bottom)+1.5rem))] sm:py-16 text-foreground"
    >
      <Link
        href="/"
        className="inline-flex min-h-[40px] items-center gap-2 py-1 text-sm font-semibold text-primary hover:underline touch-manipulation transition-colors"
      >
        <ArrowRight className="size-4 rtl:rotate-0 ltr:rotate-180" />
        <span>{isArabic ? "العودة إلى METRIX" : "Back to METRIX"}</span>
      </Link>

      <div className="mt-6 flex flex-col gap-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          {isArabic ? "سياسة الخصوصية" : "Privacy Policy"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isArabic ? "آخر تحديث: 18 نوفمبر 2026" : "Last updated: November 18, 2026"}
        </p>
      </div>

      {isArabic ? (
        <div className="mt-8 space-y-8 leading-relaxed">
          {/* 1. Data Collected */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Database className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">1. البيانات التي نجمعها</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              نجمع الحد الأدنى من البيانات الضرورية لتقديم تجربة إنتاجية مخصصة وعالية الدقة:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>
                <strong className="text-foreground">بيانات الحساب والهوية:</strong> الاسم، عنوان البريد الإلكتروني، وصورة الحساب المسترجعة عبر مزود المصادقة (Supabase Auth / Google OAuth).
              </li>
              <li>
                <strong className="text-foreground">بيانات الأهداف والإنتاجية:</strong> عناوين الأهداف، التفاصيل، المهام المجدولة، إجابات أسئلة التركيز والتأمل اليومي، وسجلات الإنجاز اليومية (Logs).
              </li>
              <li>
                <strong className="text-foreground">مقاييس الأداء والإحصاءات:</strong> النقاط المحتسبة، سلاسل الاستمرارية (Streaks)، ودرجات الالتزام بالتحديات.
              </li>
              <li>
                <strong className="text-foreground">الوسائط الاختيارية:</strong> صور التوثيق لمراحل الإنجاز (Milestone images) والتسجيلات الصوتية اللحظية (Voice notes).
              </li>
              <li>
                <strong className="text-foreground">البيانات التقنية والجلسات:</strong> نوع المتصفح، نظام التشغيل، عنوان البروتوكول ومعرف الجلسة لضمان أمان الاتصال.
              </li>
            </ul>
          </section>

          {/* 2. Purpose of Data */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Sparkles className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">2. أغراض استخدام البيانات</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              نستخدم بياناتك حصرياً لتمكين ميزات المنصة التشغيلية، بما في ذلك:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>توليد رؤى وخطط مخصصة لكل هدف وتفكيكه إلى خطوات عمل تنفيذية قابلة للقياس.</li>
              <li>صياغة أسئلة تركيز يومية مخصصة تناسب مسار تقدمك الحالي والتحديات التي تواجهها.</li>
              <li>احتساب الإحصائيات، ومعدلات الإنجاز التراكمية، وسلاسل الالتزام بدقة.</li>
              <li>تمكين المنافسة العادلة في التحديات الثنائية وعرض النقاط التنافسية.</li>
            </ul>
          </section>

          {/* 3. AI Data Processing */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Cpu className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">3. معالجة الذكاء الاصطناعي والاستدلال اللغوي</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              تتكامل METRIX مع نماذج ذكاء اصطناعي رائدة لتوليد الخطط وتحليل الأداء لحظياً وفق ضوابط خصوصية صارمة:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>
                <strong className="text-foreground">عدم التدريب على بياناتك:</strong> نصوص أهدافك ومدخلاتك الخاصة تُعالج لأغراض الاستدلال اللحظي (Inference) فقط؛ <strong className="text-foreground">ولا تُستخدم إطلاقاً لتدريب أو تحسين نماذج الذكاء الاصطناعي العامة والمفتوحة</strong> دون موافقة صريحة منك.
              </li>
              <li>
                <strong className="text-foreground">النقل الآمن:</strong> يتم إرسال طلبات التوليد عبر قنوات اتصال مشفرة باستخدام أحدث معايير الأمان (HTTPS / TLS 1.3).
              </li>
              <li>
                <strong className="text-foreground">معالجة الصوت المؤقتة:</strong> التسجيلات الصوتية تُرسل فورياً لمزود خدمة التفريغ الصوتي (Speech-to-Text) وتُحذف فور تحويلها إلى نص، دون أي تخزين دائم لملفاتك الصوتية.
              </li>
            </ul>
          </section>

          {/* 4. Storage & Security */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Lock className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">4. تخزين البيانات والأمان</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              نعتمد أفضل المعايير الهندسية لحماية بياناتك من الوصول غير المصرح به:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>
                <strong className="text-foreground">أمان السجلات (Row Level Security - RLS):</strong> تُخزن البيانات في بنية PostgreSQL عبر خوادم Supabase الآمنة، مع تفعيل سياسات أمان صارمة تعزل بيانات كل مستخدم برمجياً بحيث يستحيل على أي مستخدم آخر الاطلاع على أهدافك أو مذكراتك.
              </li>
              <li>
                <strong className="text-foreground">خصوصية التحديات المشتركة:</strong> عند الانضمام إلى تحدٍ تنافسي (Milestone Challenge)، لا يظهر للمنافس سوى عنوان الهدف ومجموع النقاط، دون أي وصول لسجلاتك الخاصة أو نصوص تأملاتك.
              </li>
              <li>
                <strong className="text-foreground">التشفير الشامل:</strong> تشفير كامل لجميع الاتصالات بين متصفحك وخوادم المنصة بواسطة HTTPS / TLS.
              </li>
            </ul>
          </section>

          {/* 5. User Rights & Data Portability */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Download className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">5. حقوق المستخدم والتحكم في البيانات</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              أنت المالك الوحيد لبياناتك الشخصية، وتمنحك METRIX تحكماً كاملاً يشمل:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li><strong className="text-foreground">الوصول والتعديل:</strong> استعراض وتحديث أي من أهدافك ومهامك وتفاصيل ملفك في أي وقت.</li>
              <li><strong className="text-foreground">تصدير البيانات:</strong> إمكانية طلب تصدير أهدافك وسجلاتك بصيغ رقمية قياسية وقابلة للنقل (مثل JSON أو Markdown).</li>
              <li><strong className="text-foreground">الحذف الدائم:</strong> حق طلب الحذف النهائي لحسابك وكافة بياناته المرتبطة؛ وعند تنفيذ الطلب تُمسح البيانات مسحاً نهائياً لا رجعة فيه من قواعد البيانات وخوادم التخزين.</li>
            </ul>
          </section>

          {/* 6. Cookies & Local Storage */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Cookie className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">6. ملفات تعريف الارتباط والتخزين المحلي</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              تعتمد المنصة على التخزين المحلي للمتصفح (Local Storage) وملفات تعريف الارتباط التقنية الضرورية للأغراض التالية فقط:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>حفظ جلسة الدخول المصرحة وتجديد مفاتيح المصادقة بأمان.</li>
              <li>تذكر تفضيلات الواجهة (مثل الوضع الليلي/النهاري ولغة العرض المختارة).</li>
              <li><strong className="text-foreground">لا نستخدم</strong> أي ملفات تعريف ارتباط خاصة بشبكات الإعلانات أو التتبع العابر للمواقع الخارجية.</li>
            </ul>
          </section>

          {/* 7. Contact */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Mail className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">7. مسؤول الخصوصية والتواصل</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              إذا كانت لديك أي استفسارات تتعلق بسياسة الخصوصية أو ترغب بممارسة حقوقك في تصدير أو حذف بياناتك، يرجى مراسلتنا مباشرة على:
            </p>
            <p className="mt-2 text-sm">
              <a
                className="text-primary font-medium underline underline-offset-4 break-all hover:text-primary/80 transition-colors"
                href="mailto:muntzr557@gmail.com"
              >
                muntzr557@gmail.com
              </a>
            </p>
          </section>
        </div>
      ) : (
        <div className="mt-8 space-y-8 leading-relaxed">
          {/* 1. Data Collected */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Database className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">1. Information We Collect</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We collect minimal information necessary to deliver personalized, reliable, and intelligent goal tracking:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>
                <strong className="text-foreground">Account & Identity Profile:</strong> Name, email address, and avatar provided via our secure authentication provider (Supabase Auth / Google OAuth).
              </li>
              <li>
                <strong className="text-foreground">Goal & Productivity Data:</strong> Goal titles, milestones, actionable subtasks, daily focus reflection answers, and check-in logs.
              </li>
              <li>
                <strong className="text-foreground">Performance & Progress Metrics:</strong> Earned progress points, consistency streaks, accountability stats, and challenge statuses.
              </li>
              <li>
                <strong className="text-foreground">Optional Media:</strong> Milestone achievement proof images and ephemeral voice check-in recordings.
              </li>
              <li>
                <strong className="text-foreground">Technical & Session Data:</strong> Browser user agent, device platform, access timestamps, and session tokens strictly used for authentication security.
              </li>
            </ul>
          </section>

          {/* 2. Purpose of Data */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Sparkles className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">2. Purpose and Use of Information</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Your information is processed strictly to provide and improve METRIX features:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>Delivering personalized goal decomposition and actionable milestone roadmaps.</li>
              <li>Generating tailored daily focus questions adapted to your active priorities and challenges.</li>
              <li>Computing progress percentages, consistency streaks, and habit momentum scores.</li>
              <li>Enabling transparent, fair milestone competitions with peer challenge partners.</li>
            </ul>
          </section>

          {/* 3. AI Data Processing */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Cpu className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">3. AI Processing & LLM Inference Architecture</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              METRIX integrates with industry-leading LLM providers to power intelligent goal planning and real-time guidance under rigorous privacy protections:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>
                <strong className="text-foreground">Zero Foundation Model Training:</strong> Prompts, goals, and reflections are transmitted for real-time inference only; <strong className="text-foreground">your data is never used to train public foundation models</strong> without your explicit consent.
              </li>
              <li>
                <strong className="text-foreground">Secure In-Transit Delivery:</strong> All AI interactions occur over TLS 1.3 encrypted endpoints.
              </li>
              <li>
                <strong className="text-foreground">Ephemeral Voice Processing:</strong> Audio recordings are transcribed into text in memory and immediately discarded; audio bytes are not stored on our permanent servers.
              </li>
            </ul>
          </section>

          {/* 4. Storage & Security */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Lock className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">4. Data Storage and Security Standards</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We apply defense-in-depth infrastructure to protect your personal information:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>
                <strong className="text-foreground">Row Level Security (RLS):</strong> Data is stored in enterprise-grade PostgreSQL hosted on Supabase. Strict database RLS policies enforce that users can access only their own records.
              </li>
              <li>
                <strong className="text-foreground">Challenge Boundary Isolation:</strong> In shared milestone challenges, opponents can only see the goal title and score points. Private daily reflection logs and intimate notes remain strictly private.
              </li>
              <li>
                <strong className="text-foreground">Encryption:</strong> All web traffic and API calls are encrypted in transit via modern HTTPS/TLS.
              </li>
            </ul>
          </section>

          {/* 5. User Rights & Data Portability */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Download className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">5. Your Rights and Data Ownership</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              You maintain sovereign ownership of your data at all times:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li><strong className="text-foreground">Access & Edit:</strong> You can view, modify, or update your goals, tasks, and profile details anytime directly in the app.</li>
              <li><strong className="text-foreground">Data Export:</strong> You may request an export of your goals, logs, and progress history in standard portable formats (such as JSON or Markdown).</li>
              <li><strong className="text-foreground">Permanent Deletion:</strong> You have the right to request permanent deletion of your account and all associated records. Once processed, your data is irrevocably removed from all primary databases and storage buckets.</li>
            </ul>
          </section>

          {/* 6. Cookies & Local Storage */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Cookie className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">6. Cookies and Local Storage</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              METRIX utilizes browser Local Storage and first-party cookies solely to support core operational functions:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>Maintaining authenticated user sessions and cryptographic token refresh.</li>
              <li>Persisting UI preferences, including dark/light mode and selected interface language.</li>
              <li><strong className="text-foreground">No third-party tracking:</strong> We do not deploy third-party advertising cookies, cross-site trackers, or commercial profiling scripts.</li>
            </ul>
          </section>

          {/* 7. Contact */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Mail className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">7. Contact and Privacy Officer</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              To exercise your data privacy rights, request an export/deletion, or inquire about data practices, please email:
            </p>
            <p className="mt-2 text-sm">
              <a
                className="text-primary font-medium underline underline-offset-4 break-all hover:text-primary/80 transition-colors"
                href="mailto:muntzr557@gmail.com"
              >
                muntzr557@gmail.com
              </a>
            </p>
          </section>
        </div>
      )}
    </main>
  );
}
