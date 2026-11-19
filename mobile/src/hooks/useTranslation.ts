import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { I18nManager } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { en, ar, type Language, type Translations, type TranslationKey } from '../lib/translations';

const LANGUAGE_STORAGE_KEY = '@metrix/language';

export interface TranslationContextValue {
  language: Language;
  isRTL: boolean;
  t: (key: TranslationKey | string, fallback?: string) => string;
  setLanguage: (lang: Language) => Promise<void>;
  toggleLanguage: () => Promise<void>;
}

const defaultContext: TranslationContextValue = {
  language: 'en',
  isRTL: false,
  t: (key: TranslationKey | string, fallback?: string) => {
    return (en as Record<string, string>)[key] || fallback || String(key);
  },
  setLanguage: async () => {},
  toggleLanguage: async () => {},
};

const TranslationContext = createContext<TranslationContextValue>(defaultContext);

export function TranslationProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      .then((stored) => {
        if (stored === 'ar' || stored === 'en') {
          setLanguageState(stored);
        } else if (I18nManager.isRTL) {
          setLanguageState('ar');
        }
      })
      .catch(() => {});
  }, []);

  const isRTL = language === 'ar' || I18nManager.isRTL;

  const t = useCallback(
    (key: TranslationKey | string, fallback?: string): string => {
      const dict: Record<string, string> = (language === 'ar' ? ar : en) as Record<string, string>;
      const value = dict[key];
      if (value !== undefined && value !== null) {
        return value;
      }
      return (en as Record<string, string>)[key] || fallback || String(key);
    },
    [language]
  );

  const setLanguage = useCallback(async (lang: Language) => {
    setLanguageState(lang);
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      const shouldBeRTL = lang === 'ar';
      if (I18nManager.isRTL !== shouldBeRTL) {
        I18nManager.allowRTL(shouldBeRTL);
        I18nManager.forceRTL(shouldBeRTL);
      }
    } catch (e) {
      console.warn('Failed to save language preference:', e);
    }
  }, []);

  const toggleLanguage = useCallback(async () => {
    const next = language === 'en' ? 'ar' : 'en';
    await setLanguage(next);
  }, [language, setLanguage]);

  return React.createElement(
    TranslationContext.Provider,
    {
      value: {
        language,
        isRTL,
        t,
        setLanguage,
        toggleLanguage,
      },
    },
    children
  );
}

export function useTranslation(): TranslationContextValue {
  const context = useContext(TranslationContext);
  if (context) {
    return context;
  }
  return defaultContext;
}

export default useTranslation;
