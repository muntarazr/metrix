'use client';

import { useState, useCallback } from 'react';
import {
    Clock,
    Target,
    Trash2,
    MoreVertical,
    Pin,
    PinOff,
    Edit2,
    ListChecks,
    BarChart3,
    Plus,
    Download,
    Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { translations, type Language } from '@/lib/translations';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { createClient } from '@/utils/supabase/client';
import type { GoalTaskStats } from '@/app/page';
import { cn } from '@/lib/utils';
import { PANEL_BASE, WELL_SURFACE } from "@/lib/surfaces";
import { ScrollArea } from '@/components/ui/scroll-area';
import { getGoalEndDaysChip } from '@/lib/goal-dates';
import { getGoalIcon } from './IconPicker';
import GoalEditDialog from './GoalEditDialog';
import { exportGoalMarkdownDirect } from '@/lib/goal-exporter';
import GoalProgressBar from '@/components/shared/GoalProgressBar';
import ConfirmModal from '@/components/shared/ConfirmModal';
import ToastNotification, { type ToastType } from '@/components/dashboard/ToastNotification';

interface Goal {
    id: string;
    title: string;
    current_points: number;
    target_points: number;
    status: string;
    created_at: string;
    estimated_completion_date?: string | null;
    total_days?: number;
    ai_summary?: string;
    icon?: string;
    is_pinned?: boolean;
    domain?: string;
}

interface GoalsListProps {
    goals: Goal[];
    taskStatsMap?: Record<string, GoalTaskStats>;
    selectedGoalId: string | null;
    onSelectGoal: (id: string) => void;
    onGoalChanged?: () => void;
    onNavigateToCreate?: () => void;
    onNavigateToManualCreate?: () => void;
    language?: Language;
}

export default function GoalsList({ goals, taskStatsMap = {}, selectedGoalId, onSelectGoal, onGoalChanged, onNavigateToCreate, onNavigateToManualCreate, language = 'ar' }: GoalsListProps) {
    const t = translations[language];
    const isArabic = language === 'ar';
    const supabase = createClient();
    const [activeTab, setActiveTab] = useState<'goals' | 'statistics'>('goals');
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
    const [exportingGoalId, setExportingGoalId] = useState<string | null>(null);
    const [confirmDeleteGoal, setConfirmDeleteGoal] = useState<{ id: string; title: string } | null>(null);
    const [toast, setToast] = useState<{ visible: boolean; message: string; type: ToastType }>({
        visible: false,
        message: '',
        type: 'success',
    });

    const showToast = useCallback((message: string, type: ToastType = 'success') => {
        setToast({ visible: true, message, type });
        setTimeout(() => {
            setToast((prev) => ({ ...prev, visible: false }));
        }, 2200);
    }, []);

    const handleExportGoal = async (goalToExport: Goal) => {
        if (exportingGoalId) return;
        try {
            setExportingGoalId(goalToExport.id);
            await exportGoalMarkdownDirect(supabase, goalToExport, isArabic);
            showToast(isArabic ? 'تم تصدير ملف الهدف بنجاح' : 'Goal exported successfully', 'success');
        } catch (err) {
            console.error('Error exporting goal:', err);
            showToast(isArabic ? 'فشل تصدير ملف الهدف' : 'Failed to export goal', 'error');
        } finally {
            setExportingGoalId(null);
        }
    };

    const handleDeleteGoal = async (goalId: string) => {
        setDeletingId(goalId);

        try {
            // Child tables are configured with ON DELETE CASCADE,
            // so deleting the goal automatically cleans up related records.
            const { error } = await supabase.from('goals').delete().eq('id', goalId);

            if (error) throw error;

            if (onGoalChanged) onGoalChanged();
            showToast(isArabic ? 'تم حذف الهدف بنجاح' : 'Goal deleted successfully', 'success');
        } catch (error: unknown) {
            console.error('Error deleting goal:', error);
            const message = error instanceof Error ? error.message : String(error);
            showToast((isArabic ? 'فشل حذف الهدف: ' : 'Failed to delete goal: ') + message, 'error');
        } finally {
            setDeletingId(null);
        }
    };

    const handleTogglePin = async (goal: Goal) => {
        try {
            const nextPinned = !goal.is_pinned;
            const { error } = await supabase
                .from('goals')
                .update({ is_pinned: nextPinned })
                .eq('id', goal.id);

            if (error) throw error;
            if (onGoalChanged) onGoalChanged(); // Refresh list
            showToast(
                nextPinned
                    ? (isArabic ? 'تم تثبيت الهدف في الشريط السريع' : 'Goal pinned to quick bar')
                    : (isArabic ? 'تم إلغاء تثبيت الهدف' : 'Goal unpinned'),
                'success'
            );
        } catch (error) {
            console.error('Error toggling pin:', error);
            showToast(isArabic ? 'تعذر تعديل تثبيت الهدف' : 'Failed to update goal pin', 'error');
        }
    };

    const openEditDialog = (goal: Goal) => {
        setEditingGoal(goal);
    };

    const isRTL = (text: string) => {
        const arabicRegex = /[\u0600-\u06ff]/;
        return arabicRegex.test(text);
    };

    return (
        <div className="w-full max-w-4xl lg:max-w-5xl 2xl:max-w-6xl mx-auto flex-1 flex flex-col gap-2 sm:gap-2.5">
            <div className={cn(WELL_SURFACE, "p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl flex-1 flex flex-col min-h-0")}>
                <div className="flex items-center gap-1.5 sm:gap-2 mb-2 sm:mb-2.5">
                    <div
                        role="tablist"
                        aria-label={isArabic ? 'تبويبات الأهداف' : 'Goals navigation tabs'}
                        className="flex flex-1 gap-1 p-0.5 sm:p-1 rounded-xl bg-muted/60 border border-border/70 h-9 min-[360px]:h-10 sm:h-10 min-w-0 shadow-xs select-none"
                    >
                        <button
                            role="tab"
                            aria-selected={activeTab === 'goals'}
                            aria-label={t.myGoals}
                            onClick={() => setActiveTab('goals')}
                            className={cn(
                                "flex flex-1 min-w-0 items-center justify-center gap-1 sm:gap-2 px-1.5 sm:px-3 py-1 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-150 cursor-pointer touch-manipulation select-none outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background active:scale-[0.98]",
                                activeTab === 'goals'
                                    ? "bg-card text-foreground font-semibold shadow-xs border border-border/70"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted/30 font-medium border border-transparent"
                            )}
                        >
                            <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-80 shrink-0" />
                            <span className="truncate">{t.myGoals}</span>
                        </button>
                        <button
                            role="tab"
                            aria-selected={activeTab === 'statistics'}
                            aria-label={t.goalsStatistics}
                            onClick={() => setActiveTab('statistics')}
                            className={cn(
                                "flex flex-1 min-w-0 items-center justify-center gap-1 sm:gap-2 px-1.5 sm:px-3 py-1 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-150 cursor-pointer touch-manipulation select-none outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background active:scale-[0.98]",
                                activeTab === 'statistics'
                                    ? "bg-card text-foreground font-semibold shadow-xs border border-border/70"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted/30 font-medium border border-transparent"
                            )}
                        >
                            <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-80 shrink-0" />
                            <span className="truncate">{t.goalsStatistics}</span>
                        </button>
                    </div>

                    {/* New Goal Button */}
                    {(onNavigateToCreate || onNavigateToManualCreate) && (
                        <button
                            type="button"
                            onClick={onNavigateToCreate || onNavigateToManualCreate}
                            className="h-9 min-[360px]:h-10 sm:h-10 px-3 min-[360px]:px-3.5 sm:px-4 rounded-xl font-semibold flex items-center justify-center gap-1.5 sm:gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs shadow-primary/25 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22)] active:scale-[0.98] transition-all text-xs min-[360px]:text-sm cursor-pointer select-none shrink-0 touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background"
                            aria-label={isArabic ? 'إضافة هدف جديد' : (t.newGoal || 'New Goal')}
                        >
                            <Plus className="w-4 h-4 shrink-0" />
                            <span className="hidden min-[380px]:inline">{isArabic ? 'هدف جديد' : (t.newGoal || 'New Goal')}</span>
                        </button>
                    )}
                </div>

                {goals.length === 0 && activeTab === 'goals' ? (
                    <div className="flex-1 min-h-0 flex items-center justify-center">
                        <div className="flex flex-col items-center justify-center text-center gap-4 max-w-md mx-auto">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border/70 bg-muted/20">
                                <Target className="w-7 h-7 text-muted-foreground/75" />
                            </div>
                            <div className="space-y-1">
                                <p className="text-foreground font-bold text-base sm:text-lg">{t.noGoalsYet}</p>
                                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                                    {isArabic
                                        ? 'ابدأ الآن بإنشاء هدفك الأول وتحديد المسار نحو تحقيقه.'
                                        : 'Start your journey by defining your first goal.'}
                                </p>
                            </div>
                            {(onNavigateToCreate || onNavigateToManualCreate) && (
                                <div className="flex items-center justify-center w-full pt-1">
                                    <Button
                                        onClick={onNavigateToCreate || onNavigateToManualCreate}
                                        className="w-full sm:w-auto px-6 h-10 rounded-xl font-bold gap-2 text-xs sm:text-sm"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>{isArabic ? 'إضافة هدف جديد' : (t.newGoal || 'New Goal')}</span>
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                ) : activeTab === 'goals' ? (
                    <ScrollArea className="flex-1 min-h-0 pe-1" dir={isArabic ? 'rtl' : 'ltr'}>
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 pb-1">
                            {goals.map((goal) => {
                                const isSelected = selectedGoalId === goal.id;
                                const titleRTL = isArabic || isRTL(goal.title);
                                const currentPoints = goal.current_points ?? 0;
                                const targetPoints = goal.target_points ?? 0;
                                const progress = targetPoints > 0
                                    ? Math.round((currentPoints / targetPoints) * 100)
                                    : 0;
                                const daysChip = getGoalEndDaysChip(goal.estimated_completion_date, isArabic);
                                const stats = taskStatsMap[goal.id];

                                return (
                                    <div
                                        key={goal.id}
                                        className={cn(
                                            "group relative w-full h-full rounded-xl border p-3 transition-all duration-200 ease-out sm:p-4 flex flex-col justify-between",
                                            isSelected
                                                ? cn(PANEL_BASE, 'border-primary/45 ring-1 ring-primary/15')
                                                : cn(PANEL_BASE, 'border-border/70 hover:border-primary/25'),
                                            deletingId === goal.id && 'opacity-50 pointer-events-none'
                                        )}
                                    >
                                        <div className="flex w-full flex-col justify-between gap-3 flex-1">
                                            <div className="flex items-start justify-between gap-2.5 w-full">
                                                <button
                                                    type="button"
                                                    onClick={() => onSelectGoal(goal.id)}
                                                    className="flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-xl transition-opacity active:opacity-80 cursor-pointer"
                                                    dir={titleRTL ? 'rtl' : 'ltr'}
                                                >
                                                    <div
                                                        className={cn(
                                                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/12 p-2 text-primary transition-colors duration-200 sm:h-11 sm:w-11',
                                                            isSelected && 'bg-primary/12 border-primary/25',
                                                        )}
                                                    >
                                                        {getGoalIcon(goal.icon)}
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <h3
                                                            className={cn(
                                                                'line-clamp-2 text-[15px] font-bold leading-snug text-foreground tracking-tight transition-colors sm:text-base text-start',
                                                                isSelected && 'text-primary',
                                                            )}
                                                        >
                                                            {goal.title}
                                                        </h3>

                                                        <div className="mt-1.5 flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar py-0.5">
                                                            {goal.is_pinned && (
                                                                <span
                                                                    className="inline-flex shrink-0 items-center justify-center rounded-full bg-primary/10 p-1 text-primary border border-primary/20 shadow-2xs"
                                                                    title={isArabic ? 'هدف مثبت' : 'Pinned goal'}
                                                                    aria-label={isArabic ? 'مثبت' : 'Pinned'}
                                                                >
                                                                    <Pin className="h-2.5 w-2.5 fill-current" />
                                                                </span>
                                                            )}
                                                            {daysChip && (
                                                                <span
                                                                    className={cn(
                                                                        'flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums border shadow-2xs transition-colors',
                                                                        daysChip.tone === 'soon' && 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
                                                                        daysChip.tone === 'today' && 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25 animate-pulse',
                                                                        daysChip.tone === 'late' && 'bg-destructive/10 text-destructive border-destructive/25',
                                                                    )}
                                                                    title={daysChip.title}
                                                                >
                                                                    <Clock className="h-2.5 w-2.5 shrink-0" aria-hidden />
                                                                    <span>{daysChip.text}</span>
                                                                </span>
                                                            )}
                                                            {stats && stats.total > 0 && (
                                                                <span
                                                                    className={cn(
                                                                        "flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums border shadow-2xs transition-colors",
                                                                        stats.completed >= stats.total
                                                                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                                                                            : "bg-muted/60 text-muted-foreground border-border/70"
                                                                    )}
                                                                    title={isArabic ? `${stats.completed} من ${stats.total} مهمة منجزة` : `${stats.completed} of ${stats.total} tasks done`}
                                                                >
                                                                    <ListChecks className="h-2.5 w-2.5 shrink-0" aria-hidden />
                                                                    <span dir="ltr">{stats.completed}/{stats.total}</span>
                                                                    {stats.completed >= stats.total && (
                                                                        <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400">✓</span>
                                                                    )}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </button>

                                                <div className="flex shrink-0 items-center gap-1">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                             <button
                                                                 type="button"
                                                                 className="relative flex h-8.5 w-8.5 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-transparent text-muted-foreground/75 transition-all hover:border-border/70 hover:bg-muted/60 hover:text-foreground active:scale-95 touch-manipulation cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                                                 aria-label={language === 'ar' ? 'خيارات الهدف' : 'Goal options'}
                                                             >
                                                                 <MoreVertical className="h-4 w-4" />
                                                             </button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align={isArabic ? 'start' : 'end'} className="w-52">
                                                            <DropdownMenuItem
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleTogglePin(goal);
                                                                }}
                                                                className="cursor-pointer"
                                                            >
                                                                {goal.is_pinned ? (
                                                                    <>
                                                                        <PinOff className="w-4 h-4" />
                                                                        {t.unpinGoal}
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Pin className="w-4 h-4" />
                                                                        {t.pinGoal}
                                                                    </>
                                                                )}
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    openEditDialog(goal);
                                                                }}
                                                                className="cursor-pointer"
                                                            >
                                                                <Edit2 className="w-4 h-4" />
                                                                {t.editGoal}
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleExportGoal(goal);
                                                                }}
                                                                disabled={exportingGoalId === goal.id}
                                                                className="cursor-pointer"
                                                            >
                                                                {exportingGoalId === goal.id ? (
                                                                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                                                                ) : (
                                                                    <Download className="w-4 h-4" />
                                                                )}
                                                                <span>
                                                                    {exportingGoalId === goal.id
                                                                        ? (language === 'ar' ? 'جارٍ التصدير...' : 'Exporting...')
                                                                        : (language === 'ar' ? 'تصدير الهدف' : 'Export Goal')}
                                                                </span>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                variant="destructive"
                                                                className="cursor-pointer"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setConfirmDeleteGoal({ id: goal.id, title: goal.title });
                                                                }}
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                                {language === 'ar' ? 'حذف الهدف' : 'Delete Goal'}
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => onSelectGoal(goal.id)}
                                                className="w-full mt-3 cursor-pointer text-start outline-none rounded-lg focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 active:opacity-85 transition-opacity"
                                                aria-label={isArabic ? `التقدم: ${progress}%` : `Progress: ${progress}%`}
                                            >
                                                <GoalProgressBar
                                                    currentPoints={currentPoints}
                                                    targetPoints={targetPoints}
                                                    progress={progress}
                                                />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </ScrollArea>
                ) : (
                    <div className="flex-1 min-h-0 flex items-center justify-center p-6">
                        <div className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-2xl border border-border/70 bg-muted/20 text-muted-foreground shadow-2xs">
                            <BarChart3 className="w-4 h-4 text-primary/80 shrink-0" />
                            <span className="text-xs sm:text-sm font-medium text-foreground/85 tracking-tight">
                                {isArabic ? 'الإحصائيات قيد التطوير' : 'Statistics are under development'}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            <GoalEditDialog
                goal={editingGoal ? {
                    ...editingGoal,
                    estimated_completion_date: editingGoal.estimated_completion_date || editingGoal.created_at,
                } : null}
                open={!!editingGoal}
                onOpenChange={(open) => {
                    if (!open) {
                        setEditingGoal(null);
                    }
                }}
                language={language}
                onSaved={() => {
                    setEditingGoal(null);
                    if (onGoalChanged) onGoalChanged();
                }}
            />

            <ConfirmModal
                isOpen={!!confirmDeleteGoal}
                title={isArabic ? 'حذف الهدف' : 'Delete Goal'}
                message={
                    confirmDeleteGoal
                        ? isArabic
                            ? `هل أنت متأكد من حذف الهدف "${confirmDeleteGoal.title}"؟ لا يمكن التراجع عن هذا الإجراء.`
                            : `Are you sure you want to delete "${confirmDeleteGoal.title}"? This action cannot be undone.`
                        : ''
                }
                confirmLabel={isArabic ? 'حذف' : 'Delete'}
                variant="danger"
                language={language}
                onCancel={() => setConfirmDeleteGoal(null)}
                onConfirm={() => {
                    if (confirmDeleteGoal) handleDeleteGoal(confirmDeleteGoal.id);
                }}
            />

            <ToastNotification
                visible={toast.visible}
                message={toast.message}
                type={toast.type}
            />
        </div>
    );
}
