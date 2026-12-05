import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildEmailReportBody,
  buildEmailReportSubject,
  buildMailtoUrl,
  shareOrEmailDiagnosticReport,
  type EmailReportSummaryInput,
} from '../src/utils/emailReportShare';
import { generateDiagnosticReportPdf } from '../src/utils/pdfExport';
import { evaluateDiagnosis } from '../src/data/diagnosticRules';
import { DEVICE_BRANDS } from '../src/data/deviceData';
import { getProviderById } from '../src/data/providerData';
import { ESIM_ISSUES } from '../src/data/issuesData';
import { getQuestionsForIssue } from '../src/data/questionsData';
import type { DiagnosticSession } from '../src/types';

function createRealDiagnosticPdfFixture() {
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

  const evaluation = evaluateDiagnosis(session);
  const brandMeta = DEVICE_BRANDS.find((b) => b.id === 'google')!;
  const providerMeta = getProviderById('optus');
  const issueMeta = ESIM_ISSUES.find((i) => i.id === 'installed_no_signal')!;
  const questions = getQuestionsForIssue('installed_no_signal', session.answers);
  const planSteps = evaluation.troubleshootingPlan || [];

  const pdfResult = generateDiagnosticReportPdf({
    session,
    evaluation,
    questions,
    brandMeta,
    providerMeta,
    deviceDisplayName: 'Google Pixel 9',
    providerDisplayName: providerMeta.providerName,
    providerFullDisplayName: `${providerMeta.providerName} (${providerMeta.countryOrRegion})`,
    issueMeta,
    locationLabel: 'Domestic / Home Country',
    apnSummary: `${providerMeta.defaultApn} (Verified)`,
    generatedTimestamp: 'Dec 4, 2026, 09:55 PM',
    shouldShowDoNotDeleteWarning: true,
    sortedContextualWarnings: evaluation.contextualWarnings || [],
    confirmedFacts: evaluation.confirmedFacts || [],
    providerVerifiedFacts: evaluation.providerVerifiedFacts || [],
    possibleCauses: evaluation.possibleCauses || [],
    planSteps,
    isHomeDomesticSession: true,
    isTravelProvider: false,
    isAbroadSession: false,
  });

  const firstStep = planSteps[0];
  const summary: EmailReportSummaryInput = {
    deviceDisplayName: 'Google Pixel 9',
    osName: brandMeta.osName,
    providerDisplayName: providerMeta.providerName,
    providerFullDisplayName: `${providerMeta.providerName} (${providerMeta.countryOrRegion})`,
    issueTitle: issueMeta.title,
    mostLikelyCause: evaluation.title,
    category: evaluation.category,
    severity: evaluation.severity,
    recommendedNextAction: firstStep
      ? `${firstStep.title}: ${firstStep.whatToCheck}`
      : evaluation.summaryReason,
    reportTitle: 'eSIM Diagnostic Report',
  };

  return { pdfResult, summary, evaluation };
}

test('Email subject and body include all required diagnostic fields and honest mailto attachment wording', () => {
  const { summary, pdfResult } = createRealDiagnosticPdfFixture();

  const subject = buildEmailReportSubject(summary);
  assert.match(subject, /eSIM Diagnostic Report/);
  assert.match(subject, /Google Pixel 9/);
  assert.match(subject, /Optus/);

  const fallbackBody = buildEmailReportBody(summary, {
    includeFallbackAttachmentNotice: true,
    pdfFilename: pdfResult.filename,
  });

  assert.match(fallbackBody, /Device: Google Pixel 9/);
  assert.match(fallbackBody, /Provider: Optus/);
  assert.match(fallbackBody, /Reported Issue:/);
  assert.match(fallbackBody, /Most Likely Cause:/);
  assert.match(fallbackBody, /Severity: Caution Required/);
  assert.match(fallbackBody, /Recommended Next Action:/);
  assert.match(fallbackBody, /Please attach the downloaded file "esim-diagnostic-report\.pdf"/);

  // Never falsely claim a PDF is already attached in mailto fallback
  assert.equal(/PDF is attached|attached below|find attached/i.test(fallbackBody), false);

  const mailtoUrl = buildMailtoUrl(subject, fallbackBody);
  assert.ok(mailtoUrl.startsWith('mailto:?subject='), 'Mailto must leave recipient blank for user selection');
  assert.ok(mailtoUrl.includes('&body='));
  assert.ok(mailtoUrl.length < 1800, `Mailto URL should stay concise for email clients (got ${mailtoUrl.length})`);
});

test('Web Share API path shares generated PDF File directly when browser supports file sharing', async () => {
  const { pdfResult, summary } = createRealDiagnosticPdfFixture();
  assert.ok(pdfResult.blob.size > 1000);

  let sharedData: ShareData | null = null;
  let downloaded = false;
  let mailtoOpened: string | null = null;

  const result = await shareOrEmailDiagnosticReport({
    summary,
    pdfBlob: pdfResult.blob,
    pdfFilename: pdfResult.filename,
    navigatorLike: {
      canShare: (data) => Boolean(data?.files && data.files.length === 1),
      share: async (data) => {
        sharedData = data;
      },
    },
    downloadPdf: () => {
      downloaded = true;
    },
    openMailto: (url) => {
      mailtoOpened = url;
    },
  });

  assert.equal(result.method, 'web_share');
  assert.equal(downloaded, false, 'Should not force PDF download when Web Share succeeded');
  assert.equal(mailtoOpened, null, 'Should not open mailto when Web Share succeeded');
  assert.ok(sharedData !== null);
  const captured = sharedData as ShareData;
  assert.equal(captured.title, buildEmailReportSubject(summary));
  assert.ok(captured.files && captured.files.length === 1);
  assert.equal(captured.files[0].name, 'esim-diagnostic-report.pdf');
  assert.equal(captured.files[0].type, 'application/pdf');
  assert.equal(captured.files[0].size, pdfResult.blob.size);
  assert.match(captured.text || '', /Recommended Next Action:/);
  assert.equal(/Please attach the downloaded file/i.test(captured.text || ''), false);
});

test('Web Share AbortError cancels cleanly without triggering fallback download or mailto', async () => {
  const { pdfResult, summary } = createRealDiagnosticPdfFixture();

  let downloaded = false;
  let mailtoOpened = false;

  const result = await shareOrEmailDiagnosticReport({
    summary,
    pdfBlob: pdfResult.blob,
    pdfFilename: pdfResult.filename,
    navigatorLike: {
      canShare: () => true,
      share: async () => {
        const abortErr = new Error('User cancelled share');
        abortErr.name = 'AbortError';
        throw abortErr;
      },
    },
    downloadPdf: () => {
      downloaded = true;
    },
    openMailto: () => {
      mailtoOpened = true;
    },
  });

  assert.equal(result.method, 'cancelled');
  assert.equal(downloaded, false);
  assert.equal(mailtoOpened, false);
});

test('Fallback downloads generated PDF and opens mailto composer when file sharing is unsupported', async () => {
  const { pdfResult, summary } = createRealDiagnosticPdfFixture();

  let downloadedFilename: string | null = null;
  let downloadedSize = 0;
  let openedMailtoUrl: string | null = null;

  const result = await shareOrEmailDiagnosticReport({
    summary,
    pdfBlob: pdfResult.blob,
    pdfFilename: pdfResult.filename,
    navigatorLike: {
      canShare: () => false,
      share: async () => {
        throw new Error('Should not be called when canShare returns false');
      },
    },
    downloadPdf: (blob, filename) => {
      downloadedSize = blob.size;
      downloadedFilename = filename;
    },
    openMailto: (url) => {
      openedMailtoUrl = url;
    },
  });

  assert.equal(result.method, 'mailto_fallback');
  assert.equal(downloadedFilename, 'esim-diagnostic-report.pdf');
  assert.equal(downloadedSize, pdfResult.blob.size);
  assert.ok(openedMailtoUrl && openedMailtoUrl.startsWith('mailto:?subject='));

  const decodedUrl = decodeURIComponent(openedMailtoUrl);
  assert.match(decodedUrl, /Google Pixel 9/);
  assert.match(decodedUrl, /Optus/);
  assert.match(decodedUrl, /Severity: Caution Required/);
  assert.match(decodedUrl, /Please attach the downloaded file "esim-diagnostic-report\.pdf"/);
  assert.equal(/PDF is attached/i.test(decodedUrl), false);
});

test('ReportView exposes Email Report and Print Diagnosis buttons while preserving Copy, Download PDF, and A4 print CSS', () => {
  const reportViewSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ReportView.tsx'),
    'utf8'
  );
  const cssSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/index.css'),
    'utf8'
  );

  assert.match(reportViewSource, /id="copy-full-report-btn"/);
  assert.match(reportViewSource, /id="download-report-pdf-btn"/);
  assert.match(reportViewSource, /id="email-report-btn"/);
  assert.match(reportViewSource, /<span>Email Report<\/span>/);
  assert.match(reportViewSource, /id="print-report-btn"/);
  assert.match(reportViewSource, /<span>Print Diagnosis<\/span>/);
  assert.match(reportViewSource, /window\.print\(\)/);
  assert.match(reportViewSource, /no-print/);
  assert.match(cssSource, /size:\s*A4 portrait/);
  assert.match(cssSource, /\.no-print\s*\{\s*display:\s*none\s*!important;/);
});
