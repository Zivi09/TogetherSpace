import { Platform } from 'react-native';

function getHaptics(): any | null {
  if (Platform.OS === 'web') return null;
  try {
    return require('expo-haptics');
  } catch {
    return null;
  }
}

export function hapticSelection(): void {
  try {
    const Haptics = getHaptics();
    Haptics?.selectionAsync?.();
  } catch {
    // Ignore unsupported platform
  }
}

export function hapticLight(): void {
  try {
    const Haptics = getHaptics();
    Haptics?.impactAsync?.(Haptics.ImpactFeedbackStyle?.Light ?? 'light');
  } catch {
    // Ignore
  }
}

export function hapticMedium(): void {
  try {
    const Haptics = getHaptics();
    Haptics?.impactAsync?.(Haptics.ImpactFeedbackStyle?.Medium ?? 'medium');
  } catch {
    // Ignore
  }
}

export function hapticSuccess(): void {
  try {
    const Haptics = getHaptics();
    Haptics?.notificationAsync?.(Haptics.NotificationFeedbackType?.Success ?? 'success');
  } catch {
    // Ignore
  }
}
