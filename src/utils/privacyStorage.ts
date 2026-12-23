/**
 * Explicit client storage and privacy controls for eSIM Diagnostic Assistant.
 * Never uses localStorage.clear(), sessionStorage.clear(), or broad IndexedDB name-matching deletion.
 */

export const TRAVEL_MODE_STORAGE_KEYS = [
  'esim_travel_mode_trip_v1',
  'esim_travel_mode_readiness_v1',
  'esim_travel_mode_arrival_checklist_v1',
  'esim_travel_mode_setup_reviewed_v1',
  'esim_travel_mode_phase_a_v1',
  'esim_travel_mode_return_steps_v1',
] as const;

export type TravelModeStorageKey = (typeof TRAVEL_MODE_STORAGE_KEYS)[number];

/**
 * Explicitly enumerated legacy diagnostic storage keys used by earlier prototypes.
 * Matching is exact (no substring matching on unrelated user or host-app storage).
 */
export const EXPLICIT_LEGACY_DIAGNOSTIC_KEYS = [
  'esim_diagnostic_session',
  'esim_diagnostic_answers',
  'esim_diagnostic_report',
  'esim_diagnostic_state',
  'esim-diagnostic-session',
  'esim-diagnostic-answers',
  'diagnostic_session',
  'diagnostic_answers',
  'diagnostic_report',
] as const;

export const LEGACY_DIAGNOSTIC_URL_PARAMS = [
  'diagnostic',
  'session',
  'answers',
  'provider',
  'brand',
  'model',
  'problem',
  'report',
] as const;

export interface ClearTravelModeStorageResult {
  success: boolean;
  removedKeys: TravelModeStorageKey[];
  error: string | null;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  removeItem: (key: string) => void;
  setItem?: (key: string, value: string) => void;
}

export function getSavedTravelModeKeyCount(storage?: StorageLike | null): number {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (!target) return 0;

  let count = 0;
  for (const key of TRAVEL_MODE_STORAGE_KEYS) {
    try {
      if (target.getItem(key) !== null) {
        count += 1;
      }
    } catch {
      // Ignore storage read restrictions
    }
  }
  return count;
}

/**
 * Removes ONLY the six explicit esim_travel_mode_* keys from localStorage.
 * Never removes unrelated localStorage entries, sessionStorage entries, or uses .clear().
 */
export function clearTravelModeStorage(
  storage?: StorageLike | null
): ClearTravelModeStorageResult {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  if (!target) {
    return {
      success: false,
      removedKeys: [],
      error: 'Browser localStorage is unavailable in this environment.',
    };
  }

  const removedKeys: TravelModeStorageKey[] = [];
  try {
    for (const key of TRAVEL_MODE_STORAGE_KEYS) {
      const hadKey = target.getItem(key) !== null;
      target.removeItem(key);
      if (hadKey) {
        removedKeys.push(key);
      }
    }
    return {
      success: true,
      removedKeys,
      error: null,
    };
  } catch (err) {
    return {
      success: false,
      removedKeys,
      error:
        err instanceof Error
          ? err.message
          : 'Unable to remove saved Travel Mode items from browser storage.',
    };
  }
}

/**
 * Cleans ONLY explicitly named legacy diagnostic storage keys and diagnostic URL query params.
 * Never touches Travel Mode keys, unrelated localStorage/sessionStorage keys, or IndexedDB databases.
 */
export function clearExplicitLegacyDiagnosticState(options?: {
  localStore?: StorageLike | null;
  sessionStore?: StorageLike | null;
}): void {
  const stores: StorageLike[] = [];
  if (options?.localStore) {
    stores.push(options.localStore);
  } else if (typeof window !== 'undefined') {
    try {
      if (window.localStorage) stores.push(window.localStorage);
    } catch {
      // Ignore storage restrictions
    }
  }

  if (options?.sessionStore) {
    stores.push(options.sessionStore);
  } else if (typeof window !== 'undefined') {
    try {
      if (window.sessionStorage) stores.push(window.sessionStorage);
    } catch {
      // Ignore storage restrictions
    }
  }

  for (const store of stores) {
    for (const legacyKey of EXPLICIT_LEGACY_DIAGNOSTIC_KEYS) {
      try {
        store.removeItem(legacyKey);
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  if (typeof window !== 'undefined') {
    try {
      const url = new URL(window.location.href);
      let urlModified = false;
      for (const param of LEGACY_DIAGNOSTIC_URL_PARAMS) {
        if (url.searchParams.has(param)) {
          url.searchParams.delete(param);
          urlModified = true;
        }
      }
      if (urlModified) {
        window.history.replaceState(
          null,
          '',
          url.pathname + url.search + url.hash
        );
      }
    } catch {
      // Ignore URL/history restrictions
    }
  }
}
