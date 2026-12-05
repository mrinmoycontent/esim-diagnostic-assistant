import { WarningSeverity } from '../types';

export interface EmailReportSummaryInput {
  deviceDisplayName: string;
  osName: string;
  providerDisplayName: string;
  providerFullDisplayName: string;
  issueTitle: string;
  mostLikelyCause: string;
  category: string;
  severity?: WarningSeverity;
  recommendedNextAction: string;
  reportTitle?: string;
}

export interface ShareNavigatorLike {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data?: ShareData) => boolean;
}

export interface EmailReportShareResult {
  method: 'web_share' | 'mailto_fallback' | 'cancelled';
  filename: string;
  subject: string;
  body: string;
  mailtoUrl?: string;
}

export interface ShareOrEmailReportParams {
  summary: EmailReportSummaryInput;
  pdfBlob: Blob;
  pdfFilename: string;
  navigatorLike?: ShareNavigatorLike | null;
  downloadPdf: (blob: Blob, filename: string) => void;
  openMailto?: (mailtoUrl: string) => void;
}

const DEFAULT_REPORT_TITLE = 'eSIM Diagnostic Report';

export function formatSeverityForEmail(severity?: WarningSeverity): string {
  switch (severity) {
    case 'critical':
      return 'Critical Priority';
    case 'caution':
      return 'Caution Required';
    case 'info':
    default:
      return 'Informational';
  }
}

function truncateExcerpt(text: string, maxLength = 240): string {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 3).trimEnd()}...`;
}

/**
 * Builds the prefilled email subject containing the diagnostic report title,
 * device model, and provider name.
 */
export function buildEmailReportSubject(input: EmailReportSummaryInput): string {
  const title = input.reportTitle?.trim() || DEFAULT_REPORT_TITLE;
  return `${title} - ${input.deviceDisplayName} (${input.providerDisplayName})`;
}

/**
 * Builds a concise plain-text summary for sharing or prefilling a mailto: email body.
 * For mailto: fallback, explicitly instructs the user to attach the downloaded PDF
 * and never claims a PDF is already attached.
 */
export function buildEmailReportBody(
  input: EmailReportSummaryInput,
  options: {
    includeFallbackAttachmentNotice: boolean;
    pdfFilename: string;
  }
): string {
  const nextAction = truncateExcerpt(input.recommendedNextAction, 240);
  const lines = [
    `${input.reportTitle?.trim() || DEFAULT_REPORT_TITLE} Summary`,
    '',
    `Device: ${input.deviceDisplayName} (${input.osName})`,
    `Provider: ${input.providerFullDisplayName}`,
    `Reported Issue: ${input.issueTitle}`,
    `Most Likely Cause: ${input.mostLikelyCause} (${input.category})`,
    `Severity: ${formatSeverityForEmail(input.severity)}`,
    `Recommended Next Action: ${nextAction}`,
  ];

  if (options.includeFallbackAttachmentNotice) {
    lines.push(
      '',
      `Complete Report PDF: Please attach the downloaded file "${options.pdfFilename}" to this email before sending to include the full diagnostic report, flow diagram, and troubleshooting steps.`
    );
  }

  return lines.join('\n');
}

/**
 * Encodes subject and body into a recipient-free mailto: URI so the user
 * selects the recipient and sends manually in their email application.
 */
export function buildMailtoUrl(subject: string, body: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Checks whether the current browser supports sharing a PDF file via Web Share API.
 */
export function canSharePdfFile(
  navigatorLike: ShareNavigatorLike | null | undefined,
  file: File
): boolean {
  if (
    !navigatorLike ||
    typeof navigatorLike.share !== 'function' ||
    typeof navigatorLike.canShare !== 'function'
  ) {
    return false;
  }
  try {
    return navigatorLike.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/**
 * Opens the user's default email client using a transient mailto: anchor click
 * (does not use window.open and never sends an email automatically).
 */
export function openMailtoLink(mailtoUrl: string): void {
  if (typeof document === 'undefined') {
    throw new Error('Browser document environment is unavailable.');
  }
  const anchor = document.createElement('a');
  anchor.href = mailtoUrl;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

/**
 * Shares the generated diagnostic PDF via Web Share API when file sharing is
 * supported; otherwise downloads the PDF and opens the default email composer
 * via mailto: with a concise summary and clear reminder to attach the PDF.
 */
export async function shareOrEmailDiagnosticReport(
  params: ShareOrEmailReportParams
): Promise<EmailReportShareResult> {
  const {
    summary,
    pdfBlob,
    pdfFilename,
    downloadPdf,
    openMailto = openMailtoLink,
  } = params;
  const nav =
    params.navigatorLike !== undefined
      ? params.navigatorLike
      : typeof navigator !== 'undefined'
      ? (navigator as ShareNavigatorLike)
      : null;

  const subject = buildEmailReportSubject(summary);

  let pdfFile: File | null = null;
  if (typeof File !== 'undefined') {
    try {
      pdfFile = new File([pdfBlob], pdfFilename, { type: 'application/pdf' });
    } catch {
      pdfFile = null;
    }
  }

  if (pdfFile && canSharePdfFile(nav, pdfFile) && nav?.share) {
    const shareBody = buildEmailReportBody(summary, {
      includeFallbackAttachmentNotice: false,
      pdfFilename,
    });
    try {
      await nav.share({
        title: subject,
        text: shareBody,
        files: [pdfFile],
      });
      return {
        method: 'web_share',
        filename: pdfFilename,
        subject,
        body: shareBody,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return {
          method: 'cancelled',
          filename: pdfFilename,
          subject,
          body: shareBody,
        };
      }
      // Non-abort share errors (e.g., restricted iframe or OS policy) fall back cleanly below
    }
  }

  // Fallback: download the PDF and open the default email composer via mailto:
  downloadPdf(pdfBlob, pdfFilename);
  const fallbackBody = buildEmailReportBody(summary, {
    includeFallbackAttachmentNotice: true,
    pdfFilename,
  });
  const mailtoUrl = buildMailtoUrl(subject, fallbackBody);
  openMailto(mailtoUrl);

  return {
    method: 'mailto_fallback',
    filename: pdfFilename,
    subject,
    body: fallbackBody,
    mailtoUrl,
  };
}
