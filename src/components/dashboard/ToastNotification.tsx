'use client';

import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastType = 'success' | 'error' | 'info';

interface ToastNotificationProps {
  message: string;
  visible: boolean;
  type?: ToastType;
}

export default function ToastNotification({
  message,
  visible,
  type = 'success',
}: ToastNotificationProps) {
  const isError = type === 'error';
  const isInfo = type === 'info';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={cn(
        "fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:bottom-28 left-1/2 -translate-x-1/2 z-[150] w-max max-w-[calc(100vw-1.5rem)] px-2 sm:px-4 transition-all duration-250 ease-out",
        visible
          ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
          : "opacity-0 translate-y-3 scale-95 pointer-events-none"
      )}
    >
      <div
        className={cn(
          "px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl shadow-xl font-bold text-xs sm:text-sm flex items-center gap-2.5 max-w-[90vw] backdrop-blur-md select-none border transition-colors",
          isError
            ? "bg-destructive text-destructive-foreground border-destructive/40 shadow-destructive/25"
            : isInfo
              ? "bg-card text-card-foreground border-border/80 shadow-md"
              : "bg-primary text-primary-foreground border-primary/30 shadow-primary/20 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]"
        )}
      >
        <span
          className={cn(
            "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg",
            isError
              ? "bg-destructive-foreground/15 text-destructive-foreground"
              : isInfo
                ? "bg-primary/10 text-primary"
                : "bg-primary-foreground/15 text-primary-foreground"
          )}
        >
          {isError ? (
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          ) : isInfo ? (
            <Info className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          )}
        </span>
        <span className="truncate">{message}</span>
      </div>
    </div>
  );
}
