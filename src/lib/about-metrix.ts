export const CONTACTS = {
  github: { label: 'GitHub', value: 'muntarazr', href: 'https://github.com/muntarazr' },
  telegram: { label: 'Telegram', value: '@wbtio2', href: 'https://t.me/wbtio2' },
  whatsapp: { label: 'WhatsApp', value: '+964 784 629 5574', href: 'https://wa.me/9647846295574' },
} as const;

// Display versions are strings: 1.05 is not the number 1.05 or a package version.
export const RELEASES = [{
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
