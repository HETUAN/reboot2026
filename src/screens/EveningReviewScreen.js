import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import useAppStore, { INITIAL_DAILY_DATA } from '../stores/useAppStore';
import { getDaytimeChecksCount, getEnergyTrend, isDayPassed } from '../utils/dailyProgress';
import { theme } from '../theme';
import DismissKeyboardView from '../components/DismissKeyboardView';

const EveningReviewScreen = ({ navigation }) => {
  const dailyData = useAppStore((state) => state.dailyData);
  const setEveningReview = useAppStore((state) => state.setEveningReview);

  const today = format(new Date(), 'yyyy-MM-dd');
  const currentDayData = dailyData[today] || INITIAL_DAILY_DATA;
  const [energy, setEnergy] = useState(currentDayData.evening.energy || 5);
  const [tomorrowGoal, setTomorrowGoal] = useState(currentDayData.evening.tomorrowGoal || '');
  const scrollRef = useRef(null);

  const isMorningDone = currentDayData.morning.completed === true;
  const daytimeChecksCount = getDaytimeChecksCount(currentDayData.daytime);
  const isPassed = isDayPassed(currentDayData);
  const trend = getEnergyTrend(dailyData);

  const handleFinish = () => {
    setEveningReview({ energy, tomorrowGoal });
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
      >
        <DismissKeyboardView style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <Text style={styles.backText}>返回</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>晚间复盘</Text>
          </View>

          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <View
              style={[
                styles.heroCard,
                {
                  backgroundColor: isPassed ? theme.colors.successSoft : theme.colors.primarySoft,
                  borderColor: isPassed ? theme.colors.success : theme.colors.primary,
                },
              ]}
            >
              <Text style={styles.heroEmoji}>{isPassed ? '🏆' : '🎮'}</Text>
              <Text style={styles.heroTitle}>{isPassed ? '今天通关了' : '今天还没通关'}</Text>
              <Text style={styles.heroCopy}>
                规则：早晨完成 + 2 次白天检查。当前进度是 早晨 {isMorningDone ? '✅' : '❌'} / 白天 {daytimeChecksCount}/2。
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>今日能量值</Text>
              <Text style={styles.sectionCopy}>给今天一个分数，帮助你看到一周内的能量曲线。</Text>
              <View style={styles.energyRow}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <TouchableOpacity
                    key={num}
                    style={[styles.energyButton, energy === num ? styles.energyButtonActive : null]}
                    onPress={() => setEnergy(num)}
                  >
                    <Text style={[styles.energyText, energy === num ? styles.energyTextActive : null]}>{num}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>明天唯一要事</Text>
              <Text style={styles.sectionCopy}>明天只有哪一件事做完了，我就会觉得很爽？</Text>
              <TextInput
                style={styles.input}
                placeholder="写下明天最值得先拿下的一件事"
                placeholderTextColor={theme.colors.muted}
                value={String(tomorrowGoal || '')}
                onChangeText={setTomorrowGoal}
                onFocus={() => {
                  setTimeout(() => {
                    scrollRef.current?.scrollTo({ y: 240, animated: true });
                  }, 120);
                }}
                multiline
                blurOnSubmit
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>7 日能量曲线</Text>
              <Text style={styles.sectionCopy}>每次晚间复盘后，这条趋势会更真实。</Text>
              <View style={styles.trendRow}>
                {trend.map((item) => (
                  <View key={item.dateKey} style={styles.trendItem}>
                    <View style={styles.trendTrack}>
                      <View
                        style={[
                          styles.trendFill,
                          {
                            height: `${(item.energy / 10) * 100}%`,
                            backgroundColor: item.isPassed ? theme.colors.success : theme.colors.warning,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.trendValue}>{item.energy || '-'}</Text>
                    <Text style={styles.trendLabel}>{item.label.slice(3)}</Text>
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[
                styles.finishButton,
                { backgroundColor: isPassed ? theme.colors.success : theme.colors.primary },
              ]}
              onPress={handleFinish}
            >
              <Text style={styles.finishText}>完成复盘</Text>
            </TouchableOpacity>
          </View>
        </DismissKeyboardView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 20,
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
  content: {
    padding: 20,
    paddingTop: 6,
    paddingBottom: 132,
  },
  heroCard: {
    borderRadius: theme.radius.lg,
    padding: 18,
    borderWidth: 1,
    marginBottom: 14,
  },
  heroEmoji: {
    fontSize: 30,
  },
  heroTitle: {
    color: theme.colors.ink,
    fontSize: 21,
    fontWeight: '800',
    marginTop: 8,
  },
  heroCopy: {
    color: theme.colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  card: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.line,
    padding: 16,
    marginBottom: 14,
    ...theme.shadow.card,
  },
  sectionTitle: {
    color: theme.colors.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  sectionCopy: {
    color: theme.colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
    marginBottom: 10,
  },
  energyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  energyButton: {
    width: '18%',
    aspectRatio: 1,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.canvasAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  energyButtonActive: {
    backgroundColor: theme.colors.warning,
  },
  energyText: {
    color: theme.colors.ink,
    fontSize: 15,
    fontWeight: '800',
  },
  energyTextActive: {
    color: '#FFFFFF',
  },
  trendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  trendItem: {
    width: '13%',
    alignItems: 'center',
  },
  trendTrack: {
    width: '100%',
    height: 78,
    backgroundColor: theme.colors.canvasAlt,
    borderRadius: 999,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  trendFill: {
    width: '100%',
    minHeight: 6,
    borderRadius: 999,
  },
  trendValue: {
    color: theme.colors.ink,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 6,
  },
  trendLabel: {
    color: theme.colors.muted,
    fontSize: 10,
    marginTop: 2,
  },
  input: {
    minHeight: 86,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.line,
    padding: 14,
    color: theme.colors.ink,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    backgroundColor: theme.colors.canvas,
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
  finishButton: {
    borderRadius: theme.radius.md,
    paddingVertical: 16,
    alignItems: 'center',
  },
  finishText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});

export default EveningReviewScreen;
