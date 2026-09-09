import * as SecureStore from 'expo-secure-store';

// Bridge pairing secrets live in the iOS keychain (via expo-secure-store)
// rather than AsyncStorage. The Zustand store keeps them in-memory for
// synchronous access at dispatch time; on app launch we re-hydrate from
// SecureStore via `hydrateBridgeSecrets()`.
//
// SecureStore keys must be alphanumeric + `.` + `_` + `-` only. Esque
// session ids look like `s-<base36>-<random>`, which is already safe.
const PREFIX = 'esque.bridgeSecret.';

function keyFor(sessionId: string): string {
  return `${PREFIX}${sessionId}`;
}

export async function readBridgeSecret(sessionId: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(keyFor(sessionId));
  } catch {
    return null;
  }
}

// Returns true on success, false if the keychain write failed. Callers can
// surface a "pairing won't survive restart" warning instead of letting the
// failure pass silently (the secret is stripped from AsyncStorage, so a
// failed keychain write means the pairing is lost on next launch).
export async function writeBridgeSecret(
  sessionId: string,
  secret: string | null,
): Promise<boolean> {
  try {
    if (secret && secret.length > 0) {
      await SecureStore.setItemAsync(keyFor(sessionId), secret);
    } else {
      await SecureStore.deleteItemAsync(keyFor(sessionId));
    }
    return true;
  } catch (err) {
    // SecureStore can fail on simulators without a device passcode, or under
    // some MDM profiles. The in-memory copy stays authoritative for THIS
    // run, but it won't survive a relaunch.
    if (__DEV__) console.warn('[bridgeSecrets] keychain write failed', err);
    return false;
  }
}

export async function deleteBridgeSecret(sessionId: string): Promise<void> {
  await writeBridgeSecret(sessionId, null);
}
