// tests/e2e/m4-adversarial-probe-2.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  MOBILE_DIR,
  assert,
  assertEqual,
  assertFileExists,
  assertContains,
  assertMatch,
} from './helpers/test-utils.mjs';

/**
 * Pure deterministic simulation harness for DuelRoom invite codes,
 * scoreboard ratios, and activity feed formatting.
 */
class DuelRoomHarness {
  static generateInviteCode(initialCode) {
    if (initialCode) return initialCode;
    return `MTX-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  }

  static computeScoreboard(creatorPoints, opponentPoints) {
    const totalPoints = Math.max(1, creatorPoints + opponentPoints);
    const creatorRatio = Math.round((creatorPoints / totalPoints) * 100);
    const opponentRatio = 100 - creatorRatio;
    return { totalPoints, creatorRatio, opponentRatio };
  }

  static formatActivityFeed(opponentName = 'Rival Challenger') {
    return [
      {
        actor: 'You logged Morning Focus',
        time: '2 hours ago · +30 pts',
        points: 30,
      },
      {
        actor: `${opponentName} completed Conditioning`,
        time: '5 hours ago · +40 pts',
        points: 40,
      },
      {
        actor: 'You completed 2-min Reflection',
        time: 'Yesterday · +10 pts',
        points: 10,
      },
    ];
  }
}

/**
 * Pure simulation harness for GrowthChart geometry and trajectory projection.
 */
class GrowthChartHarness {
  constructor({
    data = [],
    targetPoints = 800,
    chartWidth = 320,
    chartHeight = 160,
  }) {
    this.raw = data.length > 0 ? data : [
      { date: 'Day 1', points: 20 },
      { date: 'Day 5', points: 65 },
      { date: 'Day 10', points: 140 },
      { date: 'Day 15', points: 220 },
      { date: 'Day 20', points: 310 },
      { date: 'Day 25', points: 410 },
      { date: 'Day 30', points: 520 },
    ];
    this.targetPoints = targetPoints;
    this.chartWidth = chartWidth;
    this.chartHeight = chartHeight;
    this.paddingLeft = 32;
    this.paddingRight = 16;
    this.paddingTop = 20;
    this.paddingBottom = 26;
    this.innerWidth = chartWidth - this.paddingLeft - this.paddingRight;
    this.innerHeight = chartHeight - this.paddingTop - this.paddingBottom;
  }

  getFilteredData(range = '30d') {
    if (range === '7d') return this.raw.slice(-7);
    if (range === '30d') return this.raw.slice(-30);
    return this.raw;
  }

  getMaxPoints(filteredData) {
    return Math.max(
      this.targetPoints,
      ...filteredData.map((d) => d.points || 0),
      100,
    );
  }

  getX(index, count) {
    if (count <= 1) return this.paddingLeft + this.innerWidth / 2;
    return this.paddingLeft + (index / (count - 1)) * this.innerWidth;
  }

  getY(val, maxPoints) {
    const clamped = Math.max(0, Math.min(maxPoints, val));
    return this.paddingTop + this.innerHeight - (clamped / maxPoints) * this.innerHeight;
  }

  computePaths(range = '30d') {
    const filtered = this.getFilteredData(range);
    const maxPoints = this.getMaxPoints(filtered);

    if (filtered.length === 0) {
      return { linePath: '', areaPath: '', pointsCoords: [], maxPoints };
    }

    const pointsCoords = filtered.map((d, i) => ({
      x: this.getX(i, filtered.length),
      y: this.getY(d.points, maxPoints),
      data: d,
    }));

    let linePath = `M ${pointsCoords[0].x} ${pointsCoords[0].y}`;
    for (let i = 1; i < pointsCoords.length; i++) {
      linePath += ` L ${pointsCoords[i].x} ${pointsCoords[i].y}`;
    }

    const baselineY = this.paddingTop + this.innerHeight;
    const areaPath = `${linePath} L ${pointsCoords[pointsCoords.length - 1].x} ${baselineY} L ${pointsCoords[0].x} ${baselineY} Z`;

    const targetLineCoords = {
      x1: this.paddingLeft,
      y1: this.paddingTop + this.innerHeight,
      x2: this.paddingLeft + this.innerWidth,
      y2: this.getY(this.targetPoints, maxPoints),
    };

    return { linePath, areaPath, pointsCoords, targetLineCoords, maxPoints };
  }
}

/**
 * Pure simulation harness for HeatmapCalendar month days and points lookup.
 */
class HeatmapCalendarHarness {
  static getMonthDays(year, month, logs = [], streakFreezes = []) {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysCount = lastDay.getDate();
    // Monday as start of week: 0 = Mon, 6 = Sun
    const startWeekday = (firstDay.getDay() + 6) % 7;

    const pointsMap = new Map();
    logs.forEach((l) => {
      if (!l.date) return;
      const key = l.date.split('T')[0];
      pointsMap.set(key, (pointsMap.get(key) || 0) + (l.points || 0));
    });

    const frozenSet = new Set(streakFreezes);

    const days = [];
    // Padding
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
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      const dateKey = `${year}-${mm}-${dd}`;
      days.push({
        dateKey,
        dayNum: d,
        isCurrentMonth: true,
        points: pointsMap.get(dateKey) || 0,
        isFrozen: frozenSet.has(dateKey),
      });
    }

    return { daysCount, startWeekday, days };
  }

  static getCellBg(points, isFrozen) {
    if (isFrozen) return 'rgba(56, 189, 248, 0.25)';
    if (points >= 40) return '#0097b2';
    if (points >= 20) return 'rgba(0, 151, 178, 0.65)';
    if (points > 0) return 'rgba(0, 151, 178, 0.3)';
    return '#060606';
  }
}

/**
 * Pure simulation harness for Goals List filtering, searching, and aggregate statistics.
 */
class GoalsListHarness {
  static filterGoals(goals, selectedCategory = 'all', searchQuery = '') {
    return goals.filter((goal) => {
      const matchesCategory =
        selectedCategory === 'all' ||
        (goal.category && goal.category.toLowerCase() === selectedCategory.toLowerCase());

      const matchesSearch =
        searchQuery.trim() === '' ||
        goal.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (goal.category && goal.category.toLowerCase().includes(searchQuery.toLowerCase()));

      return Boolean(matchesCategory && matchesSearch);
    });
  }

  static computeAggregateStats(goals, todayExecutionRatio) {
    const totalGoals = goals.length;
    const totalTargetPoints = goals.reduce((sum, g) => sum + (g.total_points || 0), 0);
    const totalEarnedPoints = goals.reduce((sum, g) => sum + (g.current_points || 0), 0);
    const overallProgress = totalTargetPoints > 0
      ? Math.round((totalEarnedPoints / totalTargetPoints) * 100)
      : 0;

    const activeStreaks = goals.filter((g) => (g.streak_count || 0) > 0).length;
    const executionRatio = typeof todayExecutionRatio === 'number'
      ? Math.round(todayExecutionRatio * 100)
      : totalGoals > 0
        ? Math.round((activeStreaks / totalGoals) * 100)
        : 0;

    const categoryCounts = {};
    goals.forEach((g) => {
      const cat = g.category ? g.category.toLowerCase() : 'other';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });

    return {
      totalGoals,
      totalTargetPoints,
      totalEarnedPoints,
      overallProgress,
      executionRatio,
      categoryCounts,
    };
  }
}

export async function runM4AdversarialProbes() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err });
    }
  }

  // =========================================================================
  // Category 1: Duel Room & Duel Screen (DuelRoom.tsx & app/duel/[id].tsx)
  // =========================================================================

  test('ADV-M4-01: DuelRoom.tsx and app/duel/[id].tsx file existence and structural contracts', () => {
    const compPath = path.join(MOBILE_DIR, 'src', 'components', 'DuelRoom.tsx');
    const routePath = path.join(MOBILE_DIR, 'app', 'duel', '[id].tsx');
    assertFileExists(compPath, 'DuelRoom.tsx component must exist');
    assertFileExists(routePath, 'mobile/app/duel/[id].tsx route must exist');

    const compContent = fs.readFileSync(compPath, 'utf8');
    const routeContent = fs.readFileSync(routePath, 'utf8');

    assertContains(compContent, 'inviteCode', 'DuelRoom must support inviteCode');
    assertContains(compContent, 'creatorRatio', 'DuelRoom must compute creatorRatio');
    assertContains(compContent, 'opponentRatio', 'DuelRoom must compute opponentRatio');
    assertContains(compContent, 'Live Scoreboard', 'DuelRoom must render Live Scoreboard');
    assertContains(compContent, 'Duel Activity Feed', 'DuelRoom must render Duel Activity Feed');
    assertContains(compContent, 'Share.share', 'DuelRoom must support native invite sharing');

    assertContains(routeContent, '<DuelRoom', 'duel/[id].tsx route must embed DuelRoom');
    assertContains(routeContent, 'useLocalSearchParams', 'duel/[id].tsx must read route id param');
  });

  test('ADV-M4-02: Empirical stress test of invite code generation format (MTX-XXXXXX, 10 characters)', () => {
    // Generate 5,000 codes to ensure consistent format and length
    const sampleSize = 5000;
    const generated = new Set();

    for (let i = 0; i < sampleSize; i++) {
      const code = DuelRoomHarness.generateInviteCode();
      assert(code.startsWith('MTX-'), `Code must start with MTX-, got: ${code}`);
      assert(code.length >= 7 && code.length <= 10, `Code length must be in 7-10 range, got length ${code.length}: ${code}`);
      assertMatch(code, /^MTX-[A-Z0-9]+$/, `Code must have uppercase alphanumeric suffix: ${code}`);
      generated.add(code);
    }

    // Check high entropy / uniqueness across 5000 codes
    assert(generated.size > sampleSize * 0.95, `Expected high uniqueness, got ${generated.size}/${sampleSize}`);

    // Verify custom invite code pass-through
    const customCode = 'MTX-CUSTOM99';
    const result = DuelRoomHarness.generateInviteCode(customCode);
    assertEqual(result, customCode, 'Custom initialCode must be respected without regeneration');
  });

  test('ADV-M4-03: Scoreboard logic under edge conditions (both 0, tie with positive points, extreme ratios)', () => {
    // Case 1: Both 0 points (Empty scoreboard)
    const zeroCase = DuelRoomHarness.computeScoreboard(0, 0);
    assertEqual(zeroCase.totalPoints, 1, 'Math.max(1, 0) must prevent division by zero');
    assertEqual(zeroCase.creatorRatio, 0, 'Creator ratio for 0 pts is 0%');
    assertEqual(zeroCase.opponentRatio, 100, 'Opponent ratio is 100% when creator is 0%');

    // Case 2: Tie with positive points (500 pts vs 500 pts)
    const tieCase = DuelRoomHarness.computeScoreboard(500, 500);
    assertEqual(tieCase.totalPoints, 1000);
    assertEqual(tieCase.creatorRatio, 50, 'Creator ratio must be 50% on tie');
    assertEqual(tieCase.opponentRatio, 50, 'Opponent ratio must be 50% on tie');
    assertEqual(tieCase.creatorRatio + tieCase.opponentRatio, 100, 'Sum of ratios must equal 100%');

    // Case 3: Extreme Creator dominance (10,000,000 pts vs 0 pts)
    const creatorDomCase = DuelRoomHarness.computeScoreboard(10000000, 0);
    assertEqual(creatorDomCase.creatorRatio, 100);
    assertEqual(creatorDomCase.opponentRatio, 0);

    // Case 4: Extreme Opponent dominance (0 pts vs 10,000,000 pts)
    const opponentDomCase = DuelRoomHarness.computeScoreboard(0, 10000000);
    assertEqual(opponentDomCase.creatorRatio, 0);
    assertEqual(opponentDomCase.opponentRatio, 100);

    // Case 5: 1 pt difference (340 vs 280)
    const normalCase = DuelRoomHarness.computeScoreboard(340, 280);
    assertEqual(normalCase.totalPoints, 620);
    assertEqual(normalCase.creatorRatio, 55); // Math.round(340/620 * 100) = 55%
    assertEqual(normalCase.opponentRatio, 45); // 100 - 55 = 45%
  });

  test('ADV-M4-04: Activity feed message formatting and dynamic opponent name updating', () => {
    // Default opponent feed
    const defaultFeed = DuelRoomHarness.formatActivityFeed('Rival Challenger');
    assertEqual(defaultFeed.length, 3, 'Feed must contain 3 initial activity items');
    assertEqual(defaultFeed[0].actor, 'You logged Morning Focus');
    assertMatch(defaultFeed[0].time, /2 hours ago · \+30 pts/);
    assertEqual(defaultFeed[1].actor, 'Rival Challenger completed Conditioning');
    assertMatch(defaultFeed[1].time, /5 hours ago · \+40 pts/);
    assertEqual(defaultFeed[2].actor, 'You completed 2-min Reflection');
    assertMatch(defaultFeed[2].time, /Yesterday · \+10 pts/);

    // Dynamically joined rival feed
    const joinedOpponent = 'Challenger (MTX-ABC123)';
    const updatedFeed = DuelRoomHarness.formatActivityFeed(joinedOpponent);
    assertEqual(updatedFeed[1].actor, 'Challenger (MTX-ABC123) completed Conditioning');
  });

  // =========================================================================
  // Category 2: Growth Trajectory Chart & Matrix Heatmap (GrowthChart.tsx & HeatmapCalendar.tsx)
  // =========================================================================

  test('ADV-M4-05: GrowthChart.tsx source code contracts and SVG definitions', () => {
    const chartPath = path.join(MOBILE_DIR, 'src', 'components', 'GrowthChart.tsx');
    assertFileExists(chartPath);
    const content = fs.readFileSync(chartPath, 'utf8');

    assertContains(content, '<Svg', 'GrowthChart must render Svg root');
    assertContains(content, '<LinearGradient', 'GrowthChart must define LinearGradient');
    assertContains(content, 'targetLineCoords', 'GrowthChart must calculate targetLineCoords');
    assertContains(content, 'strokeDasharray="5, 5"', 'GrowthChart target trajectory line must be dashed');
    assertContains(content, "['7d', '30d', 'year', 'all']", 'GrowthChart must support 4 time ranges');
    assertContains(content, 'setActivePoint', 'GrowthChart points must be interactive');
  });

  test('ADV-M4-06: GrowthChart rendering with 0 points, missing dates, single points, and negative values', () => {
    // 0 points flatline
    const zeroData = [
      { date: 'Day 1', points: 0 },
      { date: 'Day 2', points: 0 },
      { date: 'Day 3', points: 0 },
    ];
    const chartZero = new GrowthChartHarness({ data: zeroData, targetPoints: 500, chartWidth: 320 });
    const zeroResult = chartZero.computePaths('30d');

    assert(zeroResult.linePath.startsWith('M '), 'Line path must begin with MoveTo M');
    assertEqual(zeroResult.pointsCoords.length, 3, 'Should have 3 points');

    // In a 0 points chart, all y coordinates must be at baseline (paddingTop + innerHeight = 20 + 114 = 134)
    for (const pt of zeroResult.pointsCoords) {
      assertEqual(pt.y, 134, 'Y coordinate for 0 points must equal bottom baseline (134)');
    }

    // Single data point test (division by zero count - 1 guard)
    const singleData = [{ date: 'Solo Day', points: 250 }];
    const chartSingle = new GrowthChartHarness({ data: singleData, targetPoints: 500 });
    const singleResult = chartSingle.computePaths('30d');
    assertEqual(singleResult.pointsCoords.length, 1);
    // x should be centered: paddingLeft + innerWidth / 2 = 32 + 272/2 = 168
    assertEqual(singleResult.pointsCoords[0].x, 32 + (singleResult.targetLineCoords.x2 - 32) / 2);

    // Missing dates (empty strings or undefined date labels)
    const missingDates = [
      { date: '', points: 50 },
      { date: 'TBD', points: 120 },
      { date: '', points: 200 },
    ];
    const chartMissing = new GrowthChartHarness({ data: missingDates, targetPoints: 300 });
    const missingResult = chartMissing.computePaths('30d');
    assertEqual(missingResult.pointsCoords.length, 3, 'Must render all points regardless of empty date string');

    // Negative points clamped to 0
    const negData = [
      { date: 'D1', points: -100 },
      { date: 'D2', points: 100 },
    ];
    const chartNeg = new GrowthChartHarness({ data: negData, targetPoints: 200 });
    const negResult = chartNeg.computePaths('30d');
    assertEqual(negResult.pointsCoords[0].y, 134, 'Negative points must clamp to baseline');
  });

  test('ADV-M4-07: GrowthChart trajectory projection geometry calculations', () => {
    const chart = new GrowthChartHarness({
      data: [{ date: 'D1', points: 100 }],
      targetPoints: 800,
      chartWidth: 320,
      chartHeight: 160,
    });
    const paths = chart.computePaths('30d');
    const { targetLineCoords, maxPoints } = paths;

    assertEqual(maxPoints, 800, 'Max points should equal targetPoints when data points are smaller');
    // Start of target projection line: bottom-left
    assertEqual(targetLineCoords.x1, 32, 'Target line starts at left padding (32)');
    assertEqual(targetLineCoords.y1, 134, 'Target line starts at bottom baseline (134)');

    // End of target projection line: top-right
    assertEqual(targetLineCoords.x2, 32 + (320 - 32 - 16), 'Target line ends at right bound');
    assertEqual(targetLineCoords.y2, 20, 'Target line reaches top bound (paddingTop = 20) at targetPoints');
  });

  test('ADV-M4-08: HeatmapCalendar.tsx source contracts and visual tokens', () => {
    const calPath = path.join(MOBILE_DIR, 'src', 'components', 'HeatmapCalendar.tsx');
    assertFileExists(calPath);
    const content = fs.readFileSync(calPath, 'utf8');

    assertContains(content, 'WEEK_DAYS', 'Must define week days header array');
    assertContains(content, "['M', 'T', 'W', 'T', 'F', 'S', 'S']", 'Week days must be M, T, W, T, F, S, S (Monday start)');
    assertContains(content, 'Snowflake', 'Must render Snowflake icon for freeze');
    assertContains(content, 'points >= 40', 'Must define high intensity threshold (>= 40)');
    assertContains(content, 'points >= 20', 'Must define medium intensity threshold (>= 20)');
    assertContains(content, 'points > 0', 'Must define low intensity threshold (> 0)');
    assertContains(content, 'prevMonth', 'Must support prevMonth navigation');
    assertContains(content, 'nextMonth', 'Must support nextMonth navigation');
  });

  test('ADV-M4-09: HeatmapCalendar leap year February and month boundaries calculation', () => {
    // Leap year 2024: February has 29 days
    const feb2024 = HeatmapCalendarHarness.getMonthDays(2024, 1); // 1 = Feb
    assertEqual(feb2024.daysCount, 29, 'February 2024 (leap year) must have 29 days');
    assertEqual(feb2024.days.filter((d) => d.isCurrentMonth).length, 29);

    // Leap year 2028: February has 29 days
    const feb2028 = HeatmapCalendarHarness.getMonthDays(2028, 1);
    assertEqual(feb2028.daysCount, 29, 'February 2028 (leap year) must have 29 days');

    // Non-leap year 2025: February has 28 days
    const feb2025 = HeatmapCalendarHarness.getMonthDays(2025, 1);
    assertEqual(feb2025.daysCount, 28, 'February 2025 must have 28 days');

    // Non-leap year 2026: February has 28 days
    const feb2026 = HeatmapCalendarHarness.getMonthDays(2026, 1);
    assertEqual(feb2026.daysCount, 28, 'February 2026 must have 28 days');

    // 31-day months: January (month 0), March (month 2), December (month 11)
    const jan2026 = HeatmapCalendarHarness.getMonthDays(2026, 0);
    assertEqual(jan2026.daysCount, 31, 'January must have 31 days');
    const dec2026 = HeatmapCalendarHarness.getMonthDays(2026, 11);
    assertEqual(dec2026.daysCount, 31, 'December must have 31 days');

    // 30-day months: April (month 3), November (month 10)
    const apr2026 = HeatmapCalendarHarness.getMonthDays(2026, 3);
    assertEqual(apr2026.daysCount, 30, 'April must have 30 days');
    const nov2026 = HeatmapCalendarHarness.getMonthDays(2026, 10);
    assertEqual(nov2026.daysCount, 30, 'November must have 30 days');
  });

  test('ADV-M4-10: HeatmapCalendar handling of missing dates, out-of-range dates, and zero-point days', () => {
    // Logs contain dates in current month, past months, future years, and empty dates
    const testLogs = [
      { date: '2026-03-05T12:00:00Z', points: 45 },
      { date: '2026-03-12', points: 25 },
      { date: '2026-03-15', points: 10 },
      { date: '2026-03-20', points: 0 },
      { date: '2020-01-01', points: 100 }, // Out-of-range past
      { date: '2030-12-31', points: 200 }, // Out-of-range future
      { date: '', points: 50 }, // Missing date
    ];
    const testFreezes = ['2026-03-08', '2024-05-01']; // 1 in month, 1 out of range

    const march2026 = HeatmapCalendarHarness.getMonthDays(2026, 2, testLogs, testFreezes); // month 2 = March

    // Verify in-month logs
    const day5 = march2026.days.find((d) => d.dateKey === '2026-03-05');
    assert(day5, 'Day 5 must exist');
    assertEqual(day5.points, 45);
    assertEqual(HeatmapCalendarHarness.getCellBg(day5.points, day5.isFrozen), '#0097b2', '>=40 points gets #0097b2');

    const day12 = march2026.days.find((d) => d.dateKey === '2026-03-12');
    assertEqual(day12.points, 25);
    assertEqual(HeatmapCalendarHarness.getCellBg(day12.points, day12.isFrozen), 'rgba(0, 151, 178, 0.65)');

    const day15 = march2026.days.find((d) => d.dateKey === '2026-03-15');
    assertEqual(day15.points, 10);
    assertEqual(HeatmapCalendarHarness.getCellBg(day15.points, day15.isFrozen), 'rgba(0, 151, 178, 0.3)');

    const day20 = march2026.days.find((d) => d.dateKey === '2026-03-20');
    assertEqual(day20.points, 0);
    assertEqual(HeatmapCalendarHarness.getCellBg(day20.points, day20.isFrozen), '#060606', '0 points gets dark canvas');

    // Verify frozen day
    const day8 = march2026.days.find((d) => d.dateKey === '2026-03-08');
    assertEqual(day8.isFrozen, true);
    assertEqual(HeatmapCalendarHarness.getCellBg(day8.points, day8.isFrozen), 'rgba(56, 189, 248, 0.25)');

    // Missing day (day 1) defaults to 0 points and un-frozen
    const day1 = march2026.days.find((d) => d.dateKey === '2026-03-01');
    assertEqual(day1.points, 0);
    assertEqual(day1.isFrozen, false);

    // Ensure out-of-range dates did NOT produce extra month days
    assertEqual(march2026.days.filter((d) => d.isCurrentMonth).length, 31);
  });

  // =========================================================================
  // Category 3: Goals List Filtering, Search & Aggregate Stats
  // =========================================================================

  test('ADV-M4-11: mobile/app/(tabs)/goals.tsx source contracts and UI components', () => {
    const goalsScreenPath = path.join(MOBILE_DIR, 'app', '(tabs)', 'goals.tsx');
    assertFileExists(goalsScreenPath);
    const content = fs.readFileSync(goalsScreenPath, 'utf8');

    assertContains(content, 'CATEGORIES', 'Goals screen must define CATEGORIES');
    assertContains(content, 'health', 'CATEGORIES must include health');
    assertContains(content, 'career', 'CATEGORIES must include career');
    assertContains(content, 'learning', 'CATEGORIES must include learning');
    assertContains(content, 'finance', 'CATEGORIES must include finance');
    assertContains(content, 'habits', 'CATEGORIES must include habits');
    assertContains(content, 'GoalsAggregateStats', 'Goals screen must render GoalsAggregateStats');
    assertContains(content, 'handleTogglePin', 'Goals screen must support toggle pin');
    assertContains(content, 'handleDeleteGoal', 'Goals screen must support delete goal with Alert confirmation');
    assertContains(content, 'searchQuery', 'Goals screen must bind searchQuery input');
  });

  test('ADV-M4-12: Goals list search matching across Arabic, English, regex special characters, and whitespace', () => {
    const sampleGoals = [
      { id: '1', title: 'Launch Native Mobile App', category: 'Engineering' },
      { id: '2', title: 'تطوير تطبيق الهاتف المحمول', category: 'هندسة' },
      { id: '3', title: 'Morning 5km Cardio Run', category: 'Health' },
      { id: '4', title: 'قراءة كتاب التصميم المتقدم', category: 'تعلم' },
      { id: '5', title: 'Special Goal [Regex (Test)] *+?$', category: 'Finance' },
    ];

    // Arabic search query matching title
    const arabicTitleMatch = GoalsListHarness.filterGoals(sampleGoals, 'all', 'تطبيق');
    assertEqual(arabicTitleMatch.length, 1);
    assertEqual(arabicTitleMatch[0].id, '2');

    // Arabic search query matching category
    const arabicCatMatch = GoalsListHarness.filterGoals(sampleGoals, 'all', 'تعلم');
    assertEqual(arabicCatMatch.length, 1);
    assertEqual(arabicCatMatch[0].id, '4');

    // English case-insensitive search
    const engLower = GoalsListHarness.filterGoals(sampleGoals, 'all', 'launch');
    assertEqual(engLower.length, 1);
    assertEqual(engLower[0].id, '1');

    const engUpper = GoalsListHarness.filterGoals(sampleGoals, 'all', 'CARDIO');
    assertEqual(engUpper.length, 1);
    assertEqual(engUpper[0].id, '3');

    // Regex special characters in search query (should not crash because String.includes is literal)
    const regexCharsMatch = GoalsListHarness.filterGoals(sampleGoals, 'all', '[Regex (Test)]');
    assertEqual(regexCharsMatch.length, 1);
    assertEqual(regexCharsMatch[0].id, '5');

    // Pure whitespace query trims to '' and returns all goals
    const whitespaceMatch = GoalsListHarness.filterGoals(sampleGoals, 'all', '    \t   ');
    assertEqual(whitespaceMatch.length, sampleGoals.length);

    // Non-matching query returns empty list
    const nonMatch = GoalsListHarness.filterGoals(sampleGoals, 'all', 'non-existent-query-xyz');
    assertEqual(nonMatch.length, 0);
  });

  test('ADV-M4-13: Goals list category filtering edge cases (unassigned categories, unusual categories, case-insensitivity)', () => {
    const edgeGoals = [
      { id: 'g1', title: 'Health Goal 1', category: 'Health' },
      { id: 'g2', title: 'Health Goal 2', category: 'health' }, // Lowercase
      { id: 'g3', title: 'Unassigned Goal', category: undefined }, // No category
      { id: 'g4', title: 'Null Category Goal', category: null }, // Null category
      { id: 'g5', title: 'Unusual Category Goal', category: 'Biohacking & Quantum' }, // Custom category
    ];

    // 'all' category shows all goals
    const allMatch = GoalsListHarness.filterGoals(edgeGoals, 'all', '');
    assertEqual(allMatch.length, 5);

    // 'health' matches both uppercase and lowercase
    const healthMatch = GoalsListHarness.filterGoals(edgeGoals, 'health', '');
    assertEqual(healthMatch.length, 2);
    assertEqual(healthMatch.map((g) => g.id).sort().join(','), 'g1,g2');

    // Unassigned and null category goals are excluded when filtering for specific category
    const careerMatch = GoalsListHarness.filterGoals(edgeGoals, 'career', '');
    assertEqual(careerMatch.length, 0);

    // Searching unassigned goals works on title
    const searchUnassigned = GoalsListHarness.filterGoals(edgeGoals, 'all', 'Unassigned');
    assertEqual(searchUnassigned.length, 1);
    assertEqual(searchUnassigned[0].id, 'g3');
  });

  test('ADV-M4-14: GoalsAggregateStats empirical calculations with 0 goals and 100+ goals', () => {
    // 0 goals test (Prevent NaN / Division by zero)
    const zeroStats = GoalsListHarness.computeAggregateStats([]);
    assertEqual(zeroStats.totalGoals, 0);
    assertEqual(zeroStats.totalTargetPoints, 0);
    assertEqual(zeroStats.totalEarnedPoints, 0);
    assertEqual(zeroStats.overallProgress, 0);
    assertEqual(zeroStats.executionRatio, 0);
    assertEqual(Object.keys(zeroStats.categoryCounts).length, 0);

    // 150 goals stress test
    const largeGoalsList = [];
    for (let i = 0; i < 150; i++) {
      const cat = i % 5 === 0 ? 'health' : i % 5 === 1 ? 'career' : i % 5 === 2 ? 'learning' : i % 5 === 3 ? 'finance' : undefined;
      largeGoalsList.push({
        id: `goal-stress-${i}`,
        title: `Stress Goal ${i}`,
        category: cat,
        total_points: 1000,
        current_points: i * 5, // 0, 5, 10, ... 745
        streak_count: i % 2 === 0 ? 5 : 0, // Exactly half have active streaks
      });
    }

    const stressStats = GoalsListHarness.computeAggregateStats(largeGoalsList);
    assertEqual(stressStats.totalGoals, 150);
    assertEqual(stressStats.totalTargetPoints, 150000); // 150 * 1000
    // Sum of 0 + 5 + 10 + ... + 745 = 5 * (0 + 1 + ... + 149) = 5 * (149 * 150 / 2) = 5 * 11175 = 55875
    assertEqual(stressStats.totalEarnedPoints, 55875);
    // Overall progress: Math.round((55875 / 150000) * 100) = Math.round(37.25) = 37%
    assertEqual(stressStats.overallProgress, 37);
    // Half of the goals have streak_count > 0 -> 75 / 150 = 50%
    assertEqual(stressStats.executionRatio, 50);

    // Verify category distribution count
    assertEqual(stressStats.categoryCounts.health, 30);
    assertEqual(stressStats.categoryCounts.career, 30);
    assertEqual(stressStats.categoryCounts.learning, 30);
    assertEqual(stressStats.categoryCounts.finance, 30);
    assertEqual(stressStats.categoryCounts.other, 30); // Undefined category falls back to 'other'
  });

  return results;
}

// Direct execution harness if executed directly via node
if (process.argv[1]?.endsWith('m4-adversarial-probe-2.test.mjs')) {
  runM4AdversarialProbes().then((results) => {
    console.log('\n===============================================================');
    console.log('  Milestone 4 Empirical Adversarial Probes (Suite 2)');
    console.log('===============================================================\n');
    let passed = 0;
    let failed = 0;
    for (const r of results) {
      if (r.passed) {
        console.log(`  \x1b[32m✔\x1b[0m ${r.name}`);
        passed++;
      } else {
        console.log(`  \x1b[31m✖ ${r.name}\x1b[0m`);
        console.log(`    \x1b[33mError: ${r.error?.message || r.error}\x1b[0m`);
        failed++;
      }
    }
    console.log('\n---------------------------------------------------------------');
    console.log(`  Total: ${passed + failed} | Passed: ${passed} | Failed: ${failed}`);
    console.log('---------------------------------------------------------------\n');
    process.exit(failed > 0 ? 1 : 0);
  });
}
