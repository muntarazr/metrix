'use client';

import { useMemo, useState } from 'react';
import { Check, Smile, Sparkles } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  getTaskEmojiCategoryKey,
  getTaskEmojiOptions,
  TASK_EMOJI_CATEGORIES,
  type TaskEmojiCategoryKey,
} from '@/lib/task-appearance';
import { type Language } from '@/lib/translations';
import { cn } from '@/lib/utils';
import { getGoalIcon, IconPickerPanel, ICONS, type IconName } from '@/components/goal/IconPicker';

interface FullEmojiPickerProps {
  onSelect: (emojiOrIcon: string) => void;
  value?: string | null;
  language?: Language;
  children: React.ReactNode;
}

export default function FullEmojiPicker({ onSelect, value, language = 'ar', children }: FullEmojiPickerProps) {
  const [open, setOpen] = useState(false);
  const isSvgIcon = Boolean(value && value in ICONS);
  const [mode, setMode] = useState<'icon' | 'emoji'>(() => (isSvgIcon ? 'icon' : 'emoji'));
  const [emojiCategory, setEmojiCategory] = useState<TaskEmojiCategoryKey>(() =>
    getTaskEmojiCategoryKey(value),
  );
  const emojiOptions = useMemo(
    () => getTaskEmojiOptions(emojiCategory, value),
    [emojiCategory, value],
  );

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) {
          setEmojiCategory(getTaskEmojiCategoryKey(value));
          if (value && value in ICONS) {
            setMode('icon');
          }
        }
      }}
    >
      <PopoverTrigger asChild>
        {children}
      </PopoverTrigger>
      <PopoverContent
        className="w-[19rem] sm:w-[21rem] max-w-[calc(100vw-2rem)] rounded-2xl border-border/70 bg-popover/95 p-2.5 shadow-2xl backdrop-blur-xl"
        align="start"
        sideOffset={8}
      >
        {/* Mode Switcher: Icons vs Emoji */}
        <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-border/40 pb-2">
          <div className="inline-flex rounded-xl border border-border/70 bg-muted/30 p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => setMode('icon')}
              className={cn(
                'inline-flex h-7 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-all cursor-pointer touch-manipulation select-none',
                mode === 'icon'
                  ? 'bg-card text-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:bg-background hover:text-foreground',
              )}
            >
              <Sparkles className="h-3 w-3 text-primary" />
              <span>{language === 'ar' ? 'أيقونات' : 'Icons'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('emoji')}
              className={cn(
                'inline-flex h-7 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-all cursor-pointer touch-manipulation select-none',
                mode === 'emoji'
                  ? 'bg-card text-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:bg-background hover:text-foreground',
              )}
            >
              <Smile className="h-3 w-3" />
              <span>{language === 'ar' ? 'إيموجي' : 'Emoji'}</span>
            </button>
          </div>

          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-border/60 bg-muted/20 text-xs shrink-0 select-none">
            <span className="h-3.5 w-3.5 flex items-center justify-center leading-none [&_svg]:w-3.5 [&_svg]:h-3.5">
              {getGoalIcon(value)}
            </span>
          </span>
        </div>

        {mode === 'icon' ? (
          <div className="pt-0.5">
            <IconPickerPanel
              selectedIcon={value || undefined}
              onSelect={(iconName) => {
                onSelect(iconName);
                setOpen(false);
              }}
            />
          </div>
        ) : (
          <>
            <div className="scrollbar-thin mb-2 flex gap-1 overflow-x-auto overscroll-x-contain touch-pan-x pb-0.5">
              {TASK_EMOJI_CATEGORIES.map((category) => {
                const isSelected = emojiCategory === category.key;
                const label = language === 'ar' ? category.labelAr : category.labelEn;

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
                const isSelected = emoji === value;

                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onSelect(emoji);
                      setOpen(false);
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
        )}
      </PopoverContent>
    </Popover>
  );
}
