import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { GlassSurface } from './GlassSurface';
import { hapticLight, hapticSelection } from '../lib/haptics';

interface TourStep {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  position: 'top' | 'center' | 'bottom';
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Your Personal & Shared Spaces',
    description:
      'Switch between your private Personal Space and Shared Spaces for family, friends, or work using the Space pill in the bottom dock.',
    icon: 'layers-outline',
    position: 'bottom',
  },
  {
    title: 'Universal Space Search',
    description:
      'Tap the search icon in the bottom dock anytime to jump straight to any note, reminder, quick memo, or photo.',
    icon: 'search-outline',
    position: 'bottom',
  },
  {
    title: 'Home Overview & Alerts',
    description:
      'See due-today or overdue reminders, recent notes, and latest memos at a glance—even when you are completely offline.',
    icon: 'home-outline',
    position: 'top',
  },
  {
    title: 'Quick Add & Settings',
    description:
      'Tap + in the bottom dock to create anything in one thumb tap, or tap your avatar to manage invite codes, theme, and sync.',
    icon: 'add-circle-outline',
    position: 'center',
  },
];

interface AppTourProps {
  visible: boolean;
  onFinish: () => void;
}

export function AppTour({ visible, onFinish }: AppTourProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [stepIndex, setStepIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (visible) {
      setStepIndex(0);
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.95);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 8, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    scaleAnim.setValue(0.96);
    Animated.spring(scaleAnim, { toValue: 1, friction: 8, useNativeDriver: true }).start();
  }, [stepIndex]);

  if (!visible) return null;

  const step = TOUR_STEPS[stepIndex];
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  const justifyContent =
    step.position === 'top'
      ? 'flex-start'
      : step.position === 'bottom'
      ? 'flex-end'
      : 'center';

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onFinish}>
      <Animated.View style={[styles.overlay, { opacity: fadeAnim, justifyContent }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onFinish} />
        <Animated.View
          style={[
            styles.cardWrap,
            {
              transform: [{ scale: scaleAnim }],
              marginTop: step.position === 'top' ? Math.max(insets.top + 60, 90) : 0,
              marginBottom: step.position === 'bottom' ? Math.max(insets.bottom + 125, 145) : 0,
            },
          ]}
        >
          <GlassSurface borderRadius={24} contentStyle={[styles.card, { backgroundColor: colors.surface }]}>
            <View style={styles.topRow}>
              <View style={[styles.badge, { backgroundColor: colors.primaryLight }]}>
                <Text style={[styles.badgeText, { color: colors.primary }]}>
                  {stepIndex + 1} of {TOUR_STEPS.length}
                </Text>
              </View>
              <Pressable onPress={onFinish} hitSlop={8}>
                <Text style={[styles.skipText, { color: colors.textSecondary }]}>Skip Tour</Text>
              </Pressable>
            </View>

            <View style={[styles.iconCircle, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name={step.icon} size={22} color={colors.primary} />
            </View>

            <Text style={[styles.title, { color: colors.text }]}>{step.title}</Text>
            <Text style={[styles.desc, { color: colors.textSecondary }]}>{step.description}</Text>

            <View style={styles.actions}>
              {stepIndex > 0 && (
                <Pressable
                  onPress={() => {
                    hapticSelection();
                    setStepIndex((i) => i - 1);
                  }}
                  style={[styles.btn, { backgroundColor: colors.surfaceVariant }]}
                >
                  <Text style={[styles.btnText, { color: colors.text }]}>Back</Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => {
                  hapticLight();
                  if (isLast) {
                    onFinish();
                  } else {
                    setStepIndex((i) => i + 1);
                  }
                }}
                style={[styles.btn, { backgroundColor: colors.primary }]}
              >
                <Text style={[styles.btnText, { color: '#fff' }]}>
                  {isLast ? 'Get Started' : 'Next'}
                </Text>
              </Pressable>
            </View>
          </GlassSurface>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 18, 16, 0.56)',
    paddingHorizontal: 20,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  card: {
    padding: 20,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 6,
  },
  desc: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 18,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  btn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 14,
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
