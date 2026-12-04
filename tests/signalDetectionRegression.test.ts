import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import {
  detectSignalContradiction,
  evaluateDiagnosis,
} from '../src/data/diagnosticRules';
import {
  buildDiagnosticDiagram,
  extractConfirmedFacts,
  extractPossibleCauses,
} from '../src/data/diagnosticDiagramData';
import { getProviderById } from '../src/data/providerData';
import { DEVICE_BRANDS } from '../src/data/deviceData';
import { ESIM_ISSUES } from '../src/data/issuesData';
import { getQuestionsForIssue } from '../src/data/questionsData';
import { generateDiagnosticReportPdf } from '../src/utils/pdfExport';
import type { DiagnosticSession } from '../src/types';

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
  return chunks.join(' ');
}

async function generatePdfTextForSession(session: DiagnosticSession) {
  const evaluation = evaluateDiagnosis(session);
  const brandMeta =
    DEVICE_BRANDS.find((b) => b.id === (session.device.brand || 'google')) ||
    DEVICE_BRANDS[0];
  const providerMeta = getProviderById(session.provider.providerId || 'optus');
  const issueMeta =
    ESIM_ISSUES.find((i) => i.id === session.problem) || ESIM_ISSUES[0];
  const questions = getQuestionsForIssue(session.problem, session.answers);

  const pdfResult = generateDiagnosticReportPdf({
    session,
    evaluation,
    questions,
    brandMeta,
    providerMeta,
    deviceDisplayName: `${brandMeta.name} ${session.device.model || ''}`.trim(),
    providerDisplayName: providerMeta.providerName,
    providerFullDisplayName: `${providerMeta.providerName} (${providerMeta.countryOrRegion})`,
    issueMeta,
    locationLabel:
      session.location === 'international'
        ? 'International / Abroad'
        : 'Domestic / Home Country',
    apnSummary: providerMeta.defaultApn || 'Automatic',
    generatedTimestamp: 'Dec 4, 2026, 12:00 AM',
    shouldShowDoNotDeleteWarning: true,
    sortedContextualWarnings: evaluation.contextualWarnings || [],
    confirmedFacts: evaluation.confirmedFacts || [],
    providerVerifiedFacts: evaluation.providerVerifiedFacts || [],
    possibleCauses: evaluation.possibleCauses || [],
    planSteps: evaluation.troubleshootingPlan || [],
    isHomeDomesticSession: session.location === 'home_country',
    isTravelProvider: providerMeta.providerType === 'travel_esim',
    isAbroadSession: session.location === 'international',
  });

  const pdfText = extractPdfTextFromBuffer(
    Buffer.from(await pdfResult.blob.arrayBuffer())
  );

  return { evaluation, pdfResult, pdfText };
}

const FALSE_ZERO_SIGNAL_PATTERNS = [
  /You confirmed No Service\/SOS/i,
  /You confirmed No Service \/ SOS/i,
  /shows No Service\/SOS/i,
  /displays No Service \/ SOS/i,
  /Device displays No Service, SOS Only, or zero signal bars/i,
  /No Service is reported only/i,
  /If No Service persists/i,
  /experiencing No Service/i,
  /troubleshooting No Service/i,
];

function assertNoFalseZeroSignalClaims(blocks: string[]) {
  for (const text of blocks) {
    for (const pattern of FALSE_ZERO_SIGNAL_PATTERNS) {
      assert.equal(
        pattern.test(text),
        false,
        `Unexpected false zero-signal claim (${pattern}) in: "${text}"`
      );
    }
  }
}

test('Scenario 1 (Condition B): Visible signal bars + basement/indoors/remote diagnoses weak/intermittent reception across engine, diagram, and PDF', async () => {
  const session: DiagnosticSession = {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'optus' },
    problem: 'installed_no_signal',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'yes',
      carrier_activation_status: 'active',
      carrier_locked: 'unlocked',
      location_scope: 'specific_spot',
      restarted_device: 'no',
      roaming_enabled: 'no',
      is_traveling_abroad: 'home_country',
    },
  };

  assert.equal(detectSignalContradiction(session), null);

  const { evaluation, pdfResult, pdfText } = await generatePdfTextForSession(session);
  const diagram = buildDiagnosticDiagram(session, evaluation);
  const confirmedFacts = extractConfirmedFacts(session);
  const possibleCauses = extractPossibleCauses(session, evaluation);

  assert.equal(evaluation.id, 'local_weak_intermittent_reception');
  assert.equal(evaluation.category, 'Network coverage problem');
  assert.equal(evaluation.evidenceStrength, 'Medium');
  assert.equal(evaluation.confidence, 'Medium');
  assert.equal(evaluation.severity, 'caution');
  assert.match(evaluation.title, /Weak or Intermittent Reception/i);

  // Diagram symptom node and confirmed facts agree
  const symptomNode = diagram.nodes.find((n) => n.id === 'nosig-1');
  assert.ok(symptomNode);
  assert.equal(symptomNode.badge, 'Signal Bars Visible');
  assert.equal(symptomNode.status, 'attention');
  assert.ok(
    confirmedFacts.some((f) => /Signal bars \/ carrier indicator are visible/i.test(f))
  );
  assert.ok(
    confirmedFacts.some((f) => /specific indoor, basement, or remote spot/i.test(f))
  );
  assert.ok(possibleCauses.some((c) => /weak or intermittent reception/i.test(c)));

  // Consistency check: no false zero-signal or confirmed No Service claim anywhere (including PDF)
  assertNoFalseZeroSignalClaims([
    evaluation.title,
    evaluation.summaryReason,
    ...evaluation.whyIdentified,
    ...confirmedFacts,
    ...possibleCauses,
    ...evaluation.solutionSteps.map((s) => `${s.title} ${s.instruction}`),
    ...(evaluation.troubleshootingPlan || []).map(
      (s) => `${s.title} ${s.whatToCheck} ${s.expectedResult} ${s.ifItWorks} ${s.ifItDoesNotWork}`
    ),
    evaluation.escalationMessage || '',
    diagram.flowTitle,
    diagram.branchBadge,
    diagram.branchExplanation,
    ...diagram.nodes.map((n) => `${n.title} ${n.detail} ${n.badge || ''}`),
    pdfText,
  ]);

  // Do Not Delete eSIM warning preserved in both warnings and PDF
  assert.ok(pdfResult.blob.size > 1000);
  assert.match(pdfText, /DO NOT DELETE YOUR eSIM PROFILE/i);
  assert.match(
    (evaluation.contextualWarnings || []).map((w) => w.message).join(' | '),
    /Never delete an installed eSIM profile/i
  );
});

test('Scenario 2 (Condition A): No signal bars + No Service/SOS produces genuine No Service network registration diagnosis', async () => {
  const session: DiagnosticSession = {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'optus' },
    problem: 'installed_no_signal',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'no',
      carrier_activation_status: 'active',
      carrier_locked: 'unlocked',
      location_scope: 'everywhere',
      restarted_device: 'yes',
      roaming_enabled: 'no',
      is_traveling_abroad: 'home_country',
    },
  };

  assert.equal(detectSignalContradiction(session), null);

  const { evaluation, pdfText } = await generatePdfTextForSession(session);
  const diagram = buildDiagnosticDiagram(session, evaluation);
  const confirmedFacts = extractConfirmedFacts(session);

  assert.equal(evaluation.id, 'domestic_network_registration_failed');
  assert.equal(evaluation.category, 'Carrier/network registration problem');
  assert.equal(evaluation.evidenceStrength, 'High');
  assert.equal(evaluation.confidence, 'High');
  assert.equal(evaluation.severity, 'caution');
  assert.match(evaluation.title, /No Service \/ SOS/i);
  assert.match(evaluation.summaryReason, /No Service \/ SOS/i);

  const symptomNode = diagram.nodes.find((n) => n.id === 'nosig-1');
  assert.ok(symptomNode);
  assert.equal(symptomNode.badge, 'No Signal');
  assert.equal(symptomNode.status, 'critical');
  assert.match(diagram.flowTitle, /No Service \/ SOS/i);
  assert.ok(
    confirmedFacts.some((f) => /No Service, SOS Only, or zero signal bars/i.test(f))
  );
  assert.match(pdfText, /No Service \/ SOS/);
  assert.match(pdfText, /DO NOT DELETE YOUR eSIM PROFILE/i);
});

test('Scenario 3 (Condition D): Signal bars visible + mobile data unavailable routes to mobile data troubleshooting (SIM selection, roaming, APN, plan status)', () => {
  const baseAnswers = {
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
  };

  // 3A. Wrong Data SIM selected
  const wrongSimSession: DiagnosticSession = {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'optus' },
    problem: 'signal_no_internet',
    location: 'home_country',
    answers: { ...baseAnswers, esim_selected_for_data: 'no' },
  };
  assert.equal(detectSignalContradiction(wrongSimSession), null);
  const wrongSimEval = evaluateDiagnosis(wrongSimSession);
  const wrongSimDiagram = buildDiagnosticDiagram(wrongSimSession, wrongSimEval);
  assert.equal(wrongSimEval.id, 'wrong_data_sim_selected');
  assert.equal(wrongSimEval.diagramType, 'mobile_data_not_working');
  assert.equal(wrongSimDiagram.nodes[0].badge, 'Signal Bars Visible');
  assert.equal(wrongSimDiagram.nodes[0].status, 'confirmed');
  assert.ok(
    (wrongSimEval.confirmedFacts || []).some((f) =>
      /Signal bars \/ carrier indicator are visible/i.test(f)
    )
  );
  assertNoFalseZeroSignalClaims([
    wrongSimEval.title,
    wrongSimEval.summaryReason,
    ...wrongSimEval.whyIdentified,
    wrongSimDiagram.branchExplanation,
    ...wrongSimDiagram.nodes.map((n) => `${n.title} ${n.detail}`),
  ]);

  // 3B. Data Roaming OFF on travel eSIM abroad
  const roamingSession: DiagnosticSession = {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'airalo' },
    problem: 'signal_no_internet',
    location: 'international',
    answers: {
      ...baseAnswers,
      is_traveling_abroad: 'international',
      roaming_enabled: 'no',
    },
  };
  const roamingEval = evaluateDiagnosis(roamingSession);
  assert.equal(roamingEval.id, 'roaming_disabled_travel');
  assert.equal(roamingEval.category, 'Roaming problem');
  assert.equal(roamingEval.diagramType, 'roaming_configuration_failure');

  // 3C. APN missing / unconfigured
  const apnSession: DiagnosticSession = {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'optus' },
    problem: 'signal_no_internet',
    location: 'home_country',
    answers: { ...baseAnswers, apn_configured: 'no' },
  };
  const apnEval = evaluateDiagnosis(apnSession);
  assert.equal(apnEval.id, 'apn_configuration_needed');
  assert.equal(apnEval.category, 'APN/configuration problem');

  // 3D. Pending provider plan/activation status
  const planPendingSession: DiagnosticSession = {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'optus' },
    problem: 'signal_no_internet',
    location: 'home_country',
    answers: { ...baseAnswers, carrier_activation_status: 'pending' },
  };
  const planPendingEval = evaluateDiagnosis(planPendingSession);
  assert.equal(planPendingEval.id, 'carrier_activation_pending');
});

test('Scenario 4 (Condition C): Signal bars visible + calls/network connectivity unavailable investigates carrier service without false zero-signal claims', async () => {
  const voiceSession: DiagnosticSession = {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'optus' },
    problem: 'calls_dont_work',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'yes',
      plan_voice_capability: 'voice_included',
      volte_status: 'yes',
      restarted_device: 'yes',
      is_traveling_abroad: 'home_country',
    },
  };

  assert.equal(detectSignalContradiction(voiceSession), null);

  const { evaluation, pdfText } = await generatePdfTextForSession(voiceSession);
  const diagram = buildDiagnosticDiagram(voiceSession, evaluation);
  const confirmedFacts = extractConfirmedFacts(voiceSession);
  const possibleCauses = extractPossibleCauses(voiceSession, evaluation);

  assert.equal(evaluation.id, 'voice_plan_routing_or_barring_issue');
  assert.equal(evaluation.category, 'Carrier/network registration problem');
  assert.equal(evaluation.evidenceStrength, 'Medium');
  assert.equal(evaluation.confidence, 'Medium');
  assert.notEqual(evaluation.diagramType, 'no_service_sos');
  assert.match(diagram.flowTitle, /Voice \/ SMS Service/i);
  assert.equal(diagram.nodes[0].badge, 'Signal Bars Visible');
  assert.equal(diagram.nodes[0].status, 'confirmed');
  assert.ok(
    confirmedFacts.some((f) => /Signal bars \/ carrier indicator are visible/i.test(f))
  );
  assert.ok(
    possibleCauses.some((c) => /Signal bars confirm radio tower reception/i.test(c))
  );
  assert.match(evaluation.escalationMessage || '', /visible signal bars/i);

  assertNoFalseZeroSignalClaims([
    evaluation.title,
    evaluation.summaryReason,
    ...evaluation.whyIdentified,
    ...confirmedFacts,
    ...possibleCauses,
    evaluation.escalationMessage || '',
    diagram.flowTitle,
    diagram.branchBadge,
    diagram.branchExplanation,
    ...diagram.nodes.map((n) => `${n.title} ${n.detail}`),
    pdfText,
  ]);
});

test('Scenario 5: Contradictory signal answers trigger clarification and yield cautious Low-evidence diagnoses without unsupported High confidence', () => {
  // 5A: "Signal available but no internet" + "No Service / SOS"
  const dataVsNoSignalSession: DiagnosticSession = {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'optus' },
    problem: 'signal_no_internet',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'no',
      mobile_data_turned_on: 'yes',
      esim_selected_for_data: 'yes',
      roaming_enabled: 'no',
      apn_configured: 'yes',
      restarted_device: 'yes',
      carrier_activation_status: 'active',
      is_traveling_abroad: 'home_country',
      location_scope: 'everywhere',
    },
  };

  assert.equal(
    detectSignalContradiction(dataVsNoSignalSession),
    'data_symptom_with_no_signal'
  );
  const evalA = evaluateDiagnosis(dataVsNoSignalSession);
  const diagramA = buildDiagnosticDiagram(dataVsNoSignalSession, evalA);
  const factsA = extractConfirmedFacts(dataVsNoSignalSession);

  assert.equal(evalA.id, 'signal_contradiction_clarification_needed');
  assert.equal(evalA.evidenceStrength, 'Low');
  assert.equal(evalA.confidence, 'Low');
  assert.equal(evalA.severity, 'caution');
  assert.equal(diagramA.nodes[0].badge, 'Clarification Needed');
  assert.equal(diagramA.nodes[0].status, 'attention');
  assert.match(diagramA.flowTitle, /Signal Status Clarification/i);
  assert.ok(
    factsA.some((f) => /Reported symptom: Signal available but no internet/i.test(f))
  );
  assert.ok(
    factsA.some((f) => /No Service, SOS Only, or zero signal bars/i.test(f))
  );
  assert.match(
    (evalA.contextualWarnings || []).map((w) => `${w.title} ${w.detail || ''}`).join(' | '),
    /Do NOT delete/i
  );

  // 5B: "eSIM installed but no signal" + "Signal bars visible" everywhere
  const noSignalVsVisibleBarsSession: DiagnosticSession = {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'optus' },
    problem: 'installed_no_signal',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'yes',
      carrier_activation_status: 'active',
      carrier_locked: 'unlocked',
      location_scope: 'everywhere',
      restarted_device: 'yes',
      roaming_enabled: 'no',
      is_traveling_abroad: 'home_country',
    },
  };

  assert.equal(
    detectSignalContradiction(noSignalVsVisibleBarsSession),
    'no_signal_symptom_with_visible_bars'
  );
  const evalB = evaluateDiagnosis(noSignalVsVisibleBarsSession);
  const diagramB = buildDiagnosticDiagram(noSignalVsVisibleBarsSession, evalB);
  const factsB = extractConfirmedFacts(noSignalVsVisibleBarsSession);

  assert.equal(evalB.id, 'signal_visible_connectivity_check');
  assert.equal(evalB.evidenceStrength, 'Low');
  assert.equal(evalB.confidence, 'Low');
  assert.equal(evalB.severity, 'caution');
  assert.equal(diagramB.nodes[0].badge, 'Signal Bars Visible');
  assert.equal(diagramB.nodes[0].status, 'attention');
  assert.ok(
    factsB.some((f) => /Signal bars \/ carrier indicator are visible/i.test(f))
  );

  assertNoFalseZeroSignalClaims([
    evalB.title,
    evalB.summaryReason,
    ...evalB.whyIdentified,
    ...factsB,
    ...(evalB.possibleCauses || []),
    evalB.escalationMessage || '',
    diagramB.flowTitle,
    diagramB.branchBadge,
    diagramB.branchExplanation,
    ...diagramB.nodes.map((n) => `${n.title} ${n.detail}`),
  ]);
});
