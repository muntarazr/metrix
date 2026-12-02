'use client';

import Image from 'next/image';
import { CONTACTS } from '@/lib/about-metrix';
import type { Language } from '@/lib/translations';
import { ContactLink } from './ContactLink';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

export default function FounderDialog({ language, onClose }: { language: Language; onClose: () => void }) {
  const copy = language === 'ar'
    ? {
        title: 'هدفك يستحق خطة تقدر تكملها',
        intro: 'إذا تعبت من تطبيقات الإنتاجية والخطط اللي تبدأها وما تكملها، صُمّم METRIX حتى يساعدك تحوّل هدفك إلى خطوات واضحة وتتابع تقدّمك.',
        detail: 'من خلال تسجيل إنجازاتك والإجابة على أسئلة التركيز اليومي، يساعدك المدرب الذكي تفهم مسارك وتراجع خطتك لما تحتاج.',
        by: 'تصميم منذر أحمد جواد', close: 'يلا نبدأ',
      }
    : {
        title: 'Your goal deserves a plan you can follow',
        intro: 'If you are tired of productivity apps and plans you never finish, METRIX helps you turn a goal into clear steps and follow your progress.',
        detail: 'By logging your progress and answering daily focus questions, your AI coach helps you understand your progress and revisit your plan when needed.',
        by: 'Designed by Munthir Ahmed Jawad', close: 'Let’s get started',
      };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent dir={language === 'ar' ? 'rtl' : 'ltr'} showCloseButton={false} className="gap-0 p-6 sm:p-8">
        <DialogTitle className="text-start text-xl leading-snug sm:text-2xl">{copy.title}</DialogTitle>
        <DialogDescription className="mt-4 text-start text-sm leading-relaxed">{copy.intro}</DialogDescription>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{copy.detail}</p>
        <div className="mt-6 flex items-center gap-3 border-t border-border pt-4">
          <Image src="/founder-avatar.png" width={48} height={48} alt="" unoptimized className="size-12 shrink-0 rounded-full bg-muted object-cover" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground">{copy.by}</p>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-primary">
              {[CONTACTS.github, CONTACTS.telegram].map((contact) => (
                <ContactLink key={contact.label} href={contact.href} className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary">{contact.label}</ContactLink>
              ))}
            </div>
          </div>
        </div>
        <button type="button" onClick={onClose} className="mt-6 min-h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          {copy.close}
        </button>
      </DialogContent>
    </Dialog>
  );
}
