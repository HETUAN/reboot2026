import React, { useEffect, useRef } from 'react';
import { Animated, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import useAppStore, { INITIAL_DAILY_DATA } from '../stores/useAppStore';
import {
  getDaytimeChecksCount,
  getTodayProgress,
} from '../utils/dailyProgress';
import { theme } from '../theme';

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

const DashboardScreen = ({ navigation }) => {
  const dailyData = useAppStore((state) => state.dailyData);
  const user = useAppStore((state) => state.user);
  const heroAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const taskAnims = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;
  const taskScales = useRef([
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
  ]).current;

  const today = format(new Date(), 'yyyy-MM-dd');
  const currentDayData = dailyData[today] || INITIAL_DAILY_DATA;
  const todayProgress = getTodayProgress(currentDayData);
  const daytimeChecksCount = getDaytimeChecksCount(currentDayData.daytime);

  const tasks = [
    {
      key: 'MorningRitual',
      title: '早晨仪式',
      emoji: '☀️',
      accent: currentDayData.morning.completed ? theme.colors.success : theme.colors.danger,
      bg: currentDayData.morning.completed ? theme.colors.successSoft : theme.colors.dangerSoft,
      status: currentDayData.morning.completed ? '身份已锚定' : '5分钟灵魂拷问',
      meta: currentDayData.morning.completed ? '恐惧 → 希望' : '先看最不想面对的未来',
    },
    {
      key: 'DaytimeCheck',
      title: '白天中断',
      emoji: '⚡',
      accent: daytimeChecksCount >= 2 ? theme.colors.success : theme.colors.warning,
      bg: daytimeChecksCount >= 2 ? theme.colors.successSoft : theme.colors.warningSoft,
      status: `已完成 ${daytimeChecksCount}/3`,
      meta: daytimeChecksCount >= 2 ? '节奏在线' : '拉回注意力到核心目标',
    },
    {
      key: 'EveningReview',
      title: '晚间复盘',
      emoji: '🌙',
      accent: currentDayData.evening.completed ? theme.colors.success : theme.colors.primary,
      bg: currentDayData.evening.completed ? theme.colors.successSoft : theme.colors.primarySoft,
      status: currentDayData.evening.completed ? (currentDayData.isPassed ? '今日通关' : '已复盘，未通关') : '今晚做结算',
      meta: '记录能量值和明日唯一要事',
    },
  ];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(heroAnim, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: todayProgress,
        duration: 700,
        useNativeDriver: false,
      }),
      Animated.stagger(
        90,
        taskAnims.map((value) =>
          Animated.timing(value, {
            toValue: 1,
            duration: 320,
            useNativeDriver: true,
          })
        )
      ),
    ]).start();
  }, [heroAnim, progressAnim, taskAnims, todayProgress]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View
          style={[
            styles.hero,
            {
              opacity: heroAnim,
              transform: [
                {
                  translateY: heroAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [18, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.heroDate}>{today}</Text>
          <Text style={styles.heroTitle}>Reboot 2026</Text>
          <Text style={styles.heroGreeting}>你好，{user.name || '重启者'}。</Text>
          <Text style={styles.heroCopy}>每天 5 分钟，完成今天的重启闭环。</Text>

          <View style={styles.progressPanel}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>今日通关进度</Text>
              <Text style={styles.progressValue}>{Math.round(todayProgress * 100)}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
            </View>
            <Text style={styles.progressHint}>早晨完成 + 2 次白天检查 + 晚间复盘 = 今日闭环</Text>
          </View>
        </Animated.View>

        <Text style={styles.sectionTitle}>今日任务</Text>
        <Text style={styles.sectionCopy}>只保留今天真正需要完成的三件事。</Text>

        {tasks.map((task, index) => (
          <AnimatedTouchableOpacity
            key={task.key}
            style={[
              styles.taskCard,
              {
                backgroundColor: task.bg,
                opacity: taskAnims[index],
                transform: [
                  {
                    translateY: taskAnims[index].interpolate({
                      inputRange: [0, 1],
                      outputRange: [18, 0],
                    }),
                  },
                  { scale: taskScales[index] },
                ],
              },
            ]}
            onPress={() => navigation.navigate(task.key)}
            activeOpacity={0.92}
            onPressIn={() =>
              Animated.spring(taskScales[index], {
                toValue: 0.97,
                useNativeDriver: true,
                speed: 28,
                bounciness: 4,
              }).start()
            }
            onPressOut={() =>
              Animated.spring(taskScales[index], {
                toValue: 1,
                useNativeDriver: true,
                speed: 28,
                bounciness: 4,
              }).start()
            }
          >
            <View style={[styles.taskIcon, { backgroundColor: task.accent }]}>
              <Text style={styles.taskEmoji}>{task.emoji}</Text>
            </View>
            <View style={styles.taskContent}>
              <Text style={styles.taskTitle}>{task.title}</Text>
              <Text style={styles.taskStatus}>{task.status}</Text>
              <Text style={styles.taskMeta}>{task.meta}</Text>
            </View>
          </AnimatedTouchableOpacity>
        ))}

        <TouchableOpacity style={styles.weeklyCard} onPress={() => navigation.navigate('HistoryData')}>
          <View>
            <Text style={styles.weeklyTitle}>历史数据查看</Text>
            <Text style={styles.weeklyDesc}>放在最后，只用来回看最近一周的记录和趋势。</Text>
          </View>
          <Text style={styles.weeklyArrow}>→</Text>
        </TouchableOpacity>
      </ScrollView>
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
  hero: {
    backgroundColor: theme.colors.night,
    borderRadius: theme.radius.lg,
    padding: 18,
    marginBottom: 16,
    ...theme.shadow.card,
  },
  heroDate: {
    color: '#B9C0FF',
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
  },
  heroGreeting: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
  heroCopy: {
    color: '#CDD2FF',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  progressPanel: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 14,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    color: '#E8EBFF',
    fontSize: 13,
    fontWeight: '700',
  },
  progressValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  progressTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.warning,
    borderRadius: 999,
  },
  progressHint: {
    color: '#C6CCFF',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },
  weeklyCard: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  weeklyTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  weeklyDesc: {
    color: '#DDE2FF',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    maxWidth: '88%',
  },
  weeklyArrow: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '700',
  },
  sectionTitle: {
    color: theme.colors.ink,
    fontSize: 22,
    fontWeight: '800',
  },
  sectionCopy: {
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 16,
  },
  taskCard: {
    borderRadius: theme.radius.md,
    padding: 18,
    marginBottom: 14,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: theme.colors.line,
  },
  taskIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskEmoji: {
    fontSize: 26,
  },
  taskContent: {
    flex: 1,
    marginLeft: 14,
  },
  taskTitle: {
    color: theme.colors.ink,
    fontSize: 18,
    fontWeight: '800',
  },
  taskStatus: {
    color: theme.colors.ink,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 6,
  },
  taskMeta: {
    color: theme.colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
});

export default DashboardScreen;
