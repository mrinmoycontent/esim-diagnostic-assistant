import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ESIM_PROVIDERS,
  PROVIDER_COUNTRIES,
  getProviderById,
  getProvidersByCountryCode,
} from '../src/data/providerData';
import { PROVIDER_SUPPORT_DIRECTORY } from '../src/data/providerSupportDirectory';
import { evaluateDiagnosis } from '../src/data/diagnosticRules';

const REQUIRED_COUNTRY_CODES = [
  'IN',
  'AU',
  'US',
  'GB',
  'CA',
  'SG',
  'NZ',
  'AE',
  'DE',
  'FR',
  'JP',
  'KR',
] as const;

const PRESERVED_PROVIDER_IDS = [
  'telstra',
  'optus',
  'vodafone_au',
  'boost_mobile',
  'aldi_mobile',
  'belong',
  'amaysim',
  'felix',
  'tpg',
  'iinet',
  'airalo',
  'holafly',
  'saily',
  'nomad',
  'ubigi',
  'other',
  'unknown',
];

test('All 12 required countries exist with separated domestic and travel eSIM providers', () => {
  const codes = PROVIDER_COUNTRIES.map((c) => c.code);
  for (const required of REQUIRED_COUNTRY_CODES) {
    assert.ok(codes.includes(required), `Missing required country: ${required}`);
    const grouped = getProvidersByCountryCode(required);
    assert.ok(
      grouped.domestic.length >= 2,
      `Expected >=2 domestic providers for ${required}, found ${grouped.domestic.length}`
    );
    assert.equal(
      grouped.travel.length,
      5,
      `Expected 5 travel eSIM providers separate from ${required} domestic`
    );
    assert.ok(
      grouped.domestic.every(
        (p) =>
          (p.providerType === 'domestic_mno' || p.providerType === 'domestic_mvno') &&
          p.countryCode === required
      )
    );
    assert.ok(grouped.travel.every((p) => p.providerType === 'travel_esim'));
  }
});

test('All existing provider IDs remain preserved and resolvable', () => {
  for (const id of PRESERVED_PROVIDER_IDS) {
    const resolved = getProviderById(id);
    assert.equal(resolved.id, id, `Provider ID ${id} did not resolve to itself`);
  }
});

test('All support directory records include providerName, countryOrRegion, sourceUrl, and lastVerifiedDate', () => {
  for (const [id, record] of Object.entries(PROVIDER_SUPPORT_DIRECTORY)) {
    assert.equal(record.providerId, id);
    assert.ok(record.providerName.length > 0);
    assert.ok(record.countryOrRegion.length > 0);
    assert.ok(record.sourceUrl.startsWith('https://'), `Invalid sourceUrl for ${id}`);
    assert.match(record.lastVerifiedDate, /^\d{4}-\d{2}-\d{2}$/);
    const provider = ESIM_PROVIDERS.find((p) => p.id === id);
    assert.ok(provider, `Directory entry ${id} missing from ESIM_PROVIDERS`);
  }
});

test('India domestic provider (Jio) uses verified APN jionet and zero Australian instructions', () => {
  const evalResult = evaluateDiagnosis({
    device: { brand: 'apple', model: 'iPhone 15' },
    provider: { providerId: 'jio_in', countryCode: 'IN', countryName: 'India' },
    problem: 'signal_no_internet',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'yes',
      mobile_data_turned_on: 'yes',
      esim_selected_for_data: 'yes',
      roaming_enabled: 'no',
      apn_configured: 'no',
      restarted_device: 'yes',
      carrier_activation_status: 'active',
      is_traveling_abroad: 'home_country',
      location_scope: 'everywhere',
    },
  });

  const serialized = JSON.stringify(evalResult);
  assert.ok(serialized.includes('jionet'));
  assert.ok(!/telstra|optus|australia|yesinternet|mdata\.net\.au/i.test(serialized));
});

test('Domestic carrier abroad uses dynamic country name instead of hardcoding Australia', () => {
  const evalResult = evaluateDiagnosis({
    device: { brand: 'samsung', model: 'Galaxy S24' },
    provider: { providerId: 'airtel_in', countryCode: 'IN', countryName: 'India' },
    problem: 'signal_no_internet',
    location: 'international',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'yes',
      mobile_data_turned_on: 'yes',
      esim_selected_for_data: 'yes',
      roaming_enabled: 'no',
      apn_configured: 'yes',
      restarted_device: 'yes',
      carrier_activation_status: 'active',
      is_traveling_abroad: 'international',
      location_scope: 'everywhere',
    },
  });

  assert.equal(evalResult.id, 'domestic_esim_roaming_abroad');
  const serialized = JSON.stringify(evalResult);
  assert.ok(serialized.includes('India'));
  assert.ok(!/Australia|Australian|Telstra\/Optus/i.test(serialized));
});

test('Unverified or unknown providers never invent globaldata APN or copyable fake APN values', () => {
  for (const providerId of ['spark_nz', 'other', 'unknown'] as const) {
    const evalResult = evaluateDiagnosis({
      device: { brand: 'google', model: 'Pixel 8' },
      provider: {
        providerId,
        customName: providerId === 'other' ? 'Custom Carrier X' : '',
        countryCode: providerId === 'spark_nz' ? 'NZ' : 'OTHER',
        countryName: providerId === 'spark_nz' ? 'New Zealand' : 'Other Country',
      },
      problem: 'signal_no_internet',
      location: 'home_country',
      answers: {
        esim_installed: 'yes',
        esim_enabled: 'yes',
        signal_bars: 'yes',
        mobile_data_turned_on: 'yes',
        esim_selected_for_data: 'yes',
        roaming_enabled: 'no',
        apn_configured: 'no',
        restarted_device: 'yes',
        carrier_activation_status: 'active',
        is_traveling_abroad: 'home_country',
        location_scope: 'everywhere',
      },
    });

    const serialized = JSON.stringify(evalResult);
    assert.ok(!serialized.includes('globaldata'), `${providerId} leaked globaldata APN`);
    const copyableApnSteps = (evalResult.troubleshootingPlan || []).filter(
      (s) => s.copyableValue
    );
    assert.equal(
      copyableApnSteps.length,
      0,
      `${providerId} should not expose copyableValue for an unverified APN`
    );
  }
});
