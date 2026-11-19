'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, X, MessageSquareText } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Language } from '@/lib/translations';

interface TaskReplaceDialogProps {
    open: boolean;
    taskTitle: string;
    language?: Language;
    isSubmitting?: boolean;
    onClose: () => void;
    onConfirm: (reason: string, customNote: string) => void;
}

export default function TaskReplaceDialog({
    open,
    taskTitle,
    language = 'ar',
    isSubmitting = false,
    onClose,
    onConfirm,
}: TaskReplaceDialogProps) {
    const isArabic = language === 'ar';
    const [userNote, setUserNote] = useState('');

    useEffect(() => {
        if (!open) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isSubmitting) onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, isSubmitting, onClose]);

    if (!open) return null;

    const handleSubmit = () => {
        const note = userNote.trim();
        // Reason is directly the user's custom instruction/opinion
        const reason = note || (isArabic ? 'استبدال المهمة وفقاً لرأي المستخدم' : 'Replace task per user preference');
        onConfirm(reason, note);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-background/80 backdrop-blur-xs animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-replace-dialog-title"
            onClick={(e) => {
                if (e.target === e.currentTarget && !isSubmitting) onClose();
            }}
        >
            <div
                className="relative flex w-full max-w-lg max-h-[calc(100dvh-1.5rem)] sm:max-h-[85dvh] flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xl"
                dir={isArabic ? 'rtl' : 'ltr'}
            >
                {/* Header */}
                <div className="shrink-0 flex items-start justify-between gap-3 p-4 sm:p-5 pb-3 border-b border-border/60">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                            <RefreshCw className={cn("w-4 h-4 sm:w-5 sm:h-5", isSubmitting && "animate-spin")} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h3 id="task-replace-dialog-title" className="font-bold text-sm sm:text-base text-foreground leading-snug">
                                {isArabic ? 'استبدال هذه المهمة بمهمة بديلة' : 'Replace Task with Alternative'}
                            </h3>
                            <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5 font-medium">
                                {taskTitle}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        aria-label={isArabic ? 'إغلاق' : 'Close'}
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95 transition-all cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Free User Note Input - Based purely on user opinion */}
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3">
                    <label className="text-xs font-semibold text-foreground/90 flex items-center gap-1.5">
                        <MessageSquareText className="w-4 h-4 text-primary" />
                        <span>{isArabic ? 'ما هو رأيك أو التعديل الذي تريده في هذه المهمة؟' : 'What is your opinion or the exact change you want for this task?'}</span>
                    </label>
                    <textarea
                        value={userNote}
                        onChange={(e) => setUserNote(e.target.value)}
                        placeholder={
                            isArabic
                                ? 'اكتب رأيك بحرية، مثلاً: استبدلها بركوب الدراجة لمدة 20 دقيقة، أو جعل السعرات 1500، أو تخفيف الجهد لأن وقتي ضيق...'
                                : 'Write your preference freely, e.g., replace with 20 min cycling, or adjust target calories to 1500, or reduce effort due to busy schedule...'
                        }
                        rows={4}
                        autoFocus
                        disabled={isSubmitting}
                        className="w-full text-base sm:text-sm rounded-xl border border-border/80 bg-muted/20 px-3.5 py-3 text-foreground placeholder:text-muted-foreground/60 focus:outline-hidden focus:border-primary/60 focus:bg-background resize-none leading-relaxed transition-all"
                    />
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {isArabic
                            ? 'سيقوم الذكاء الاصطناعي بالالتزام التام بما تكتبه هنا وصياغة مهمة بديلة تناسب طلبك بدقة.'
                            : 'The AI will strictly follow your note here to craft an alternative task matching your exact criteria.'}
                    </p>
                </div>

                {/* Actions Footer */}
                <div className="shrink-0 border-t border-border/70 bg-card/95 backdrop-blur-xs p-3.5 sm:p-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="h-10 sm:h-9.5 flex-1 sm:flex-initial sm:w-auto rounded-xl px-4 text-xs sm:text-sm font-semibold text-muted-foreground hover:bg-muted active:scale-[0.98] transition-all touch-manipulation cursor-pointer"
                    >
                        {isArabic ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="h-10 sm:h-9.5 flex-1 sm:flex-initial sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 text-xs sm:text-sm font-bold text-primary-foreground hover:bg-primary/90 active:scale-[0.98] transition-all shadow-xs disabled:opacity-50 touch-manipulation cursor-pointer"
                    >
                        <RefreshCw className={cn("w-3.5 h-3.5", isSubmitting && "animate-spin")} />
                        <span>{isArabic ? 'استبدال المهمة بملاحظتي' : 'Replace Task with My Note'}</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
