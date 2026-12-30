import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const NOTE_PIN_KEY = 'ts_note_lock_pin_v1';

export async function getNotePin(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(NOTE_PIN_KEY);
  }
  try {
    return await SecureStore.getItemAsync(NOTE_PIN_KEY);
  } catch {
    return AsyncStorage.getItem(NOTE_PIN_KEY);
  }
}

export async function setNotePin(pin: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(NOTE_PIN_KEY, pin);
    return;
  }
  try {
    await SecureStore.setItemAsync(NOTE_PIN_KEY, pin);
  } catch {
    await AsyncStorage.setItem(NOTE_PIN_KEY, pin);
  }
}

export async function verifyNotePin(input: string): Promise<boolean> {
  const saved = await getNotePin();
  return saved !== null && saved === input.trim();
}
