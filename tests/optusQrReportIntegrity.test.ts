import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDiagnosis } from '../src/data/diagnosticRules';
import { buildDiagnosticDiagram } from '../src/data/diagnosticDiagramData';
import type { DiagnosticSession } from '../src/types';

function makeOptusQrSession(
  answerOverrides: Record<string, string> = {}
): DiagnosticSession {
  return {
    device: { brand: 'apple', model: 'iPhone 15 Pro' },
    provider: { providerId: 'optus' },
    problem: 'qr_code_error',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      profile_matches_order: 'yes',
      qr_error_symptom: 'already_used',
      carrier_activation_status: 'active',
      restarted_device: 'yes',
      carrier_locked: 'unlocked',
      is_traveling_abroad: 'home_country',
      ...answerOverrides,
    },
  };
}

test('Optus domestic QR Already Used with matching installed profile and Active account gives accurate non-pending guidance', () => {
  const session = makeOptusQrSession();
  const evaluation = evaluateDiagnosis(session);
  const diagram = buildDiagnosticDiagram(session, evaluation);

  assert.equal(evaluation.id, 'qr_profile_already_installed_check_activation');

  const plan = evaluation.troubleshootingPlan || [];
  const planText = plan.map((s) => `${s.title} ${s.whatToCheck} ${s.expectedResult} ${s.ifItWorks} ${s.ifItDoesNotWork}`).join(' | ');
  const escalationText = `${evaluation.whenToEscalate} ${evaluation.escalationMessage}`;
  const possibleCausesText = (evaluation.possibleCauses || []).join(' | ');
  const providerFactsText = (evaluation.providerVerifiedFacts || []).join(' | ');
  const warnings = evaluation.contextualWarnings || [];
  const warningsText = warnings.map((w) => `${w.id}: ${w.title} ${w.message} ${w.detail || ''}`).join(' | ');

  // 1. Must not falsely say service is not activating, backend activation is pending, or refresh provisioning
  assert.equal(/service is not activating/i.test(escalationText + planText), false);
  assert.equal(/backend activation is pending|may not have completed yet|refresh backend provisioning/i.test(planText + possibleCausesText), false);

  // Explains already-installed matching profile does not need rescan & Already Used != profile failed
  assert.match(planText, /do not need to scan the QR code again/i);
  assert.match(planText, /does not by itself mean your installed eSIM has failed/i);
  assert.match(planText, /Do NOT delete the installed eSIM/i);

  // Clear next action: verify existing line is ON and test cellular service; escalate only if installed line fails
  assert.match(plan[0].whatToCheck, /line toggle is ON/i);
  assert.match(plan[0].whatToCheck, /whether cellular service actually works/i);
  assert.match(plan[plan.length - 1].title, /Only If the Installed Line Fails/i);
  assert.match(plan[plan.length - 1].whatToCheck, /verify your existing installed profile and network registration/i);

  // Escalation reflects Active account status
  assert.match(evaluation.escalationMessage || '', /My Optus account is Active/i);
  assert.match(evaluation.escalationMessage || '', /verify my existing profile and network registration/i);
  assert.match(evaluation.whenToEscalate || '', /only if the existing installed eSIM line is enabled and fails to provide cellular service/i);

  // 2. Provider facts & contextual warnings: zero travel instructions/triggers, zero activation-delay warnings, zero duplicates
  assert.equal(/travel eSIM|destination network|at the destination/i.test(providerFactsText + warningsText), false);
  assert.equal(/Provider-Dependent Activation Timing|Provider activation timing/i.test(providerFactsText + warningsText), false);
  assert.equal(warnings.filter((w) => /timing/i.test(w.id)).length, 0);

  // Preserve Optus recovery policy + single-use QR warning + Do Not Delete warning
  assert.match(providerFactsText + warningsText, /My Optus app.*SIM Management.*Transfer or Restore eSIM/i);
  assert.ok(warnings.some((w) => w.id === 'caution_single_use_qr'));
  assert.ok(warnings.some((w) => w.id === 'caution_profile_already_listed'));

  // 3. Possible causes accurate for Active installed matching profile + diagram matches
  assert.match(possibleCausesText, /token was already redeemed/i);
  assert.match(possibleCausesText, /line toggle|network registration/i);
  assert.equal(/may not have completed yet/i.test(possibleCausesText), false);
  assert.match(diagram.branchExplanation, /account is Active/i);
});

test('Pending Optus QR case preserves activation verification without travel-eSIM warnings or duplicate timing warnings', () => {
  const session = makeOptusQrSession({ carrier_activation_status: 'pending' });
  const evaluation = evaluateDiagnosis(session);

  const planTitles = (evaluation.troubleshootingPlan || []).map((s) => s.title);
  assert.ok(planTitles.some((t) => /Check Activation Status/i.test(t)));

  const warnings = evaluation.contextualWarnings || [];
  const timingWarnings = warnings.filter((w) => /timing/i.test(w.id));
  assert.equal(timingWarnings.length, 1, 'Must show exactly one activation timing warning without duplicates');
  assert.equal(/travel eSIM|destination/i.test(timingWarnings[0].message), false);
});

test('Travel eSIM activation case keeps travel activation trigger and destination warning when provider is travel_esim', () => {
  const travelEval = evaluateDiagnosis({
    device: { brand: 'apple', model: 'iPhone 15 Pro' },
    provider: { providerId: 'airalo' },
    problem: 'wont_activate',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      carrier_locked: 'unlocked',
      carrier_activation_status: 'pending',
      activation_order_type: 'travel_esim',
      activation_elapsed_time: 'under_30_mins',
      activation_device_status: 'travel_before_departure',
      is_traveling_abroad: 'home_country',
      restarted_device: 'yes',
    },
  });

  const warningsText = (travelEval.contextualWarnings || []).map((w) => w.message).join(' | ');
  const factsText = (travelEval.providerVerifiedFacts || []).join(' | ');
  assert.match(factsText + warningsText, /destination|travel eSIM/i);
});
