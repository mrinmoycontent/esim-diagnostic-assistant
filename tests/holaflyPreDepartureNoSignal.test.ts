import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDiagnosis } from '../src/data/diagnosticRules';
import { buildDiagnosticDiagram } from '../src/data/diagnosticDiagramData';
import type { DiagnosticSession } from '../src/types';

function makeHolaflyPreDepartureSession(
  overrides: {
    location?: 'home_country' | 'international';
    answers?: Record<string, string>;
  } = {}
): DiagnosticSession {
  return {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'holafly' },
    problem: 'installed_no_signal',
    location: overrides.location || 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'no',
      roaming_enabled: 'no',
      restarted_device: 'yes',
      carrier_locked: 'unlocked',
      carrier_activation_status: 'active',
      volte_status: 'yes',
      is_traveling_abroad: overrides.location || 'home_country',
      location_scope: 'everywhere',
      ...(overrides.answers || {}),
    },
  };
}

test('Holafly Pixel 9 pre-departure installed_no_signal routes to travel_esim_awaiting_destination with activation diagram and destination-waiting flow', () => {
  const session = makeHolaflyPreDepartureSession();
  const evaluation = evaluateDiagnosis(session);
  const diagram = buildDiagnosticDiagram(session, evaluation);

  assert.equal(evaluation.id, 'travel_esim_awaiting_destination');
  assert.equal(evaluation.category, 'Activation problem');
  assert.equal(evaluation.diagramType, 'activation_failure');
  assert.equal(diagram.flowType, 'activation_failure');
  assert.match(diagram.branchBadge, /Pre-Departure/i);

  // Original symptom installed_no_signal is preserved in session and report facts
  assert.equal(session.problem, 'installed_no_signal');
  const confirmedText = (evaluation.confirmedFacts || []).join(' | ');
  assert.match(confirmedText, /Reported symptom: eSIM installed but no signal\./);

  const plan = evaluation.troubleshootingPlan || [];
  assert.equal(plan.length, 3);
  assert.match(plan[0].title, /Keep the Installed Travel eSIM Profile in Settings/i);
  assert.match(plan[1].title, /Activation Trigger & Plan-Type Validity Start/i);
  assert.match(plan[2].title, /Keep Travel eSIM Line OFF Until Arrival.*Data Roaming at Destination/i);

  const fullText = JSON.stringify({ evaluation, diagram });
  assert.match(fullText, /installation and destination activation are different/i);
  assert.match(fullText, /No Service in your home country does not by itself prove the eSIM is faulty/i);
  assert.match(fullText, /monthly\/annual subscriptions may differ|monthly or annual subscriptions may differ/i);
  assert.match(fullText, /Do not delete an installed eSIM profile/i);

  // Profile deletion warning remains present
  assert.ok(
    (evaluation.contextualWarnings || []).some((w) => w.id === 'caution_predeparture_do_not_delete')
  );

  // Must not recommend manual network selection, carrier network refresh, or domestic network outage checks before arrival
  assert.equal(
    /manual network selection|network operators|network refresh|service refresh|outage/i.test(fullText),
    false,
    'Pre-departure Holafly report must not recommend manual network selection, carrier refresh, or outage checks'
  );
});

test('Holafly international No Service keeps genuine No Service / roaming diagnosis unchanged', () => {
  const abroadRoamingOff = evaluateDiagnosis(
    makeHolaflyPreDepartureSession({
      location: 'international',
      answers: { roaming_enabled: 'no' },
    })
  );
  assert.equal(abroadRoamingOff.id, 'dual_issue_no_signal_and_roaming_off');
  assert.equal(abroadRoamingOff.category, 'Roaming problem');

  const abroadRoamingOn = evaluateDiagnosis(
    makeHolaflyPreDepartureSession({
      location: 'international',
      answers: { roaming_enabled: 'yes', location_scope: 'just_landed' },
    })
  );
  assert.equal(abroadRoamingOn.id, 'manual_network_search_required');
  assert.equal(abroadRoamingOn.category, 'Carrier/network registration problem');

  const abroadEverywhere = evaluateDiagnosis(
    makeHolaflyPreDepartureSession({
      location: 'international',
      answers: { roaming_enabled: 'yes', location_scope: 'everywhere' },
    })
  );
  assert.equal(abroadEverywhere.id, 'domestic_network_registration_failed');
  assert.equal(abroadEverywhere.category, 'Carrier/network registration problem');
});

test('Domestic MNO No Service behavior remains unchanged (domestic_network_registration_failed)', () => {
  const domesticEval = evaluateDiagnosis({
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'telstra' },
    problem: 'installed_no_signal',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'no',
      roaming_enabled: 'no',
      restarted_device: 'yes',
      carrier_locked: 'unlocked',
      carrier_activation_status: 'active',
      volte_status: 'yes',
      is_traveling_abroad: 'home_country',
      location_scope: 'everywhere',
    },
  });

  assert.equal(domesticEval.id, 'domestic_network_registration_failed');
  assert.equal(domesticEval.category, 'Carrier/network registration problem');
});
