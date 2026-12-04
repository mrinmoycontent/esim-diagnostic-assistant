import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDiagnosis } from '../src/data/diagnosticRules';
import {
  buildDiagnosticDiagram,
  extractConfirmedFacts,
  extractPossibleCauses,
} from '../src/data/diagnosticDiagramData';
import type { DiagnosticSession } from '../src/types';

function makePixelOptusSession(
  answerOverrides: Record<string, string> = {}
): DiagnosticSession {
  return {
    device: { brand: 'google', model: 'Pixel 9' },
    provider: { providerId: 'optus' },
    problem: 'installed_no_signal',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'yes',
      location_scope: 'specific_spot',
      ...answerOverrides,
    },
  };
}

test('Pixel 9 / Optus with visible signal bars in basement/indoors/remote area never claims confirmed No Service or zero signal', () => {
  const session = makePixelOptusSession();
  const evaluation = evaluateDiagnosis(session);
  const diagram = buildDiagnosticDiagram(session, evaluation);
  const confirmedFacts = extractConfirmedFacts(session);
  const possibleCauses = extractPossibleCauses(session, evaluation);

  // 1. Distinct diagnosis for location-specific weak/intermittent reception
  assert.equal(evaluation.id, 'local_weak_intermittent_reception');
  assert.equal(evaluation.category, 'Network coverage problem');
  assert.equal(evaluation.confidence, 'Medium');
  assert.equal(evaluation.evidenceStrength, 'Medium');
  assert.match(evaluation.title, /Weak or Intermittent Reception/i);
  assert.match(evaluation.summaryReason, /signal bars are visible/i);
  assert.match(evaluation.summaryReason, /weak or intermittent reception/i);

  // 2. Never falsely claims confirmed No Service/SOS or zero signal across all sections
  const forbiddenClaims = [
    /You confirmed No Service\/SOS/i,
    /shows No Service\/SOS/i,
    /Device displays No Service, SOS Only, or zero signal bars/i,
    /No Service is reported only/i,
    /If No Service persists/i,
    /experiencing No Service/i,
    /troubleshooting No Service/i,
  ];

  const allTextBlocks = [
    evaluation.title,
    evaluation.summaryReason,
    ...evaluation.whyIdentified,
    ...confirmedFacts,
    ...possibleCauses,
    ...evaluation.solutionSteps.map((s) => `${s.title} ${s.instruction}`),
    ...(evaluation.troubleshootingPlan || []).map(
      (s) =>
        `${s.title} ${s.whatToCheck} ${s.expectedResult} ${s.ifItWorks} ${s.ifItDoesNotWork}`
    ),
    evaluation.escalationMessage || '',
    ...(evaluation.contextualWarnings || []).map((w) => `${w.title} ${w.message} ${w.detail || ''}`),
    diagram.flowTitle,
    diagram.flowSubtitle,
    diagram.branchBadge,
    diagram.branchExplanation,
    ...diagram.nodes.map((n) => `${n.title} ${n.detail} ${n.badge || ''}`),
  ];

  for (const text of allTextBlocks) {
    for (const pattern of forbiddenClaims) {
      assert.equal(
        pattern.test(text),
        false,
        `Unexpected No Service claim (${pattern}) found in: "${text}"`
      );
    }
  }

  // 3. Confirmed facts, possible causes, diagnosis, escalation, and diagram agree
  assert.ok(
    confirmedFacts.some((f) => /Signal bars \/ carrier indicator are visible/i.test(f)),
    'Confirmed facts must state signal bars are visible'
  );
  assert.ok(
    confirmedFacts.some((f) => /specific indoor, basement, or remote spot/i.test(f)),
    'Confirmed facts must include the specific indoor/basement/remote location scope'
  );
  assert.ok(
    possibleCauses.some((c) => /weak or intermittent reception/i.test(c)),
    'Possible causes must describe weak or intermittent reception'
  );
  assert.match(
    evaluation.escalationMessage || '',
    /weak or intermittent reception.*signal bars are visible/i
  );

  // Diagram node 1 must reflect visible signal bars (not "No Signal" / critical)
  const symptomNode = diagram.nodes.find((n) => n.id === 'nosig-1');
  assert.ok(symptomNode, 'Expected nosig-1 node in diagram');
  assert.equal(symptomNode.badge, 'Signal Bars Visible');
  assert.equal(symptomNode.status, 'attention');
  assert.match(symptomNode.detail, /Signal bars are reported as visible/i);
  assert.match(diagram.flowTitle, /Weak \/ Intermittent Reception/i);
  assert.match(diagram.branchBadge, /Weak \/ Intermittent Reception/i);

  // 4. Existing Do Not Delete eSIM warning is preserved
  const warningsText = (evaluation.contextualWarnings || [])
    .map((w) => `${w.title} ${w.message} ${w.detail || ''}`)
    .join(' | ');
  assert.match(warningsText, /Never delete an installed eSIM profile/i);
});

test('Pixel 9 / Optus genuine No Service (signal_bars = no) in basement/indoors/remote remains distinct from visible signal bars', () => {
  const session = makePixelOptusSession({ signal_bars: 'no' });
  const evaluation = evaluateDiagnosis(session);
  const diagram = buildDiagnosticDiagram(session, evaluation);
  const confirmedFacts = extractConfirmedFacts(session);

  assert.equal(evaluation.id, 'local_deadzone_signal_drop');
  assert.equal(evaluation.category, 'Network coverage problem');
  assert.match(evaluation.summaryReason, /shows No Service\/SOS/i);
  assert.ok(
    confirmedFacts.some((f) => /No Service, SOS Only, or zero signal bars/i.test(f)),
    'Genuine No Service must record zero signal bars in confirmed facts'
  );

  const symptomNode = diagram.nodes.find((n) => n.id === 'nosig-1');
  assert.ok(symptomNode);
  assert.equal(symptomNode.badge, 'No Signal');
  assert.equal(symptomNode.status, 'critical');
  assert.match(diagram.flowTitle, /No Service \/ SOS/i);

  const warningsText = (evaluation.contextualWarnings || [])
    .map((w) => `${w.title} ${w.message}`)
    .join(' | ');
  assert.match(warningsText, /Never delete an installed eSIM profile/i);
});
