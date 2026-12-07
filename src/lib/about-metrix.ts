export const CONTACTS = {
  github: { label: 'GitHub', value: 'muntarazr', href: 'https://github.com/muntarazr' },
  telegram: { label: 'Telegram', value: '@wbtio2', href: 'https://t.me/wbtio2' },
  whatsapp: { label: 'WhatsApp', value: '+964 784 629 5574', href: 'https://wa.me/9647846295574' },
} as const;

// Display versions are strings: 1.05 is not the number 1.05 or a package version.
export const RELEASES = [{
  version: '1.07',
  features: {
    ar: [
      'دمج شريط التنقل مع لوحة التقدم للمنافسين في بطاقة موحدة لاستغلال المساحة العمودية.',
    ],
    en: [
      'Merged the navigation switcher into the Competitors Progress card as a unified column to save vertical space.',
    ],
  },
  fixes: {
    ar: [
      'إخفاء زر "تحدي مع الأصدقاء" عند عرض لوحة التقدم للمنافسين وإظهاره فقط في تبويب التحدي مع الأصدقاء.',
    ],
    en: [
      'Hid the "Challenge with Friends" action button when viewing the Competitors Progress tab.',
    ],
  },
  improvements: {
    ar: [
      'إزالة قسم توقعات الإنجاز والأنماط من لوحة التحليلات وتوزيع البطاقات المتبقية بشكل متوازن.',
      'تقليل ارتفاع شريط المقترحات والسجل وتنسيق العناصر الداخلية بشكل أكثر تناسقاً.',
    ],
    en: [
      'Removed the Goal Forecast & Patterns card from the analytics grid and balanced the remaining cards.',
      'Reduced the vertical height of the Suggestions & Log header and refined its inner layout spacing.',
    ],
  },
}, {
  version: '1.06',
  features: {
    ar: [
      'لوحة المنافسين الجديدة لعرض التقدم، الأيام المنجزة والمتبقية، والنقاط الجديدة مع إخفاء تفاصيل الهدف للخصوصية.',
      'نافذة تحدي مع الأصدقاء عبر زر مخصص مع إمكانية التنقل السلس بينها وبين لوحة التقدم للمنافسين.',
    ],
    en: [
      'New Competitors leaderboard displaying progress, completed and remaining days, and recent points while hiding goal details for privacy.',
      'Challenge with Friends modal accessible via a dedicated button, with smooth switching between it and the Competitors leaderboard.',
    ],
  },
  fixes: { ar: [], en: [] },
  improvements: {
    ar: [
      'دمج قسم الإنجازات الكبيرة ضمن التدفق المشترك لإزالة المساحات الفارغة غير الضرورية.',
      'تقليل ارتفاع لوحة المقترحات وتحسين ألوان وشكل شريط التنقل بين المقترحات والسجل.',
    ],
    en: [
      'Merged the Big Milestones section into the shared flow to eliminate unnecessary empty space.',
      'Reduced the vertical height of the Suggestions panel and refined the colors and active styling of the Suggestions and Log switcher.',
    ],
  },
}, {
  version: '1.05',
  features: {
    ar: ['سجل التحديثات ووسائل التواصل في الإعدادات.', 'رسالة تعريفية للمستخدمين الجدد بعد جولة الترحيب.'],
    en: ['Release notes and contact links in settings.', 'An introduction for new users after the welcome tour.'],
  },
  fixes: {
    ar: ['تصحيح ظهور جولة الترحيب للحسابات الجديدة بعد تسجيل الدخول أو تأكيد البريد.'],
    en: ['Fixed welcome-tour eligibility for new accounts after sign-in or email confirmation.'],
  },
  improvements: { ar: [], en: [] },
}] as const;

export const SEEN_RELEASE_KEY = 'metrix_seen_release';
export const LAST_SEEN_RELEASE_METADATA_KEY = 'last_seen_release';

export function seenReleaseStorageKey(userId: string): string {
  return `${SEEN_RELEASE_KEY}:${userId}`;
}

export function hasSeenRelease(
  version: string,
  metadata: Record<string, unknown> | undefined,
  localSeen: unknown,
): boolean {
  return metadata?.[LAST_SEEN_RELEASE_METADATA_KEY] === version || localSeen === version;
}
