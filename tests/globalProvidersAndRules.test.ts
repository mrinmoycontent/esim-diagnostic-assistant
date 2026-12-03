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
import type { ProviderCountryCode } from '../src/types';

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

function makeBaseAnswers(overrides: Record<string, string> = {}) {
  return {
    esim_installed: 'yes',
    esim_enabled: 'yes',
    signal_bars: 'yes',
    mobile_data_turned_on: 'yes',
    esim_selected_for_data: 'yes',
    roaming_enabled: 'no',
    apn_configured: 'yes',
    restarted_device: 'yes',
    carrier_activation_status: 'active',
    is_traveling_abroad: 'home_country',
    location_scope: 'everywhere',
    ...overrides,
  };
}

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

test('All support directory records include per-item verification metadata and honest status', () => {
  for (const [id, record] of Object.entries(PROVIDER_SUPPORT_DIRECTORY)) {
    assert.equal(record.providerId, id);
    assert.ok(record.providerName.length > 0);
    assert.ok(record.countryOrRegion.length > 0);
    assert.ok(record.sourceUrl.startsWith('https://'), `Invalid sourceUrl for ${id}`);
    assert.match(record.lastVerifiedDate, /^\d{4}-\d{2}-\d{2}$/);
    if (record.officialSupportWebsiteItem) {
      assert.ok(
        ['verified', 'partially_verified', 'unverified', 'not_available'].includes(
          record.officialSupportWebsiteItem.status
        ),
        `Unexpected website item status for ${id}: ${record.officialSupportWebsiteItem.status}`
      );
    }

    const provider = ESIM_PROVIDERS.find((p) => p.id === id);
    assert.ok(provider, `Directory entry ${id} missing from ESIM_PROVIDERS`);

    // Ensure every toll-free number carries explicit calling conditions or verified non-unverified status
    for (const phone of [
      ...(record.customerCarePhone || []),
      ...(record.internationalRoamingSupport || []),
    ]) {
      assert.ok(
        !phone.sourceUrl || phone.sourceUrl.startsWith('https://'),
        `Phone sourceUrl invalid for ${id}`
      );
      if (phone.lastVerifiedDate) {
        assert.match(phone.lastVerifiedDate, /^\d{4}-\d{2}-\d{2}$/);
      }
      if (phone.isTollFree) {
        assert.equal(
          phone.status,
          'verified',
          `Conditional/unverified contact ${phone.number} for ${id} cannot carry universal isTollFree=true`
        );
        assert.equal(
          phone.tollFreeScope,
          'universal',
          `Toll-free badge on ${phone.number} for ${id} requires tollFreeScope='universal'`
        );
        assert.ok(
          Boolean(phone.callingConditions || phone.tollFreeNote),
          `Verified toll-free number ${phone.number} for ${id} should document callingConditions or tollFreeNote`
        );
      }
    }
  }
});

test('Audited carrier APNs replace earlier unverified or wrong assumptions across countries and travel eSIMs', () => {
  assert.equal(getProviderById('telstra').apnStatus, 'partially_verified');
  assert.equal(getProviderById('telstra').defaultApn, 'telstra.wap');
  assert.ok(!getProviderById('telstra').defaultApn.includes('telstra.internet'));
  assert.ok((getProviderById('telstra').apnNote || '').includes('telstra.internet'));
  assert.equal(getProviderById('optus').apnStatus, 'verified');
  assert.equal(getProviderById('optus').defaultApn, 'yesinternet');
  assert.equal(getProviderById('boost_mobile').apnStatus, 'unverified');
  assert.equal(getProviderById('belong').apnStatus, 'unverified');
  assert.equal(getProviderById('airtel_in').apnStatus, 'unverified');
  assert.equal(getProviderById('vi_in').apnStatus, 'unverified');
  assert.equal(getProviderById('tpg').apnStatus, 'unverified');
  assert.equal(getProviderById('iinet').apnStatus, 'unverified');
  assert.equal(getProviderById('tmobile_us').apnStatus, 'unverified');
  assert.equal(getProviderById('ubigi').apnStatus, 'partially_verified');
  assert.equal(getProviderById('ubigi').defaultApn, 'mbb');
  assert.equal(getProviderById('holafly').apnStatus, 'partially_verified');
  assert.equal(getProviderById('holafly').defaultApn, 'Global');
  assert.equal(getProviderById('airalo').apnStatus, 'partially_verified');
  assert.equal(getProviderById('saily').apnStatus, 'unverified');
  assert.equal(getProviderById('nomad').apnStatus, 'partially_verified');
  assert.equal(getProviderById('spark_nz').apnStatus, 'partially_verified');
  assert.equal(getProviderById('spark_nz').defaultApn, 'internet');
  assert.equal(getProviderById('one_nz').apnStatus, 'partially_verified');
  assert.equal(getProviderById('rogers_ca').apnStatus, 'partially_verified');
  assert.equal(getProviderById('rogers_ca').defaultApn, 'ltemobile.apn');
  assert.equal(getProviderById('bell_ca').apnStatus, 'unverified');
  assert.equal(getProviderById('telus_ca').apnStatus, 'unverified');
  assert.equal(getProviderById('telekom_de').apnStatus, 'partially_verified');
  assert.equal(getProviderById('telekom_de').defaultApn, 'internet.v6.telekom');
  assert.equal(getProviderById('orange_fr').apnStatus, 'partially_verified');
  assert.equal(getProviderById('orange_fr').defaultApn, 'orange');
  assert.equal(getProviderById('other').requiresDataRoaming, false);
  assert.equal(getProviderById('unknown').requiresDataRoaming, false);
});

test('Domestic India providers (Jio & Airtel) never tell domestic home users to enable Data Roaming and avoid unverified APNs', () => {
  const jioEval = evaluateDiagnosis({
    device: { brand: 'apple', model: 'iPhone 15' },
    provider: { providerId: 'jio_in', countryCode: 'IN', countryName: 'India' },
    problem: 'signal_no_internet',
    location: 'home_country',
    answers: makeBaseAnswers({ apn_configured: 'no' }),
  });

  const jioStr = JSON.stringify(jioEval);
  assert.ok(jioStr.includes('jionet'));
  assert.ok(!/telstra|optus|australia|yesinternet|mdata\.net\.au/i.test(jioStr));
  assert.ok(!/Turn ON Data Roaming/i.test(jioStr));

  const airtelEval = evaluateDiagnosis({
    device: { brand: 'samsung', model: 'Galaxy S24' },
    provider: { providerId: 'airtel_in', countryCode: 'IN', countryName: 'India' },
    problem: 'signal_no_internet',
    location: 'home_country',
    answers: makeBaseAnswers({ apn_configured: 'no' }),
  });

  const airtelStr = JSON.stringify(airtelEval);
  assert.ok(!airtelStr.includes('airtelgprs.com'), 'Must not treat unverified Airtel APN as verified');
  assert.equal(
    (airtelEval.troubleshootingPlan || []).filter((s) => s.copyableValue).length,
    0
  );
});

test('Telstra partially_verified APN explains smartphone vs broadband difference without inventing wrong broadband rule', () => {
  const evalResult = evaluateDiagnosis({
    device: { brand: 'apple', model: 'iPhone 16 Pro' },
    provider: { providerId: 'telstra', countryCode: 'AU', countryName: 'Australia' },
    problem: 'signal_no_internet',
    location: 'home_country',
    answers: makeBaseAnswers({ apn_configured: 'no' }),
  });

  const serialized = JSON.stringify(evalResult);
  assert.ok(serialized.includes('telstra.wap'));
  assert.ok(!serialized.includes('APN defaulting to telstra.wap instead of telstra.internet'));
  assert.equal(
    (evalResult.troubleshootingPlan || []).filter((s) => s.copyableValue).length,
    0,
    'Partially verified APN should guide checking official note rather than pushing a blanket copyable string'
  );
});

test('Domestic users abroad across IN/AU/US/UK/CA/SG/NZ/AE/DE/FR/JP/KR get dynamic country context and international roaming guidance', () => {
  const cases: Array<{
    providerId: string;
    countryCode: ProviderCountryCode;
    countryName: string;
  }> = [
    { providerId: 'airtel_in', countryCode: 'IN', countryName: 'India' },
    { providerId: 'optus', countryCode: 'AU', countryName: 'Australia' },
    { providerId: 'att_us', countryCode: 'US', countryName: 'United States' },
    { providerId: 'vodafone_uk', countryCode: 'GB', countryName: 'United Kingdom' },
    { providerId: 'rogers_ca', countryCode: 'CA', countryName: 'Canada' },
    { providerId: 'singtel_sg', countryCode: 'SG', countryName: 'Singapore' },
    { providerId: 'spark_nz', countryCode: 'NZ', countryName: 'New Zealand' },
    { providerId: 'eand_ae', countryCode: 'AE', countryName: 'United Arab Emirates' },
    { providerId: 'telekom_de', countryCode: 'DE', countryName: 'Germany' },
    { providerId: 'orange_fr', countryCode: 'FR', countryName: 'France' },
    { providerId: 'rakuten_jp', countryCode: 'JP', countryName: 'Japan' },
    { providerId: 'skt_kr', countryCode: 'KR', countryName: 'South Korea' },
  ];

  for (const c of cases) {
    const abroadEval = evaluateDiagnosis({
      device: { brand: 'samsung', model: 'Galaxy S24' },
      provider: {
        providerId: c.providerId as never,
        countryCode: c.countryCode,
        countryName: c.countryName,
      },
      problem: 'signal_no_internet',
      location: 'international',
      answers: makeBaseAnswers({
        is_traveling_abroad: 'international',
        roaming_enabled: 'no',
      }),
    });

    assert.equal(abroadEval.id, 'domestic_esim_roaming_abroad', `${c.providerId} abroad mismatch`);
    const serialized = JSON.stringify(abroadEval);
    assert.ok(serialized.includes(c.countryName), `${c.providerId} omitted ${c.countryName}`);
    if (c.countryCode !== 'AU') {
      assert.ok(!/Australian/i.test(serialized), `${c.providerId} leaked Australian wording`);
    }

    // Verify domestic home_country diagnosis never mentions turning ON Data Roaming and labels outage as not confirmed offline
    const homeOutageEval = evaluateDiagnosis({
      device: { brand: 'google', model: 'Pixel 8' },
      provider: {
        providerId: c.providerId as never,
        countryCode: c.countryCode,
        countryName: c.countryName,
      },
      problem: 'signal_no_internet',
      location: 'home_country',
      answers: makeBaseAnswers({
        is_traveling_abroad: 'home_country',
        roaming_enabled: 'no',
        apn_configured: 'yes',
      }),
    });

    assert.equal(homeOutageEval.id, 'possible_carrier_outage');
    const homeSerialized = JSON.stringify(homeOutageEval);
    assert.ok(
      /Outage Not Confirmed/i.test(homeSerialized),
      `${c.providerId} should state outage not confirmed offline`
    );
    assert.ok(
      homeEvalMentionsSignalNotProof(homeSerialized),
      `${c.providerId} should clarify signal bars do not prove data routing`
    );
    assert.ok(
      !homeEvalRepeatsRestart(homeOutageEval.troubleshootingPlan || []),
      `${c.providerId} repeated device restart when restarted_device=yes`
    );
  }
});

function homeEvalMentionsSignalNotProof(serialized: string): boolean {
  return /signal bars.*(reception|do not prove|do not by itself)/i.test(serialized);
}

function homeEvalRepeatsRestart(steps: Array<{ title: string }>): boolean {
  return steps.some((s) => /restart/i.test(s.title));
}

test('Travel eSIM scenarios use audited APNs (Ubigi mbb, Holafly Global, Airalo partial, Saily/Nomad unverified)', () => {
  const ubigiEval = evaluateDiagnosis({
    device: { brand: 'apple', model: 'iPhone 15' },
    provider: { providerId: 'ubigi' },
    problem: 'signal_no_internet',
    location: 'international',
    answers: makeBaseAnswers({
      is_traveling_abroad: 'international',
      roaming_enabled: 'yes',
      apn_configured: 'no',
    }),
  });
  assert.ok(JSON.stringify(ubigiEval).includes('mbb'));
  assert.ok(!JSON.stringify(ubigiEval).includes('"mms"'));

  const holaflyEval = evaluateDiagnosis({
    device: { brand: 'apple', model: 'iPhone 15' },
    provider: { providerId: 'holafly' },
    problem: 'signal_no_internet',
    location: 'international',
    answers: makeBaseAnswers({
      is_traveling_abroad: 'international',
      roaming_enabled: 'yes',
      apn_configured: 'no',
    }),
  });
  assert.ok(JSON.stringify(holaflyEval).includes('Global'));

  for (const travelId of ['saily', 'nomad'] as const) {
    const evalRes = evaluateDiagnosis({
      device: { brand: 'google', model: 'Pixel 8' },
      provider: { providerId: travelId },
      problem: 'signal_no_internet',
      location: 'international',
      answers: makeBaseAnswers({
        is_traveling_abroad: 'international',
        roaming_enabled: 'yes',
        apn_configured: 'no',
      }),
    });
    const str = JSON.stringify(evalRes);
    assert.ok(!str.includes('1global') && !str.includes('truphone.com'), `${travelId} leaked unverified APN`);
    assert.equal(
      (evalRes.troubleshootingPlan || []).filter((s) => s.copyableValue).length,
      0
    );
  }
});

test('Unknown/Manual and automatic providers in domestic mode never require Data Roaming or invent APNs', () => {
  for (const providerId of ['one_nz', 'boost_mobile', 'belong', 'other', 'unknown'] as const) {
    const evalResult = evaluateDiagnosis({
      device: { brand: 'google', model: 'Pixel 8' },
      provider: {
        providerId,
        customName: providerId === 'other' ? 'Custom Carrier X' : '',
        countryCode: providerId === 'other' || providerId === 'unknown' ? 'OTHER' : 'AU',
        countryName: providerId === 'other' || providerId === 'unknown' ? 'Other Country' : 'Australia',
      },
      problem: 'signal_no_internet',
      location: 'home_country',
      answers: makeBaseAnswers({
        roaming_enabled: 'no',
        apn_configured: 'no',
      }),
    });

    const serialized = JSON.stringify(evalResult);
    assert.ok(!serialized.includes('globaldata'), `${providerId} leaked globaldata APN`);
    assert.ok(
      !/Turn ON Data Roaming/i.test(serialized),
      `${providerId} should not require Data Roaming in home_country`
    );
    assert.equal(
      (evalResult.troubleshootingPlan || []).filter((s) => s.copyableValue).length,
      0,
      `${providerId} should not expose copyableValue for an automatic/unverified APN`
    );
  }
});

test('No Service with restarted_device=no and roaming=no gives full restart and travel roaming steps without skipping', () => {
  const noServiceTravel = evaluateDiagnosis({
    device: { brand: 'apple', model: 'iPhone 15' },
    provider: { providerId: 'ubigi' },
    problem: 'installed_no_signal',
    location: 'international',
    answers: makeBaseAnswers({
      is_traveling_abroad: 'international',
      signal_bars: 'no',
      restarted_device: 'no',
      roaming_enabled: 'no',
    }),
  });

  assert.equal(noServiceTravel.id, 'stuck_baseband_reboot_needed');
  const titles = (noServiceTravel.troubleshootingPlan || []).map((s) => s.title);
  assert.ok(titles.some((t) => /Restart Your Phone/i.test(t)));
  assert.ok(titles.some((t) => /Data Roaming/i.test(t)));
  assert.ok(titles.some((t) => /Outage Not Confirmed/i.test(t)));
});
