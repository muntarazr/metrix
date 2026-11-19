'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Check, Palette, RotateCcw, Smile, Sparkles } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import {
  getTaskEmojiCategoryKey,
  getTaskEmojiOptions,
  TASK_EMOJI_CATEGORIES,
  type TaskEmojiCategoryKey,
} from '@/lib/task-appearance';
import { type Language } from '@/lib/translations';
import {
  getTaskAccent,
  normalizeTaskColorKey,
  TASK_COLOR_OPTIONS,
  type TaskColorKey,
} from '@/lib/task-colors';
import { getGoalIcon, IconPickerPanel, ICONS } from '@/components/goal/IconPicker';

interface TaskAppearancePickerProps {
  value?: string | null;
  seed?: string | null;
  currentEmoji?: string | null;
  language?: Language;
  align?: 'start' | 'center' | 'end';
  onEmojiSelect: (emojiOrIcon: string) => void;
  onColorSelect: (color: TaskColorKey | null) => void;
  children: ReactNode;
}

type PickerMode = 'icon' | 'emoji' | 'color';

export default function TaskAppearancePicker({
  value,
  seed,
  currentEmoji,
  language = 'ar',
  align = 'start',
  onEmojiSelect,
  onColorSelect,
  children,
}: TaskAppearancePickerProps) {
  const [open, setOpen] = useState(false);
  const isSvgIcon = Boolean(currentEmoji && currentEmoji in ICONS);
  const [mode, setMode] = useState<PickerMode>(() => (isSvgIcon ? 'icon' : 'emoji'));
  const [emojiCategory, setEmojiCategory] = useState<TaskEmojiCategoryKey>(() =>
    getTaskEmojiCategoryKey(currentEmoji),
  );
  const isArabic = language === 'ar';
  const selectedKey = normalizeTaskColorKey(value);
  const autoAccent = useMemo(() => getTaskAccent(seed), [seed]);

  const emojiOptions = useMemo(
    () => getTaskEmojiOptions(emojiCategory, currentEmoji),
    [currentEmoji, emojiCategory],
  );

  const labels = isArabic
    ? { icon: 'أيقونات', emoji: 'إيموجي', color: 'لون', auto: 'تلقائي' }
    : { icon: 'Icons', emoji: 'Emoji', color: 'Color', auto: 'Auto' };

  const closePicker = () => setOpen(false);

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) {
          setEmojiCategory(getTaskEmojiCategoryKey(currentEmoji));
          if (currentEmoji && currentEmoji in ICONS) {
            setMode('icon');
          }
        }
      }}
    >
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align={align}
        sideOffset={8}
        className="w-[20rem] sm:w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border-border/70 bg-popover/95 p-2.5 shadow-2xl backdrop-blur-xl"
      >
        {/* Top Header: 3 Tabs (Icons, Emojis, Colors) */}
        <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-border/40 pb-2">
          <div className="inline-flex rounded-xl border border-border/70 bg-muted/30 p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => setMode('icon')}
              className={cn(
                'inline-flex h-7 items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold transition-all cursor-pointer touch-manipulation select-none',
                mode === 'icon'
                  ? 'bg-card text-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:bg-background hover:text-foreground',
              )}
              aria-label={labels.icon}
              title={labels.icon}
            >
              <Sparkles className="h-3 w-3 text-primary" />
              <span>{labels.icon}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('emoji')}
              className={cn(
                'inline-flex h-7 items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold transition-all cursor-pointer touch-manipulation select-none',
                mode === 'emoji'
                  ? 'bg-card text-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:bg-background hover:text-foreground',
              )}
              aria-label={labels.emoji}
              title={labels.emoji}
            >
              <Smile className="h-3 w-3" />
              <span>{labels.emoji}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('color')}
              className={cn(
                'inline-flex h-7 items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold transition-all cursor-pointer touch-manipulation select-none',
                mode === 'color'
                  ? 'bg-card text-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:bg-background hover:text-foreground',
              )}
              aria-label={labels.color}
              title={labels.color}
            >
              <Palette className="h-3 w-3" />
              <span>{labels.color}</span>
            </button>
          </div>

          {mode === 'color' ? (
            <button
              type="button"
              onClick={() => {
                onColorSelect(null);
                closePicker();
              }}
              className={cn(
                'inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-all hover:-translate-y-0.5 cursor-pointer touch-manipulation select-none',
                !selectedKey
                  ? cn(autoAccent.softClass, autoAccent.borderClass, autoAccent.textClass)
                  : 'border-border bg-background text-muted-foreground hover:text-foreground',
              )}
              aria-label={labels.auto}
              title={labels.auto}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-border/60 bg-muted/20 text-xs shrink-0 select-none">
              <span className="h-3.5 w-3.5 flex items-center justify-center leading-none [&_svg]:w-3.5 [&_svg]:h-3.5">
                {getGoalIcon(currentEmoji)}
              </span>
            </span>
          )}
        </div>

        {mode === 'icon' ? (
          <div className="pt-0.5">
            <IconPickerPanel
              selectedIcon={currentEmoji || undefined}
              onSelect={(iconName) => {
                onEmojiSelect(iconName);
                closePicker();
              }}
            />
          </div>
        ) : mode === 'emoji' ? (
          <>
            <div className="scrollbar-thin mb-2 flex gap-1 overflow-x-auto pb-0.5">
              {TASK_EMOJI_CATEGORIES.map((category) => {
                const isSelected = emojiCategory === category.key;
                const label = isArabic ? category.labelAr : category.labelEn;

                return (
                  <button
                    key={category.key}
                    type="button"
                    onClick={() => setEmojiCategory(category.key)}
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-base transition-all hover:bg-muted/60 touch-manipulation select-none cursor-pointer',
                      isSelected
                        ? 'border-primary/25 bg-primary/12 shadow-sm shadow-primary/12'
                        : 'border-border/70 bg-background text-muted-foreground',
                    )}
                    aria-label={label}
                    title={label}
                  >
                    {category.icon}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-6 gap-1.5 max-h-[min(16rem,var(--radix-popover-content-available-height,16rem))] overflow-y-auto overscroll-contain pe-0.5">
              {emojiOptions.map((emoji) => {
                const isSelected = emoji === currentEmoji;

                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onEmojiSelect(emoji);
                      closePicker();
                    }}
                    className={cn(
                      'relative flex h-10 w-full items-center justify-center rounded-xl border text-[18px] transition-all hover:-translate-y-0.5 hover:bg-muted/60 touch-manipulation select-none cursor-pointer',
                      isSelected
                        ? 'border-primary/25 bg-primary/12 shadow-sm shadow-primary/12'
                        : 'border-border/70 bg-background',
                    )}
                    aria-label={emoji}
                    title={emoji}
                  >
                    {emoji}
                    {isSelected ? (
                      <span className="absolute end-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-5 gap-2 pt-0.5">
            {TASK_COLOR_OPTIONS.map((accent) => {
              const isSelected = selectedKey === accent.key;

              return (
                <button
                  key={accent.key}
                  type="button"
                  onClick={() => {
                    onColorSelect(accent.key);
                    closePicker();
                  }}
                  className={cn(
                    'relative flex h-11 items-center justify-center rounded-xl border transition-all hover:-translate-y-0.5 touch-manipulation select-none cursor-pointer',
                    accent.softClass,
                    accent.borderClass,
                    isSelected && 'ring-2 ring-primary/25',
                  )}
                  aria-label={isArabic ? accent.labelAr : accent.labelEn}
                  title={isArabic ? accent.labelAr : accent.labelEn}
                >
                  <span className={cn('h-5 w-5 rounded-full ring-2 ring-background', accent.swatchClass)} />
                  {isSelected ? (
                    <span className="absolute end-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
