"use client";

import { useState, useEffect } from "react";
import { Check, X, Loader2, FileText, AlertCircle } from "lucide-react";

interface TaskCriteriaDialogProps {
  isOpen: boolean;
  taskTitle: string;
  initialCriteria?: string;
  isArabic: boolean;
  onClose: () => void;
  onSave?: (newCriteria: string) => Promise<void> | void;
  goalTitle?: string;
}

export default function TaskCriteriaDialog({
  isOpen,
  taskTitle,
  initialCriteria = "",
  isArabic,
  onClose,
  onSave,
}: TaskCriteriaDialogProps) {
  const [criteria, setCriteria] = useState(initialCriteria);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setCriteria(initialCriteria);
  }, [initialCriteria, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (onSave) {
      setIsSaving(true);
      try {
        await onSave(criteria);
      } finally {
        setIsSaving(false);
      }
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-3 sm:p-4 backdrop-blur-xs animate-in fade-in duration-150"
      dir={isArabic ? "rtl" : "ltr"}
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-criteria-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex w-full max-w-md max-h-[calc(100dvh-1.5rem)] sm:max-h-[85dvh] flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-2xl">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between p-4 sm:p-5 pb-3 border-b border-border/70">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <FileText className="h-4 w-4" />
            </div>
            <h3 id="task-criteria-dialog-title" className="text-sm sm:text-base font-bold text-foreground">
              {isArabic ? "معيار إنجاز المهمة" : "Task Completion Criteria"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isArabic ? "إغلاق" : "Close"}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95 transition-all cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3">
          {/* Task Title */}
          <p className="text-xs sm:text-sm font-semibold text-foreground/90 line-clamp-2">
            {taskTitle}
          </p>

          {/* Input */}
          <div>
            <textarea
              value={criteria}
              onChange={(e) => setCriteria(e.target.value)}
              placeholder={
                isArabic
                  ? "اكتب هنا الشروط المحددة لاعتبار المهمة منجزة بدقة..."
                  : "Describe specific conditions for this task to be considered done..."
              }
              rows={3}
              className="w-full rounded-xl border border-border/80 bg-muted/20 p-3 text-base sm:text-sm leading-relaxed focus:bg-background focus:border-primary outline-none transition-colors placeholder:text-muted-foreground/60 shadow-xs resize-none"
              autoFocus
            />
          </div>

          {/* Review Note with Plan */}
          <div className="flex items-start gap-2 rounded-xl bg-muted/40 p-3 text-xs text-muted-foreground border border-border/60">
            <AlertCircle className="h-4 w-4 shrink-0 text-primary mt-0.5" />
            <span className="leading-relaxed">
              {isArabic
                ? "ملاحظة: مراجعة معيار الإنجاز تضمن توافق الخطوة بدقة مع أهداف الخطة الكلية."
                : "Note: Reviewing completion criteria ensures alignment with overall plan milestones."}
            </span>
          </div>
        </div>

        {/* Actions Footer */}
        <div className="shrink-0 border-t border-border/70 bg-card/95 backdrop-blur-xs p-3.5 sm:p-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 sm:h-9 flex-1 sm:flex-initial sm:w-auto rounded-xl px-4 text-xs sm:text-sm font-semibold text-muted-foreground hover:bg-muted active:scale-[0.98] transition-all touch-manipulation cursor-pointer"
          >
            {isArabic ? "إلغاء" : "Cancel"}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="h-10 sm:h-9 flex-1 sm:flex-initial sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-5 text-xs sm:text-sm font-bold text-primary-foreground hover:bg-primary/90 active:scale-[0.98] shadow-xs shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] transition-all disabled:opacity-50 touch-manipulation cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            <span>{isArabic ? "حفظ ومراجعة" : "Save Criteria"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
