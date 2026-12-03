import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { evaluateDiagnosis } from '../src/data/diagnosticRules';
import { getProviderById } from '../src/data/providerData';
import { PROVIDER_SUPPORT_DIRECTORY } from '../src/data/providerSupportDirectory';
import {
  HELP_CENTRE_CATEGORIES,
  HELP_CENTRE_FAQS,
  HELP_CENTRE_SAFETY_WARNINGS,
} from '../src/data/helpCentreData';
import { DEVICE_BRANDS } from '../src/data/deviceData';
import { ESIM_ISSUES } from '../src/data/issuesData';
import { DIAGNOSTIC_QUESTIONS } from '../src/data/questionsData';
import {
  generateDiagnosticReportPdf,
  generateHelpGuidePdf,
} from '../src/utils/pdfExport';
import type { DiagnosticSession } from '../src/types';

/**
 * Inflates FlateDecode streams inside a jsPDF-generated PDF buffer so tests
 * can assert that all expected headings, FAQs, steps, and contacts exist as real selectable text.
 */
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

    // Collect string literals inside parentheses (jsPDF escapes \(, \), \\)
    const strRegex = /\(((?:\\.|[^\\()])*)\)/g;
    let strMatch: RegExpExecArray | null;
    while ((strMatch = strRegex.exec(decodedText)) !== null) {
      const inner = strMatch[1]
        .replace(/\\\(/g, '(')
        .replace(/\\\)/g, ')')
        .replace(/\\\\/g, '\\');
      chunks.push(inner);
    }
  }

  return chunks.join(' ').replace(/\s+/g, ' ');
}

function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

test('Source codebase contains zero Skype references, zero invented Default Voice & SMS Line setting, and zero outdated SMS thread-deletion instructions', () => {
  const files = collectSourceFiles(path.resolve(process.cwd(), 'src'));
  assert.ok(files.length > 10);
  for (const filePath of files) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.ok(
      !/skype/i.test(content),
      `Unexpected retired Skype reference in ${filePath}`
    );
    assert.ok(
      !content.includes('Default Voice & SMS Line'),
      `Unexpected invented "Default Voice & SMS Line" setting in ${filePath}`
    );
    assert.ok(
      !/cannot switch lines/i.test(content),
      `Unexpected outdated SMS thread restriction in ${filePath}`
    );
    assert.ok(
      !/delete the old SMS/i.test(content),
      `Unexpected outdated SMS thread-deletion instruction in ${filePath}`
    );
    assert.ok(
      !/mid-conversation/i.test(content),
      `Unexpected outdated mid-conversation claim in ${filePath}`
    );
  }
});

test('Optus support directory and APN record use official targeted URLs without contradictory Toll-Free badge', () => {
  const optusProvider = getProviderById('optus');
  assert.equal(optusProvider.defaultApn, 'yesinternet');
  assert.equal(optusProvider.apnStatus, 'verified');
  assert.equal(
    optusProvider.apnRecord?.sourceUrl,
    'https://optus.com.au/support/answer/mobile_apns_technical_settings_1378'
  );

  const optusDir = PROVIDER_SUPPORT_DIRECTORY.optus;
  assert.ok(optusDir);
  assert.equal(optusDir.officialSupportWebsite, 'https://www.optus.com.au/support');
  assert.equal(
    optusDir.complaintsEscalationItem?.sourceUrl,
    'https://optus.com.au/support/feedback-and-complaints'
  );
  assert.ok(
    optusDir.complaintsEscalation?.includes('complaints@optus.com.au'),
    'Optus complaints email should remain intact'
  );
  assert.ok(
    optusDir.complaintsEscalation?.includes('https://optus.com.au/support/feedback-and-complaints'),
    'Optus complaints value should reference official feedback-and-complaints URL'
  );

  const domestic = optusDir.customerCarePhone?.find((c) => c.number === '133 937');
  assert.ok(domestic, 'Expected Optus domestic number 133 937');
  assert.equal(domestic.sourceUrl, 'https://optus.com.au/support/feedback-and-complaints');

  const intl = optusDir.internationalRoamingSupport?.find(
    (c) => c.number === '+61 2 8082 5678'
  );
  assert.ok(intl, 'Expected Optus international number +61 2 8082 5678');
  assert.equal(intl.sourceUrl, 'https://www.optus.com.au/prepaid/roaming');
  assert.equal(
    intl.isTollFree,
    false,
    'International Optus number must NOT be marked isTollFree: true when standard international rates apply from non-Optus phones'
  );
  assert.match(intl.callingConditions || '', /roaming-activated Optus mobile service/i);
  assert.match(intl.callingConditions || '', /standard international rates/i);
});

test('User-reported Data-Only answer yields Medium evidence, unverified phrasing, iPhone official Dual-SIM guidance, and conditional escalation', () => {
  const session: DiagnosticSession = {
    device: { brand: 'apple', model: 'iPhone 15 Pro' },
    provider: { providerId: 'optus', countryCode: 'AU', countryName: 'Australia' },
    problem: 'sms_doesnt_work',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'yes',
      plan_voice_capability: 'data_only',
      volte_status: 'yes',
      restarted_device: 'yes',
      carrier_activation_status: 'active',
      is_traveling_abroad: 'home_country',
    },
  };

  const evalResult = evaluateDiagnosis(session);
  assert.equal(evalResult.id, 'data_only_plan_voice_sms_not_supported');
  assert.equal(evalResult.evidenceStrength, 'Medium');
  assert.equal(evalResult.confidence, 'Medium');

  assert.ok(
    evalResult.summaryReason.includes(
      'Based on your answer, this eSIM appears to be a data-only package. It may not support traditional carrier voice calls or SMS. Check your purchase confirmation to verify the package inclusions.'
    ),
    'Missing required user-reported data-only honesty wording'
  );
  assert.match(evalResult.summaryReason, /signal bars only confirm radio reception/i);

  const combinedText = JSON.stringify(evalResult);
  assert.match(combinedText, /Default Voice Line/);
  assert.match(combinedText, /open the conversation in Messages/i);
  assert.match(combinedText, /tap the current phone number displayed near the top/i);
  assert.match(combinedText, /select the other number/i);
  assert.match(combinedText, /select the number before sending/i);
  assert.match(combinedText, /iMessage send-and-receive identities/i);
  assert.match(combinedText, /OTP/i);
  assert.ok(!/skype/i.test(combinedText));
  assert.ok(!combinedText.includes('Default Voice & SMS Line'));
  assert.ok(!/cannot switch lines/i.test(combinedText));
  assert.ok(!/delete the old SMS/i.test(combinedText));

  // Confirmed Facts clearly marked user-reported; Possible Causes explicitly mark unverified status
  assert.ok(
    (evalResult.confirmedFacts || []).some((f) =>
      /user-reported plan type.*not independently verified/i.test(f)
    )
  );
  assert.ok(
    (evalResult.possibleCauses || []).some((c) => /not been verified/i.test(c))
  );
  assert.match(
    evalResult.whenToEscalate || '',
    /only if your purchase confirmation shows/i
  );

  // Strict sequential step numbering
  const solNumbers = evalResult.solutionSteps.map((s) => s.stepNumber);
  assert.deepEqual(
    solNumbers,
    evalResult.solutionSteps.map((_, i) => i + 1)
  );
  const planNumbers = (evalResult.troubleshootingPlan || []).map((s) => s.stepNumber);
  assert.deepEqual(
    planNumbers,
    (evalResult.troubleshootingPlan || []).map((_, i) => i + 1)
  );
});

test('Help Guide PDF generator outputs a valid A4 multi-page PDF with selectable safety rules, all 6 categories, and all FAQs', async () => {
  const result = generateHelpGuidePdf();
  assert.equal(result.filename, 'esim-help-guide.pdf');
  assert.equal(result.blob.type, 'application/pdf');

  const bytes = Buffer.from(await result.blob.arrayBuffer());
  assert.ok(bytes.length > 5000, `Expected substantial PDF size, got ${bytes.length}`);
  assert.equal(bytes.subarray(0, 5).toString('ascii'), '%PDF-');

  const pdfText = extractPdfTextFromBuffer(bytes);
  assert.match(pdfText, /Customer Help Guide & FAQs/);
  assert.match(pdfText, /Page 1 of \d+/);

  for (const warn of HELP_CENTRE_SAFETY_WARNINGS) {
    assert.ok(pdfText.includes(warn.title), `Help PDF missing warning title: ${warn.title}`);
  }
  for (const cat of HELP_CENTRE_CATEGORIES) {
    assert.ok(
      pdfText.includes(cat.title.toUpperCase()),
      `Help PDF missing category: ${cat.title}`
    );
  }
  for (const faq of HELP_CENTRE_FAQS) {
    assert.ok(pdfText.includes(faq.question), `Help PDF missing FAQ: ${faq.question}`);
  }
});

test('Diagnostic Report PDF generator outputs valid selectable A4 PDF with confirmed facts, possible causes, sequential steps, and Optus directory without false Toll-Free badge', async () => {
  const session: DiagnosticSession = {
    device: { brand: 'apple', model: 'iPhone 15 Pro' },
    provider: { providerId: 'optus', countryCode: 'AU', countryName: 'Australia' },
    problem: 'sms_doesnt_work',
    location: 'home_country',
    answers: {
      esim_installed: 'yes',
      esim_enabled: 'yes',
      signal_bars: 'yes',
      plan_voice_capability: 'data_only',
      volte_status: 'yes',
      restarted_device: 'yes',
      carrier_activation_status: 'active',
      is_traveling_abroad: 'home_country',
    },
  };

  const evaluation = evaluateDiagnosis(session);
  const providerMeta = getProviderById('optus');
  const brandMeta = DEVICE_BRANDS.find((b) => b.id === 'apple')!;
  const issueMeta = ESIM_ISSUES.find((i) => i.id === 'sms_doesnt_work')!;
  const questions = DIAGNOSTIC_QUESTIONS.filter(
    (q) => !q.applicableIssues || q.applicableIssues.includes('sms_doesnt_work')
  );
  const planSteps = (evaluation.troubleshootingPlan || []).map((s, idx) => ({
    ...s,
    stepNumber: idx + 1,
  }));

  const pdfRes = generateDiagnosticReportPdf({
    session,
    evaluation,
    questions,
    brandMeta,
    providerMeta,
    deviceDisplayName: 'Apple iPhone 15 Pro',
    providerDisplayName: 'Optus',
    providerFullDisplayName: 'Optus (Australia)',
    issueMeta,
    locationLabel: 'Domestic / Home Country',
    apnSummary: 'yesinternet (Verified)',
    generatedTimestamp: 'Dec 3, 2026, 01:15 PM',
    shouldShowDoNotDeleteWarning: false,
    sortedContextualWarnings: evaluation.contextualWarnings || [],
    confirmedFacts: evaluation.confirmedFacts || [],
    possibleCauses: evaluation.possibleCauses || [],
    planSteps,
    isHomeDomesticSession: true,
    isTravelProvider: false,
    isAbroadSession: false,
  });

  assert.equal(pdfRes.filename, 'esim-diagnostic-report.pdf');
  const bytes = Buffer.from(await pdfRes.blob.arrayBuffer());
  assert.ok(bytes.length > 5000);
  assert.equal(bytes.subarray(0, 5).toString('ascii'), '%PDF-');

  const pdfText = extractPdfTextFromBuffer(bytes);
  assert.match(pdfText, /ESIM DIAGNOSTIC REPORT/i);
  assert.match(pdfText, /CONFIRMED FACTS \(REPORTED DIRECTLY BY YOU\)/i);
  assert.match(pdfText, /POSSIBLE CAUSES \(NEEDS VERIFICATION\)/i);
  assert.match(pdfText, /RECOMMENDED TROUBLESHOOTING STEPS/i);
  assert.match(pdfText, /Step 1:/);
  assert.match(pdfText, /Step 2:/);
  assert.match(pdfText, /Step 3:/);
  assert.match(pdfText, /Step 4:/);
  assert.match(pdfText, /133 937/);
  assert.match(pdfText, /\+61 2 8082 5678/);
  assert.match(pdfText, /open the conversation in Messages/i);
  assert.match(pdfText, /tap the current phone number displayed near the top/i);
  assert.match(pdfText, /select the other number/i);
  assert.ok(!pdfText.includes('[Toll-Free]'));
  assert.ok(!/skype/i.test(pdfText));
  assert.ok(!pdfText.includes('Default Voice & SMS Line'));
  assert.ok(!/cannot switch lines/i.test(pdfText));
  assert.ok(!/delete the old SMS/i.test(pdfText));
});
