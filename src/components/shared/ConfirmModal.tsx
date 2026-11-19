'use client';

import { useEffect } from 'react';
import { translations, type Language } from '@/lib/translations';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  language?: Language;
  variant?: 'danger' | 'primary';
  confirmLabel?: string;
  cancelLabel?: string;
}

export default function ConfirmModal({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  language = 'ar',
  variant = 'danger',
  confirmLabel,
  cancelLabel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const isArabic = language === 'ar';
  const t = translations[language];

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div 
        className="bg-card rounded-2xl w-full max-w-sm max-h-[calc(100dvh-1.5rem)] sm:max-h-[85dvh] flex flex-col overflow-hidden shadow-2xl border border-border/70"
        dir={isArabic ? 'rtl' : 'ltr'}
      >
        <div className="p-4 sm:p-6 space-y-3 sm:space-y-4 overflow-y-auto overscroll-contain flex-1">
          <h3 id="confirm-modal-title" className="text-base sm:text-lg font-bold text-foreground">{title}</h3>
          <p id="confirm-modal-desc" className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{message}</p>
        </div>
        
        <div className="flex gap-2 p-3.5 sm:p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-card/95 border-t border-border/70">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 h-11 sm:h-10 rounded-xl font-semibold text-xs sm:text-sm border border-border bg-background text-foreground hover:bg-muted active:scale-[0.98] transition-all touch-manipulation cursor-pointer"
          >
            {cancelLabel || t.cancel || (isArabic ? 'إلغاء' : 'Cancel')}
          </button>
          <button
            type="button"
            onClick={() => { onConfirm(); onCancel(); }}
            className={`flex-1 h-11 sm:h-10 rounded-xl font-bold text-xs sm:text-sm active:scale-[0.98] transition-all touch-manipulation cursor-pointer ${
              variant === 'danger' 
                ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm shadow-destructive/20' 
                : 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm shadow-primary/20'
            }`}
          >
            {confirmLabel || (isArabic ? 'تأكيد' : 'Confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
