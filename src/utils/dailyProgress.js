import { eachDayOfInterval, format, parseISO, subDays } from 'date-fns';

export const AVOIDANCE_TYPES = [
  { key: 'focus', label: '分心拖延', emoji: '🧠' },
  { key: 'fear', label: '害怕失败', emoji: '😶‍🌫️' },
  { key: 'comfort', label: '沉迷舒适', emoji: '🛋️' },
  { key: 'social', label: '社交逃避', emoji: '🙈' },
  { key: 'energy', label: '身体疲惫', emoji: '🔋' },
];

export const PROUD_OPTIONS = [
  { key: 'low', label: '不太自豪' },
  { key: 'mid', label: '一般' },
  { key: 'high', label: '会自豪' },
];

export const getInitialDaytimeReflections = () => ({
  check1: { avoidanceType: '', proudLevel: '', note: '', completedAt: '' },
  check2: { avoidanceType: '', proudLevel: '', note: '', completedAt: '' },
  check3: { avoidanceType: '', proudLevel: '', note: '', completedAt: '' },
});

export const getDaytimeChecksCount = (daytime = {}) =>
  ['check1', 'check2', 'check3'].filter((key) => daytime[key] === true).length;

export const isDayPassed = (dailyData) => {
  if (!dailyData) {
    return false;
  }

  const isMorningDone = dailyData.morning?.completed === true;
  const daytimeChecksCount = getDaytimeChecksCount(dailyData.daytime);

  return isMorningDone && daytimeChecksCount >= 2;
};

export const getTodayProgress = (dailyData) => {
  if (!dailyData) {
    return 0;
  }

  const progressUnits = [
    dailyData.morning?.completed === true,
    getDaytimeChecksCount(dailyData.daytime) >= 1,
    getDaytimeChecksCount(dailyData.daytime) >= 2,
    dailyData.evening?.completed === true,
  ].filter(Boolean).length;

  return progressUnits / 4;
};

export const getDateKey = (date) => format(date, 'yyyy-MM-dd');

export const getRecentDateKeys = (days, anchor = new Date()) =>
  eachDayOfInterval({
    start: subDays(anchor, days - 1),
    end: anchor,
  }).map((date) => getDateKey(date));

export const getPassDaysCount = (entries = []) =>
  entries.filter((entry) => entry?.isPassed === true).length;

const buildEntriesFromDateKeys = (dailyData = {}, dateKeys = []) =>
  dateKeys.map((dateKey) => ({
    dateKey,
    ...dailyData[dateKey],
    isPassed: dailyData[dateKey]?.isPassed === true,
    energy: dailyData[dateKey]?.evening?.energy ?? null,
    checksCount: getDaytimeChecksCount(dailyData[dateKey]?.daytime),
  }));

export const getSortedDateKeys = (dailyData = {}) => Object.keys(dailyData).sort();

export const getCurrentStreak = (dailyData = {}, anchor = new Date()) => {
  let streak = 0;

  for (let offset = 0; offset < 365; offset += 1) {
    const dateKey = getDateKey(subDays(anchor, offset));
    if (dailyData[dateKey]?.isPassed === true) {
      streak += 1;
      continue;
    }

    if (offset === 0 && !dailyData[dateKey]) {
      continue;
    }

    break;
  }

  return streak;
};

export const getWeeklyEntries = (dailyData = {}, anchor = new Date()) =>
  buildEntriesFromDateKeys(dailyData, getRecentDateKeys(7, anchor));

export const getEntriesForDateRange = (dailyData = {}, startDateKey, endDateKey) => {
  const dateKeys = getSortedDateKeys(dailyData).filter((dateKey) => {
    if (startDateKey && dateKey < startDateKey) {
      return false;
    }

    if (endDateKey && dateKey > endDateKey) {
      return false;
    }

    return true;
  });

  return buildEntriesFromDateKeys(dailyData, dateKeys);
};

export const getWeeklyPassRate = (dailyData = {}, anchor = new Date()) => {
  const entries = getWeeklyEntries(dailyData, anchor);
  return getPassDaysCount(entries) / entries.length;
};

export const getAverageEnergy = (entries = []) => {
  const values = entries.map((entry) => entry.energy).filter((value) => typeof value === 'number');
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
};

export const getEnergyTrend = (dailyData = {}, anchor = new Date()) =>
  getWeeklyEntries(dailyData, anchor).map((entry) => ({
    dateKey: entry.dateKey,
    label: format(parseISO(entry.dateKey), 'MM/dd'),
    energy: entry.energy ?? 0,
    isPassed: entry.isPassed,
  }));

export const getEnergyTrendFromEntries = (entries = []) =>
  entries.map((entry) => ({
    dateKey: entry.dateKey,
    label: format(parseISO(entry.dateKey), 'MM/dd'),
    energy: entry.energy ?? 0,
    isPassed: entry.isPassed,
  }));

export const getAvoidanceStats = (dailyData = {}, anchor = new Date()) => {
  const counts = AVOIDANCE_TYPES.reduce((acc, item) => {
    acc[item.key] = 0;
    return acc;
  }, {});

  getWeeklyEntries(dailyData, anchor).forEach((entry) => {
    const reflections = entry.daytime?.reflections || {};
    Object.values(reflections).forEach((reflection) => {
      if (reflection?.avoidanceType && counts[reflection.avoidanceType] !== undefined) {
        counts[reflection.avoidanceType] += 1;
      }
    });
  });

  return AVOIDANCE_TYPES.map((item) => ({
    ...item,
    count: counts[item.key],
  })).sort((a, b) => b.count - a.count);
};

export const getFailureBreakdown = (dailyData = {}, anchor = new Date()) => {
  const entries = getWeeklyEntries(dailyData, anchor);
  const totals = {
    morning: 0,
    daytime: 0,
    evening: 0,
  };

  const failedDays = entries
    .filter((entry) => !entry.isPassed)
    .map((entry) => {
      const misses = [];

      if (entry.morning?.completed !== true) {
        misses.push('morning');
        totals.morning += 1;
      }

      if ((entry.checksCount || 0) < 2) {
        misses.push('daytime');
        totals.daytime += 1;
      }

      if (entry.evening?.completed !== true) {
        misses.push('evening');
        totals.evening += 1;
      }

      return {
        dateKey: entry.dateKey,
        label: format(parseISO(entry.dateKey), 'MM/dd'),
        misses,
      };
    });

  const weakestLink = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];

  return {
    failedDays,
    weakestLink: weakestLink
      ? {
          key: weakestLink[0],
          count: weakestLink[1],
        }
      : null,
  };
};
