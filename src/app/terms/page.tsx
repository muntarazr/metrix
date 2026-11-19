"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Cpu, Sparkles, Scale, FileText, UserCheck, RefreshCw, Mail } from "lucide-react";
import {
  applyDocumentLanguage,
  readStoredLanguage,
} from "@/lib/language";
import type { Language } from "@/lib/translations";

/**
 * Public route for METRIX Terms of Service (/terms).
 * Accessible without authentication.
 */
export default function TermsPage() {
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
          {isArabic ? "شروط الاستخدام" : "Terms of Service"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isArabic ? "آخر تحديث: 18 نوفمبر 2026" : "Last updated: November 18, 2026"}
        </p>
      </div>

      {isArabic ? (
        <div className="mt-8 space-y-8 leading-relaxed">
          {/* 1. Nature of Service */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Sparkles className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">1. طبيعة المنصة ونطاق الخدمة</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              تُعد منصة <strong className="text-foreground">METRIX</strong> نظاماً ذكياً متكاملاً لإدارة الأهداف والإنتاجية الشخصية والمهنية. توفر المنصة مجموعة أدوات متقدمة تشمل:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>تنسيق وتفكيك المهام ذكياً بواسطة خوارزميات الذكاء الاصطناعي (AI Task Orchestration).</li>
              <li>روتين التركيز اليومي والتأمل الموجه لقياس الالتزام والإنجاز.</li>
              <li>تحديات المراحل والإنجازات (Milestone Challenges) الفردية والتنافسية.</li>
              <li>مؤشرات تقدم تفاعلية ونقاط تقييم مبنية على السلوك الفعلي والاستمرارية.</li>
            </ul>
          </section>

          {/* 2. User Accounts & Authentication */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <UserCheck className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">2. الحسابات والمصادقة والأمان</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              تتم المصادقة وإدارة الحسابات عبر بنية Supabase Auth السحابية الآمنة، سواء باستخدام البريد الإلكتروني وكلمة المرور أو عبر مزودي الدخول الموحد (مثل حساب Google).
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>يلتزم المستخدم بتقديم بيانات صحيحة ومحدثة عند إنشاء حسابه.</li>
              <li>يتحمل المستخدم المسؤولية الكاملة عن حفظ سرية بيانات الدخول وجميع الأنشطة الصادرة من حسابه.</li>
              <li>يحق للمستخدم إغلاق حسابه وطلب حذف بياناته بالكامل في أي وقت.</li>
            </ul>
          </section>

          {/* 3. Acceptable Use */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <ShieldCheck className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">3. الاستخدام المقبول والسلوكيات المحظورة</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              تُستخدم METRIX للأغراض المشروعة في تخطيط الأهداف وتطوير الأداء الشخصي والمهني. يُحظر صراحة أي من الممارسات التالية:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>استخدام نماذج الذكاء الاصطناعي لتوليد محتوى ضار، مسيء، غير قانوني، أو محاولة كسر القيود البرمجية وتجاوز أنظمة السلامة (Jailbreaking / Prompt Injection).</li>
              <li>محاولة استخراج البيانات بطرق آلية غير مصرح بها (Scraping)، أو الهندسة العكسية لواجهات وبرمجيات المنصة.</li>
              <li>استغلال ميزات التحديات المشتركة للإساءة أو مضايقة مستخدمين آخرين.</li>
              <li>أي استخدام يهدد استقرار البنية التحتية للخوادم أو يعرقل وصول المستخدمين الآخرين.</li>
            </ul>
          </section>

          {/* 4. Credits & AI Generation */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Cpu className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">4. الرصيد والاستخدام العادل للذكاء الاصطناعي</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              تعتمد ميزات المنصة (كتوليد خطط الأهداف، وتفصيل الأسئلة اليومية، وتحليل المراحل، والتفريغ الصوتي) على استهلاك أرصدة الذكاء الاصطناعي (AI Credits).
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>تخضع عمليات التوليد لسياسة الاستخدام العادل (Fair-Use) لضمان توزيع عادل لموارد الحوسبة والحفاظ على استقرار الخدمة لجميع المشتركين.</li>
              <li>تحتفظ المنصة بالحق في تطبيق حدود استهلاك دورية لمنع استنزاف موارد النظام الآلية.</li>
            </ul>
          </section>

          {/* 5. Intellectual Property */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <FileText className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">5. الملكية الفكرية وحقوق البيانات</h2>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed">
              <li>
                <strong className="text-foreground">بياناتك ومحتواك:</strong> يحتفظ المستخدم بملكيته الكاملة لجميع أهدافه وخططه ومدخلاته وملاحظاته وتدويناته اليومية المحفوظة داخل حسابه.
              </li>
              <li>
                <strong className="text-foreground">ملكية المنصة:</strong> تعود لـ METRIX كامل الحقوق والملكية الفكرية في تصاميم الواجهات، والعلامات التجارية، والأنظمة الخوارزمية الخاصة، والتطبيقات البرمجية التابعة لها.
              </li>
            </ul>
          </section>

          {/* 6. Disclaimers & Limitation of Liability */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Scale className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">6. إخلاء المسؤولية وحدود الالتزام</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              تُقدَّم خدمة METRIX ومخرجات الذكاء الاصطناعي التابعة لها على أساس «كما هي» («AS IS») وبحسب توافرها:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>تُعد اقتراحات الذكاء الاصطناعي وأدوات التخطيط وسائل مساعدة واسترشادية لتنظيم الوقت، ولا تشكل استشارات طبية، نفسية، قانونية، أو استثمارية مالية موثقة.</li>
              <li>لا تضمن المنصة تحقيق نتائج حياتية أو مهنية محددة؛ ويتحمل المستخدم وحده كامل المسؤولية عن القرارات والإجراءات التي يتخذها بناءً على المخرجات.</li>
              <li>لا تتحمل METRIX أي مسؤولية عن أي أضرار غير مباشرة أو فقدان أرباح أو انقطاع في الخدمة ناتج عن ظروف تقنية خارجة عن السيطرة المعقولة.</li>
            </ul>
          </section>

          {/* 7. Modifications & Termination */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <RefreshCw className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">7. التعديلات وإنهاء الخدمة</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              يحق لـ METRIX مراجعة وتحديث هذه الشروط دورياً لتعكس التحسينات والتغييرات القانونية أو التشغيلية، مع الإشارة إلى تاريخ آخر تحديث أعلى هذه الصفحة.
            </p>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              يحق للمنصة تعليق أو إنهاء وصول أي حساب يخالف شروط الاستخدام أو يسيء استخدام خوادم الذكاء الاصطناعي دون إشعار مسبق.
            </p>
          </section>

          {/* 8. Contact */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Mail className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">8. التواصل والدعم</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              لأي استفسارات أو أسئلة تتعلق بشروط الاستخدام أو الدعم الفني، يرجى التواصل معنا عبر البريد الإلكتروني:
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
          {/* 1. Nature of Service */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Sparkles className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">1. Nature and Scope of Service</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              <strong className="text-foreground">METRIX</strong> is an intelligent personal goal and productivity management platform designed to help users systematically execute and achieve their ambitions. Core capabilities include:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>AI-driven goal decomposition and task orchestration.</li>
              <li>Structured daily focus routines and guided reflective check-ins.</li>
              <li>Milestone challenge workflows and peer accountability tracking.</li>
              <li>Gamified execution metrics, consistency streaks, and progress scoring.</li>
            </ul>
          </section>

          {/* 2. User Accounts & Authentication */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <UserCheck className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">2. Accounts, Authentication, and Security</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Authentication and account provisioning are handled securely through Supabase Auth, supporting email/password credentials and verified single-sign-on OAuth providers (such as Google).
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>You agree to provide accurate and current profile information during registration.</li>
              <li>You are solely responsible for safeguarding your credentials and for all activities conducted under your account.</li>
              <li>You may request complete account termination and data deletion at any time.</li>
            </ul>
          </section>

          {/* 3. Acceptable Use */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <ShieldCheck className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">3. Acceptable Use and Prohibited Activities</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              METRIX must only be used for lawful personal and professional productivity and goal-setting purposes. You expressly agree not to:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>Abuse, exploit, or bypass AI safety filters (including prompt injection, adversarial prompting, or generating illegal/harmful content).</li>
              <li>Reverse engineer, decompile, or systematically scrape platform interfaces, APIs, or underlying algorithms.</li>
              <li>Harass, threaten, or defame other participants in shared milestone challenges.</li>
              <li>Interfere with or overburden platform infrastructure through automated abuse or denial-of-service behaviors.</li>
            </ul>
          </section>

          {/* 4. Credits & AI Generation */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Cpu className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">4. Credits and Fair-Use of AI Generation</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              AI-driven capabilities—such as automated goal planning, targeted daily focus prompts, milestone suggestions, and voice transcriptions—consume operational AI credits.
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>All AI operations are governed by fair-use thresholds to preserve system availability and ensure equitable low-latency access for all users.</li>
              <li>METRIX reserves the right to rate-limit excessive, automated, or abusive query patterns.</li>
            </ul>
          </section>

          {/* 5. Intellectual Property */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <FileText className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">5. Intellectual Property Rights</h2>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed">
              <li>
                <strong className="text-foreground">Your Content:</strong> You retain complete ownership and intellectual property rights over all goal titles, customized plans, notes, reflection logs, and personal data you store in METRIX.
              </li>
              <li>
                <strong className="text-foreground">METRIX Property:</strong> METRIX and its licensors retain all right, title, and interest in and to the platform interface, branding, visual styling, software, and proprietary algorithmic workflows.
              </li>
            </ul>
          </section>

          {/* 6. Disclaimers & Limitation of Liability */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Scale className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">6. Disclaimer of Warranties and Limitation of Liability</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              METRIX is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-disc list-inside ps-1">
              <li>AI-generated evaluations, task roadmaps, and coaching suggestions are assistive self-improvement tools. They do not constitute certified medical, psychological, legal, or financial advice.</li>
              <li>METRIX does not guarantee specific life outcomes, career milestones, or financial yields. You exercise your own independent judgment in acting upon any platform output.</li>
              <li>To the fullest extent permitted by law, METRIX shall not be liable for indirect, incidental, consequential, or punitive damages resulting from your use of the platform.</li>
            </ul>
          </section>

          {/* 7. Modifications & Termination */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <RefreshCw className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">7. Modifications and Account Termination</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We reserve the right to revise these Terms to reflect platform enhancements or regulatory requirements. Material revisions will be indicated by the date at the top of this document.
            </p>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              METRIX reserves the right to suspend or terminate accounts that breach these terms or abuse computing resources. You may discontinue use and delete your account at any time.
            </p>
          </section>

          {/* 8. Contact */}
          <section className="rounded-xl border border-border/60 bg-card/40 p-5 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Mail className="size-5 shrink-0" />
              <h2 className="font-semibold text-base sm:text-lg text-foreground">8. Inquiries and Contact</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              For questions, legal notices, or feedback regarding these Terms of Service, please contact us at:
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
