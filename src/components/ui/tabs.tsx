"use client"

import * as React from "react"
import * as TabsPrimitive from "radix-ui"
import { cn } from "@/lib/utils"

export const primaryTabListClass =
  "flex items-center gap-1 p-1 rounded-2xl bg-muted/60 border border-border/50 shadow-xs backdrop-blur-xs select-none"

export const primaryTabTriggerClass =
  "flex flex-1 min-w-0 items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer select-none touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98] data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-border/50 text-muted-foreground hover:text-foreground hover:bg-muted/30"

export const subTabListClass =
  "flex items-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-xl bg-muted/60 border border-border/50 shadow-xs select-none"

export const subTabTriggerClass =
  "flex flex-1 min-w-0 items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer select-none touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98] data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:font-semibold data-[state=active]:shadow-xs data-[state=active]:border data-[state=active]:border-border/50 text-muted-foreground hover:text-foreground hover:bg-muted/30"

export function getPrimaryTabItemClass(isActive: boolean, extraClass?: string) {
  return cn(
    "flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer select-none touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98]",
    isActive
      ? "bg-card text-foreground shadow-sm border border-border/50"
      : "text-muted-foreground hover:text-foreground hover:bg-muted/30 border border-transparent",
    extraClass
  )
}

export function getSubTabItemClass(isActive: boolean, extraClass?: string) {
  return cn(
    "flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg text-xs sm:text-sm transition-all duration-150 cursor-pointer select-none touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98]",
    isActive
      ? "bg-card text-foreground font-semibold shadow-xs border border-border/50"
      : "text-muted-foreground hover:text-foreground hover:bg-muted/30 font-medium border border-transparent",
    extraClass
  )
}

const Tabs = TabsPrimitive.Tabs.Root

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Tabs.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Tabs.List> & {
    variant?: "primary" | "secondary"
  }
>(({ className, variant = "secondary", ...props }, ref) => (
  <TabsPrimitive.Tabs.List
    ref={ref}
    className={cn(variant === "primary" ? primaryTabListClass : subTabListClass, className)}
    {...props}
  />
))
TabsList.displayName = TabsPrimitive.Tabs.List.displayName

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Tabs.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Tabs.Trigger> & {
    variant?: "primary" | "secondary"
  }
>(({ className, variant = "secondary", ...props }, ref) => (
  <TabsPrimitive.Tabs.Trigger
    ref={ref}
    className={cn(
      variant === "primary" ? primaryTabTriggerClass : subTabTriggerClass,
      className
    )}
    {...props}
  />
))
TabsTrigger.displayName = TabsPrimitive.Tabs.Trigger.displayName

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Tabs.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Tabs.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Tabs.Content
    ref={ref}
    className={cn(
      "outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
      className
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Tabs.Content.displayName

export { Tabs, TabsList, TabsTrigger, TabsContent }
