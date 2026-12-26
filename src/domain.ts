export type Contact = { id: string; name: string; phone: string };
export type Activity = { id: string; date: string; label: string; detail: string; demo: boolean };
export type Preferences = {
  contacts: Contact[]; primaryId: string | null; demo: boolean; dark: boolean;
  activity: Activity[]; message: string; onboarded: boolean;
};
export type Snapshot = { latitude: number; longitude: number; accuracy: number | null; timestamp: number };
export type LocationSource = 'fresh' | 'recent' | 'unavailable';
export const MAX_LANDMARK = 100;
export const MAX_CONTACTS = 6;
export const MAX_MESSAGE = 180;
export const DEFAULT_MESSAGE = 'I may need help. Please contact me as soon as possible.';
export const defaults: Preferences = {
  contacts: [], primaryId: null, demo: true, dark: false, activity: [],
  message: DEFAULT_MESSAGE, onboarded: false,
};

export function normalizePhone(value: string): string | null {
  const cleaned = value.trim().replace(/[\s()-]/g, '');
  return /^\+[1-9]\d{6,14}$/.test(cleaned) ? cleaned : null;
}
export function validateContact(name: string, phone: string): string | null {
  if (!name.trim()) return 'Enter a contact name.';
  if (name.trim().length > 40) return 'Use a name of 40 characters or fewer.';
  if (!normalizePhone(phone)) return 'Include your country code, for example +91 98765 43210.';
  return null;
}
export function validateMessage(value: string): string | null {
  if (!value.trim()) return 'Enter a message for your trusted contact.';
  if (value.trim().length > MAX_MESSAGE) return 'Keep your message within ' + MAX_MESSAGE + ' characters.';
  return null;
}
function validCoordinates(latitude: number, longitude: number) {
  return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}
export function mapsLink(latitude: number, longitude: number): string {
  if (!validCoordinates(latitude, longitude)) throw new Error('Invalid location');
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(latitude.toFixed(6) + ',' + longitude.toFixed(6));
}
// One public map viewer, loaded only after the user explicitly chooses it.
// OpenStreetMap's normal map projection does not cover the poles.
export function mapEmbedUrl(latitude: number, longitude: number): string | null {
  if (!validCoordinates(latitude, longitude) || Math.abs(latitude) > 85 || Math.abs(longitude) > 179.99) return null;
  const d = .008;
  const box = [longitude-d, latitude-d, longitude+d, latitude+d].map(n => n.toFixed(6)).join(',');
  return 'https://www.openstreetmap.org/export/embed.html?bbox=' + encodeURIComponent(box) +
    '&layer=mapnik&marker=' + encodeURIComponent(latitude.toFixed(6) + ',' + longitude.toFixed(6));
}
export function emergencyMessage(link?: string, custom = DEFAULT_MESSAGE): string {
  const text = validateMessage(custom) ? DEFAULT_MESSAGE : custom.trim();
  return text + '\n\n' + (link ? 'My location when I prepared this message: ' + link : 'My location is currently unavailable.');
}
// Only accept a recent cached fix if its timestamp and accuracy are trustworthy.
export function usableSnapshot(snapshot: Snapshot | null, now: number, maxAge: number, maxAccuracy?: number): snapshot is Snapshot {
  if (!snapshot || !validCoordinates(snapshot.latitude, snapshot.longitude)) return false;
  if (!Number.isFinite(snapshot.timestamp) || snapshot.timestamp <= 0 || snapshot.timestamp > now + 5000 || now - snapshot.timestamp > maxAge) return false;
  if (snapshot.accuracy !== null && (!Number.isFinite(snapshot.accuracy) || snapshot.accuracy < 0)) return false;
  return maxAccuracy === undefined || (snapshot.accuracy !== null && snapshot.accuracy <= maxAccuracy);
}
export function composeAlert({ snapshot, source, custom, test, landmark }: {
  snapshot: Snapshot | null; source: LocationSource; custom: string; test: boolean; landmark: string;
}): string {
  const text = test ? 'TEST ONLY — I am safe. This is a SafeNest test; no emergency assistance is needed.'
    : validateMessage(custom) ? DEFAULT_MESSAGE : custom.trim();
  const valid = source !== 'unavailable' && snapshot && usableSnapshot(snapshot, Date.now(), Infinity);
  const location = valid
    ? (source === 'recent' ? 'Last known location (may have changed): ' : 'Location snapshot (may have changed): ') +
      mapsLink(snapshot.latitude, snapshot.longitude) + '\nCaptured: ' + new Date(snapshot.timestamp).toISOString() +
      (snapshot.accuracy !== null ? '\nEstimated accuracy: ±' + Math.round(snapshot.accuracy) + ' m' : '\nAccuracy unavailable.')
    : 'My location is unavailable.';
  const note = landmark.trim().slice(0, MAX_LANDMARK);
  return text + '\n\n' + location + (note ? '\nLandmark / room: ' + note : '');
}
export function whatsappLink(phone: string, message: string): string {
  const normalized = normalizePhone(phone);
  if (!normalized) throw new Error('Invalid phone number');
  return 'https://wa.me/' + normalized.slice(1) + '?text=' + encodeURIComponent(message);
}
export function restorePracticeMode(savedDemo:unknown,primaryId:string|null,browser:boolean):boolean {
  // Live mode is remembered only after explicit opt-in, when a contact exists.
  return browser || !primaryId || savedDemo !== false;
}
export function removeContact(state: Preferences, id: string): Preferences {
  const contacts = state.contacts.filter(contact => contact.id !== id);
  return { ...state, contacts, demo: contacts.length===0?true:state.demo, primaryId: state.primaryId === id ? contacts[0]?.id ?? null : state.primaryId };
}
export function recordActivity(state: Preferences, entry: Activity): Preferences {
  return { ...state, activity: [entry, ...state.activity].slice(0, 50) };
}
export function toPublicPreferences(prefs: Preferences) {
  // Do not persist names, numbers, custom message text or location to AsyncStorage.
  const { dark, demo, onboarded, activity } = prefs;
  return { dark, demo, onboarded, activity: activity.map(({ id, date, label, detail, demo }) => ({ id, date, label, detail, demo })) };
}
export function contactPayload(prefs: Preferences) {
  return JSON.stringify({ contacts: prefs.contacts, primaryId: prefs.primaryId });
}
export function decodeContacts(raw: string | null): Pick<Preferences, 'contacts' | 'primaryId'> {
  if (!raw) return { contacts: [], primaryId: null };
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed.contacts) || parsed.contacts.length > MAX_CONTACTS) throw new Error('Invalid contact data');
  const contacts: Contact[] = parsed.contacts.map((c: Contact) => {
    if (typeof c.id !== 'string' || typeof c.name !== 'string' || typeof c.phone !== 'string' || validateContact(c.name,c.phone)) throw new Error('Invalid contact data');
    return { id: c.id, name: c.name, phone: normalizePhone(c.phone)! };
  });
  return { contacts, primaryId: contacts.some(c => c.id === parsed.primaryId) ? parsed.primaryId : contacts[0]?.id ?? null };
}
