"use client";

import { useState, useEffect } from "react";
import { Plus, X, ListTodo, Palette, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import TaskColorPicker from "@/components/shared/TaskColorPicker";
import FullEmojiPicker from "@/components/shared/FullEmojiPicker";
import type { TaskColorKey } from "@/lib/task-colors";

interface TaskAddModalProps {
  isOpen: boolean;
  type?: "main" | "sub";
  parentTitle?: string;
  isArabic: boolean;
  onClose: () => void;
  onAdd: (data: {
    title: string;
    criteria: string;
    frequency: "daily" | "weekly";
    weight: number;
    color?: TaskColorKey | null;
    icon?: string;
    timeRequiredMinutes?: number | null;
  }) => void;
}

function TaskAddModalInner({
  type = "sub",
  parentTitle,
  isArabic,
  onClose,
  onAdd,
}: Omit<TaskAddModalProps, "isOpen">) {
  const [title, setTitle] = useState("");
  const [criteria, setCriteria] = useState("");
  const [frequency, setFrequency] = useState<"daily" | "weekly">("daily");
  const [weight, setWeight] = useState(type === "main" ? 6 : 3);
  const [timeRequiredMinutes, setTimeRequiredMinutes] = useState<number | null>(25);
  const [color, setColor] = useState<TaskColorKey | null>(null);
  const [icon, setIcon] = useState("📝");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim()) return;
    onAdd({
      title: title.trim(),
      criteria: criteria.trim(),
      frequency,
      weight,
      color,
      icon,
      timeRequiredMinutes,
    });
    onClose();
  };

  const weights = Array.from({ length: 10 }, (_, i) => i + 1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-3 sm:p-4 backdrop-blur-xs animate-in fade-in duration-150"
      dir={isArabic ? "rtl" : "ltr"}
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-add-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex w-full max-w-md max-h-[calc(100dvh-1.5rem)] sm:max-h-[88dvh] flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-2xl">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between p-4 sm:p-5 pb-3 border-b border-border/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <ListTodo className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 id="task-add-modal-title" className="text-sm sm:text-base font-bold text-foreground truncate">
                {isArabic
                  ? type === "main"
                    ? "إضافة مهمة رئيسية جديدة"
                    : "إضافة مهمة فرعية جديدة"
                  : type === "main"
                    ? "Add New Main Task"
                    : "Add New Sub-task"}
              </h3>
              {parentTitle && (
                <p className="text-[11px] text-muted-foreground truncate font-medium">
                  {isArabic ? `تابعة لـ: ${parentTitle}` : `Under: ${parentTitle}`}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isArabic ? "إغلاق" : "Close"}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95 transition-all cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3.5">
            {/* Title */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                {isArabic ? "اسم المهمة *" : "Task Name *"}
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isArabic
                    ? "مثال: ممارسة البرمجة العملية"
                    : "e.g., Practical coding exercises"
                }
                className="w-full rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2.5 text-base sm:text-sm focus:bg-background focus:border-primary outline-none transition-colors shadow-xs"
                autoFocus
              />
            </div>

            {/* Criteria */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                {isArabic ? "معيار الإنجاز (اختياري)" : "Completion Criteria (Optional)"}
              </label>
              <input
                value={criteria}
                onChange={(e) => setCriteria(e.target.value)}
                placeholder={
                  isArabic
                    ? "ما الذي يثبت إتمام هذه المهمة بدقة؟"
                    : "What proves this task is completed?"
                }
                className="w-full rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2.5 text-base sm:text-sm focus:bg-background focus:border-primary outline-none transition-colors shadow-xs"
              />
            </div>

            {/* Frequency & Weight */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              {/* Frequency */}
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                  {isArabic ? "التكرار" : "Frequency"}
                </label>
                <div className="inline-flex rounded-xl border border-border/70 bg-muted/40 p-0.5 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setFrequency("daily")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 transition-all cursor-pointer touch-manipulation",
                      frequency === "daily"
                        ? "bg-card text-foreground font-semibold shadow-xs border border-border/70"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {isArabic ? "يومي" : "Daily"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFrequency("weekly")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 transition-all cursor-pointer touch-manipulation",
                      frequency === "weekly"
                        ? "bg-card text-foreground font-semibold shadow-xs border border-border/70"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {isArabic ? "أسبوعي" : "Weekly"}
                  </button>
                </div>
              </div>

              {/* Weight */}
              <div className="min-w-0">
                <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                  {isArabic ? "الأهمية / الوزن" : "Weight / Impact"}
                </label>
                <div className="scrollbar-thin grid grid-cols-5 gap-1.5 sm:flex sm:items-center sm:gap-1 sm:overflow-x-auto">
                  {weights.slice(0, type === "main" ? 10 : 5).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWeight(w)}
                      className={cn(
                        "h-8 w-full sm:h-7 sm:w-7 shrink-0 rounded-lg text-xs font-bold transition-all touch-manipulation cursor-pointer",
                        weight === w
                          ? "bg-primary text-primary-foreground shadow-xs shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]"
                          : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground border border-border/50",
                      )}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Estimated Duration (Minutes) with Quick Presets */}
            <div className="pt-2 border-t border-border/50">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  <span>{isArabic ? "الوقت التقديري (بالدقائق)" : "Estimated Duration (Minutes)"}</span>
                </label>
                {timeRequiredMinutes && timeRequiredMinutes > 0 ? (
                  <span className="text-[11px] font-bold text-primary tabular-nums">
                    {timeRequiredMinutes} {isArabic ? "دقيقة" : "mins"}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                {[10, 15, 25, 30, 45, 60].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTimeRequiredMinutes(preset)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-xs font-semibold transition-all touch-manipulation cursor-pointer",
                      timeRequiredMinutes === preset
                        ? "bg-primary text-primary-foreground shadow-xs shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground border border-border/50",
                    )}
                  >
                    {preset} {isArabic ? "د" : "m"}
                  </button>
                ))}
              </div>

              <input
                type="number"
                min={1}
                max={480}
                value={timeRequiredMinutes ?? ""}
                onChange={(e) => {
                  const val = e.target.value === "" ? null : Math.max(1, parseInt(e.target.value, 10) || 0);
                  setTimeRequiredMinutes(val);
                }}
                placeholder={isArabic ? "أو أدخل وقتاً مخصصاً..." : "Or enter custom minutes..."}
                className="w-full rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2 text-base sm:text-sm focus:bg-background focus:border-primary outline-none transition-colors shadow-xs"
              />
            </div>

            {/* Appearance: Emoji & Color Pickers */}
            <div className="flex items-center gap-3 pt-2 border-t border-border/50">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                  {isArabic ? "الأيقونة" : "Icon"}
                </label>
                <FullEmojiPicker
                  value={icon}
                  language={isArabic ? "ar" : "en"}
                  onSelect={(selected) => setIcon(selected)}
                >
                  <button
                    type="button"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/80 bg-muted/20 text-base hover:bg-muted/60 transition-all active:scale-95 shadow-xs cursor-pointer"
                    title={isArabic ? "اختر أيقونة" : "Choose icon"}
                  >
                    {icon || "📝"}
                  </button>
                </FullEmojiPicker>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                  {isArabic ? "اللون" : "Color"}
                </label>
                <TaskColorPicker
                  value={color}
                  language={isArabic ? "ar" : "en"}
                  onSelect={(selected) => setColor(selected)}
                >
                  <button
                    type="button"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/80 bg-muted/20 px-3 text-xs font-semibold text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-all active:scale-95 shadow-xs cursor-pointer"
                  >
                    <Palette className="h-3.5 w-3.5" />
                    {color ? (isArabic ? "تغيير اللون" : "Change Color") : (isArabic ? "اختر لوناً" : "Choose Color")}
                  </button>
                </TaskColorPicker>
              </div>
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
              type="submit"
              disabled={!title.trim()}
              className="h-10 sm:h-9 flex-1 sm:flex-initial sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-5 text-xs sm:text-sm font-bold text-primary-foreground shadow-xs shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-40 touch-manipulation cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{isArabic ? "إضافة الآن" : "Add Task"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TaskAddModal(props: TaskAddModalProps) {
  if (!props.isOpen) return null;
  return <TaskAddModalInner {...props} />;
}
