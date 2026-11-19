// mobile/src/components/GrowthChart.tsx
import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import Svg, {
  Path,
  Line,
  Circle,
  Defs,
  LinearGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { TrendingUp, Layers } from 'lucide-react-native';
import { DESIGN_TOKENS } from '../lib/theme';

export type TimeRange = '7d' | '30d' | 'year' | 'all';

export interface GrowthDataPoint {
  date: string;
  points: number;
}

export interface GrowthChartProps {
  data?: GrowthDataPoint[];
  targetPoints?: number;
  totalDays?: number;
}

const DEFAULT_SAMPLE_DATA: GrowthDataPoint[] = [
  { date: 'Day 1', points: 20 },
  { date: 'Day 5', points: 65 },
  { date: 'Day 10', points: 140 },
  { date: 'Day 15', points: 220 },
  { date: 'Day 20', points: 310 },
  { date: 'Day 25', points: 410 },
  { date: 'Day 30', points: 520 },
];

export function GrowthChart({
  data = DEFAULT_SAMPLE_DATA,
  targetPoints = 800,
  totalDays = 30,
}: GrowthChartProps) {
  const [range, setRange] = useState<TimeRange>('30d');
  const [activePoint, setActivePoint] = useState<GrowthDataPoint | null>(null);

  // Filter or slice data based on range
  const filteredData = useMemo(() => {
    const raw = data.length > 0 ? data : DEFAULT_SAMPLE_DATA;
    if (range === '7d') return raw.slice(-7);
    if (range === '30d') return raw.slice(-30);
    return raw;
  }, [data, range]);

  // Chart layout geometry
  const chartWidth = Dimensions.get('window').width - 72; // Padding aware
  const chartHeight = 160;
  const paddingLeft = 32;
  const paddingRight = 16;
  const paddingTop = 20;
  const paddingBottom = 26;

  const innerWidth = chartWidth - paddingLeft - paddingRight;
  const innerHeight = chartHeight - paddingTop - paddingBottom;

  const maxPoints = Math.max(
    targetPoints,
    ...filteredData.map((d) => d.points),
    100,
  );

  // Coordinate mapping helpers
  const getX = (index: number, count: number) => {
    if (count <= 1) return paddingLeft + innerWidth / 2;
    return paddingLeft + (index / (count - 1)) * innerWidth;
  };

  const getY = (val: number) => {
    const clamped = Math.max(0, Math.min(maxPoints, val));
    return paddingTop + innerHeight - (clamped / maxPoints) * innerHeight;
  };

  // Build Actual Progress SVG Path
  const { linePath, areaPath, pointsCoords } = useMemo(() => {
    if (filteredData.length === 0) return { linePath: '', areaPath: '', pointsCoords: [] };

    const coords = filteredData.map((d, i) => ({
      x: getX(i, filteredData.length),
      y: getY(d.points),
      data: d,
    }));

    let lPath = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      lPath += ` L ${coords[i].x} ${coords[i].y}`;
    }

    const baselineY = paddingTop + innerHeight;
    const aPath = `${lPath} L ${coords[coords.length - 1].x} ${baselineY} L ${coords[0].x} ${baselineY} Z`;

    return { linePath: lPath, areaPath: aPath, pointsCoords: coords };
  }, [filteredData, maxPoints, innerWidth, innerHeight]);

  // Target Trajectory Line (Projection from (0, 0) to (end, targetPoints))
  const targetLineCoords = {
    x1: paddingLeft,
    y1: paddingTop + innerHeight,
    x2: paddingLeft + innerWidth,
    y2: getY(targetPoints),
  };

  return (
    <View style={styles.container}>
      {/* Chart Header & Controls */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <TrendingUp size={18} color={DESIGN_TOKENS.colors.primaryAccent} />
          <Text style={styles.title}>Growth Trajectory</Text>
        </View>

        <View style={styles.rangeSwitcher}>
          {(['7d', '30d', 'year', 'all'] as const).map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.rangeBtn, range === r && styles.rangeBtnActive]}
              onPress={() => setRange(r)}
            >
              <Text
                style={[
                  styles.rangeBtnText,
                  range === r && styles.rangeBtnTextActive,
                ]}
              >
                {r}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* SVG Canvas */}
      <View style={styles.svgWrapper}>
        <Svg width={chartWidth} height={chartHeight}>
          <Defs>
            <LinearGradient id="growthGradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={DESIGN_TOKENS.colors.primaryAccent} stopOpacity="0.35" />
              <Stop offset="1" stopColor={DESIGN_TOKENS.colors.primaryAccent} stopOpacity="0.0" />
            </LinearGradient>
          </Defs>

          {/* Grid lines */}
          <Line
            x1={paddingLeft}
            y1={paddingTop + innerHeight / 2}
            x2={paddingLeft + innerWidth}
            y2={paddingTop + innerHeight / 2}
            stroke={DESIGN_TOKENS.colors.borderSubtle}
            strokeWidth="1"
            strokeDasharray="4, 4"
          />
          <Line
            x1={paddingLeft}
            y1={paddingTop + innerHeight}
            x2={paddingLeft + innerWidth}
            y2={paddingTop + innerHeight}
            stroke={DESIGN_TOKENS.colors.borderSubtle}
            strokeWidth="1"
          />

          {/* Y-axis Labels */}
          <SvgText
            x={paddingLeft - 6}
            y={getY(maxPoints) + 4}
            fontSize="10"
            fill={DESIGN_TOKENS.colors.mutedText}
            textAnchor="end"
          >
            {maxPoints}
          </SvgText>
          <SvgText
            x={paddingLeft - 6}
            y={getY(maxPoints / 2) + 4}
            fontSize="10"
            fill={DESIGN_TOKENS.colors.mutedText}
            textAnchor="end"
          >
            {Math.round(maxPoints / 2)}
          </SvgText>

          {/* Target Trajectory Projection Line (dashed) */}
          <Line
            x1={targetLineCoords.x1}
            y1={targetLineCoords.y1}
            x2={targetLineCoords.x2}
            y2={targetLineCoords.y2}
            stroke="#eab308"
            strokeWidth="1.5"
            strokeDasharray="5, 5"
          />

          {/* Shaded Area Under Curve */}
          {areaPath ? (
            <Path d={areaPath} fill="url(#growthGradient)" />
          ) : null}

          {/* Actual Progress Line */}
          {linePath ? (
            <Path
              d={linePath}
              fill="none"
              stroke={DESIGN_TOKENS.colors.primaryAccent}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          ) : null}

          {/* Interactive points */}
          {pointsCoords.map((pt, i) => (
            <Circle
              key={i}
              cx={pt.x}
              cy={pt.y}
              r={activePoint?.date === pt.data.date ? 5 : 3}
              fill={DESIGN_TOKENS.colors.primaryAccent}
              stroke="#ffffff"
              strokeWidth={activePoint?.date === pt.data.date ? 2 : 1}
              onPress={() => setActivePoint(pt.data)}
            />
          ))}
        </Svg>
      </View>

      {/* Legend & Active Point Callout */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: DESIGN_TOKENS.colors.primaryAccent }]} />
          <Text style={styles.legendLabel}>Actual Progress</Text>
        </View>

        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#eab308' }]} />
          <Text style={styles.legendLabel}>Target Trajectory Projection</Text>
        </View>
      </View>

      {activePoint && (
        <View style={styles.activeCallout}>
          <Text style={styles.calloutDate}>{activePoint.date}</Text>
          <Text style={styles.calloutPoints}>{activePoint.points} pts accumulated</Text>
        </View>
      )}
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
    marginBottom: 10,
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
  rangeSwitcher: {
    flexDirection: 'row',
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    borderRadius: 8,
    padding: 2,
  },
  rangeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  rangeBtnActive: {
    backgroundColor: 'rgba(0, 151, 178, 0.25)',
  },
  rangeBtnText: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.secondaryText,
    textTransform: 'uppercase',
  },
  rangeBtnTextActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
    fontWeight: '700',
  },
  svgWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: DESIGN_TOKENS.colors.borderSubtle,
    paddingTop: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  activeCallout: {
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    padding: 8,
    borderRadius: 8,
    marginTop: 8,
    alignItems: 'center',
  },
  calloutDate: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  calloutPoints: {
    fontSize: 13,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
});

export default GrowthChart;
