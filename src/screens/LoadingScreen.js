import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

const LoadingScreen = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(16)).current;
  const pulseAnim = useRef(new Animated.Value(0.96)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateAnim, {
        toValue: 0,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 900,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0.96,
            duration: 900,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ])
      ),
    ]).start();
  }, [fadeAnim, pulseAnim, translateAnim]);

  return (
    <View style={styles.container}>
      <View style={styles.glowPrimary} />
      <View style={styles.glowSecondary} />
      <Animated.View
        style={[
          styles.panel,
          {
            opacity: fadeAnim,
            transform: [{ translateY: translateAnim }, { scale: pulseAnim }],
          },
        ]}
      >
        <Text style={styles.mark}>REBOOT 2026</Text>
        <View style={styles.rule} />
        <Text style={styles.kicker}>每天 5 分钟，重启你的人生</Text>

        <View style={styles.copyWrap}>
          <Text style={styles.textTop}>吾日三省</Text>
          <Text style={styles.textBottom}>吾身</Text>
        </View>

        <Text style={styles.caption}>晨起立意，日间校正，夜晚结算</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#31378A',
    padding: 24,
  },
  glowPrimary: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 999,
    backgroundColor: 'rgba(224, 231, 255, 0.18)',
    top: '20%',
    left: '8%',
  },
  glowSecondary: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    bottom: '16%',
    right: '10%',
  },
  panel: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
    paddingVertical: 34,
    paddingHorizontal: 24,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  rule: {
    width: 44,
    height: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
    marginTop: 12,
  },
  kicker: {
    color: '#EEF2FF',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 14,
    letterSpacing: 0.6,
  },
  mark: {
    color: '#E0E7FF',
    fontSize: 11,
    letterSpacing: 3,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  copyWrap: {
    alignItems: 'center',
    marginTop: 30,
  },
  textTop: {
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: 4,
    lineHeight: 48,
    textShadowColor: 'rgba(8, 12, 34, 0.28)',
    textShadowOffset: { width: 0, height: 6 },
    textShadowRadius: 16,
  },
  textBottom: {
    color: '#F8FAFF',
    fontSize: 50,
    fontWeight: '900',
    letterSpacing: 10,
    lineHeight: 58,
    marginTop: 2,
    marginLeft: 8,
    textShadowColor: 'rgba(8, 12, 34, 0.34)',
    textShadowOffset: { width: 0, height: 8 },
    textShadowRadius: 18,
  },
  caption: {
    color: '#DDE2FF',
    fontSize: 12,
    letterSpacing: 1.4,
    marginTop: 26,
    textTransform: 'uppercase',
  },
});

export default LoadingScreen;
