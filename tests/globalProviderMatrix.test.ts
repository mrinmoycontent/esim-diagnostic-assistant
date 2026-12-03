import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { ESIM_PROVIDERS, getProviderById } from '../src/data/providerData';
import {
  getActivationPolicyByProviderId,
  PROVIDER_ACTIVATION_POLICIES,
  SAFE_DEFAULT_DELETE_WARNING,
} from '../src/data/activationPolicies';
import { PROVIDER_SUPPORT_DIRECTORY } from '../src/data/providerSupportDirectory';
import { DIAGNOSTIC_QUESTIONS, getQuestionsForIssue } from '../src/data/questionsData';
import { evaluateDiagnosis } from '../src/data/diagnosticRules';
import { DEVICE_BRANDS } from '../src/data/deviceData';
import { ESIM_ISSUES } from '../src/data/issuesData';
import {
  generateDiagnosticReportPdf,
  generateHelpGuidePdf,
} from '../src/utils/pdfExport';
import type { DiagnosticAnswers, DiagnosticSession, IssueType } from '../src/types';

function extractPdfTextFromBuffer(buf: Buffer): string {
  const latin1 = buf.toString('latin1');
  const chunks: string[] = [];
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;

  while ((match = streamRegex.exec(latin1)) !== null) {
    const rawStream = Buffer.from(match[1], 'latin1');
    let decodedText = '';
    try {
      decodedText = zlib.inflateSync(rawStream).toString('latin1');
    } catch {
      decodedText = rawStream.toString('latin1');
    }
    const strRegex = /\(((?:\\.|[^\\()])*)\)/g;
    let strMatch: RegExpExecArray | null;
    while ((strMatch = strRegex.exec(decodedText)) !== null) {
      chunks.push(
        strMatch[1]
          .replace(/\\\(/g, '(')
          .replace(/\\\)/g, ')')
          .replace(/\\\\/g, '\\')
      );
    }
  }
  return chunks.join(' ').replace(/\s+/g, ' ');
}

function makeMatrixAnswers(
  providerId: string,
  issue: IssueType,
  overrides: DiagnosticAnswers = {}
): DiagnosticAnswers {
  const provider = getProviderById(providerId);
  const isTravel = provider.regionCategory === 'travel' || provider.providerType === 'travel_esim';
  return {
    esim_installed: issue === 'cant_install' ? 'no' : 'yes',
    profile_matches_order: 'yes',
    esim_enabled: 'yes',
    carrier_locked: 'unlocked',
    wifi_stable_during_install: 'yes',
    qr_error_symptom: issue === 'qr_code_error' ? 'camera_scan_failed' : undefined,
    signal_bars: issue === 'installed_no_signal' ? 'no' : 'yes',
    mobile_data_turned_on: 'yes',
    esim_selected_for_data: 'yes',
    roaming_enabled: isTravel ? 'yes' : 'no',
    apn_configured: 'no',
    carrier_activation_status: issue === 'wont_activate' ? 'pending' : 'active',
    activation_order_type: isTravel ? 'travel_esim' : 'new_service',
    activation_elapsed_time: 'under_30_mins',
    activation_device_status: 'stuck_activating',
    restarted_device: 'yes',
    plan_voice_capability: 'voice_included',
    volte_status: 'yes',
    is_traveling_abroad: isTravel ? 'international' : 'home_country',
    location_scope: 'everywhere',
    ...overrides,
  } as DiagnosticAnswers;
}

test('All 52 provider records resolve cleanly with activation policies, APN metadata, and roaming profiles', () => {
  assert.equal(ESIM_PROVIDERS.length, 52, 'Expected exact 52 provider records');
  const seen = new Set<string>();
  for (const p of ESIM_PROVIDERS) {
    assert.ok(!seen.has(p.id), `Duplicate provider ID: ${p.id}`);
    seen.add(p.id);
    assert.ok(p.activationPolicy, `Missing activationPolicy on ${p.id}`);
    assert.equal(getActivationPolicyByProviderId(p.id).providerId, p.id);
    assert.ok(p.apnRecord, `Missing apnRecord on ${p.id}`);
    assert.ok(p.roamingProfile, `Missing roamingProfile on ${p.id}`);

    if (p.id !== 'other' && p.id !== 'unknown') {
      assert.ok(
        PROVIDER_SUPPORT_DIRECTORY[p.id],
        `Missing PROVIDER_SUPPORT_DIRECTORY record for ${p.id}`
      );
    }
  }
});

test('wont_activate questionnaire excludes irrelevant data/APN/roaming/voice toggles and obeys dynamic skip & priority order', () => {
  const qs = getQuestionsForIssue('wont_activate', {});
  const ids = qs.map((q) => q.id);

  for (const forbidden of [
    'mobile_data_turned_on',
    'esim_selected_for_data',
    'roaming_enabled',
    'data_roaming_on',
    'apn_configured',
    'plan_voice_capability',
    'volte_status',
    'signal_bars',
    'wifi_stable_during_install',
  ]) {
    assert.ok(!ids.includes(forbidden), `wont_activate should exclude irrelevant question ${forbidden}`);
  }

  for (const required of [
    'esim_installed',
    'profile_matches_order',
    'esim_enabled',
    'carrier_locked',
    'carrier_activation_status',
    'activation_order_type',
    'activation_elapsed_time',
    'activation_device_status',
    'is_traveling_abroad',
    'restarted_device',
  ]) {
    assert.ok(ids.includes(required), `wont_activate missing required question ${required}`);
  }

  assert.equal(ids[0], 'esim_installed', 'esim_installed must be asked first in wont_activate');

  // Dynamic skip when esim_installed === 'no'
  const qsMissing = getQuestionsForIssue('wont_activate', { esim_installed: 'no' });
  const idsMissing = qsMissing.map((q) => q.id);
  assert.ok(!idsMissing.includes('profile_matches_order'));
  assert.ok(!idsMissing.includes('esim_enabled'));

  // Zero universal 15-60 minute claim or iPhone-only carrier lock wording in universal question options
  assert.ok(!JSON.stringify(DIAGNOSTIC_QUESTIONS).includes('15-60 minutes'));
  const carrierLockQ = DIAGNOSTIC_QUESTIONS.find((q) => q.id === 'carrier_locked');
  assert.ok(carrierLockQ);
  assert.equal(
    carrierLockQ.options.some((o) => /No SIM restrictions/i.test(o.label)),
    false,
    'Universal carrier_locked option label must not force iPhone-only "No SIM restrictions" terminology onto Android users'
  );
});

test('All 9 issues skip installation-dependent questions when esim_installed=no and isolate Android vs Apple unlock terminology', () => {
  const allIssues: IssueType[] = [
    'cant_install',
    'qr_code_error',
    'wont_activate',
    'installed_no_signal',
    'signal_no_internet',
    'slow_internet',
    'calls_dont_work',
    'sms_doesnt_work',
    'other_issue',
  ];

  for (const issue of allIssues) {
    const qsMissing = getQuestionsForIssue(issue, { esim_installed: 'no' }).map((q) => q.id);
    assert.ok(!qsMissing.includes('profile_matches_order'), `${issue} leaked profile_matches_order when not installed`);
    assert.ok(!qsMissing.includes('esim_enabled'), `${issue} leaked esim_enabled when not installed`);
    assert.ok(!qsMissing.includes('esim_selected_for_data'), `${issue} leaked esim_selected_for_data when not installed`);
  }

  for (const brand of ['samsung', 'google', 'other'] as const) {
    const model = brand === 'samsung' ? 'Galaxy S24' : brand === 'google' ? 'Pixel 8' : 'Android Device';
    for (const issue of allIssues) {
      const res = evaluateDiagnosis({
        device: { brand, model },
        provider: { providerId: 'telstra', countryCode: 'AU', countryName: 'Australia' },
        problem: issue,
        location: 'home_country',
        answers: makeMatrixAnswers('telstra', issue, {
          carrier_locked: brand === 'samsung' ? 'locked' : 'unlocked',
        }),
      });
      assert.equal(
        /No SIM restrictions/i.test(JSON.stringify(res)),
        false,
        `${brand} evaluation for ${issue} leaked iPhone-only "No SIM restrictions" wording`
      );
    }
  }
});

test('52-provider x 9-issue global diagnostic matrix enforces accuracy, safety, APN, roaming, and sequential numbering', () => {
  const coreIssues: IssueType[] = [
    'wont_activate',
    'cant_install',
    'qr_code_error',
    'installed_no_signal',
    'signal_no_internet',
    'slow_internet',
    'calls_dont_work',
    'sms_doesnt_work',
    'other_issue',
  ];

  for (const provider of ESIM_PROVIDERS) {
    const isDomestic =
      provider.providerType === 'domestic_mno' || provider.providerType === 'domestic_mvno';

    for (const issue of coreIssues) {
      const session: DiagnosticSession = {
        device: { brand: 'apple', model: 'iPhone 15' },
        provider: {
          providerId: provider.id,
          customName: provider.id === 'other' ? 'Local Test Carrier' : undefined,
          countryCode: provider.countryCode,
          countryName: provider.countryOrRegion,
        },
        problem: issue,
        location: isDomestic ? 'home_country' : provider.regionCategory === 'travel' ? 'international' : 'home_country',
        answers: makeMatrixAnswers(provider.id, issue),
      };

      const evalResult = evaluateDiagnosis(session);
      const plan = evalResult.troubleshootingPlan || [];
      assert.ok(plan.length > 0, `Empty troubleshooting plan for ${provider.id} / ${issue}`);

      // Strict sequential 1..N numbering
      plan.forEach((step, idx) => {
        assert.equal(
          step.stepNumber,
          idx + 1,
          `Non-sequential stepNumber on ${provider.id}/${issue}: got ${step.stepNumber}, expected ${idx + 1}`
        );
      });

      const serialized = JSON.stringify(evalResult);

      // No unverified copyable APN pushed unless apnStatus === 'verified'
      const copyableSteps = plan.filter((s) => Boolean(s.copyableValue));
      if (provider.apnStatus !== 'verified') {
        assert.equal(
          copyableSteps.length,
          0,
          `Unverified/partial/automatic provider ${provider.id} must NOT push a copyable APN value in ${issue}`
        );
      }

      // Telstra broadband APN must NEVER be copied onto smartphone instructions as active smartphone value
      if (provider.id === 'telstra') {
        assert.equal(
          copyableSteps.some((s) => s.copyableValue === 'telstra.internet'),
          false,
          'Telstra broadband APN must not be pushed as copyable smartphone value'
        );
      }

      // No blanket permanent deletion false claim anywhere
      assert.ok(
        !/often (?:permanently )?invalidates single-use qr codes/i.test(serialized),
        `Blanket permanent invalidation wording found in ${provider.id}/${issue}`
      );

      // Domestic home-country evaluations must never tell domestic user to turn ON Data Roaming for home service
      if (isDomestic && session.location === 'home_country') {
        assert.ok(
          !/Turn ON Data Roaming for this domestic/i.test(serialized) &&
            !plan.some((s) => /^Turn ON Data Roaming/i.test(s.title)),
          `Domestic home-country test for ${provider.id}/${issue} wrongly advised enabling Data Roaming`
        );
      }

      // No repeated device restart step when restarted_device === 'yes'
      assert.ok(
        !plan.some((s) => /^(?:Restart Your Device|Perform a Full Power-Cycle|Power-Cycle)/i.test(s.title)),
        `Repeated device restart instruction on ${provider.id}/${issue} when restarted_device='yes'`
      );

      // Separate confirmed vs providerVerifiedFacts vs possibleCauses
      assert.ok(Array.isArray(evalResult.confirmedFacts));
      assert.ok(Array.isArray(evalResult.providerVerifiedFacts));
      assert.ok(Array.isArray(evalResult.possibleCauses));
      assert.ok(
        (evalResult.providerVerifiedFacts || []).length > 0,
        `Missing providerVerifiedFacts for ${provider.id}/${issue}`
      );
    }
  }
});

test('52-provider x 8 wont_activate scenarios resolve accurate decisions and never overstate certainty', () => {
  for (const provider of ESIM_PROVIDERS) {
    const isTravel =
      provider.regionCategory === 'travel' || provider.providerType === 'travel_esim';

    const makeSession = (
      overrides: DiagnosticAnswers,
      location: 'home_country' | 'international' = isTravel ? 'international' : 'home_country'
    ): DiagnosticSession => ({
      device: { brand: 'samsung', model: 'Galaxy S24' },
      provider: {
        providerId: provider.id,
        customName: provider.id === 'other' ? 'Custom Test Carrier' : undefined,
        countryCode: provider.countryCode,
        countryName: provider.countryOrRegion,
      },
      problem: 'wont_activate',
      location,
      answers: makeMatrixAnswers(provider.id, 'wont_activate', {
        is_traveling_abroad: location,
        ...overrides,
      }),
    });

    // 1. Profile missing
    const sMissing = evaluateDiagnosis(makeSession({ esim_installed: 'no' }));
    assert.equal(sMissing.id, 'esim_not_installed_in_settings', `Profile missing failed for ${provider.id}`);

    // 2. Listed SIM belongs to older/different order
    const sMismatch = evaluateDiagnosis(
      makeSession({ esim_installed: 'yes', profile_matches_order: 'no' })
    );
    assert.equal(sMismatch.id, 'qr_different_profile_order_mismatch', `Order mismatch failed for ${provider.id}`);

    // 3. Account pending within normal window
    const sPending = evaluateDiagnosis(
      makeSession({
        esim_installed: 'yes',
        profile_matches_order: 'yes',
        carrier_activation_status: 'pending',
        activation_elapsed_time: 'under_30_mins',
      })
    );
    assert.equal(sPending.id, 'carrier_activation_pending', `Pending failed for ${provider.id}`);

    // 4. Account Active but Device Not Activated -> must be Medium confidence, NOT High!
    const sActiveNotSynced = evaluateDiagnosis(
      makeSession({
        esim_installed: 'yes',
        profile_matches_order: 'yes',
        esim_enabled: 'yes',
        carrier_locked: 'unlocked',
        carrier_activation_status: 'active',
        activation_device_status: 'no_service_sos',
      })
    );
    assert.equal(
      sActiveNotSynced.id,
      'activation_no_service_registration',
      `Active-not-synced failed for ${provider.id}`
    );
    assert.equal(
      sActiveNotSynced.confidence,
      'Medium',
      `${provider.id} must yield Medium confidence when account is reported Active while handset fails`
    );

    // 5. Explicit "Unable to Activate eSIM" error
    const sUnable = evaluateDiagnosis(
      makeSession({
        esim_installed: 'yes',
        profile_matches_order: 'yes',
        activation_device_status: 'unable_to_activate',
        carrier_activation_status: 'not_sure',
      })
    );
    assert.equal(sUnable.id, 'activation_error_device_rejected', `Unable to activate failed for ${provider.id}`);

    // 6. Number port pending > 24h includes escalation guidance
    const sPortOverdue = evaluateDiagnosis(
      makeSession({
        esim_installed: 'yes',
        profile_matches_order: 'yes',
        activation_order_type: 'number_port',
        carrier_activation_status: 'pending',
        activation_elapsed_time: 'over_24_hours',
      })
    );
    assert.equal(sPortOverdue.id, 'carrier_activation_pending');
    assert.ok(Boolean(sPortOverdue.whenToEscalate && sPortOverdue.escalationMessage));

    // 7. Carrier lock confirmed overrides activation guesses
    const sLocked = evaluateDiagnosis(
      makeSession({
        carrier_locked: 'locked',
      })
    );
    assert.equal(sLocked.id, 'carrier_lock_confirmed');

    // 8. Travel pre-departure check before arrival
    if (isTravel) {
      const sPreDeparture = evaluateDiagnosis(
        makeSession(
          {
            activation_order_type: 'travel_esim',
            activation_device_status: 'travel_before_departure',
            carrier_activation_status: 'pending',
          },
          'home_country'
        )
      );
      assert.equal(
        sPreDeparture.id,
        'travel_esim_awaiting_destination',
        `Travel pre-departure check failed for ${provider.id}`
      );
    }
  }
});

test('All support directory contacts and PDF exports obey strict toll-free, non-generic-verified, and safety rules', async () => {
  const genericRootUrl = /^https?:\/\/[^/]+\/?$/i;

  for (const [id, record] of Object.entries(PROVIDER_SUPPORT_DIRECTORY)) {
    const phones = [
      ...(record.customerCarePhone || []),
      ...(record.internationalRoamingSupport || []),
    ];
    for (const phone of phones) {
      if (phone.isTollFree) {
        assert.equal(
          phone.status,
          'verified',
          `${id} ${phone.number}: cannot set isTollFree=true when status=${phone.status}`
        );
        assert.equal(
          phone.tollFreeScope,
          'universal',
          `${id} ${phone.number}: cannot set isTollFree=true unless tollFreeScope='universal'`
        );
      }
      if (phone.status === 'verified' && phone.sourceUrl) {
        assert.equal(
          genericRootUrl.test(phone.sourceUrl),
          false,
          `${id} ${phone.number}: verified contact cannot rely solely on generic root URL ${phone.sourceUrl}`
        );
      }
    }

    for (const [field, item] of Object.entries({
      website: record.officialSupportWebsiteItem,
      email: record.officialSupportEmailItem,
      whatsapp: record.officialWhatsAppItem,
      app: record.officialMobileAppItem,
      statusPage: record.networkStatusPageItem,
      complaints: record.complaintsEscalationItem,
    })) {
      if (item && item.status === 'verified') {
        assert.equal(
          !item.sourceUrl || genericRootUrl.test(item.sourceUrl),
          false,
          `${id}.${field}: verified directory field cannot rely on generic root URL ${item.sourceUrl}`
        );
      }
    }
  }

  for (const [id, policy] of Object.entries(PROVIDER_ACTIVATION_POLICIES)) {
    if (policy.status === 'verified') {
      assert.equal(
        !policy.sourceUrl || genericRootUrl.test(policy.sourceUrl),
        false,
        `${id}: verified activation policy cannot rely solely on generic root URL ${policy.sourceUrl}`
      );
    }
  }

  // User-reported voice entitlement must not overstate High confidence/evidence
  const voiceEval = evaluateDiagnosis({
    device: { brand: 'samsung', model: 'Galaxy S24' },
    provider: { providerId: 'telstra', countryCode: 'AU', countryName: 'Australia' },
    problem: 'calls_dont_work',
    location: 'home_country',
    answers: makeMatrixAnswers('telstra', 'calls_dont_work', {
      plan_voice_capability: 'voice_included',
      volte_status: 'yes',
    }),
  });
  assert.equal(voiceEval.id, 'voice_plan_routing_or_barring_issue');
  assert.equal(voiceEval.confidence, 'Medium');
  assert.equal(voiceEval.evidenceStrength, 'Medium');

  // Verify Diagnostic Report PDF & Help Guide PDF contain consistent safe deletion wording & separated provider policies
  const session: DiagnosticSession = {
    device: { brand: 'apple', model: 'iPhone 15 Pro' },
    provider: { providerId: 'telstra', countryCode: 'AU', countryName: 'Australia' },
    problem: 'wont_activate',
    location: 'home_country',
    answers: makeMatrixAnswers('telstra', 'wont_activate', {
      carrier_activation_status: 'active',
      activation_device_status: 'no_service_sos',
    }),
  };
  const evalResult = evaluateDiagnosis(session);
  const providerMeta = getProviderById('telstra');
  const brandMeta = DEVICE_BRANDS[0];
  const issueMeta = ESIM_ISSUES.find((i) => i.id === 'wont_activate')!;

  const reportPdf = generateDiagnosticReportPdf({
    session,
    evaluation: evalResult,
    questions: getQuestionsForIssue('wont_activate', session.answers),
    brandMeta,
    providerMeta,
    deviceDisplayName: 'Apple iPhone 15 Pro',
    providerDisplayName: 'Telstra',
    providerFullDisplayName: 'Telstra (Australia)',
    issueMeta,
    locationLabel: 'Domestic / Home Country',
    apnSummary: 'telstra.wap (Partially verified)',
    generatedTimestamp: 'Dec 3, 2026, 04:00 PM',
    shouldShowDoNotDeleteWarning: true,
    sortedContextualWarnings: evalResult.contextualWarnings || [],
    confirmedFacts: evalResult.confirmedFacts || [],
    providerVerifiedFacts: evalResult.providerVerifiedFacts || [],
    possibleCauses: evalResult.possibleCauses || [],
    planSteps: evalResult.troubleshootingPlan || [],
    isHomeDomesticSession: true,
    isTravelProvider: false,
    isAbroadSession: false,
  });

  const reportText = extractPdfTextFromBuffer(
    Buffer.from(await reportPdf.blob.arrayBuffer())
  );
  assert.ok(reportPdf.blob.size > 5000);
  assert.match(reportText, /Provider-Documented Policies/i);
  assert.match(reportText, /Confirmed Facts/i);
  assert.match(reportText, /Do not delete an installed eSIM profile unless your provider confirms/i);
  assert.ok(reportText.includes('telstra.wap'));

  // Verify Help Guide PDF generation & selectable safety text
  const helpPdf = generateHelpGuidePdf();
  const helpText = extractPdfTextFromBuffer(
    Buffer.from(await helpPdf.blob.arrayBuffer())
  );
  assert.ok(helpPdf.blob.size > 5000);
  assert.ok(helpText.includes('Do not delete an installed eSIM profile unless your provider confirms'));
  assert.ok(SAFE_DEFAULT_DELETE_WARNING.includes('unless your provider confirms'));
});

test('Provider-specific domestic extended roaming policies, outage URLs, and Rogers directory/APN accuracy', () => {
  // Extended / national domestic partner roaming carriers
  for (const extId of [
    'rogers_ca',
    'bell_ca',
    'telus_ca',
    'att_us',
    'tmobile_us',
    'verizon_us',
    'rakuten_jp',
  ]) {
    const prov = getProviderById(extId);
    assert.equal(
      prov.roamingProfile?.domesticPolicy,
      'conditional_domestic_extended',
      `${extId} should use conditional_domestic_extended domesticPolicy`
    );
    assert.equal(
      prov.roamingProfile?.domesticRequiresDataRoaming,
      true,
      `${extId} should document domestic extended roaming requirement`
    );
    assert.match(prov.roamingProfile?.domesticSummary || '', /distinct from/i);
  }

  // Standard native domestic carriers vs travel eSIMs vs custom/unknown
  assert.equal(getProviderById('jio_in').roamingProfile?.domesticPolicy, 'off_at_home');
  assert.equal(getProviderById('optus').roamingProfile?.domesticPolicy, 'off_at_home');
  assert.equal(getProviderById('airalo').roamingProfile?.domesticPolicy, 'required_travel_roaming');
  assert.equal(getProviderById('other').roamingProfile?.domesticPolicy, 'unverified_or_custom');
  assert.equal(getProviderById('unknown').roamingProfile?.domesticPolicy, 'unverified_or_custom');

  // Official dedicated outage/status pages across key operators
  const expectedOutages: Record<string, string> = {
    rogers_ca: 'https://www.rogers.com/support/outage',
    bell_ca: 'https://support.bell.ca/mobility/outages',
    telus_ca: 'https://www.telus.com/en/about/service-status',
    ee_uk: 'https://www.ee.co.uk/help/service-status',
    o2_uk: 'https://www.o2.co.uk/help/network-status',
    three_uk: 'https://www.three.co.uk/support/network-and-coverage/coverage',
    spark_nz: 'https://www.spark.co.nz/help/outages/outage-map/',
    twodegrees_nz: 'https://www.2degrees.nz/help/network-status',
    orange_fr: 'https://assistance.orange.fr/assistance-commerciale/decouvrir-et-gerer/conseils-pratiques/meteo-du-reseau-internet-et-fixe_278455-830230',
    sfr_fr: 'https://assistance.sfr.fr/mobile/reseau/carte-incident-reseau.html',
    bouygues_fr: 'https://www.assistance.bouyguestelecom.fr/s/incidents-reseau',
    o2_de: 'https://www.o2online.de/netz/o2-live-check/',
  };
  for (const [id, expectedUrl] of Object.entries(expectedOutages)) {
    const dir = PROVIDER_SUPPORT_DIRECTORY[id];
    assert.equal(dir.networkStatusPage, expectedUrl, `${id} networkStatusPage mismatch`);
    assert.equal(dir.networkStatusPageItem?.status, 'verified', `${id} outage page should be verified`);
  }

  // Rogers exact contacts & verified APN
  const rogers = getProviderById('rogers_ca');
  assert.equal(rogers.defaultApn, 'ltemobile.apn');
  assert.equal(rogers.apnStatus, 'verified');
  const rogersPhones = rogers.supportDirectory?.customerCarePhone || [];
  assert.ok(rogersPhones.some((p) => p.number === '*611'));
  assert.ok(rogersPhones.some((p) => p.number === '1-888-764-3771' && /24\/7/.test(p.label || p.callingConditions || '')));
});

test('Rogers Pixel 9 domestic Canada regression scenario: Medium confidence, no activation timing leak, outage page & extended roaming accuracy', async () => {
  const rogersSession: DiagnosticSession = {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'rogers_ca', countryCode: 'CA', countryName: 'Canada' },
    problem: 'signal_no_internet',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'yes',
      mobile_data_turned_on: 'yes',
      esim_selected_for_data: 'yes',
      roaming_enabled: 'yes',
      apn_configured: 'yes',
      carrier_activation_status: 'active',
      restarted_device: 'yes',
      is_traveling_abroad: 'home_country',
      location_scope: 'everywhere',
    },
  };

  const evalResult = evaluateDiagnosis(rogersSession);
  assert.equal(evalResult.id, 'possible_carrier_outage');
  assert.equal(evalResult.confidence, 'Medium');
  assert.equal(evalResult.evidenceStrength, 'Medium');
  assert.match(evalResult.title, /Outage Not Confirmed/i);

  const factsStr = (evalResult.providerVerifiedFacts || []).join(' | ');
  const confirmedStr = (evalResult.confirmedFacts || []).join(' | ');
  const planStr = JSON.stringify(evalResult.troubleshootingPlan || []);

  // Verified Rogers APN, extended roaming, and outage URL present
  assert.ok(factsStr.includes('ltemobile.apn'));
  assert.ok(factsStr.includes('https://www.rogers.com/support/outage'));
  assert.match(factsStr, /Extended Coverage/i);
  assert.match(confirmedStr, /extended\/partner coverage without paid international roaming/i);
  assert.ok(planStr.includes('https://www.rogers.com/support/outage'));

  // Activation timing policies must NOT appear in active data-connectivity reports
  assert.equal(
    /Provider activation timing|Travel activation trigger/i.test(factsStr),
    false,
    'Data-connectivity report must not include unrelated activation timing policy facts'
  );
  assert.equal(
    /Keep Data Roaming OFF in Canada/i.test(factsStr + planStr),
    false,
    'Rogers domestic Canada report must not assert blanket Data Roaming OFF rule'
  );

  // Verify selectable PDF report parity for Rogers Pixel 9 scenario
  const providerMeta = getProviderById('rogers_ca');
  const brandMeta = DEVICE_BRANDS.find((b) => b.id === 'google')!;
  const issueMeta = ESIM_ISSUES.find((i) => i.id === 'signal_no_internet')!;
  const questions = getQuestionsForIssue('signal_no_internet', rogersSession.answers);
  const rogersPdf = generateDiagnosticReportPdf({
    session: rogersSession,
    evaluation: evalResult,
    questions,
    brandMeta,
    providerMeta,
    deviceDisplayName: 'Google Pixel 9',
    providerDisplayName: 'Rogers',
    providerFullDisplayName: 'Rogers (Canada)',
    issueMeta,
    locationLabel: 'Domestic / Home Country',
    apnSummary: 'ltemobile.apn (Verified)',
    generatedTimestamp: 'Dec 3, 2026, 05:00 PM',
    shouldShowDoNotDeleteWarning: true,
    sortedContextualWarnings: evalResult.contextualWarnings || [],
    confirmedFacts: evalResult.confirmedFacts || [],
    providerVerifiedFacts: evalResult.providerVerifiedFacts || [],
    possibleCauses: evalResult.possibleCauses || [],
    planSteps: evalResult.troubleshootingPlan || [],
    isHomeDomesticSession: true,
    isTravelProvider: false,
    isAbroadSession: false,
  });

  const rogersPdfText = extractPdfTextFromBuffer(
    Buffer.from(await rogersPdf.blob.arrayBuffer())
  );
  assert.ok(rogersPdf.blob.size > 5000);
  assert.ok(rogersPdfText.includes('ltemobile.apn'));
  assert.ok(rogersPdfText.includes('*611'));
  assert.ok(rogersPdfText.includes('1-888-764-3771'));
  assert.ok(rogersPdfText.includes('https://www.rogers.com/support/outage'));
  assert.match(rogersPdfText, /Supported for domestic extended\/partner coverage/i);
  assert.equal(
    /Provider activation timing/i.test(rogersPdfText),
    false,
    'Rogers data-connectivity PDF must not display activation timing policies'
  );
});

test('Release regression fixtures Case A (AT&T S24 Ultra) and Case C (Telstra iPhone 15 Pro) enforce device isolation, Medium confidence, and recovery policy accuracy', () => {
  // Case A: AT&T, Samsung Galaxy S24 Ultra, unlocked, domestic US, new activation, installed, Active, explicit activation error
  const caseA: DiagnosticSession = {
    device: { brand: 'samsung', model: 'Galaxy S24 Ultra' },
    provider: { providerId: 'att_us', countryCode: 'US', countryName: 'United States' },
    problem: 'wont_activate',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      profile_matches_order: 'yes',
      esim_enabled: 'yes',
      carrier_locked: 'unlocked',
      carrier_activation_status: 'active',
      activation_order_type: 'new_service',
      activation_elapsed_time: '30_to_120_mins',
      activation_device_status: 'unable_to_activate',
      is_traveling_abroad: 'home_country',
      restarted_device: 'no',
    },
  };
  const evalA = evaluateDiagnosis(caseA);
  assert.equal(evalA.id, 'activation_error_device_rejected');
  assert.equal(evalA.confidence, 'Medium');
  assert.equal(evalA.evidenceStrength, 'Medium');
  assert.equal(/No SIM restrictions|Settings > Cellular|Settings -> Cellular/i.test(JSON.stringify(evalA)), false);
  assert.match((evalA.providerVerifiedFacts || []).join(' '), /Manage my SIM|Get a new eSIM/i);

  // Case C: Telstra, iPhone 15 Pro, domestic AU, installed, Active, activation error & provisioning uncertainty
  const caseC: DiagnosticSession = {
    device: { brand: 'apple', model: 'iPhone 15 Pro' },
    provider: { providerId: 'telstra', countryCode: 'AU', countryName: 'Australia' },
    problem: 'wont_activate',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      profile_matches_order: 'yes',
      esim_enabled: 'yes',
      carrier_locked: 'unlocked',
      carrier_activation_status: 'active',
      activation_order_type: 'new_service',
      activation_elapsed_time: '4_to_24_hours',
      activation_device_status: 'unable_to_activate',
      is_traveling_abroad: 'home_country',
      restarted_device: 'yes',
    },
  };
  const evalC = evaluateDiagnosis(caseC);
  assert.equal(evalC.id, 'activation_error_device_rejected');
  assert.equal(evalC.confidence, 'Medium');
  assert.equal(evalC.evidenceStrength, 'Medium');
  assert.match((evalC.providerVerifiedFacts || []).join(' '), /My Telstra app/i);
  assert.match((evalC.providerVerifiedFacts || []).join(' '), /Do not delete an installed eSIM profile|restore eSIM/i);
  assert.equal(
    (evalC.troubleshootingPlan || []).some((s) => /^Keep Wi-Fi Connected and Restart Device/i.test(s.title)),
    false,
    'Telstra Case C must not repeat device restart when restarted_device=yes'
  );
});
