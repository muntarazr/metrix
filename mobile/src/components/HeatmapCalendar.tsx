// mobile/src/components/HeatmapCalendar.tsx
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Calendar, Snowflake, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { DESIGN_TOKENS } from '../lib/theme';
import { getLocalDateKey } from '../lib/task-periods';

export interface HeatmapLog {
  date: string;
  points: number;
}

export interface HeatmapCalendarProps {
  logs?: HeatmapLog[];
  streakFreezes?: string[];
  goalStartDate?: string;
}

export function HeatmapCalendar({
  logs = [],
  streakFreezes = [],
  goalStartDate,
}: HeatmapCalendarProps) {
  const [currentDate, setCurrentDate] = useState(() => new Date());

  // Month navigation
  const prevMonth = () => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const monthYearLabel = useMemo(() => {
    return currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  }, [currentDate]);

  // Points by date lookup map
  const pointsMap = useMemo(() => {
    const map = new Map<string, number>();
    logs.forEach((l) => {
      const key = l.date.split('T')[0];
      map.set(key, (map.get(key) || 0) + l.points);
    });
    return map;
  }, [logs]);

  const frozenSet = useMemo(() => new Set(streakFreezes), [streakFreezes]);

  // Compute calendar days for the current view month
  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const daysCount = lastDay.getDate();
    // Monday as start of week: 0 = Mon, 6 = Sun
    const startWeekday = (firstDay.getDay() + 6) % 7;

    const days: Array<{
      dateKey: string;
      dayNum: number;
      isCurrentMonth: boolean;
      points: number;
      isFrozen: boolean;
    }> = [];

    // Pre-fill leading empty days from previous month
    for (let i = 0; i < startWeekday; i++) {
      days.push({
        dateKey: `pad-${i}`,
        dayNum: 0,
        isCurrentMonth: false,
        points: 0,
        isFrozen: false,
      });
    }

    // Days of current month
    for (let d = 1; d <= daysCount; d++) {
      const cur = new Date(year, month, d);
      const dateKey = getLocalDateKey(cur);
      days.push({
        dateKey,
        dayNum: d,
        isCurrentMonth: true,
        points: pointsMap.get(dateKey) || 0,
        isFrozen: frozenSet.has(dateKey),
      });
    }

    return days;
  }, [currentDate, pointsMap, frozenSet]);

  const WEEK_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  // Intensity color picker
  const getCellBg = (points: number, isFrozen: boolean) => {
    if (isFrozen) return 'rgba(56, 189, 248, 0.25)'; // Ice blue for frozen rest day
    if (points >= 40) return DESIGN_TOKENS.colors.primaryAccent;
    if (points >= 20) return 'rgba(0, 151, 178, 0.65)';
    if (points > 0) return 'rgba(0, 151, 178, 0.3)';
    return DESIGN_TOKENS.colors.darkCanvas;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Calendar size={18} color={DESIGN_TOKENS.colors.primaryAccent} />
          <Text style={styles.title}>Activity Heatmap</Text>
        </View>

        <View style={styles.monthControls}>
          <TouchableOpacity style={styles.arrowBtn} onPress={prevMonth}>
            <ChevronLeft size={18} color={DESIGN_TOKENS.colors.secondaryText} />
          </TouchableOpacity>
          <Text style={styles.monthLabel}>{monthYearLabel}</Text>
          <TouchableOpacity style={styles.arrowBtn} onPress={nextMonth}>
            <ChevronRight size={18} color={DESIGN_TOKENS.colors.secondaryText} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Week Day Header */}
      <View style={styles.weekDaysRow}>
        {WEEK_DAYS.map((wd, i) => (
          <Text key={i} style={styles.weekDayText}>
            {wd}
          </Text>
        ))}
      </View>

      {/* Grid of days */}
      <View style={styles.grid}>
        {calendarDays.map((day, idx) => {
          if (!day.isCurrentMonth) {
            return <View key={`pad-${idx}`} style={styles.cellEmpty} />;
          }

          const cellBg = getCellBg(day.points, day.isFrozen);

          return (
            <View
              key={day.dateKey}
              style={[
                styles.cell,
                { backgroundColor: cellBg },
                day.isFrozen && styles.cellFrozen,
              ]}
            >
              <Text
                style={[
                  styles.cellDayNum,
                  day.points > 20 && styles.cellDayNumBright,
                ]}
              >
                {day.dayNum}
              </Text>
              {day.isFrozen && (
                <Snowflake size={10} color="#38bdf8" style={styles.frozenIcon} />
              )}
            </View>
          );
        })}
      </View>

      {/* Heatmap Legend */}
      <View style={styles.legendRow}>
        <Text style={styles.legendText}>Less</Text>
        <View style={[styles.legendBox, { backgroundColor: DESIGN_TOKENS.colors.darkCanvas }]} />
        <View style={[styles.legendBox, { backgroundColor: 'rgba(0, 151, 178, 0.3)' }]} />
        <View style={[styles.legendBox, { backgroundColor: 'rgba(0, 151, 178, 0.65)' }]} />
        <View style={[styles.legendBox, { backgroundColor: DESIGN_TOKENS.colors.primaryAccent }]} />
        <Text style={styles.legendText}>More</Text>

        <View style={styles.frozenLegend}>
          <Snowflake size={12} color="#38bdf8" />
          <Text style={[styles.legendText, { color: '#38bdf8' }]}>Freeze</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    padding: 16,
    marginVertical: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  monthControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  arrowBtn: {
    padding: 4,
  },
  monthLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  weekDaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
  },
  weekDayText: {
    fontSize: 11,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.mutedText,
    width: 32,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    rowGap: 6,
  },
  cell: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  cellEmpty: {
    width: 34,
    height: 34,
  },
  cellFrozen: {
    borderColor: '#38bdf8',
  },
  cellDayNum: {
    fontSize: 11,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  cellDayNumBright: {
    color: '#ffffff',
  },
  frozenIcon: {
    position: 'absolute',
    top: 2,
    right: 2,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  legendText: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.mutedText,
  },
  legendBox: {
    width: 14,
    height: 14,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  frozenLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 12,
  },
});

export default HeatmapCalendar;
