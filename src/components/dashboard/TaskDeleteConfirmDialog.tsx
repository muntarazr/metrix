"use client";

import { useEffect } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";

interface TaskDeleteConfirmDialogProps {
  isOpen: boolean;
  taskTitle: string;
  isArabic: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function TaskDeleteConfirmDialog({
  isOpen,
  taskTitle,
  isArabic,
  onClose,
  onConfirm,
}: TaskDeleteConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-3 sm:p-4 backdrop-blur-xs animate-in fade-in duration-150"
      dir={isArabic ? "rtl" : "ltr"}
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-delete-confirm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex w-full max-w-sm max-h-[calc(100dvh-1.5rem)] sm:max-h-[85dvh] flex-col overflow-hidden rounded-2xl border border-destructive/30 bg-card shadow-2xl">
        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto overscroll-contain flex-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/15 text-destructive border border-destructive/25">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 id="task-delete-confirm-title" className="text-sm sm:text-base font-bold text-foreground">
                {isArabic ? "تأكيد حذف المهمة" : "Confirm Task Deletion"}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {isArabic ? "إجراء لا يمكن التراجع عنه" : "This action cannot be undone"}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-border/70 bg-muted/30 p-3.5 space-y-2">
            <p className="text-xs sm:text-sm font-semibold text-foreground line-clamp-2">
              &quot;{taskTitle}&quot;
            </p>
            <p className="text-[11px] leading-relaxed text-destructive/90 font-medium">
              {isArabic
                ? "تنبيه: حذف هذه المهمة سيؤثر على حساب الخطة والأيام الإجمالية والنقاط المتبقية للهدف."
                : "Warning: Deleting this task affects the timeline, total days, and remaining goal points."}
            </p>
          </div>
        </div>

        {/* Actions Footer */}
        <div className="shrink-0 border-t border-border/70 bg-card/95 backdrop-blur-xs p-3.5 sm:p-4 pb-[calc(0.875rem+env(safe-area-inset-bottom))] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 sm:h-9 flex-1 sm:flex-initial sm:w-auto rounded-xl border border-border/70 bg-card px-4 text-xs sm:text-sm font-semibold text-foreground hover:bg-muted active:scale-[0.98] transition-all shadow-xs touch-manipulation cursor-pointer"
          >
            {isArabic ? "إلغاء وتراجع" : "Cancel"}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="h-10 sm:h-9 flex-1 sm:flex-initial sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-destructive px-4 text-xs sm:text-sm font-bold text-destructive-foreground shadow-xs shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] hover:opacity-90 active:scale-[0.98] transition-all touch-manipulation cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{isArabic ? "تأكيد الحذف" : "Delete Task"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
