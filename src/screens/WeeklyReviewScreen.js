import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format, parseISO } from 'date-fns';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import useAppStore from '../stores/useAppStore';
import {
  AVOIDANCE_TYPES,
  PROUD_OPTIONS,
  getAverageEnergy,
  getCurrentStreak,
  getEnergyTrendFromEntries,
  getEntriesForDateRange,
  getPassDaysCount,
  getSortedDateKeys,
} from '../utils/dailyProgress';
import { theme } from '../theme';

const WeeklyReviewScreen = ({ navigation }) => {
  const dailyData = useAppStore((state) => state.dailyData);
  const notificationsEnabled = useAppStore((state) => state.notificationsEnabled);
  const setNotificationsEnabled = useAppStore((state) => state.setNotificationsEnabled);
  const availableDateKeys = useMemo(() => getSortedDateKeys(dailyData), [dailyData]);
  const [startDateKey, setStartDateKey] = useState(availableDateKeys[0] || null);
  const [endDateKey, setEndDateKey] = useState(availableDateKeys[availableDateKeys.length - 1] || null);
  const [selectedDateKey, setSelectedDateKey] = useState(null);
  const [pickerMode, setPickerMode] = useState(null);
  const [isTogglingReminders, setIsTogglingReminders] = useState(false);

  useEffect(() => {
    if (availableDateKeys.length === 0) {
      setStartDateKey(null);
      setEndDateKey(null);
      return;
    }

    setStartDateKey((current) => {
      if (current && availableDateKeys.includes(current)) {
        return current;
      }
      return availableDateKeys[0];
    });

    setEndDateKey((current) => {
      if (current && availableDateKeys.includes(current)) {
        return current;
      }
      return availableDateKeys[availableDateKeys.length - 1];
    });
  }, [availableDateKeys]);

  const rangeStart = startDateKey && endDateKey && startDateKey > endDateKey ? endDateKey : startDateKey;
  const rangeEnd = startDateKey && endDateKey && startDateKey > endDateKey ? startDateKey : endDateKey;

  const entries = useMemo(
    () => getEntriesForDateRange(dailyData, rangeStart, rangeEnd),
    [dailyData, rangeEnd, rangeStart]
  );
  const passDays = getPassDaysCount(entries);
  const averageEnergy = getAverageEnergy(entries);
  const energyTrend = getEnergyTrendFromEntries(entries);
  const streak = getCurrentStreak(dailyData);
  const maxEnergy = Math.max(...energyTrend.map((item) => item.energy), 10);
  const weakestDay = energyTrend.reduce((lowest, item) => {
    if (item.energy === 0) {
      return lowest;
    }
    if (!lowest || item.energy < lowest.energy) {
      return item;
    }
    return lowest;
  }, null);
  const selectedEntry = useMemo(
    () => entries.find((entry) => entry.dateKey === selectedDateKey) || null,
    [entries, selectedDateKey]
  );
  const detailRows = useMemo(() => {
    if (!selectedEntry) {
      return [];
    }

    return [
      {
        key: 'check1',
        title: '11:00 检查',
        reflection: selectedEntry.daytime?.reflections?.check1,
        completed: selectedEntry.daytime?.check1 === true,
      },
      {
        key: 'check2',
        title: '14:00 检查',
        reflection: selectedEntry.daytime?.reflections?.check2,
        completed: selectedEntry.daytime?.check2 === true,
      },
      {
        key: 'check3',
        title: '17:00 检查',
        reflection: selectedEntry.daytime?.reflections?.check3,
        completed: selectedEntry.daytime?.check3 === true,
      },
    ];
  }, [selectedEntry]);

  const getAvoidanceLabel = (key) =>
    AVOIDANCE_TYPES.find((item) => item.key === key)?.label || '未记录';
  const getProudLabel = (key) =>
    PROUD_OPTIONS.find((item) => item.key === key)?.label || '未记录';

  const handlePickDate = (dateKey) => {
    if (pickerMode === 'start') {
      setStartDateKey(dateKey);
    }

    if (pickerMode === 'end') {
      setEndDateKey(dateKey);
    }

    setPickerMode(null);
  };

  const buildExportJsonString = () =>
    JSON.stringify(
      {
        product: 'Reboot 2026',
        exportedAt: new Date().toISOString(),
        range: {
          startDate: rangeStart,
          endDate: rangeEnd,
        },
        summary: {
          totalDays: entries.length,
          passDays,
          averageEnergy: Number(averageEnergy ? averageEnergy.toFixed(1) : '0.0'),
          currentStreak: streak,
        },
        entries: entries.map((entry) => ({
          date: entry.dateKey,
          isPassed: entry.isPassed,
          checksCount: entry.checksCount,
          morning: {
            completed: entry.morning?.completed === true,
            reverseVision: entry.morning?.reverseVision || '',
            miniVision: entry.morning?.miniVision || '',
            identity: entry.morning?.identity || '',
          },
          daytime: {
            check1: {
              completed: entry.daytime?.check1 === true,
              avoidanceType: entry.daytime?.reflections?.check1?.avoidanceType || '',
              proudLevel: entry.daytime?.reflections?.check1?.proudLevel || '',
              note: entry.daytime?.reflections?.check1?.note || '',
            },
            check2: {
              completed: entry.daytime?.check2 === true,
              avoidanceType: entry.daytime?.reflections?.check2?.avoidanceType || '',
              proudLevel: entry.daytime?.reflections?.check2?.proudLevel || '',
              note: entry.daytime?.reflections?.check2?.note || '',
            },
            check3: {
              completed: entry.daytime?.check3 === true,
              avoidanceType: entry.daytime?.reflections?.check3?.avoidanceType || '',
              proudLevel: entry.daytime?.reflections?.check3?.proudLevel || '',
              note: entry.daytime?.reflections?.check3?.note || '',
            },
          },
          evening: {
            completed: entry.evening?.completed === true,
            energy: entry.evening?.completed ? entry.evening.energy : null,
            tomorrowGoal: entry.evening?.tomorrowGoal || '',
          },
        })),
      },
      null,
      2
    );

  const handleExportJson = async () => {
    if (entries.length === 0) {
      return;
    }

    try {
      const exportDirectory = new Directory(Paths.cache, 'exports');
      exportDirectory.create({ idempotent: true, intermediates: true });

      const timestamp = format(new Date(), 'yyyyMMdd-HHmmss');
      const exportFile = new File(exportDirectory, `reboot2026-history-${timestamp}.json`);
      exportFile.create({ overwrite: true, intermediates: true });
      exportFile.write(buildExportJsonString());

      const sharingAvailable = await Sharing.isAvailableAsync();

      if (sharingAvailable) {
        await Sharing.shareAsync(exportFile.uri, {
          mimeType: 'application/json',
          UTI: 'public.json',
          dialogTitle: '导出 JSON 文件',
        });
      }
    } catch (error) {
      console.warn('Failed to export JSON history data', error);
    }
  };

  const handleToggleReminders = async () => {
    if (isTogglingReminders) {
      return;
    }

    setIsTogglingReminders(true);

    try {
      const {
        cancelReminders,
        configureNotificationHandler,
        registerForPushNotificationsAsync,
        scheduleReminders,
      } = await import('../services/notificationService');

      if (notificationsEnabled) {
        await cancelReminders();
        setNotificationsEnabled(false);
        return;
      }

      configureNotificationHandler();
      const isGranted = await registerForPushNotificationsAsync();

      if (!isGranted) {
        Alert.alert('提醒未开启', '系统没有授予通知权限，请先在系统设置里允许通知。');
        return;
      }

      await scheduleReminders();
      setNotificationsEnabled(true);
    } catch (error) {
      console.warn('Failed to toggle reminders', error);
      Alert.alert('提醒设置失败', '这次没有成功更新提醒状态，请再试一次。');
    } finally {
      setIsTogglingReminders(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>返回</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>历史数据查看</Text>
        </View>

        <View style={styles.hero}>
          <Text style={styles.heroTitle}>按时间范围回看记录</Text>
          <Text style={styles.heroCopy}>你可以自己选开始和结束日期，趋势和明细会一起跟着切换。</Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>提醒设置</Text>
          <Text style={styles.sectionCopy}>历史数据页里也可以直接管理每天的提醒开关。</Text>
          <View style={styles.reminderRow}>
            <View style={styles.reminderCopy}>
              <Text style={styles.reminderTitle}>{notificationsEnabled ? '提醒已开启' : '提醒已关闭'}</Text>
              <Text style={styles.reminderDesc}>
                {notificationsEnabled ? '每天 06:00 / 11:00 / 14:00 / 17:00 / 21:00 会触发提醒。' : '当前不会调度任何本地提醒。'}
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.reminderButton,
                notificationsEnabled ? styles.reminderButtonDanger : styles.reminderButtonPrimary,
              ]}
              onPress={handleToggleReminders}
              disabled={isTogglingReminders}
            >
              <Text style={styles.reminderButtonText}>
                {isTogglingReminders ? '处理中' : notificationsEnabled ? '关闭' : '开启'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>时间范围</Text>
          <Text style={styles.sectionCopy}>当前支持从已有记录里选起止日期。</Text>
          <View style={styles.rangeRow}>
            <TouchableOpacity style={styles.rangeButton} onPress={() => setPickerMode('start')}>
              <Text style={styles.rangeLabel}>开始日期</Text>
              <Text style={styles.rangeValue}>{rangeStart || '暂无数据'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.rangeButton} onPress={() => setPickerMode('end')}>
              <Text style={styles.rangeLabel}>结束日期</Text>
              <Text style={styles.rangeValue}>{rangeEnd || '暂无数据'}</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={[styles.exportButton, entries.length === 0 ? styles.exportButtonDisabled : null]}
            onPress={handleExportJson}
            disabled={entries.length === 0}
          >
            <Text style={styles.exportButtonText}>导出 JSON 数据</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>区间通关</Text>
            <Text style={styles.metricValue}>
              {passDays}/{entries.length || 0}
            </Text>
            <Text style={styles.metricHint}>当前连续 {streak} 天</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>平均能量</Text>
            <Text style={styles.metricValue}>{averageEnergy ? averageEnergy.toFixed(1) : '0.0'}</Text>
            <Text style={styles.metricHint}>满分 10 分</Text>
          </View>
        </View>

        <View style={styles.insightCard}>
          <Text style={styles.insightTitle}>历史摘要</Text>
          <Text style={styles.insightCopy}>
            {entries.length
              ? `当前区间共记录 ${entries.length} 天，通关 ${passDays} 天。`
              : '当前选中的时间范围里还没有历史记录。'}
          </Text>
          <Text style={styles.insightCopy}>
            {weakestDay
              ? `最低能量日是 ${weakestDay.label}，分数 ${weakestDay.energy}。`
              : '这个时间范围里还没有足够的晚间能量数据。'}
          </Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>能量趋势</Text>
          <Text style={styles.sectionCopy}>时间拉长后，这里会更适合看波动和阶段变化。</Text>
          {energyTrend.length === 0 ? (
            <Text style={styles.emptyText}>当前时间范围内还没有可展示的趋势数据。</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chartScroll}>
              <View style={styles.chartRow}>
                {energyTrend.map((item) => (
                  <View key={item.dateKey} style={styles.barItem}>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${(item.energy / maxEnergy) * 100}%`,
                            backgroundColor: item.isPassed ? theme.colors.success : theme.colors.primary,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.barValue}>{item.energy || '-'}</Text>
                    <Text style={styles.barLabel}>{item.label}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          )}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>历史明细</Text>
          <Text style={styles.sectionCopy}>点开某一天，查看当天三段流程里实际记录了什么。</Text>
          {entries.length === 0 ? (
            <Text style={styles.emptyText}>这个时间范围内还没有任何历史明细。</Text>
          ) : (
            [...entries].reverse().map((entry) => (
              <TouchableOpacity
                key={entry.dateKey}
                style={styles.detailRow}
                onPress={() => setSelectedDateKey(entry.dateKey)}
              >
                <View>
                  <Text style={styles.detailDate}>
                    {format(parseISO(entry.dateKey), 'MM/dd')} {entry.isPassed ? '已通关' : '未通关'}
                  </Text>
                  <Text style={styles.detailMeta}>
                    早晨 {entry.morning?.completed ? '✅' : '❌'} / 白天 {entry.checksCount}/3 / 晚间{' '}
                    {entry.evening?.completed ? '✅' : '❌'}
                  </Text>
                </View>
                <Text style={styles.detailArrow}>查看</Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      <Modal visible={Boolean(selectedEntry)} transparent animationType="slide" onRequestClose={() => setSelectedDateKey(null)}>
        <View style={styles.modalMask}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {selectedEntry ? format(parseISO(selectedEntry.dateKey), 'MM/dd') : ''} 历史明细
                </Text>
                <Text style={styles.modalSubtitle}>
                  {selectedEntry?.isPassed ? '当天已完成通关闭环' : '当天没有完成通关闭环'}
                </Text>
              </View>
              <TouchableOpacity style={styles.closeButton} onPress={() => setSelectedDateKey(null)}>
                <Text style={styles.closeText}>关闭</Text>
              </TouchableOpacity>
            </View>

            {selectedEntry ? (
              <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
                <View style={styles.detailCard}>
                  <Text style={styles.detailCardTitle}>早晨仪式</Text>
                  <Text style={styles.detailLine}>反向愿景：{selectedEntry.morning?.reverseVision || '未填写'}</Text>
                  <Text style={styles.detailLine}>极简愿景：{selectedEntry.morning?.miniVision || '未填写'}</Text>
                  <Text style={styles.detailLine}>身份确认：{selectedEntry.morning?.identity || '未填写'}</Text>
                </View>

                <View style={styles.detailCard}>
                  <Text style={styles.detailCardTitle}>白天中断</Text>
                  {detailRows.map((row) => (
                    <View key={row.key} style={styles.checkDetailBlock}>
                      <Text style={styles.checkDetailTitle}>{row.title}</Text>
                      <Text style={styles.detailLine}>状态：{row.completed ? '已完成' : '未完成'}</Text>
                      <Text style={styles.detailLine}>
                        逃避类型：{row.completed ? getAvoidanceLabel(row.reflection?.avoidanceType) : '未记录'}
                      </Text>
                      <Text style={styles.detailLine}>
                        自豪感：{row.completed ? getProudLabel(row.reflection?.proudLevel) : '未记录'}
                      </Text>
                      <Text style={styles.detailLine}>备注：{row.completed ? row.reflection?.note || '未填写' : '未记录'}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.detailCard}>
                  <Text style={styles.detailCardTitle}>晚间复盘</Text>
                  <Text style={styles.detailLine}>能量值：{selectedEntry.evening?.completed ? selectedEntry.evening.energy : '未记录'}</Text>
                  <Text style={styles.detailLine}>
                    明天唯一要事：{selectedEntry.evening?.completed ? selectedEntry.evening.tomorrowGoal || '未填写' : '未记录'}
                  </Text>
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(pickerMode)} transparent animationType="slide" onRequestClose={() => setPickerMode(null)}>
        <View style={styles.modalMask}>
          <View style={styles.pickerCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{pickerMode === 'start' ? '选择开始日期' : '选择结束日期'}</Text>
                <Text style={styles.modalSubtitle}>只能从已有历史记录里选。</Text>
              </View>
              <TouchableOpacity style={styles.closeButton} onPress={() => setPickerMode(null)}>
                <Text style={styles.closeText}>关闭</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {[...availableDateKeys].reverse().map((dateKey) => (
                <TouchableOpacity key={dateKey} style={styles.pickerRow} onPress={() => handlePickDate(dateKey)}>
                  <Text style={styles.pickerDate}>{dateKey}</Text>
                  <Text style={styles.pickerHint}>{dailyData[dateKey]?.isPassed ? '已通关' : '未通关'}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  content: {
    padding: 20,
    paddingBottom: 36,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  backButton: {
    backgroundColor: theme.colors.paper,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.line,
  },
  backText: {
    color: theme.colors.ink,
    fontWeight: '700',
  },
  headerTitle: {
    color: theme.colors.ink,
    fontSize: 22,
    fontWeight: '800',
  },
  hero: {
    backgroundColor: theme.colors.primaryDeep,
    borderRadius: theme.radius.lg,
    padding: 22,
    marginBottom: 18,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  heroCopy: {
    color: '#DDE2FF',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
  },
  sectionCard: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radius.md,
    padding: 18,
    borderWidth: 1,
    borderColor: theme.colors.line,
    marginBottom: 18,
    ...theme.shadow.card,
  },
  sectionTitle: {
    color: theme.colors.ink,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionCopy: {
    color: theme.colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 16,
  },
  rangeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  rangeButton: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.line,
    padding: 16,
  },
  rangeLabel: {
    color: theme.colors.muted,
    fontSize: 12,
    marginBottom: 8,
  },
  rangeValue: {
    color: theme.colors.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  reminderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  reminderCopy: {
    flex: 1,
  },
  reminderTitle: {
    color: theme.colors.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  reminderDesc: {
    color: theme.colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  reminderButton: {
    minWidth: 82,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  reminderButtonPrimary: {
    backgroundColor: theme.colors.primaryDeep,
  },
  reminderButtonDanger: {
    backgroundColor: theme.colors.danger,
  },
  reminderButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  exportButton: {
    marginTop: 14,
    backgroundColor: theme.colors.primaryDeep,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    paddingVertical: 14,
  },
  exportButtonDisabled: {
    backgroundColor: '#A5B4FC',
  },
  exportButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  metricCard: {
    width: '48%',
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radius.md,
    padding: 18,
    borderWidth: 1,
    borderColor: theme.colors.line,
    ...theme.shadow.card,
  },
  metricLabel: {
    color: theme.colors.muted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  metricValue: {
    color: theme.colors.ink,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 8,
  },
  metricHint: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
  },
  insightCard: {
    backgroundColor: theme.colors.warningSoft,
    borderRadius: theme.radius.md,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: theme.colors.warning,
  },
  insightTitle: {
    color: '#8A5A00',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 10,
  },
  insightCopy: {
    color: '#8A5A00',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 4,
  },
  emptyText: {
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  chartScroll: {
    paddingRight: 12,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  barItem: {
    width: 44,
    alignItems: 'center',
    marginRight: 10,
  },
  barTrack: {
    width: '100%',
    height: 120,
    backgroundColor: theme.colors.canvasAlt,
    borderRadius: 999,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    minHeight: 6,
    borderRadius: 999,
  },
  barValue: {
    color: theme.colors.ink,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  barLabel: {
    color: theme.colors.muted,
    fontSize: 11,
    marginTop: 4,
  },
  detailRow: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailDate: {
    color: theme.colors.ink,
    fontSize: 15,
    fontWeight: '800',
  },
  detailMeta: {
    color: theme.colors.muted,
    fontSize: 13,
    marginTop: 6,
  },
  detailArrow: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  modalMask: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.38)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    maxHeight: '82%',
    backgroundColor: theme.colors.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
  },
  pickerCard: {
    maxHeight: '72%',
    backgroundColor: theme.colors.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
  },
  modalTitle: {
    color: theme.colors.ink,
    fontSize: 22,
    fontWeight: '800',
  },
  modalSubtitle: {
    color: theme.colors.muted,
    fontSize: 13,
    marginTop: 6,
  },
  closeButton: {
    backgroundColor: theme.colors.canvasAlt,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  closeText: {
    color: theme.colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  modalContent: {
    paddingBottom: 24,
  },
  detailCard: {
    backgroundColor: theme.colors.canvas,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.line,
    padding: 16,
    marginBottom: 14,
  },
  detailCardTitle: {
    color: theme.colors.ink,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 10,
  },
  detailLine: {
    color: theme.colors.ink,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
  },
  checkDetailBlock: {
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
  checkDetailTitle: {
    color: theme.colors.primaryDeep,
    fontSize: 14,
    fontWeight: '800',
  },
  pickerRow: {
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerDate: {
    color: theme.colors.ink,
    fontSize: 15,
    fontWeight: '800',
  },
  pickerHint: {
    color: theme.colors.muted,
    fontSize: 13,
  },
});

export default WeeklyReviewScreen;
