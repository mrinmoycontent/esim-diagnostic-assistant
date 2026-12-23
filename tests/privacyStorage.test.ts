import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  clearExplicitLegacyDiagnosticState,
  clearTravelModeStorage,
  EXPLICIT_LEGACY_DIAGNOSTIC_KEYS,
  getSavedTravelModeKeyCount,
  StorageLike,
  TRAVEL_MODE_STORAGE_KEYS,
} from '../src/utils/privacyStorage';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & {
  dump: () => Record<string, string>;
  clearCalls: number;
} {
  const map = new Map<string, string>(Object.entries(initial));
  const store = {
    clearCalls: 0,
    getItem: (key: string) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => {
      store.clearCalls += 1;
      map.clear();
    },
    dump: () => Object.fromEntries(map.entries()),
  };
  return store;
}

test('clearTravelModeStorage deletes ONLY the exact six Travel Mode keys and preserves unrelated storage', () => {
  const initialLocal: Record<string, string> = {
    esim_travel_mode_trip_v1: '{"homeCountryCode":"AU"}',
    esim_travel_mode_readiness_v1: '{}',
    esim_travel_mode_arrival_checklist_v1: '{"a":true}',
    esim_travel_mode_setup_reviewed_v1: '{"s":true}',
    esim_travel_mode_phase_a_v1: '{"p":true}',
    esim_travel_mode_return_steps_v1: '{"r":true}',
    unrelated_user_pref: 'dark_off',
    custom_esim_notes: 'preserve-me',
  };
  const localStore = createMemoryStorage(initialLocal);
  const sessionStore = createMemoryStorage({ session_token: 'keep-intact' });

  assert.equal(getSavedTravelModeKeyCount(localStore), 6);

  const result = clearTravelModeStorage(localStore);
  assert.equal(result.success, true);
  assert.equal(result.error, null);
  assert.equal(result.removedKeys.length, 6);
  assert.equal(localStore.clearCalls, 0, 'Must never call localStorage.clear()');
  assert.equal(getSavedTravelModeKeyCount(localStore), 0);

  // Unrelated localStorage and sessionStorage entries are preserved
  assert.deepEqual(localStore.dump(), {
    unrelated_user_pref: 'dark_off',
    custom_esim_notes: 'preserve-me',
  });
  assert.deepEqual(sessionStore.dump(), {
    session_token: 'keep-intact',
  });
});

test('clearTravelModeStorage returns honest failure when browser storage throws or is unavailable', () => {
  const unavailable = clearTravelModeStorage(null);
  assert.equal(unavailable.success, false);
  assert.ok(unavailable.error);

  const failingStore: StorageLike = {
    getItem: () => {
      throw new Error('SecurityError: storage blocked');
    },
    removeItem: () => {
      throw new Error('SecurityError: storage blocked');
    },
  };
  const failed = clearTravelModeStorage(failingStore);
  assert.equal(failed.success, false);
  assert.match(failed.error ?? '', /storage blocked/i);
});

test('clearExplicitLegacyDiagnosticState deletes ONLY exact legacy keys and spares unrelated keys and Travel Mode keys', () => {
  const localStore = createMemoryStorage({
    esim_diagnostic_session: 'old',
    diagnostic_answers: 'old2',
    esim_travel_mode_trip_v1: '{"homeCountryCode":"IN"}',
    unrelated_diagnostic_tool_pref: 'do-not-delete',
    esim_device_owner_nickname: 'do-not-delete',
  });
  const sessionStore = createMemoryStorage({
    diagnostic_report: 'old-session',
    unrelated_session_key: 'keep-me',
  });

  clearExplicitLegacyDiagnosticState({ localStore, sessionStore });

  assert.equal(localStore.clearCalls, 0);
  assert.equal(sessionStore.clearCalls, 0);

  for (const key of EXPLICIT_LEGACY_DIAGNOSTIC_KEYS) {
    assert.equal(localStore.getItem(key), null);
    assert.equal(sessionStore.getItem(key), null);
  }

  assert.equal(
    localStore.getItem('esim_travel_mode_trip_v1'),
    '{"homeCountryCode":"IN"}'
  );
  assert.equal(localStore.getItem('unrelated_diagnostic_tool_pref'), 'do-not-delete');
  assert.equal(localStore.getItem('esim_device_owner_nickname'), 'do-not-delete');
  assert.equal(sessionStore.getItem('unrelated_session_key'), 'keep-me');
});

test('Privacy & cleanup implementation avoids IndexedDB name-matching deletion and localStorage.clear', () => {
  const appSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/App.tsx'),
    'utf8'
  );
  const privacySource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/utils/privacyStorage.ts'),
    'utf8'
  );
  const travelDashSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/travel/TravelModeDashboard.tsx'),
    'utf8'
  );
  const legalSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/LegalInfoScreen.tsx'),
    'utf8'
  );
  const footerSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/Footer.tsx'),
    'utf8'
  );

  // Zero storage.clear() invocations and zero IndexedDB deletion loops
  const stripComments = (src: string) =>
    src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal(/\.clear\(\)/.test(stripComments(appSource)), false);
  assert.equal(/\.clear\(\)/.test(stripComments(privacySource)), false);
  assert.equal(/\.clear\(\)/.test(stripComments(travelDashSource)), false);
  assert.equal(/deleteDatabase/i.test(stripComments(appSource)), false);
  assert.equal(/deleteDatabase/i.test(stripComments(privacySource)), false);

  // Travel Mode persistence guards against recreating cleared data
  assert.match(travelDashSource, /canPersistRef/);
  assert.match(travelDashSource, /clearTravelModeStorage/);

  // Footer links all 5 legal/info pages & Help Centre, and LegalInfoScreen has zero placeholders
  assert.match(footerSource, /About/);
  assert.match(footerSource, /Privacy Policy/);
  assert.match(footerSource, /Disclaimer/);
  assert.match(footerSource, /Terms of Use/);
  assert.match(footerSource, /Contact/);
  for (const key of TRAVEL_MODE_STORAGE_KEYS) {
    assert.ok(privacySource.includes(key));
  }
  assert.match(legalSource, /one\.one\.one\.one\/cdn-cgi\/trace/);
  assert.match(legalSource, /never automatically sends a message/i);
  assert.match(legalSource, /Telecommunications Troubleshooting Disclaimer/);
  assert.equal(
    /\[Placeholder|Pending Review|Details Pending/i.test(legalSource),
    false,
    'Customer-facing pages must contain zero internal placeholders or pending-review notices'
  );
});
