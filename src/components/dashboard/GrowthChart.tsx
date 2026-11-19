"use client";

import { useEffect, useId, useMemo, useState, type ReactElement } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart2, Layers, TrendingUp } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { translations, type Language } from "@/lib/translations";
import { cn, formatNumberEn, localeWithEnglishDigits } from "@/lib/utils";
import { PANEL_SURFACE } from "@/lib/surfaces";

type TimeRange = "7d" | "30d" | "year" | "all";
type ChartType = "bar" | "line" | "area";
type BucketMode = "day" | "month";

/**
 * Maps every time range to the number of trailing days it represents, or
 * `null` when the range has no cutoff (e.g. "all time"). A single source of
 * truth keeps the filter + the empty-day pre-fill perfectly aligned.
 */
const RANGE_TO_DAYS: Record<TimeRange, number | null> = {
  "7d": 7,
  "30d": 30,
  year: 365,
  all: null,
};

/**
 * Ranges that should render bars/dots per-day. Longer ranges ("year", "all")
 * switch to monthly buckets so the chart stays readable.
 */
const DAY_BUCKET_RANGES: ReadonlySet<TimeRange> = new Set<TimeRange>([
  "7d",
  "30d",
]);

interface GrowthChartProps {
  data: { date: string; points: number }[];
  language?: Language;
  className?: string;
  fillHeight?: boolean;
  embedded?: boolean;
}

function parseLocalDay(value: string) {
  const [year, month, day] = value.split("T")[0].split("-").map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1);
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatNumber(value: number) {
  return formatNumberEn(value, {
    maximumFractionDigits: value >= 10 ? 0 : 1,
  });
}

/**
 * 3-letter weekday abbreviation without the Arabic definite article "ال".
 * e.g., Sunday: "أحد", Monday: "إثن", Tuesday: "ثلا", Wednesday: "أرب",
 * Thursday: "خمي", Friday: "جمع", Saturday: "سبت".
 */
function getShortDayName(date: Date, isArabic: boolean): string {
  const day = date.getDay();
  if (isArabic) {
    switch (day) {
      case 0:
        return "أحد";
      case 1:
        return "إثن";
      case 2:
        return "ثلا";
      case 3:
        return "أرب";
      case 4:
        return "خمي";
      case 5:
        return "جمع";
      case 6:
        return "سبت";
      default:
        return "";
    }
  }
  const enDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return enDays[day] || "";
}

export default function GrowthChart({
  data,
  language = "ar",
  className,
  fillHeight = false,
  embedded = false,
}: GrowthChartProps) {
  const t = translations[language];
  const isArabic = language === "ar";
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");
  const [chartType, setChartType] = useState<ChartType>("bar");
  const [isNarrowViewport, setIsNarrowViewport] = useState(false);
  const gradientId = useId().replace(/:/g, "");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const apply = () => setIsNarrowViewport(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const labels = {
    noRangeData: isArabic
      ? "لا يوجد نشاط ضمن هذا النطاق بعد."
      : "No activity in this range yet.",
  };

  const locale = localeWithEnglishDigits(language);
  const shortDayFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        month: "short",
        day: "numeric",
      }),
    [locale],
  );
  const weekDayFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        weekday: "short",
        day: "numeric",
      }),
    [locale],
  );
  const shortMonthFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        month: "short",
      }),
    [locale],
  );
  const shortMonthYearFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        month: "short",
        year: "2-digit",
      }),
    [locale],
  );
  const longDayFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    [locale],
  );
  const longMonthYearFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        month: "long",
        year: "numeric",
      }),
    [locale],
  );

  const chartConfig = useMemo<ChartConfig>(
    () => ({
      points: {
        label: isArabic ? "النقاط" : "Points",
        color: "var(--chart-1)",
      },
    }),
    [isArabic],
  );
  const chartMargin = useMemo(
    () =>
      isArabic
        ? { top: 12, right: 0, left: 4, bottom: 2 }
        : { top: 12, right: 4, left: 0, bottom: 2 },
    [isArabic],
  );

  const rangeDays = RANGE_TO_DAYS[timeRange];

  const filteredData = useMemo(() => {
    if (!data || data.length === 0) {
      return [];
    }

    const now = new Date();
    now.setHours(23, 59, 59, 999);

    let cutoffDate = new Date(0);
    if (rangeDays !== null) {
      cutoffDate = new Date(now);
      cutoffDate.setDate(now.getDate() - (rangeDays - 1));
      cutoffDate.setHours(0, 0, 0, 0);
    }

    return data.filter((entry) => {
      const entryDate = parseLocalDay(entry.date);
      return entryDate >= cutoffDate && entryDate <= now;
    });
  }, [data, rangeDays]);

  const bucketMode: BucketMode = DAY_BUCKET_RANGES.has(timeRange)
    ? "day"
    : "month";

  const chartData = useMemo(() => {
    if (filteredData.length === 0) {
      return [];
    }

    const buckets = new Map<string, { rawDate: string; points: number }>();

    // Pre-fill every day in the visible range with 0 so gaps show as empty bars
    if (bucketMode === "day") {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const totalDays = rangeDays ?? 30;
      for (let i = totalDays - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        buckets.set(key, { rawDate: key, points: 0 });
      }
    } else {
      const today = new Date();
      const endMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const firstEntryDate = filteredData.reduce((earliest, entry) => {
        const entryDate = parseLocalDay(entry.date);
        return entryDate < earliest ? entryDate : earliest;
      }, parseLocalDay(filteredData[0].date));
      const startMonth =
        timeRange === "all"
          ? new Date(firstEntryDate.getFullYear(), firstEntryDate.getMonth(), 1)
          : new Date(endMonth.getFullYear(), endMonth.getMonth() - 11, 1);

      for (
        const month = new Date(startMonth);
        month <= endMonth;
        month.setMonth(month.getMonth() + 1)
      ) {
        const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-01`;
        buckets.set(key, { rawDate: key, points: 0 });
      }
    }

    filteredData.forEach((entry) => {
      const entryDate = parseLocalDay(entry.date);
      const rawDate =
        bucketMode === "month"
          ? `${entryDate.getFullYear()}-${String(entryDate.getMonth() + 1).padStart(2, "0")}-01`
          : entry.date;

      const existing = buckets.get(rawDate) ?? { rawDate, points: 0 };
      existing.points += entry.points;
      buckets.set(rawDate, existing);
    });

    return Array.from(buckets.values())
      .sort(
        (a, b) =>
          parseLocalDay(a.rawDate).getTime() -
          parseLocalDay(b.rawDate).getTime(),
      )
      .map((entry) => {
        const entryDate = parseLocalDay(entry.rawDate);
        const label =
          bucketMode === "month"
            ? timeRange === "all"
              ? shortMonthYearFormatter.format(entryDate)
              : shortMonthFormatter.format(entryDate)
            : timeRange === "7d"
              ? weekDayFormatter.format(entryDate)
              : shortDayFormatter.format(entryDate);

        const fullLabel =
          bucketMode === "month"
            ? longMonthYearFormatter.format(entryDate)
            : longDayFormatter.format(entryDate);

        return {
          date: entry.rawDate,
          label,
          fullLabel,
          points: entry.points,
        };
      });
  }, [
    bucketMode,
    filteredData,
    longDayFormatter,
    longMonthYearFormatter,
    rangeDays,
    shortDayFormatter,
    shortMonthFormatter,
    shortMonthYearFormatter,
    timeRange,
    weekDayFormatter,
  ]);

  const maxBarSize =
    chartData.length <= 7
      ? 40
      : chartData.length <= 12
        ? 28
        : chartData.length <= 30
          ? 18
          : chartData.length <= 60
            ? 12
            : chartData.length <= 90
              ? 8
              : 6;
  const showDots = chartData.length <= 18;
  const xAxisInterval = useMemo(() => {
    if (bucketMode === "day") {
      return isNarrowViewport && chartData.length > 7
        ? ("preserveStartEnd" as const)
        : 0;
    }
    if (chartData.length <= 12) return 0;
    return "preserveStartEnd" as const;
  }, [bucketMode, chartData.length, isNarrowViewport]);

  const xAxisMinTickGap = useMemo(() => {
    if (bucketMode === "day") {
      return isNarrowViewport && chartData.length > 7 ? 14 : 0;
    }
    if (chartData.length <= 12) return 0;
    return 24;
  }, [bucketMode, chartData.length, isNarrowViewport]);

  const yAxisWidth = 24;

  const xAxisMetaByDate = useMemo(() => {
    const meta = new Map<string, { primary: string; secondary?: string }>();

    chartData.forEach((entry, index) => {
      if (bucketMode === "month") {
        meta.set(entry.date, { primary: entry.label });
        return;
      }

      const entryDate = parseLocalDay(entry.date);
      const previousDate =
        index > 0 ? parseLocalDay(chartData[index - 1].date) : null;
      const showMonth =
        index === 0 ||
        !previousDate ||
        entryDate.getMonth() !== previousDate.getMonth() ||
        entryDate.getFullYear() !== previousDate.getFullYear();

      if (timeRange === "7d") {
        meta.set(entry.date, {
          primary: getShortDayName(entryDate, isArabic),
          secondary: formatNumberEn(entryDate.getDate()),
        });
      } else {
        meta.set(entry.date, {
          primary: formatNumberEn(entryDate.getDate()),
          secondary: showMonth ? shortMonthFormatter.format(entryDate) : undefined,
        });
      }
    });

    return meta;
  }, [bucketMode, chartData, isArabic, shortMonthFormatter, timeRange]);

  const renderXAxisTick = ({
    x = 0,
    y = 0,
    payload,
    index = 0,
  }: {
    x?: number;
    y?: number;
    payload?: { value?: string };
    index?: number;
  }) => {
    const value = payload?.value ?? "";
    const meta = xAxisMetaByDate.get(value);
    const primary = meta?.primary ?? value;
    const secondary = meta?.secondary;
    const isDenseDayMode = bucketMode === "day" && chartData.length > 14;

    return (
      <g transform={`translate(${x},${y})`}>
        <text
          textAnchor="middle"
          className={cn(
            "fill-muted-foreground font-medium select-none tabular-nums",
            isDenseDayMode
              ? "text-[7.5px] sm:text-[8px] md:text-[8.5px]"
              : "text-[10px] sm:text-[11px]",
          )}
        >
          <tspan x={0} dy={14}>
            {primary}
          </tspan>
          {secondary ? (
            <tspan
              x={index === 0 && x < 24 ? 6 : 0}
              dy={isDenseDayMode ? 11 : 13}
              className={cn(
                "opacity-75 font-normal",
                isDenseDayMode
                  ? "text-[6.5px] sm:text-[7px]"
                  : "text-[8.5px] sm:text-[9.5px]",
              )}
            >
              {secondary}
            </tspan>
          ) : null}
        </text>
      </g>
    );
  };

  const xAxisHeight = bucketMode === "day" ? 46 : 36;
  const chartViewportClass = fillHeight
    ? "aspect-auto h-full min-h-[178px] w-full shrink-0 flex-1 sm:min-h-[188px] md:min-h-[240px] lg:min-h-[262px]"
    : "aspect-auto h-[180px] w-full shrink-0 sm:h-[196px] lg:h-[208px]";
  const emptyStateClass = fillHeight
    ? "h-full min-h-[178px] w-full flex-1 sm:min-h-[188px] md:min-h-[240px] lg:min-h-[262px]"
    : "h-[180px] w-full flex-1 sm:h-[196px] lg:h-[208px]";

  const containerClass = cn(
    embedded
      ? "rounded-none border-0 bg-transparent p-0 shadow-none ring-0 hover:bg-transparent"
      : cn("relative flex flex-col overflow-hidden rounded-xl sm:rounded-2xl p-2 sm:p-2.5", PANEL_SURFACE),
    fillHeight && "h-full min-h-0",
    className,
  );

  const timeRangeOptions: { key: TimeRange; label: string }[] = [
    { key: "7d", label: t.thisWeek },
    { key: "30d", label: t.thisMonth },
    { key: "year", label: t.thisYear },
    { key: "all", label: t.allTime },
  ];

  const chartTypeOptions: {
    key: ChartType;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { key: "bar", label: t.barChart, icon: <BarChart2 className="h-3 w-3" /> },
    {
      key: "line",
      label: t.lineChart,
      icon: <TrendingUp className="h-3 w-3" />,
    },
    { key: "area", label: t.areaChart, icon: <Layers className="h-3 w-3" /> },
  ];

  interface ChartDotProps {
    cx?: number;
    cy?: number;
    key?: string;
    payload?: { points?: number };
  }

  const renderChartDot = (props: ChartDotProps): ReactElement<SVGElement> => {
    if (!props || typeof props.cx !== "number" || typeof props.cy !== "number") {
      return <g key={props?.key || "empty-dot"} />;
    }
    const points = props.payload?.points ?? 0;
    const hasPoints = points > 0;
    if (!hasPoints && !showDots) {
      return <g key={`empty-${props.cx}-${props.cy}`} />;
    }
    return (
      <circle
        key={`dot-${props.cx}-${props.cy}`}
        cx={props.cx}
        cy={props.cy}
        r={hasPoints ? (chartData.length > 20 ? 3 : 3.5) : 1.75}
        fill="var(--color-points)"
        stroke="var(--background)"
        strokeWidth={1.5}
      />
    );
  };

  const renderBarLabel = (props: {
    x?: number | string;
    y?: number | string;
    width?: number | string;
    value?: unknown;
  }) => {
    const rawVal = typeof props.value === "number" ? props.value : Number(props.value || 0);
    const numX = typeof props.x === "number" ? props.x : Number(props.x || 0);
    const numY = typeof props.y === "number" ? props.y : Number(props.y || 0);
    const numW = typeof props.width === "number" ? props.width : Number(props.width || 0);

    if (!rawVal || rawVal <= 0 || !numW) return <g />;

    if (chartData.length > 14) {
      return (
        <circle
          cx={numX + numW / 2}
          cy={Math.max(numY - 4, 3)}
          r={2}
          fill="var(--color-points)"
          className="opacity-90"
        />
      );
    }

    return (
      <text
        x={numX + numW / 2}
        y={Math.max(numY - 4, 9)}
        textAnchor="middle"
        className="fill-muted-foreground font-semibold text-[9px] sm:text-[10px] tabular-nums select-none"
      >
        {rawVal}
      </text>
    );
  };

  const renderChart = () => {
    const tooltipContent = (
      <ChartTooltipContent
        className="border border-border bg-card shadow-sm"
        indicator={chartType === "bar" ? "dashed" : "line"}
        labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ""}
      />
    );

    switch (chartType) {
      case "line":
        return (
          <LineChart data={chartData} margin={chartMargin}>
            <CartesianGrid
              vertical={false}
              strokeDasharray="4 4"
              className="stroke-border/45"
            />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={xAxisMinTickGap}
              interval={xAxisInterval}
              height={xAxisHeight}
              tick={renderXAxisTick}
              className="text-[11.5px] fill-muted-foreground"
            />
            <YAxis
              orientation={isArabic ? "right" : "left"}
              tickLine={false}
              axisLine={false}
              tickMargin={3}
              width={yAxisWidth}
              allowDecimals={false}
              tickCount={5}
              className="text-[10px] sm:text-[10.5px] font-medium fill-muted-foreground tabular-nums"
              tickFormatter={(value: number) => formatNumber(value)}
            />
            <ChartTooltip
              cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
              content={tooltipContent}
            />
            <Line
              dataKey="points"
              type="monotone"
              stroke="var(--color-points)"
              strokeWidth={2.75}
              dot={renderChartDot}
              activeDot={{
                r: 5,
                strokeWidth: 2,
                stroke: "var(--background)",
              }}
            />
          </LineChart>
        );

      case "area":
        return (
          <AreaChart data={chartData} margin={chartMargin}>
            <defs>
              <linearGradient
                id={`growth-gradient-${gradientId}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="var(--color-points)"
                  stopOpacity={0.35}
                />
                <stop
                  offset="100%"
                  stopColor="var(--color-points)"
                  stopOpacity={0.04}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              strokeDasharray="4 4"
              className="stroke-border/45"
            />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={xAxisMinTickGap}
              interval={xAxisInterval}
              height={xAxisHeight}
              tick={renderXAxisTick}
              className="text-[11.5px] fill-muted-foreground"
            />
            <YAxis
              orientation={isArabic ? "right" : "left"}
              tickLine={false}
              axisLine={false}
              tickMargin={3}
              width={yAxisWidth}
              allowDecimals={false}
              tickCount={5}
              className="text-[10px] sm:text-[10.5px] font-medium fill-muted-foreground tabular-nums"
              tickFormatter={(value: number) => formatNumber(value)}
            />
            <ChartTooltip
              cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
              content={tooltipContent}
            />
            <Area
              dataKey="points"
              type="monotone"
              stroke="var(--color-points)"
              strokeWidth={2.5}
              fill={`url(#growth-gradient-${gradientId})`}
              dot={renderChartDot}
              activeDot={{
                r: 5,
                strokeWidth: 2,
                stroke: "var(--background)",
              }}
            />
          </AreaChart>
        );

      case "bar":
      default:
        return (
          <BarChart data={chartData} margin={chartMargin}>
            <CartesianGrid
              vertical={false}
              strokeDasharray="4 4"
              className="stroke-border/45"
            />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={xAxisMinTickGap}
              interval={xAxisInterval}
              height={xAxisHeight}
              tick={renderXAxisTick}
              className="text-[11.5px] fill-muted-foreground"
            />
            <YAxis
              orientation={isArabic ? "right" : "left"}
              tickLine={false}
              axisLine={false}
              tickMargin={3}
              width={yAxisWidth}
              allowDecimals={false}
              tickCount={5}
              className="text-[10px] sm:text-[10.5px] font-medium fill-muted-foreground tabular-nums"
              tickFormatter={(value: number) => formatNumber(value)}
            />
            <ChartTooltip
              cursor={{ fill: "var(--muted)", opacity: 0.2 }}
              content={tooltipContent}
            />
            <Bar
              dataKey="points"
              fill="var(--color-points)"
              radius={[8, 8, 2, 2]}
              maxBarSize={maxBarSize}
            >
              <LabelList dataKey="points" content={renderBarLabel} />
            </Bar>
          </BarChart>
        );
    }
  };

  return (
    <div className={containerClass} dir={isArabic ? "rtl" : "ltr"}>
      {/* Top accent removed for cleaner design */}

      <div className="pb-0.5 sm:pb-1">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div
            className="flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label={isArabic ? "النطاق الزمني" : "Time range"}
          >
            <div className="inline-flex w-max shrink-0 gap-0.5 rounded-lg border border-border/50 bg-muted/60 p-0.5 shadow-xs">
              {timeRangeOptions.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  role="tab"
                  onClick={() => setTimeRange(option.key)}
                  aria-selected={timeRange === option.key}
                  className={cn(
                    "h-6.5 min-[380px]:h-7 sm:h-7.5 whitespace-nowrap rounded-md px-1.5 min-[380px]:px-2 sm:px-2.5 text-[10px] sm:text-[11px] font-medium leading-none transition-all duration-150 cursor-pointer active:scale-[0.98] touch-manipulation select-none outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background",
                    isArabic
                      ? "min-w-[2rem] sm:min-w-[2.5rem] tracking-normal"
                      : "min-w-[2rem] sm:min-w-[2.25rem] tabular-nums",
                    timeRange === option.key
                      ? "bg-card text-foreground font-semibold border border-border/50 shadow-xs"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/30",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="inline-flex shrink-0 rounded-lg border border-border/50 bg-muted/60 p-0.5 shadow-xs">
            {chartTypeOptions.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setChartType(option.key)}
                aria-pressed={chartType === option.key}
                aria-label={option.label}
                className={cn(
                  "flex h-6.5 w-6.5 min-[380px]:h-7 min-[380px]:w-7 sm:h-7.5 sm:w-7.5 items-center justify-center rounded-md transition-all duration-150 cursor-pointer active:scale-[0.98] touch-manipulation select-none outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring-offset-background",
                  chartType === option.key
                    ? "bg-card text-foreground border border-border/50 shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/30",
                )}
                title={option.label}
              >
                {option.icon}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-1 flex flex-1 min-h-0">
        <div className="flex flex-col w-full min-w-0 flex-1 min-h-0 overflow-hidden rounded-xl border border-border/45 bg-muted/12 px-1 py-1 sm:px-1.5 sm:py-1.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
          {chartData.length === 0 ? (
            <div
              className={cn(
                "flex w-full flex-1 min-h-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border/70 bg-card/20 px-5 py-6 text-center text-sm text-muted-foreground",
                emptyStateClass,
              )}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/12 text-primary border border-primary/15 shadow-sm shadow-primary/12">
                <BarChart2 className="h-6 w-6" />
              </div>
              <p className="font-extrabold text-foreground tracking-tight text-[15px]">{t.noDataYet}</p>
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground/75">
                {labels.noRangeData}
              </p>
            </div>
          ) : (
            <ChartContainer config={chartConfig} className={chartViewportClass} dir="ltr">
              {renderChart()}
            </ChartContainer>
          )}
        </div>
      </div>
    </div>
  );
}
