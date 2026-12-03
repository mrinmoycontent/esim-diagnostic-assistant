import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDiagnosis } from '../src/data/diagnosticRules';
import {
  buildDiagnosticDiagram,
  extractConfirmedFacts,
} from '../src/data/diagnosticDiagramData';
import type { DiagnosticSession } from '../src/types';

function makeSingtelNoServiceSession(
  answerOverrides: Record<string, string> = {}
): DiagnosticSession {
  return {
    device: { brand: 'apple', model: 'iPhone 15 Pro' },
    provider: { providerId: 'singtel_sg' },
    problem: 'installed_no_signal',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'no',
      roaming_enabled: 'no',
      restarted_device: 'no',
      carrier_activation_status: 'active',
      is_traveling_abroad: 'home_country',
      location_scope: 'specific_spot',
      ...answerOverrides,
    },
  };
}

test('Singtel iPhone 15 Pro location-specific No Service prioritizes outdoor test over restart without claiming confirmed physical interference or Singtel restart rule', () => {
  const session = makeSingtelNoServiceSession();
  const evaluation = evaluateDiagnosis(session);

  // 1. Location-specific diagnosis must not be overridden by restarted_device='no'
  assert.equal(evaluation.id, 'local_deadzone_signal_drop');
  assert.equal(evaluation.confidence, 'Medium');
  assert.equal(evaluation.evidenceStrength, 'Medium');
  assert.match(evaluation.summaryReason, /likely explanation/i);
  assert.match(evaluation.summaryReason, /outdoor|window/i);
  assert.ok(
    !evaluation.whyIdentified.some((line) =>
      /Physical structures and remote terrain prevent/i.test(line)
    ),
    'Should not state physical interference as independently confirmed'
  );
  assert.ok(
    !/Singtel technical guidance/i.test(JSON.stringify(evaluation)),
    'Must not label generic restart advice as official Singtel-specific guidance'
  );

  // 2. Outdoor / near-window comparison test must come before restart step in both troubleshootingPlan and solutionSteps
  const planTitles = (evaluation.troubleshootingPlan || []).map((s) => s.title);
  const outdoorPlanIdx = planTitles.findIndex((t) => /Outdoors|Exterior Window/i.test(t));
  const restartPlanIdx = planTitles.findIndex((t) => /Restart/i.test(t));
  assert.ok(outdoorPlanIdx >= 0, 'Expected outdoor/near-window step in troubleshootingPlan');
  assert.ok(restartPlanIdx >= 0, 'Expected restart step to remain in troubleshootingPlan');
  assert.ok(
    outdoorPlanIdx < restartPlanIdx,
    `Expected outdoor step (${outdoorPlanIdx}) before restart step (${restartPlanIdx})`
  );

  const ruleStepTitles = evaluation.solutionSteps.map((s) => s.title);
  const outdoorRuleIdx = ruleStepTitles.findIndex((t) => /Outdoors|Exterior Window/i.test(t));
  const restartRuleIdx = ruleStepTitles.findIndex((t) => /Restart/i.test(t));
  assert.ok(outdoorRuleIdx >= 0 && restartRuleIdx >= 0 && outdoorRuleIdx < restartRuleIdx);

  // 4. Unanswered carrier-lock status must never be claimed as unlocked
  assert.ok(
    !/my device is unlocked|and unlocked/i.test(evaluation.escalationMessage || ''),
    `Unexpected unlocked claim in escalationMessage: ${evaluation.escalationMessage}`
  );
  assert.match(
    evaluation.escalationMessage || '',
    /carrier-lock status has not yet been verified/i
  );
  const diagram = buildDiagnosticDiagram(session, evaluation);
  assert.ok(
    !diagram.nodes.some((n) => /Enabled & Unlocked/i.test(n.title)),
    'Diagram node must not label unverified device as Unlocked'
  );

  // 5. Domestic roaming safety, do-not-delete profile safety, and escalation remain intact
  const warningsText = (evaluation.contextualWarnings || []).map((w) => `${w.title} ${w.message}`).join(' | ');
  assert.match(warningsText, /Never delete an installed eSIM profile/i);
  assert.ok((evaluation.whenToEscalate || '').length > 20);
  const factsText = (evaluation.confirmedFacts || []).join(' | ');
  assert.match(factsText, /Data Roaming is switched OFF/i);
  const providerFactsText = (evaluation.providerVerifiedFacts || []).join(' | ');
  assert.match(providerFactsText, /Domestic & extended roaming \(Singtel\)/i);
});

test('Confirmed facts restrict to active issue questions, preserve valid No Service answers, and block stale mobile data/SIM/APN keys', () => {
  const session = makeSingtelNoServiceSession({
    mobile_data_turned_on: 'yes',
    esim_selected_for_data: 'yes',
    apn_configured: 'yes',
    plan_voice_capability: 'data_only',
  });

  const confirmed = extractConfirmedFacts(session);
  const joined = confirmed.join(' | ');

  // 3. No inapplicable mobile data, data-line, APN, or voice-capability facts appear for installed_no_signal
  assert.equal(/Mobile \/ Cellular Data toggle/i.test(joined), false);
  assert.equal(/active Mobile Data line/i.test(joined), false);
  assert.equal(/APN settings were reported/i.test(joined), false);
  assert.equal(/Data-Only package/i.test(joined), false);

  // Valid answers collected for installed_no_signal must remain preserved
  assert.match(joined, /eSIM profile is currently listed/i);
  assert.match(joined, /eSIM line toggle is reported as switched ON/i);
  assert.match(joined, /No Service, SOS Only, or zero signal bars/i);
  assert.match(joined, /Data Roaming is switched OFF/i);
  assert.match(joined, /device has not been restarted yet/i);
  assert.match(joined, /Line shows Active in your Singtel account/i);
  assert.match(joined, /specific indoor, basement, or remote spot/i);

  // Unanswered carrier_locked must not be fabricated as unlocked
  assert.equal(/carrier-unlocked/i.test(joined), false);
});

test('Escalation message states device is unlocked only when carrier_locked === unlocked', () => {
  const unlockedEval = evaluateDiagnosis(
    makeSingtelNoServiceSession({ carrier_locked: 'unlocked' })
  );
  assert.match(unlockedEval.escalationMessage || '', /my device is unlocked/i);
});
