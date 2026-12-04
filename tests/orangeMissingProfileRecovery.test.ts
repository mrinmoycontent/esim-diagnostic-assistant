import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDiagnosis } from '../src/data/diagnosticRules';
import { buildDiagnosticDiagram } from '../src/data/diagnosticDiagramData';
import type { DiagnosticSession, IssueType } from '../src/types';

function makeOrangePixel9MissingProfileSession(
  problem: IssueType = 'installed_no_signal',
  answerOverrides: Record<string, string> = {}
): DiagnosticSession {
  return {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'orange_fr' },
    problem,
    location: 'home_country',
    answers: {
      esim_installed: 'no',
      signal_bars: 'no',
      roaming_enabled: 'no',
      restarted_device: 'yes',
      carrier_locked: 'unlocked',
      carrier_activation_status: 'active',
      is_traveling_abroad: 'home_country',
      location_scope: 'everywhere',
      ...answerOverrides,
    },
  };
}

test('Orange France Pixel 9 missing eSIM profile diagnoses Installation problem with 5-step recovery and no network/APN/roaming/outage leakage', () => {
  for (const problem of ['installed_no_signal', 'signal_no_internet', 'slow_internet', 'sms_doesnt_work'] as const) {
    const session = makeOrangePixel9MissingProfileSession(problem);
    const evaluation = evaluateDiagnosis(session);
    const diagram = buildDiagnosticDiagram(session, evaluation);

    // 1. Diagnosed as an installation problem
    assert.equal(evaluation.id, 'esim_not_installed_in_settings');
    assert.equal(evaluation.category, 'Installation problem');
    assert.equal(evaluation.diagramType, 'installation_failure');
    assert.equal(diagram.flowType, 'installation_failure');

    // 2. Must not recommend Airplane Mode, manual network selection, APN config, roaming changes, or outage investigation
    const fullSerialized = JSON.stringify({ evaluation, diagram });
    assert.equal(/Airplane Mode/i.test(fullSerialized), false, `${problem} leaked Airplane Mode`);
    assert.equal(/manual network|network operators|Automatically select network/i.test(fullSerialized), false, `${problem} leaked manual network selection`);
    assert.equal(/\bAPN\b|Access Point Name/i.test(fullSerialized), false, `${problem} leaked APN reference`);
    assert.equal(/Data Roaming/i.test(fullSerialized), false, `${problem} leaked roaming instructions`);
    assert.equal(/outage|reseau\.orange\.fr/i.test(fullSerialized), false, `${problem} leaked outage check`);

    // 3. Do not treat signal bars, roaming, or restart answers as confirmed facts about missing eSIM profile
    const factsText = (evaluation.confirmedFacts || []).join(' | ');
    assert.match(factsText, /No eSIM profile for this service is currently listed/i);
    assert.equal(/No Service, SOS Only|Signal bars/i.test(factsText), false, `${problem} leaked signal_bars into confirmedFacts`);
    assert.equal(/Data Roaming/i.test(factsText), false, `${problem} leaked roaming into confirmedFacts`);
    assert.equal(/restarted the device/i.test(factsText), false, `${problem} leaked restarted_device into confirmedFacts`);
    assert.equal(/occurs across multiple locations/i.test(factsText), false, `${problem} leaked location_scope into confirmedFacts`);

    // 4. Exact 5-step installation recovery sequence
    const plan = evaluation.troubleshootingPlan || [];
    assert.equal(plan.length, 5);
    assert.match(plan[0].title, /Verify Your Orange France Order Status/i);
    assert.match(plan[1].title, /Verify QR Redemption & Activation Profile Status/i);
    assert.match(plan[2].title, /Check Orange France Installation Instructions/i);
    assert.match(plan[3].title, /Install Using Stable Wi-Fi/i);
    assert.match(plan[4].title, /Contact Orange France for Profile Verification or Reissue/i);

    // 5. Accurate provider escalation message
    assert.match(evaluation.escalationMessage || '', /missing from SIM settings/i);
    assert.match(evaluation.escalationMessage || '', /verify my order and QR\/activation profile redemption status/i);
    assert.equal(/My eSIM is installed and enabled/i.test(evaluation.escalationMessage || ''), false);

    // 6. Keeps DO NOT DELETE warning and provider-specific QR policy warnings
    const warningsText = (evaluation.contextualWarnings || []).map((w) => `${w.title} ${w.message} ${w.detail || ''}`).join(' | ');
    assert.match(warningsText, /DO NOT DELETE|Do not delete an installed eSIM profile/i);
    assert.match(warningsText, /Orange QR codes are single-installation/i);
    assert.ok((evaluation.contextualWarnings || []).some((w) => w.id === 'caution_single_use_qr'));
    assert.ok((evaluation.contextualWarnings || []).some((w) => w.id === 'crit_missing_installation'));
  }
});

test('Orange France Pixel 9 with original issue qr_code_error preserves QR-specific troubleshooting', () => {
  const qrSession = makeOrangePixel9MissingProfileSession('qr_code_error', {
    qr_error_symptom: 'already_used',
    wifi_stable_during_install: 'yes',
  });
  const qrEval = evaluateDiagnosis(qrSession);

  assert.equal(qrEval.id, 'qr_code_already_used');
  assert.equal(qrEval.diagramType, 'qr_scanning_failure');
  const stepTitles = (qrEval.troubleshootingPlan || []).map((s) => s.title).join(' | ');
  assert.match(stepTitles, /QR|SM-DP\+|Reissue/i);
});
