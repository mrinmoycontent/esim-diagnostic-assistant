import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { evaluateDiagnosis } from '../src/data/diagnosticRules';
import { buildDiagnosticDiagram } from '../src/data/diagnosticDiagramData';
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

function makeVodafoneSmsSession(
  answerOverrides: Record<string, string> = {}
): DiagnosticSession {
  return {
    device: { brand: 'apple', model: 'iPhone 15 Pro' },
    provider: { providerId: 'vodafone_de' },
    problem: 'sms_doesnt_work',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'no',
      restarted_device: 'yes',
      plan_voice_capability: 'voice_included',
      volte_status: 'yes',
      is_traveling_abroad: 'home_country',
      ...answerOverrides,
    },
  };
}

function makeOptusSlowDataOffSession(): DiagnosticSession {
  return {
    device: { brand: 'apple', model: 'iPhone 15 Pro' },
    provider: { providerId: 'optus' },
    problem: 'slow_internet',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'not_sure',
      mobile_data_turned_on: 'no',
      esim_selected_for_data: 'not_sure',
      roaming_enabled: 'no',
      restarted_device: 'no',
      apn_configured: 'not_sure',
      is_traveling_abroad: 'home_country',
      location_scope: 'specific_spot',
    },
  };
}

test('Vodafone Germany sms_doesnt_work with signal_bars=no runs No Service registration diagnosis and preserves SMS symptom', async () => {
  const session = makeVodafoneSmsSession();
  const evaluation = evaluateDiagnosis(session);

  assert.equal(evaluation.id, 'domestic_network_registration_failed');
  assert.equal(evaluation.category, 'Carrier/network registration problem');
  assert.equal(evaluation.diagramType, 'no_service_sos');
  assert.match(evaluation.title, /No Service \/ SOS/i);
  assert.match(evaluation.summaryReason, /No Service \/ SOS/i);

  // Troubleshooting prioritizes reconnect, network selection, provider status, and service refresh
  const planTitles = (evaluation.troubleshootingPlan || []).map((s) => s.title);
  assert.ok(planTitles.length >= 4);
  assert.match(planTitles[0], /Reconnect|Airplane Mode/i);
  assert.match(planTitles[1], /available network operators/i);
  assert.ok(planTitles.some((t) => /Status/i.test(t)));
  assert.ok(planTitles.some((t) => /Escalate|provider/i.test(t)));

  // Do not recommend SMS routing or Dual-SIM message selection as primary first fix while phone has No Service
  assert.equal(/Dual-SIM|Messages conversation|Send & Receive/i.test(planTitles[0]), false);
  assert.equal(/Dual-SIM|Messages conversation|Send & Receive/i.test(planTitles[1]), false);

  // Preserve original symptom "SMS doesn't work" in confirmedFacts and PDF report
  const factsText = (evaluation.confirmedFacts || []).join(' | ');
  assert.match(factsText, /Reported symptom: SMS doesn't work\./);
  assert.match(factsText, /No Service, SOS Only, or zero signal bars/i);

  const pdfResult = generateDiagnosticReportPdf({
    session,
    evaluation,
    questions: getQuestionsForIssue('sms_doesnt_work', session.answers),
    brandMeta: DEVICE_BRANDS.find((b) => b.id === 'apple')!,
    providerMeta: getProviderById('vodafone_de'),
    deviceDisplayName: 'Apple iPhone 15 Pro',
    providerDisplayName: 'Vodafone Germany',
    providerFullDisplayName: 'Vodafone Germany (Germany)',
    issueMeta: ESIM_ISSUES.find((i) => i.id === 'sms_doesnt_work')!,
    locationLabel: 'Domestic / Home Country',
    apnSummary: 'Automatic (verify with Vodafone DE)',
    generatedTimestamp: 'Dec 3, 2026, 06:35 PM',
    shouldShowDoNotDeleteWarning: true,
    sortedContextualWarnings: evaluation.contextualWarnings || [],
    confirmedFacts: evaluation.confirmedFacts || [],
    providerVerifiedFacts: evaluation.providerVerifiedFacts || [],
    possibleCauses: evaluation.possibleCauses || [],
    planSteps: evaluation.troubleshootingPlan || [],
    isHomeDomesticSession: true,
    isTravelProvider: false,
    isAbroadSession: false,
  });
  assert.ok(pdfResult.blob.size > 1000);
  const pdfText = extractPdfTextFromBuffer(Buffer.from(await pdfResult.blob.arrayBuffer()));
  assert.match(pdfText, /SMS doesn't work/);
  assert.match(pdfText, /No Service \/ SOS/);
});

test('Normal SMS diagnosis continues working when signal bars are available or unknown', () => {
  const signalPresentEval = evaluateDiagnosis(
    makeVodafoneSmsSession({ signal_bars: 'yes' })
  );
  assert.notEqual(signalPresentEval.id, 'domestic_network_registration_failed');
  assert.notEqual(signalPresentEval.diagramType, 'no_service_sos');
  assert.equal(signalPresentEval.id, 'voice_plan_routing_or_barring_issue');
  assert.match(
    (signalPresentEval.troubleshootingPlan || [])[0]?.title || '',
    /Default Voice Line|Messages Conversation Number/i
  );

  const signalUnknownDataOnlyEval = evaluateDiagnosis(
    makeVodafoneSmsSession({
      signal_bars: 'not_sure',
      plan_voice_capability: 'data_only',
    })
  );
  assert.equal(signalUnknownDataOnlyEval.id, 'data_only_plan_voice_sms_not_supported');
  assert.equal(signalUnknownDataOnlyEval.category, 'Plan Limitation');
});

test('Optus slow_internet with Mobile Data OFF and signal_bars=not_sure retains master_mobile_data_disabled without inventing signal, Optus rule, or APN', () => {
  const session = makeOptusSlowDataOffSession();
  const evaluation = evaluateDiagnosis(session);
  const diagram = buildDiagnosticDiagram(session, evaluation);

  assert.equal(evaluation.id, 'master_mobile_data_disabled');
  assert.equal(evaluation.category, 'Mobile data configuration problem');

  // whyIdentified must not claim signal bars connect/are visible when user selected not_sure
  const whyJoined = evaluation.whyIdentified.join(' | ');
  assert.equal(/Signal bars connect to the tower/i.test(whyJoined), false);
  assert.match(whyJoined, /Not Sure \/ unconfirmed/i);

  // providerSpecificNote must identify general device setting prerequisite, not Optus-specific requirement
  assert.match(evaluation.providerSpecificNote, /General device setting prerequisite/i);
  assert.equal(/Optus requires master cellular data/i.test(evaluation.providerSpecificNote), false);

  // Confirmed facts, possible causes, diagram, and escalation must not invent signal availability or APN status
  const factsJoined = (evaluation.confirmedFacts || []).join(' | ');
  assert.match(factsJoined, /Master Mobile \/ Cellular Data toggle is switched OFF/i);
  assert.match(factsJoined, /Signal bar visibility on this eSIM was reported as Not Sure/i);
  assert.equal(/Signal bars \/ carrier indicator are visible/i.test(factsJoined), false);
  assert.equal(/APN settings were reported as matching/i.test(factsJoined), false);

  assert.equal(/Signal is available/i.test(diagram.branchExplanation), false);
  assert.equal(/Signal bars visible/i.test(diagram.nodes[0].detail), false);
  assert.equal(
    /My eSIM shows signal bars|APN is set to/i.test(evaluation.escalationMessage || ''),
    false
  );
});
