import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { defaults, decodeContacts, contactPayload, toPublicPreferences, validateMessage, type Preferences } from './domain';

const PUBLIC = 'safenest.public.v2';
const CONTACTS = 'safenest.contacts.v2';
const MESSAGE = 'safenest.message.v2';
export const isBrowser = Platform.OS === 'web';

export async function loadPreferences(): Promise<Preferences> {
  const publicRaw = await AsyncStorage.getItem(PUBLIC);
  const publicData = publicRaw ? JSON.parse(publicRaw) : {};
  const prefs: Preferences = {
    ...defaults, dark: publicData.dark === true, demo: true,
    onboarded: publicData.onboarded === true,
    activity: Array.isArray(publicData.activity) ? publicData.activity.slice(0, 50) : [],
  };
  // Web preview deliberately never stores contact details or custom messages.
  if (isBrowser) return prefs;
  if (!await SecureStore.isAvailableAsync()) throw new Error('Secure storage unavailable');
  const [contacts, message] = await Promise.all([
    SecureStore.getItemAsync(CONTACTS), SecureStore.getItemAsync(MESSAGE),
  ]);
  return { ...prefs, ...decodeContacts(contacts), message: message && !validateMessage(message) ? message : defaults.message };
}
export async function savePreferences(prefs: Preferences) {
  if (!isBrowser) {
    // The contact payload is capped at six short entries to remain small.
    // Native SecureStore failures propagate to the visible warning.
    await SecureStore.setItemAsync(CONTACTS, contactPayload(prefs));
    await SecureStore.setItemAsync(MESSAGE, prefs.message);
  }
  await AsyncStorage.setItem(PUBLIC, JSON.stringify(toPublicPreferences(prefs)));
}
