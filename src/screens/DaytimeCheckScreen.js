import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import useAppStore, { INITIAL_DAILY_DATA } from '../stores/useAppStore';
import { AVOIDANCE_TYPES, PROUD_OPTIONS } from '../utils/dailyProgress';
import { theme } from '../theme';

const CHECK_CONFIG = {
  1: {
    label: '这次最像哪种逃避？',
    noteLabel: '一句提醒',
    notePlaceholder: '我现在最该先推进的是…',
  },
  2: {
    label: '如果现在被拍成纪录片，你会？',
    noteLabel: '一句调整',
    notePlaceholder: '怎样做会更值得自豪？',
  },
  3: {
    noteLabel: '一句聚焦',
    notePlaceholder: '今天我做了推动核心目标的事吗？现在最该拉回去推进的事是…',
  },
};

const DaytimeCheckScreen = ({ navigation }) => {
  const dailyData = useAppStore((state) => state.dailyData);
  const setDaytimeCheck = useAppStore((state) => state.setDaytimeCheck);

  const today = format(new Date(), 'yyyy-MM-dd');
  const currentDayData = dailyData[today] || INITIAL_DAILY_DATA;

  const checks = useMemo(
    () => [
      { id: 1, time: '11:00', question: '我在逃避什么困难的事？', icon: '🚨' },
      { id: 2, time: '14:00', question: '纪录片拍我现在的行为，会自豪吗？', icon: '🎥' },
      { id: 3, time: '17:00', question: '我在做推动核心目标的事吗？', icon: '🎯' },
    ],
    []
  );

  const [activeCheck, setActiveCheck] = useState(null);
  const [avoidanceType, setAvoidanceType] = useState(AVOIDANCE_TYPES[0].key);
  const [proudLevel, setProudLevel] = useState(PROUD_OPTIONS[1].key);
  const [note, setNote] = useState('');

  const openCheck = (check) => {
    const existing = currentDayData.daytime?.reflections?.[`check${check.id}`];
    setActiveCheck(check);
    setAvoidanceType(existing?.avoidanceType || AVOIDANCE_TYPES[0].key);
    setProudLevel(existing?.proudLevel || PROUD_OPTIONS[1].key);
    setNote(existing?.note || '');
  };

  const handleSubmit = () => {
    if (!activeCheck) {
      return;
    }

    const payload =
      activeCheck.id === 1
        ? { avoidanceType, note }
        : activeCheck.id === 2
          ? { proudLevel, note }
          : { note };

    setDaytimeCheck(activeCheck.id, payload);
    setActiveCheck(null);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>返回</Text>
        </TouchableOpacity>
        <Text style={styles.title}>白天中断</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>30 秒把自动驾驶拉停</Text>
          <Text style={styles.heroCopy}>每次中断都记录你在逃什么、现在的行为值不值得骄傲。</Text>
        </View>

        {checks.map((check) => {
          const isCompleted = currentDayData.daytime[`check${check.id}`] === true;
          const reflection = currentDayData.daytime?.reflections?.[`check${check.id}`];
          const summary =
            check.id === 1
              ? AVOIDANCE_TYPES.find((item) => item.key === reflection?.avoidanceType)?.label || '已记录'
              : check.id === 2
                ? PROUD_OPTIONS.find((item) => item.key === reflection?.proudLevel)?.label || '已记录'
                : reflection?.note || '已记录';

          return (
            <TouchableOpacity
              key={check.id}
              style={[styles.checkCard, isCompleted ? styles.completedCard : null]}
              onPress={() => openCheck(check)}
            >
              <View style={styles.checkHeader}>
                <View style={styles.timeBadge}>
                  <Text style={styles.timeText}>{check.time}</Text>
                </View>
                <Text style={styles.icon}>{check.icon}</Text>
              </View>
              <Text style={styles.question}>{check.question}</Text>
              <Text style={styles.cardMeta}>
                {isCompleted
                  ? summary
                  : '点开后 30 秒完成一次觉察记录'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Modal visible={Boolean(activeCheck)} transparent animationType="slide">
        <View style={styles.modalMask}>
          <KeyboardAvoidingView
            style={styles.modalKeyboardWrap}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 16 : 0}
          >
            <View style={styles.modalCard}>
              <ScrollView
                contentContainerStyle={styles.modalScrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={styles.modalTitle}>{activeCheck?.question}</Text>
                {activeCheck?.id === 1 ? (
                  <>
                    <Text style={styles.modalLabel}>{CHECK_CONFIG[1].label}</Text>
                    <View style={styles.optionGrid}>
                      {AVOIDANCE_TYPES.map((item) => (
                        <TouchableOpacity
                          key={item.key}
                          style={[
                            styles.optionChip,
                            avoidanceType === item.key ? styles.optionChipActive : null,
                          ]}
                          onPress={() => setAvoidanceType(item.key)}
                        >
                          <Text style={styles.optionEmoji}>{item.emoji}</Text>
                          <Text
                            style={[
                              styles.optionText,
                              avoidanceType === item.key ? styles.optionTextActive : null,
                            ]}
                          >
                            {item.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                ) : null}

                {activeCheck?.id === 2 ? (
                  <>
                    <Text style={styles.modalLabel}>{CHECK_CONFIG[2].label}</Text>
                    <View style={styles.segmentRow}>
                      {PROUD_OPTIONS.map((item) => (
                        <TouchableOpacity
                          key={item.key}
                          style={[
                            styles.segment,
                            proudLevel === item.key ? styles.segmentActive : null,
                          ]}
                          onPress={() => setProudLevel(item.key)}
                        >
                          <Text
                            style={[
                              styles.segmentText,
                              proudLevel === item.key ? styles.segmentTextActive : null,
                            ]}
                          >
                            {item.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                ) : null}

                <Text style={styles.modalLabel}>{CHECK_CONFIG[activeCheck?.id || 1].noteLabel}</Text>
                <TextInput
                  style={styles.noteInput}
                  placeholder={CHECK_CONFIG[activeCheck?.id || 1].notePlaceholder}
                  placeholderTextColor={theme.colors.muted}
                  value={note}
                  onChangeText={setNote}
                  multiline
                  blurOnSubmit
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.ghostButton} onPress={() => setActiveCheck(null)}>
                    <Text style={styles.ghostText}>取消</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.primaryButton} onPress={handleSubmit}>
                    <Text style={styles.primaryText}>完成检查</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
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
  title: {
    color: theme.colors.ink,
    fontSize: 22,
    fontWeight: '800',
  },
  content: {
    padding: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  hero: {
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.lg,
    padding: 20,
    marginBottom: 18,
  },
  heroTitle: {
    color: theme.colors.primaryDeep,
    fontSize: 24,
    fontWeight: '800',
  },
  heroCopy: {
    color: theme.colors.primaryDeep,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  checkCard: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radius.md,
    padding: 18,
    borderWidth: 1,
    borderColor: theme.colors.line,
    marginBottom: 14,
    ...theme.shadow.card,
  },
  completedCard: {
    backgroundColor: theme.colors.successSoft,
    borderColor: theme.colors.success,
  },
  checkHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  timeBadge: {
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  timeText: {
    color: theme.colors.primaryDeep,
    fontWeight: '700',
    fontSize: 13,
  },
  icon: {
    fontSize: 24,
  },
  question: {
    color: theme.colors.ink,
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 27,
  },
  cardMeta: {
    color: theme.colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },
  modalMask: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.38)',
  },
  modalKeyboardWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: theme.colors.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    maxHeight: '82%',
  },
  modalScrollContent: {
    paddingBottom: 44,
  },
  modalTitle: {
    color: theme.colors.ink,
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 30,
  },
  modalLabel: {
    color: theme.colors.muted,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 10,
  },
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionChip: {
    width: '48%',
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.line,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.canvas,
  },
  optionChipActive: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.primary,
  },
  optionEmoji: {
    fontSize: 18,
    marginRight: 8,
  },
  optionText: {
    color: theme.colors.ink,
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  optionTextActive: {
    color: theme.colors.primaryDeep,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 10,
  },
  segment: {
    flex: 1,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.line,
    paddingVertical: 12,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: theme.colors.warningSoft,
    borderColor: theme.colors.warning,
  },
  segmentText: {
    color: theme.colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#9A6708',
  },
  noteInput: {
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.line,
    minHeight: 88,
    padding: 14,
    color: theme.colors.ink,
    fontSize: 15,
    marginTop: 16,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  ghostButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.line,
    paddingVertical: 14,
  },
  ghostText: {
    color: theme.colors.ink,
    fontWeight: '700',
  },
  primaryButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});

export default DaytimeCheckScreen;
