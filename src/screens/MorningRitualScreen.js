import React, { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import useAppStore from '../stores/useAppStore';
import { INITIAL_DAILY_DATA } from '../stores/useAppStore';
import { theme } from '../theme';
import DismissKeyboardView from '../components/DismissKeyboardView';

const steps = [
  {
    title: '反向愿景',
    question: '继续现在的状态，5 年后的我会怎样？',
    placeholder: '如果我继续懒惰、继续拖延、继续现在的坏习惯，5 年后我的人生会惨成什么样？',
    key: 'reverseVision',
    color: theme.colors.danger,
  },
  {
    title: '极简愿景',
    question: '2026 年理想的一天是什么样？',
    placeholder: '如果 2026 年一切顺利，我理想的一天是几点起床？在哪里？在做什么？赚多少钱？不要写宏大目标，只写一个真实而向往的日常。',
    key: 'miniVision',
    color: theme.colors.primary,
  },
  {
    title: '身份确认',
    question: '为了配得上上面的生活，我今天必须是一个什么样的人？',
    placeholder: '例如：专注的人、不刷手机的人、敢于行动的人、守时的人、敢推进难题的人、说到做到的人。',
    key: 'identity',
    color: theme.colors.success,
  },
];

const MorningRitualScreen = ({ navigation }) => {
  const today = format(new Date(), 'yyyy-MM-dd');
  const savedMorning = useAppStore((state) => state.dailyData[today]?.morning || INITIAL_DAILY_DATA.morning);
  const [step, setStep] = useState(1);
  const [vision, setVision] = useState({
    reverseVision: savedMorning.reverseVision || '',
    miniVision: savedMorning.miniVision || '',
    identity: savedMorning.identity || '',
  });
  const setMorningRitual = useAppStore((state) => state.setMorningRitual);

  const currentStep = steps[step - 1];

  const handleNext = () => {
    Keyboard.dismiss();

    if (step < steps.length) {
      setStep((value) => value + 1);
      return;
    }

    setMorningRitual(vision);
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
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => (step > 1 ? setStep((value) => value - 1) : navigation.goBack())}
            >
              <Text style={styles.backText}>返回</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>早晨仪式</Text>
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <View style={styles.progressRow}>
              {steps.map((item, index) => (
                <View
                  key={item.key}
                  style={[
                    styles.progressPill,
                    { backgroundColor: index < step ? currentStep.color : theme.colors.line },
                  ]}
                />
              ))}
            </View>

            <View style={[styles.promptCard, { borderColor: currentStep.color }]}>
              <Text style={[styles.stepEyebrow, { color: currentStep.color }]}>第 {step} 步 / 3</Text>
              <Text style={styles.title}>{currentStep.title}</Text>
              <Text style={styles.question}>{currentStep.question}</Text>
              <TextInput
                style={styles.input}
                placeholder={currentStep.placeholder}
                placeholderTextColor={theme.colors.muted}
                multiline
                blurOnSubmit
                value={String(vision[currentStep.key] || '')}
                onChangeText={(text) => setVision((current) => ({ ...current, [currentStep.key]: text }))}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={[styles.nextButton, { backgroundColor: currentStep.color }]} onPress={handleNext}>
              <Text style={styles.nextText}>{step === 3 ? '完成早晨仪式' : '继续下一步'}</Text>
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
    paddingBottom: 140,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  progressPill: {
    flex: 1,
    height: 8,
    borderRadius: 999,
  },
  promptCard: {
    backgroundColor: theme.colors.paper,
    borderRadius: theme.radius.lg,
    borderWidth: 2,
    padding: 22,
    ...theme.shadow.card,
  },
  stepEyebrow: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
  },
  title: {
    color: theme.colors.ink,
    fontSize: 30,
    fontWeight: '800',
  },
  question: {
    color: theme.colors.ink,
    fontSize: 20,
    lineHeight: 30,
    marginTop: 10,
  },
  input: {
    minHeight: 220,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.line,
    backgroundColor: theme.colors.canvas,
    marginTop: 24,
    padding: 18,
    color: theme.colors.ink,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  nextButton: {
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: theme.radius.md,
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 20,
    backgroundColor: theme.colors.canvas,
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
});

export default MorningRitualScreen;
