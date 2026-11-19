"use client";

import { useEffect, useState } from "react";
import { Loader2, Palette, Clock } from "lucide-react";
import type { Language } from "@/lib/translations";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getGoalIcon } from "@/components/goal/IconPicker";
import FullEmojiPicker from "@/components/shared/FullEmojiPicker";
import TaskColorPicker from "@/components/shared/TaskColorPicker";
import { getTaskAccent, type TaskColorKey } from "@/lib/task-colors";

/** Every field of a task that a user is allowed to change. */
export interface EditableTask {
  id: string;
  task_description: string;
  task_type: "main" | "sub";
  frequency: string;
  impact_weight: number;
  time_required_minutes?: number | null;
  completion_criteria?: string | null;
  icon?: string | null;
  accent_color?: TaskColorKey | null;
}

export interface TaskPatch {
  task_description: string;
  frequency: "daily" | "weekly";
  impact_weight: number;
  time_required_minutes: number;
  completion_criteria: string;
  icon?: string | null;
  accent_color?: TaskColorKey | null;
}

interface TaskEditDialogProps {
  task: EditableTask | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (taskId: string, patch: TaskPatch) => Promise<void>;
  language?: Language;
  goalTitle?: string;
}

/** Main tasks weigh up to 10; a subtask sits inside one, so it caps at 5. */
const weightScale = (taskType: "main" | "sub") =>
  taskType === "main"
    ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    : [1, 2, 3, 4, 5];

const MINUTE_PRESETS = [10, 15, 25, 30, 45, 60];

export default function TaskEditDialog({
  task,
  open,
  onOpenChange,
  onSave,
  language = "ar",
}: TaskEditDialogProps) {
  const isArabic = language === "ar";

  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState<"daily" | "weekly">("daily");
  const [weight, setWeight] = useState(1);
  const [minutes, setMinutes] = useState("0");
  const [criteria, setCriteria] = useState("");
  const [icon, setIcon] = useState("📝");
  const [accentColor, setAccentColor] = useState<TaskColorKey | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!task || !open) {
      return;
    }

    setDescription(task.task_description ?? "");
    setFrequency(task.frequency === "weekly" ? "weekly" : "daily");
    setWeight(task.impact_weight ?? 1);
    setMinutes(String(task.time_required_minutes ?? 0));
    setCriteria(task.completion_criteria ?? "");
    setIcon(task.icon || "📝");
    setAccentColor(task.accent_color ?? null);
    setErrorMessage(null);
  }, [task, open]);

  const t = {
    titleMain: isArabic ? "تعديل المهمة" : "Edit Task",
    titleSub: isArabic ? "تعديل المهمة الفرعية" : "Edit Subtask",
    subBadge: isArabic ? "مهمة فرعية" : "Subtask",
    description: isArabic ? "اسم المهمة *" : "Task Name *",
    descriptionPlaceholder: isArabic
      ? "مثال: ممارسة الرياضة الصباحية"
      : "Example: Morning workout",
    changeColor: isArabic ? "تغيير اللون" : "Change Color",
    chooseColor: isArabic ? "اختر لوناً" : "Choose Color",
    frequency: isArabic ? "التكرار" : "Cadence",
    daily: isArabic ? "يومي" : "Daily",
    weekly: isArabic ? "أسبوعي" : "Weekly",
    weight: isArabic ? "الأهمية / الوزن" : "Weight / Impact",
    minutes: isArabic ? "الوقت المطلوب (دقيقة)" : "Time Required (minutes)",
    minutesPresets: isArabic ? "أوقات سريعة:" : "Quick times:",
    criteria: isArabic ? "معيار الإنجاز (اختياري)" : "Completion Criteria (Optional)",
    criteriaPlaceholder: isArabic
      ? "مثال: تسجيل بطول 10 دقائق + خطآن مكتوبان."
      : "Example: a 10-minute recording plus two written fixes.",
    cancel: isArabic ? "إلغاء" : "Cancel",
    save: isArabic ? "حفظ التعديلات" : "Save Changes",
    required: isArabic ? "اكتب اسم المهمة أولاً." : "Enter a task name first.",
    minutesError: isArabic
      ? "الوقت يجب أن يكون بين 0 و 1440 دقيقة."
      : "Time must be between 0 and 1440 minutes.",
    saveError: isArabic
      ? "تعذر حفظ التعديلات. حاول مرة ثانية."
      : "Could not save your changes. Please try again.",
    changeIcon: isArabic ? "تغيير الأيقونة" : "Change icon",
  };

  const handleClose = () => {
    if (isSaving) {
      return;
    }
    onOpenChange(false);
  };

  const handleSave = async () => {
    if (!task) {
      return;
    }

    const trimmed = description.trim();
    if (!trimmed) {
      setErrorMessage(t.required);
      return;
    }

    const numericMinutes = Number(minutes);
    if (!Number.isFinite(numericMinutes) || numericMinutes < 0 || numericMinutes > 1440) {
      setErrorMessage(t.minutesError);
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      await onSave(task.id, {
        task_description: trimmed,
        frequency,
        impact_weight: weight,
        time_required_minutes: Math.round(numericMinutes),
        completion_criteria: criteria.trim(),
        icon,
        accent_color: accentColor,
      });
      onOpenChange(false);
    } catch (error: unknown) {
      console.error("Error saving task:", error);
      setErrorMessage(t.saveError);
    } finally {
      setIsSaving(false);
    }
  };

  const isSub = task?.task_type === "sub";
  const autoAccent = getTaskAccent(description || task?.task_description, accentColor);

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : handleClose())}>
      <DialogContent
        dir={isArabic ? "rtl" : "ltr"}
        className="flex max-h-[calc(100dvh-1.5rem)] sm:max-h-[88dvh] w-[calc(100vw-1.5rem)] sm:w-full max-w-md sm:max-w-lg flex-col overflow-hidden rounded-3xl border border-border/70 bg-card p-0 shadow-2xl shadow-black/25"
      >
        <DialogHeader className="shrink-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-border/60 text-start">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl border text-base shadow-xs",
                  accentColor ? cn(autoAccent.softClass, autoAccent.borderClass, autoAccent.textClass) : "bg-primary/10 text-primary border-primary/20",
                )}
              >
                {getGoalIcon(icon)}
              </div>
              <div>
                <DialogTitle className="text-sm sm:text-base font-bold text-foreground">
                  {isSub ? t.titleSub : t.titleMain}
                </DialogTitle>
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  {isSub && (
                    <>
                      <span className="font-semibold text-primary">{t.subBadge}</span>
                      <span>•</span>
                    </>
                  )}
                  <span>{frequency === "daily" ? t.daily : t.weekly}</span>
                </div>
              </div>
            </div>
          </div>
          <DialogDescription className="sr-only">
            {isSub ? t.titleSub : t.titleMain}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 space-y-3.5 sm:space-y-4 overflow-y-auto overscroll-contain px-4 sm:px-6 py-3.5 sm:py-4">
          {errorMessage && (
            <div className="rounded-xl border border-destructive/25 bg-destructive/12 px-3.5 py-2.5 text-xs font-semibold text-destructive">
              {errorMessage}
            </div>
          )}

          <div className="space-y-3.5 sm:space-y-4 rounded-2xl border border-border/70 bg-muted/15 p-3.5 sm:p-4">
            {/* Task Name, Icon & Accent Color */}
            <div className="space-y-1.5">
              <Label htmlFor="task-edit-description" className="text-xs font-bold text-foreground">
                {t.description}
              </Label>
              <div className="flex items-center gap-2">
                <FullEmojiPicker
                  value={icon}
                  language={language}
                  onSelect={(newIcon) => setIcon(newIcon)}
                >
                  <button
                    type="button"
                    aria-label={t.changeIcon}
                    title={t.changeIcon}
                    className="h-10 w-10 shrink-0 bg-muted/30 text-foreground hover:bg-muted/70 transition-all duration-150 rounded-xl flex items-center justify-center cursor-pointer border border-border/80 shadow-xs active:scale-95 touch-manipulation select-none"
                  >
                    <span className="h-5 w-5 flex items-center justify-center text-lg leading-none transition-transform duration-200 hover:scale-110">
                      {getGoalIcon(icon)}
                    </span>
                  </button>
                </FullEmojiPicker>

                <Input
                  id="task-edit-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSave();
                    }
                  }}
                  placeholder={t.descriptionPlaceholder}
                  dir={isArabic ? "rtl" : "ltr"}
                  className="h-10 flex-1 rounded-xl border border-border/80 bg-background px-3.5 text-base sm:text-sm shadow-xs focus:border-primary transition-colors duration-200"
                />

                <TaskColorPicker
                  value={accentColor}
                  language={language}
                  seed={description}
                  align={isArabic ? "start" : "end"}
                  onSelect={(selectedColor) => setAccentColor(selectedColor)}
                >
                  <button
                    type="button"
                    aria-label={accentColor ? t.changeColor : t.chooseColor}
                    title={accentColor ? t.changeColor : t.chooseColor}
                    className={cn(
                      "h-10 w-10 shrink-0 transition-all duration-150 rounded-xl flex items-center justify-center cursor-pointer border border-border/80 shadow-xs active:scale-95 touch-manipulation select-none",
                      accentColor
                        ? cn("bg-background", autoAccent.softClass, autoAccent.textClass)
                        : "bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/70",
                    )}
                  >
                    {accentColor ? (
                      <span className={cn("h-4 w-4 rounded-full ring-2 ring-background shadow-xs", autoAccent.swatchClass)} />
                    ) : (
                      <Palette className="h-4 w-4" />
                    )}
                  </button>
                </TaskColorPicker>
              </div>
            </div>

            {/* Frequency & Time Required */}
            <div className="grid gap-3 sm:grid-cols-2 pt-2 border-t border-border/50">
              {/* Frequency Toggle */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-muted-foreground">{t.frequency}</Label>
                <div className="flex rounded-xl border border-border/80 bg-muted/40 p-1 shadow-xs">
                  {(["daily", "weekly"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setFrequency(option)}
                      className={cn(
                        "flex-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-all duration-200 touch-manipulation cursor-pointer",
                        frequency === option
                          ? "bg-card text-foreground shadow-xs border border-border/70"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
                      )}
                    >
                      {option === "daily" ? t.daily : t.weekly}
                    </button>
                  ))}
                </div>
              </div>

              {/* Minutes Required */}
              <div className="space-y-1.5">
                <Label htmlFor="task-edit-minutes" className="text-xs font-bold text-muted-foreground">
                  {t.minutes}
                </Label>
                <div className="relative">
                  <Input
                    id="task-edit-minutes"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={1440}
                    step={5}
                    value={minutes}
                    onChange={(event) => setMinutes(event.target.value)}
                    dir="ltr"
                    className="h-10 rounded-xl border border-border/80 bg-background px-3.5 text-base sm:text-sm shadow-xs focus:border-primary transition-colors duration-200 ps-9"
                  />
                  <Clock className="absolute start-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Quick Time Preset Chips */}
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground">
                {t.minutesPresets}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {MINUTE_PRESETS.map((p) => {
                  const isSelected = Number(minutes) === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setMinutes(String(p))}
                      className={cn(
                        "h-7 px-2.5 rounded-lg text-xs font-bold transition-all touch-manipulation select-none cursor-pointer",
                        isSelected
                          ? "bg-primary text-primary-foreground shadow-xs shadow-primary/20"
                          : "bg-background border border-border/70 text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {p} {isArabic ? "د" : "m"}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Weight Scale */}
            <div className="space-y-1.5 pt-2 border-t border-border/50">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-muted-foreground">{t.weight}</Label>
                <span className="text-xs font-bold text-primary tabular-nums">
                  {weight} / {isSub ? 5 : 10}
                </span>
              </div>
              <div className="scrollbar-thin grid grid-cols-5 gap-1.5 sm:flex sm:gap-1 sm:overflow-x-auto pb-1">
                {weightScale(task?.task_type ?? "sub").map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setWeight(value)}
                    className={cn(
                      "h-9 w-full sm:w-9 shrink-0 rounded-xl text-xs font-bold transition-all touch-manipulation select-none cursor-pointer",
                      weight === value
                        ? "bg-primary text-primary-foreground shadow-xs shadow-primary/20 scale-[1.02]"
                        : "bg-background border border-border/70 text-muted-foreground hover:text-foreground hover:bg-muted/60",
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            {/* Completion Criteria */}
            <div className="space-y-1.5 pt-2 border-t border-border/50">
              <Label htmlFor="task-edit-criteria" className="text-xs font-bold text-muted-foreground">
                {t.criteria}
              </Label>
              <Textarea
                id="task-edit-criteria"
                value={criteria}
                onChange={(event) => setCriteria(event.target.value)}
                placeholder={t.criteriaPlaceholder}
                dir={isArabic ? "rtl" : "ltr"}
                className="min-h-16 rounded-xl border border-border/80 bg-background px-3.5 py-2.5 text-base sm:text-sm leading-6 shadow-xs focus:border-primary transition-colors duration-200"
              />
            </div>
          </div>
        </div>

        <DialogFooter
          className="flex-row items-center justify-end shrink-0 gap-2 border-t border-border/70 bg-card/95 backdrop-blur-xs px-4 sm:px-6 py-3 sm:py-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-4"
        >
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isSaving}
            className="h-10 sm:h-9 flex-1 sm:flex-initial sm:w-auto rounded-xl font-bold border-border touch-manipulation"
          >
            {t.cancel}
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="h-10 sm:h-9 flex-1 sm:flex-initial sm:w-auto rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-md touch-manipulation"
          >
            {isSaving && <Loader2 className="me-2 h-4 w-4 animate-spin shrink-0" />}
            {t.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
