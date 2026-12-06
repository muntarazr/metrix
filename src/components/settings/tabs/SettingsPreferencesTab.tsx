'use client';

import { useState } from 'react';
import { Sun, Moon, Globe, ScrollText, ExternalLink, BellRing, MessageCircle, ChevronDown } from 'lucide-react';
import { CONTACTS, RELEASES } from '@/lib/about-metrix';
import { ContactLink } from '@/components/shared/ContactLink';
import { translations, type Language } from '@/lib/translations';
import { cn } from '@/lib/utils';

interface SettingsPreferencesTabProps {
    theme: 'light' | 'dark';
    onThemeChange: (theme: 'light' | 'dark') => void;
    language: Language;
    onLanguageChange: (lang: Language) => void;
    onOpenManifesto: () => void;
}

export default function SettingsPreferencesTab({
    theme,
    onThemeChange,
    language,
    onLanguageChange,
    onOpenManifesto,
}: SettingsPreferencesTabProps) {
    const t = translations[language];
    const [expandedOlder, setExpandedOlder] = useState<Record<string, boolean>>({});
    const copy = language === 'ar'
        ? { updates: 'التحديثات', features: 'الميزات', fixes: 'الإصلاحات', improvements: 'التحسينات', none: 'لا توجد تحديثات في هذا القسم.', contact: 'تواصل معي' }
        : { updates: 'What’s new', features: 'Features', fixes: 'Fixes', improvements: 'Improvements', none: 'No changes in this category.', contact: 'Contact me' };

    const [latestRelease, ...olderReleases] = RELEASES;

    const toggleOlderRelease = (version: string) => {
        setExpandedOlder((prev) => ({ ...prev, [version]: !prev[version] }));
    };

    const renderReleaseCategories = (release: (typeof RELEASES)[number]) => (
        <div className="space-y-2.5">
            {([['features', copy.features], ['fixes', copy.fixes], ['improvements', copy.improvements]] as const).map(([category, label]) => {
                const entries: readonly string[] = release[category][language];
                return (
                    <div key={category}>
                        <h4 className="text-xs font-semibold text-foreground">{label}</h4>
                        {entries.length > 0 ? (
                            <ul className="mt-1 list-disc space-y-0.5 ps-4 text-xs leading-relaxed text-muted-foreground">
                                {entries.map((entry) => <li key={entry}>{entry}</li>)}
                            </ul>
                        ) : <p className="mt-0.5 text-xs text-muted-foreground">{copy.none}</p>}
                    </div>
                );
            })}
        </div>
    );

    return (
        <div className="w-full space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300">
            <div className="rounded-xl border border-border/50 bg-card overflow-hidden divide-y divide-border/50 shadow-sm">
                {/* Appearance */}
                <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-3 hover:bg-muted/12 transition-colors">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="shrink-0 w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-2xs">
                            {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                        </div>
                        <p className="font-black text-foreground text-xs sm:text-sm truncate">{t.appearance}</p>
                    </div>
                    <div className="flex gap-1 shrink-0 bg-muted/60 p-0.5 sm:p-1 rounded-xl border border-border/50 shadow-xs select-none">
                        <button
                            type="button"
                            onClick={() => onThemeChange('light')}
                            className={cn(
                                "flex items-center justify-center px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer select-none touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background active:scale-[0.98]",
                                theme === 'light' ? "bg-card text-foreground font-semibold shadow-xs border border-border/50" : "text-muted-foreground hover:text-foreground hover:bg-muted/30 font-medium border border-transparent"
                            )}
                            title={t.lightMode}
                        >
                            <Sun className="w-3.5 h-3.5 me-1" />
                            <span>{t.lightMode}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onThemeChange('dark')}
                            className={cn(
                                "flex items-center justify-center px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer select-none touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background active:scale-[0.98]",
                                theme === 'dark' ? "bg-card text-foreground font-semibold shadow-xs border border-border/50" : "text-muted-foreground hover:text-foreground hover:bg-muted/30 font-medium border border-transparent"
                            )}
                            title={t.darkMode}
                        >
                            <Moon className="w-3.5 h-3.5 me-1" />
                            <span>{t.darkMode}</span>
                        </button>
                    </div>
                </div>

                {/* Language */}
                <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-3 hover:bg-muted/12 transition-colors">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="shrink-0 w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-2xs">
                            <Globe className="w-4 h-4" />
                        </div>
                        <p className="font-black text-foreground text-xs sm:text-sm truncate">{t.language}</p>
                    </div>
                    <div className="flex gap-1 shrink-0 bg-muted/60 p-0.5 sm:p-1 rounded-xl border border-border/50 shadow-xs select-none">
                        <button
                            type="button"
                            onClick={() => onLanguageChange('en')}
                            className={cn(
                                "flex items-center justify-center px-3 py-1 sm:py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer select-none touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background active:scale-[0.98]",
                                language === 'en' ? "bg-card text-foreground font-semibold shadow-xs border border-border/50" : "text-muted-foreground hover:text-foreground hover:bg-muted/30 font-medium border border-transparent"
                            )}
                            title={t.english}
                        >
                            <span>{t.english}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onLanguageChange('ar')}
                            className={cn(
                                "flex items-center justify-center px-3 py-1 sm:py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer select-none touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background active:scale-[0.98]",
                                language === 'ar' ? "bg-card text-foreground font-semibold shadow-xs border border-border/50" : "text-muted-foreground hover:text-foreground hover:bg-muted/30 font-medium border border-transparent"
                            )}
                            title={t.arabic}
                        >
                            <span>{t.arabic}</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="rounded-xl border border-border/50 bg-card overflow-hidden divide-y divide-border/50 shadow-sm">
                <details className="group">
                    <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2.5 px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-muted/12 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary sm:px-4 sm:text-sm [&::-webkit-details-marker]:hidden">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary"><BellRing aria-hidden className="size-4" /></span>
                        <span className="flex-1">{copy.updates}</span>
                        <span dir="ltr" className="text-xs font-semibold tabular-nums text-muted-foreground">{RELEASES[0].version}</span>
                        <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform motion-reduce:transition-none group-open:rotate-180" />
                    </summary>
                    <div className="border-t border-border/50 px-3.5 pb-3.5 sm:px-4">
                        {latestRelease && (
                            <div className="mt-3 space-y-2.5">
                                <h3 dir="ltr" className="w-fit rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-primary">{latestRelease.version}</h3>
                                {renderReleaseCategories(latestRelease)}
                            </div>
                        )}
                        {olderReleases.length > 0 && (
                            <div className="mt-3 space-y-1.5 border-t border-border/50 pt-3">
                                {olderReleases.map((release) => {
                                    const isExpanded = Boolean(expandedOlder[release.version]);
                                    return (
                                        <div key={release.version} className="rounded-lg border border-border/50 bg-muted/20 overflow-hidden">
                                            <button
                                                type="button"
                                                aria-expanded={isExpanded}
                                                onClick={() => toggleOlderRelease(release.version)}
                                                className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/40 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                                            >
                                                <span dir="ltr" className="rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-primary">{release.version}</span>
                                                <ChevronDown aria-hidden className={cn("size-3.5 text-muted-foreground transition-transform motion-reduce:transition-none", isExpanded && "rotate-180")} />
                                            </button>
                                            {isExpanded && (
                                                <div className="border-t border-border/50 px-2.5 py-2.5">
                                                    {renderReleaseCategories(release)}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </details>
                <details className="group">
                    <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2.5 px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-muted/12 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary sm:px-4 sm:text-sm [&::-webkit-details-marker]:hidden">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary"><MessageCircle aria-hidden className="size-4" /></span>
                        <span className="flex-1">{copy.contact}</span>
                        <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform motion-reduce:transition-none group-open:rotate-180" />
                    </summary>
                    <div className="divide-y divide-border/50 border-t border-border/50 px-4 pb-2">
                        {Object.values(CONTACTS).map((contact) => (
                            <ContactLink key={contact.label} href={contact.href} className="flex min-h-11 items-center justify-between gap-3 py-2 text-xs focus-visible:outline-2 focus-visible:outline-primary">
                                <span className="font-semibold text-foreground">{contact.label}</span>
                                <span className="flex items-center gap-2 text-muted-foreground"><span dir="ltr">{contact.value}</span><ExternalLink aria-hidden className="size-3.5" /></span>
                            </ContactLink>
                        ))}
                    </div>
                </details>
            </div>

            {/* Matrix Story Card */}
            <div className="rounded-xl border border-border/50 bg-card p-4 sm:p-5 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="shrink-0 w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-2xs">
                        <ScrollText className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="font-bold text-foreground text-sm">{t.matrixStory}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onOpenManifesto}
                        className="shrink-0 rounded-xl bg-primary text-primary-foreground px-3.5 py-2 text-xs font-semibold transition-all hover:bg-primary/90 active:scale-[0.98] cursor-pointer shadow-xs shadow-primary/25 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background"
                    >
                        {t.readStory}
                    </button>
                </div>
            </div>
        </div>
    );
}
