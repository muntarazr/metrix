import { en, type Translations, type TranslationKey } from './en';
import { ar } from './ar';
import type { Language } from './types';

export { en, ar };
export type { Language, Translations, TranslationKey };

export const translations: Record<Language, Translations> = {
  en,
  ar,
};

export function getTranslation(lang: Language, key: TranslationKey): string {
  return (translations[lang] as unknown as Record<string, string>)[key] || translations.en[key] || String(key);
}

export default translations;
