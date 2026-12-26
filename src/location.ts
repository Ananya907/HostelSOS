import { usableSnapshot, type Snapshot, type LocationSource } from './domain.ts';

export type CaptureResult = { location: Snapshot | null; source: LocationSource; note: string };

// Native APIs are injected so permission, timeout and fallback behavior can be tested without a phone.
export type LocationProvider = {
  requestPermission: () => Promise<boolean>;
  servicesEnabled: () => Promise<boolean>;
  current: () => Promise<Snapshot>;
  recent: () => Promise<Snapshot | null>;
};
export function unavailable(note: string): CaptureResult {
  return { location: null, source: 'unavailable', note };
}
function timeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Location request timed out')), ms);
    promise.then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
  });
}
export async function captureLocation(provider: LocationProvider, cancelled = () => false): Promise<CaptureResult> {
  try {
    if (!await provider.requestPermission()) return unavailable('Location permission denied. Allow location in Android settings, or continue without GPS.');
    if (cancelled()) return unavailable('Location request cancelled.');
    if (!await provider.servicesEnabled()) return unavailable('Device location is off. Turn on Location in your phone settings and retry.');
    if (cancelled()) return unavailable('Location request cancelled.');
    try {
      const fix = await timeout(provider.current(), 15000);
      if (cancelled()) return unavailable('Location request cancelled.');
      if (usableSnapshot(fix, Date.now(), 30000)) return { location: fix, source: 'fresh', note: 'Location captured. Accuracy depends on your phone and surroundings.' };
      if (usableSnapshot(fix, Date.now(), 120000, 500)) return { location: fix, source: 'recent', note: 'Recent last-known location, not a fresh fix. Your position may have changed.' };
    } catch { /* A recent device fix is a useful fallback when GPS is slow. */ }
    if (cancelled()) return unavailable('Location request cancelled.');
    try {
      const recent = await timeout(provider.recent(), 2500);
      if (cancelled()) return unavailable('Location request cancelled.');
      if (usableSnapshot(recent, Date.now(), 120000, 500)) return { location: recent, source: 'recent', note: 'Fresh GPS was unavailable. This is a recent last-known location; your position may have changed.' };
    } catch { /* Still allow the user to prepare a message without coordinates. */ }
    return unavailable('No usable location fix. Try outdoors, enable precise location, or enter a landmark instead.');
  } catch {
    return unavailable('Location access failed. Check phone settings or continue without GPS.');
  }
}
