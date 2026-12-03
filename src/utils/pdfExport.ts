import { jsPDF } from 'jspdf';
import {
  HELP_CENTRE_CATEGORIES,
  HELP_CENTRE_FAQS,
  HELP_CENTRE_SAFETY_WARNINGS,
} from '../data/helpCentreData';
import { buildDiagnosticDiagram } from '../data/diagnosticDiagramData';
import { SAFE_DEFAULT_DELETE_WARNING } from '../data/activationPolicies';
import {
  DeviceBrandOption,
  DiagnosticEvaluation,
  DiagnosticQuestion,
  DiagnosticSession,
  DiagnosticWarningItem,
  EsimProviderOption,
  IssueOption,
  TroubleshootingStep,
} from '../types';

export interface GeneratedPdfResult {
  blob: Blob;
  filename: string;
}

export interface DiagnosticReportPdfInput {
  session: DiagnosticSession;
  evaluation: DiagnosticEvaluation;
  questions: DiagnosticQuestion[];
  brandMeta: DeviceBrandOption;
  providerMeta: EsimProviderOption;
  deviceDisplayName: string;
  providerDisplayName: string;
  providerFullDisplayName: string;
  issueMeta: IssueOption;
  locationLabel: string;
  apnSummary: string;
  generatedTimestamp: string;
  shouldShowDoNotDeleteWarning: boolean;
  sortedContextualWarnings: DiagnosticWarningItem[];
  confirmedFacts: string[];
  providerVerifiedFacts?: string[];
  possibleCauses: string[];
  planSteps: TroubleshootingStep[];
  isHomeDomesticSession: boolean;
  isTravelProvider: boolean;
  isAbroadSession: boolean;
}

type RGB = [number, number, number];

const COLORS = {
  navy: [15, 23, 42] as RGB,
  blue: [37, 99, 235] as RGB,
  blueSoft: [239, 246, 255] as RGB,
  slate700: [51, 65, 85] as RGB,
  slate500: [100, 116, 139] as RGB,
  slate300: [203, 213, 225] as RGB,
  slate100: [241, 245, 249] as RGB,
  rose: [190, 18, 60] as RGB,
  roseSoft: [255, 241, 242] as RGB,
  amber: [180, 83, 9] as RGB,
  amberSoft: [255, 251, 235] as RGB,
  emerald: [4, 120, 87] as RGB,
  emeraldSoft: [236, 253, 245] as RGB,
  white: [255, 255, 255] as RGB,
};

/**
 * Normalizes arrows, curly quotes, dashes, and unsupported glyphs to clean
 * WinAnsi-safe text so Helvetica renders crisp selectable characters in all PDF viewers.
 */
export function sanitizePdfText(raw: string): string {
  return String(raw || '')
    .replace(/\u2192|\u27A1|\u25B8/g, ' -> ')
    .replace(/\u2190/g, ' <- ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\xA1-\xFF\n]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function getSeverityAccent(severity?: string): { bar: RGB; fill: RGB; text: RGB } {
  if (severity === 'critical') {
    return { bar: COLORS.rose, fill: COLORS.roseSoft, text: COLORS.rose };
  }
  if (severity === 'caution') {
    return { bar: COLORS.amber, fill: COLORS.amberSoft, text: COLORS.amber };
  }
  return { bar: COLORS.blue, fill: COLORS.blueSoft, text: COLORS.blue };
}

/**
 * Shared A4 portrait PDF layout engine with automatic page breaks, wrapped typography,
 * bordered callout cards, section headings, and page numbering.
 */
class A4PdfBuilder {
  public readonly doc: jsPDF;
  public readonly pageWidth = 210;
  public readonly pageHeight = 297;
  public readonly margin = 14;
  public readonly contentWidth = 182;
  public readonly bottomLimit = 278;
  public y = 16;

  constructor(title: string, subject: string) {
    this.doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });
    this.doc.setProperties({
      title: sanitizePdfText(title),
      subject: sanitizePdfText(subject),
      creator: 'eSIM Diagnostic Assistant',
    });
    this.doc.setFont('helvetica', 'normal');
  }

  public ensureSpace(neededHeight: number): void {
    if (this.y + neededHeight > this.bottomLimit) {
      this.doc.addPage();
      this.y = 16;
    }
  }

  public addHeaderBanner(title: string, subtitle: string, rightTag?: string): void {
    const cleanTitle = sanitizePdfText(title);
    const cleanSubtitle = sanitizePdfText(subtitle);
    const cleanTag = rightTag ? sanitizePdfText(rightTag) : '';

    this.doc.setFillColor(...COLORS.navy);
    this.doc.roundedRect(this.margin, this.y, this.contentWidth, 21, 2.5, 2.5, 'F');

    this.doc.setTextColor(...COLORS.white);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(13);
    const titleLines = this.doc.splitTextToSize(cleanTitle, this.contentWidth - 8);
    this.doc.text(titleLines[0] || cleanTitle, this.margin + 4, this.y + 8);

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(8.5);
    this.doc.setTextColor(203, 213, 225);
    const subLines = this.doc.splitTextToSize(cleanSubtitle, this.contentWidth - (cleanTag ? 52 : 8));
    this.doc.text(subLines[0] || cleanSubtitle, this.margin + 4, this.y + 15.5);

    if (cleanTag) {
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(8);
      this.doc.setTextColor(147, 197, 253);
      this.doc.text(cleanTag, this.margin + this.contentWidth - 4, this.y + 15.5, {
        align: 'right',
      });
    }

    this.doc.setTextColor(...COLORS.navy);
    this.y += 26;
  }

  public addSectionHeading(heading: string, subheading?: string, minFollowingSpace = 24): void {
    this.ensureSpace(minFollowingSpace + 3);
    this.y += 2.5;
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(10.5);
    this.doc.setTextColor(...COLORS.navy);
    this.doc.text(sanitizePdfText(heading).toUpperCase(), this.margin, this.y);
    this.y += 1.8;

    this.doc.setDrawColor(...COLORS.blue);
    this.doc.setLineWidth(0.5);
    this.doc.line(this.margin, this.y, this.margin + this.contentWidth, this.y);
    this.y += 4;

    if (subheading) {
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(8.5);
      this.doc.setTextColor(...COLORS.slate500);
      const lines = this.doc.splitTextToSize(sanitizePdfText(subheading), this.contentWidth);
      this.doc.text(lines, this.margin, this.y);
      this.y += lines.length * 4 + 2;
    }
    this.doc.setTextColor(...COLORS.navy);
  }

  public addWrappedText(
    text: string,
    options?: {
      fontSize?: number;
      bold?: boolean;
      color?: RGB;
      indent?: number;
      spacingAfter?: number;
    }
  ): void {
    const fontSize = options?.fontSize ?? 9.5;
    const bold = options?.bold ?? false;
    const color = options?.color ?? COLORS.slate700;
    const indent = options?.indent ?? 0;
    const lineHeight = fontSize * 0.45;

    this.doc.setFont('helvetica', bold ? 'bold' : 'normal');
    this.doc.setFontSize(fontSize);
    this.doc.setTextColor(...color);

    const lines: string[] = this.doc.splitTextToSize(
      sanitizePdfText(text),
      this.contentWidth - indent
    );

    for (const line of lines) {
      this.ensureSpace(lineHeight + 2);
      this.doc.text(line, this.margin + indent, this.y);
      this.y += lineHeight;
    }
    this.y += options?.spacingAfter ?? 2;
    this.doc.setTextColor(...COLORS.navy);
  }

  public addBulletList(items: string[], bulletColor: RGB = COLORS.blue): void {
    for (const item of items) {
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(9);
      const lines: string[] = this.doc.splitTextToSize(
        sanitizePdfText(item),
        this.contentWidth - 6
      );
      const blockHeight = Math.max(lines.length * 4.2 + 1.5, 5.5);
      this.ensureSpace(blockHeight);

      this.doc.setFillColor(...bulletColor);
      this.doc.circle(this.margin + 1.8, this.y - 1.1, 0.8, 'F');

      this.doc.setTextColor(...COLORS.slate700);
      this.doc.text(lines, this.margin + 5, this.y);
      this.y += lines.length * 4.2 + 1.6;
    }
    this.y += 1.5;
  }

  public addCalloutCard(params: {
    title: string;
    body: string;
    detail?: string;
    severity?: string;
    accentOverride?: { bar: RGB; fill: RGB; text: RGB };
  }): void {
    const accent = params.accentOverride || getSeverityAccent(params.severity);
    const innerWidth = this.contentWidth - 8;

    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(9.5);
    const titleLines: string[] = this.doc.splitTextToSize(
      sanitizePdfText(params.title),
      innerWidth
    );

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(8.8);
    const bodyLines: string[] = this.doc.splitTextToSize(
      sanitizePdfText(params.body),
      innerWidth
    );

    const detailLines: string[] = params.detail
      ? this.doc.splitTextToSize(sanitizePdfText(params.detail), innerWidth)
      : [];

    const height =
      titleLines.length * 4.4 +
      bodyLines.length * 4.1 +
      (detailLines.length > 0 ? detailLines.length * 3.9 + 1.5 : 0) +
      8;

    if (height < this.bottomLimit - 24) {
      this.ensureSpace(height + 2);
    } else {
      this.ensureSpace(22);
    }

    const startY = this.y;
    const drawHeight = Math.min(height, this.bottomLimit - startY);

    this.doc.setFillColor(...accent.fill);
    this.doc.setDrawColor(...COLORS.slate300);
    this.doc.setLineWidth(0.25);
    this.doc.roundedRect(this.margin, startY, this.contentWidth, drawHeight, 1.5, 1.5, 'FD');

    this.doc.setFillColor(...accent.bar);
    this.doc.rect(this.margin, startY, 1.8, drawHeight, 'F');

    let cy = startY + 5;
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(...accent.text);
    this.doc.text(titleLines, this.margin + 4.5, cy);
    cy += titleLines.length * 4.4 + 0.5;

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(8.8);
    this.doc.setTextColor(...COLORS.navy);
    this.doc.text(bodyLines, this.margin + 4.5, cy);
    cy += bodyLines.length * 4.1;

    if (detailLines.length > 0) {
      cy += 1.2;
      this.doc.setFontSize(8.2);
      this.doc.setTextColor(...COLORS.slate700);
      this.doc.text(detailLines, this.margin + 4.5, cy);
    }

    this.y = startY + height + 3.5;
    this.doc.setTextColor(...COLORS.navy);
  }

  public addKeyValueRows(rows: Array<[string, string]>): void {
    for (const [label, value] of rows) {
      const cleanLabel = `${sanitizePdfText(label)}:`;
      const cleanValue = sanitizePdfText(value);
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(8.8);
      const valLines: string[] = this.doc.splitTextToSize(cleanValue, this.contentWidth - 46);
      const rowHeight = Math.max(valLines.length * 4 + 2, 5.5);
      this.ensureSpace(rowHeight);

      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(8.8);
      this.doc.setTextColor(...COLORS.slate500);
      this.doc.text(cleanLabel, this.margin, this.y);

      this.doc.setFont('helvetica', 'normal');
      this.doc.setTextColor(...COLORS.navy);
      this.doc.text(valLines, this.margin + 44, this.y);

      this.y += valLines.length * 4 + 1.8;
    }
    this.y += 2;
  }

  public finalize(leftFooter: string): Blob {
    const totalPages = this.doc.getNumberOfPages();
    const cleanFooter = sanitizePdfText(leftFooter);

    for (let page = 1; page <= totalPages; page++) {
      this.doc.setPage(page);
      this.doc.setDrawColor(...COLORS.slate300);
      this.doc.setLineWidth(0.25);
      this.doc.line(this.margin, 285, this.margin + this.contentWidth, 285);

      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(8);
      this.doc.setTextColor(...COLORS.slate500);
      this.doc.text(cleanFooter, this.margin, 289.5);
      this.doc.text(`Page ${page} of ${totalPages}`, this.margin + this.contentWidth, 289.5, {
        align: 'right',
      });
    }

    const arrayBuffer = this.doc.output('arraybuffer');
    return new Blob([arrayBuffer], { type: 'application/pdf' });
  }
}

/**
 * Generates an A4 multi-page selectable-text PDF containing the full Help Centre
 * safety rules, all 6 categories, and every FAQ entry regardless of screen filters.
 */
export function generateHelpGuidePdf(): GeneratedPdfResult {
  const generatedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const pdf = new A4PdfBuilder(
    'eSIM Diagnostic Assistant - Customer Help Guide & FAQs',
    'Complete offline customer help guide covering installation, QR codes, network registration, APN, roaming, travel eSIMs, and support.'
  );

  pdf.addHeaderBanner(
    'eSIM Diagnostic Assistant - Customer Help Guide & FAQs',
    `Safe eSIM Troubleshooting & Roaming Practices | ${HELP_CENTRE_FAQS.length} Topics | ${HELP_CENTRE_CATEGORIES.length} Categories`,
    `Generated: ${generatedDate}`
  );

  pdf.addSectionHeading(
    'Key eSIM Safety & Accuracy Rules',
    'Always follow these safeguards before changing eSIM settings or deleting any profile.',
    32
  );

  for (const warning of HELP_CENTRE_SAFETY_WARNINGS) {
    pdf.addCalloutCard({
      title: `[${warning.severity.toUpperCase()}] ${warning.title}`,
      body: warning.message,
      severity: warning.severity,
    });
  }

  pdf.y += 2;

  for (const category of HELP_CENTRE_CATEGORIES) {
    const items = HELP_CENTRE_FAQS.filter((faq) => faq.categoryId === category.id);
    if (items.length === 0) continue;

    // Keep category heading together with its first question/answer
    pdf.addSectionHeading(category.title, category.description, 42);

    for (const item of items) {
      pdf.addCalloutCard({
        title: item.question,
        body: item.answer,
        detail: item.safetyNote ? `Safety Note: ${item.safetyNote}` : undefined,
        accentOverride: {
          bar: item.safetyNote ? COLORS.amber : COLORS.blue,
          fill: COLORS.slate100,
          text: COLORS.navy,
        },
      });
    }

    pdf.y += 1.5;
  }

  const blob = pdf.finalize(
    'eSIM Diagnostic Assistant | Local Browser Help Guide | Verify carrier-specific plans in official portals'
  );

  return {
    blob,
    filename: 'esim-help-guide.pdf',
  };
}

/**
 * Generates an A4 multi-page selectable-text PDF matching the full Diagnostic Report
 * screen (evaluation, warnings, confirmed user-reported facts vs possible causes,
 * flow summary, audit trail, sequentially numbered steps, escalation, and provider directory).
 */
export function generateDiagnosticReportPdf(
  input: DiagnosticReportPdfInput
): GeneratedPdfResult {
  const {
    session,
    evaluation,
    questions,
    brandMeta,
    providerMeta,
    deviceDisplayName,
    providerDisplayName,
    providerFullDisplayName,
    issueMeta,
    locationLabel,
    apnSummary,
    generatedTimestamp,
    shouldShowDoNotDeleteWarning,
    sortedContextualWarnings,
    confirmedFacts,
    providerVerifiedFacts = evaluation.providerVerifiedFacts || [],
    possibleCauses,
    planSteps,
    isHomeDomesticSession,
    isTravelProvider,
    isAbroadSession,
  } = input;

  const normalizedSteps = planSteps.map((step, index) => ({
    ...step,
    stepNumber: index + 1,
  }));

  const pdf = new A4PdfBuilder(
    `eSIM Diagnostic Report - ${providerDisplayName}`,
    `Diagnostic report for ${deviceDisplayName} on ${providerDisplayName}`
  );

  pdf.addHeaderBanner(
    'eSIM Diagnostic Report',
    `${deviceDisplayName} | ${providerFullDisplayName} | ${issueMeta.title}`,
    `Generated: ${generatedTimestamp}`
  );

  // 1. Device, Network & Configuration Matrix
  pdf.addSectionHeading('Device & Service Configuration Summary');
  pdf.addKeyValueRows([
    ['Device Brand & Model', `${deviceDisplayName} (${brandMeta.osName})`],
    [
      'eSIM Provider & Host',
      `${providerFullDisplayName} | Host: ${providerMeta.hostNetwork || 'Standard Carrier'} (${providerMeta.providerType})`,
    ],
    ['APN Status', apnSummary],
    ['Location Context', locationLabel],
    ['Reported Symptom', issueMeta.title],
    [
      'Evidence Strength',
      `${evaluation.evidenceStrength || 'High'} Evidence${
        evaluation.severity ? ` | Severity: ${evaluation.severity.toUpperCase()}` : ''
      }`,
    ],
  ]);

  // 2. Warnings & Safety Alerts
  if (
    shouldShowDoNotDeleteWarning ||
    sortedContextualWarnings.length > 0 ||
    evaluation.severity === 'critical'
  ) {
    pdf.addSectionHeading('Warnings & Safety Alerts', undefined, 30);

    if (shouldShowDoNotDeleteWarning) {
      pdf.addCalloutCard({
        title: '[CRITICAL] DO NOT DELETE YOUR eSIM PROFILE',
        body: SAFE_DEFAULT_DELETE_WARNING,
        detail:
          providerMeta.activationPolicy?.reinstallPolicySummary ||
          `Only remove or reinstall an eSIM if ${providerDisplayName} support explicitly instructs you to and you have verified their reinstallation/reissue policy.`,
        severity: 'critical',
      });
    }

    for (const warning of sortedContextualWarnings) {
      const heading = warning.stepNumber
        ? `[${warning.severity.toUpperCase()}] ${warning.title} (See Step ${warning.stepNumber})`
        : `[${warning.severity.toUpperCase()}] ${warning.title}`;
      pdf.addCalloutCard({
        title: heading,
        body: warning.message,
        detail: warning.detail,
        severity: warning.severity,
      });
    }

    if (
      sortedContextualWarnings.length === 0 &&
      !shouldShowDoNotDeleteWarning &&
      evaluation.severity === 'critical'
    ) {
      pdf.addCalloutCard({
        title: `[CRITICAL] ${evaluation.title}`,
        body: evaluation.summaryReason,
        severity: 'critical',
      });
    }
  }

  // 3. Most Likely Cause & Why Identified
  pdf.addSectionHeading(
    `Most Likely Cause (${evaluation.category})`,
    undefined,
    30
  );
  pdf.addWrappedText(evaluation.title, {
    fontSize: 11,
    bold: true,
    color: COLORS.navy,
    spacingAfter: 2,
  });
  pdf.addWrappedText(evaluation.summaryReason, {
    fontSize: 9.2,
    color: COLORS.slate700,
    spacingAfter: 3,
  });

  if (evaluation.whyIdentified.length > 0) {
    pdf.addWrappedText('Why Identified:', {
      fontSize: 9.2,
      bold: true,
      color: COLORS.navy,
      spacingAfter: 1.5,
    });
    pdf.addBulletList(evaluation.whyIdentified, COLORS.blue);
  }

  // 4. Separate Confirmed Facts vs Provider Policies vs Possible Causes (Needs Verification)
  if (confirmedFacts.length > 0) {
    pdf.addSectionHeading(
      'Confirmed Facts (Reported Directly by You)',
      'Based solely on answers you provided. Unchecked items and provider package records are never claimed as independently verified.',
      28
    );
    pdf.addBulletList(confirmedFacts, COLORS.emerald);
  }

  if (providerVerifiedFacts.length > 0) {
    pdf.addSectionHeading(
      'Provider-Documented Policies & References',
      `Official timeframes, recovery rules, APN separation, and roaming guidance verified (or explicitly flagged as unpublished) for ${providerDisplayName}.`,
      28
    );
    pdf.addBulletList(providerVerifiedFacts, COLORS.blue);
  }

  if (possibleCauses.length > 0) {
    pdf.addSectionHeading(
      'Possible Causes (Needs Verification)',
      'Unconfirmed explanations requiring verification steps below - not confirmed diagnoses.',
      28
    );
    pdf.addBulletList(possibleCauses, COLORS.amber);
  }

  // 5. Visual Diagnostic Flow Summary
  const diagram = buildDiagnosticDiagram(session, evaluation);
  if (diagram && diagram.nodes.length > 0) {
    pdf.addSectionHeading(
      `Diagnostic Decision Flow Summary: ${diagram.flowTitle}`,
      `${diagram.flowSubtitle} | ${diagram.branchBadge} - ${diagram.branchExplanation}`,
      28
    );
    const flowLines = diagram.nodes.map((node, idx) => {
      const tag = node.badge ? ` [${node.badge}]` : '';
      const prefix = /^\d+\./.test(node.stageLabel)
        ? node.stageLabel
        : `${idx + 1}. ${node.stageLabel}`;
      return `${prefix} - ${node.title}${tag}: ${node.detail}`;
    });
    pdf.addBulletList(flowLines, COLORS.blue);
  }

  // 6. Diagnostic Question Audit Trail
  pdf.addSectionHeading(`Diagnostic Question Audit Trail (${questions.length} Checks)`, undefined, 28);
  const auditLines = questions.map((q, idx) => {
    const ansKey = session.answers[q.id];
    const opt = q.options.find((o) => o.id === ansKey);
    let displayValue = opt ? opt.label : ansKey ? ansKey : 'Not answered';
    if (q.id === 'roaming_enabled') {
      const isExtendedDomestic =
        providerMeta.roamingProfile?.domesticPolicy === 'conditional_domestic_extended';
      if (ansKey === 'yes' && isHomeDomesticSession && isExtendedDomestic) {
        displayValue = `${displayValue} (Supported for domestic extended/partner coverage)`;
      } else if (ansKey === 'no' && isHomeDomesticSession) {
        displayValue = isExtendedDomestic
          ? `${displayValue} (Native towers OK; ON required in Extended zones)`
          : `${displayValue} (Standard home setting)`;
      } else if (ansKey === 'no' && (isTravelProvider || isAbroadSession)) {
        displayValue = `${displayValue} (Required abroad)`;
      }
    }
    return `${idx + 1}. ${q.text} -> Answer: ${displayValue}`;
  });
  pdf.addBulletList(auditLines, COLORS.slate500);

  // 7. Recommended Troubleshooting Steps (Strictly sequential 1..N)
  pdf.addSectionHeading('Recommended Troubleshooting Steps', undefined, 32);
  for (const step of normalizedSteps) {
    const detailLines = [
      `Action: ${step.whatToCheck}`,
      ...(step.devicePath ? [`Device Path: ${step.devicePath}`] : []),
      ...(step.copyableValue ? [`Value: ${step.copyableValue}`] : []),
      `Expected Result: ${step.expectedResult}`,
      `If it works: ${step.ifItWorks}`,
      `If it does not work: ${step.ifItDoesNotWork}`,
    ];
    pdf.addCalloutCard({
      title: `Step ${step.stepNumber}: ${step.title}`,
      body: detailLines.join('\n'),
      accentOverride: {
        bar: COLORS.blue,
        fill: COLORS.slate100,
        text: COLORS.navy,
      },
    });
  }

  // 8. Provider Escalation Guidance
  if (evaluation.whenToEscalate || evaluation.escalationMessage || evaluation.providerSpecificNote) {
    pdf.addSectionHeading('Provider Escalation Guidance', undefined, 30);
    if (evaluation.whenToEscalate) {
      pdf.addCalloutCard({
        title: 'When to Escalate',
        body: evaluation.whenToEscalate,
        severity: 'info',
      });
    }
    if (evaluation.escalationMessage) {
      pdf.addCalloutCard({
        title: 'Customer / Provider Message',
        body: `"${evaluation.escalationMessage}"`,
        accentOverride: {
          bar: COLORS.navy,
          fill: COLORS.slate100,
          text: COLORS.navy,
        },
      });
    }
    if (evaluation.providerSpecificNote) {
      pdf.addWrappedText(`Provider Specific Note: ${evaluation.providerSpecificNote}`, {
        fontSize: 8.8,
        color: COLORS.slate700,
        spacingAfter: 2.5,
      });
    }
  }

  // 9. Contact Your Network Provider (Source-Audited Support Directory)
  pdf.addSectionHeading('Contact Your Network Provider', undefined, 30);
  if (providerMeta.supportDirectory) {
    const dir = providerMeta.supportDirectory;
    const isValidPhoneTollFree = (c: {
      isTollFree?: boolean;
      tollFreeScope?: string;
      status?: string;
    }) =>
      Boolean(
        c.isTollFree === true &&
          c.tollFreeScope === 'universal' &&
          c.status === 'verified'
      );

    const formatPhone = (c: NonNullable<typeof dir.customerCarePhone>[number]) =>
      `${c.number}${isValidPhoneTollFree(c) ? ' [Toll-Free]' : ''}${
        c.label ? ` (${c.label})` : ''
      }${c.callingConditions ? ` - ${c.callingConditions}` : ''}`;

    const rows: Array<[string, string]> = [
      ['Provider', `${dir.providerName} (${dir.countryOrRegion})`],
    ];
    if (dir.customerCarePhone?.length) {
      rows.push(['Customer Care (Domestic)', dir.customerCarePhone.map(formatPhone).join('; ')]);
    }
    if (dir.internationalRoamingSupport?.length) {
      rows.push([
        'International / Roaming',
        dir.internationalRoamingSupport.map(formatPhone).join('; '),
      ]);
    }
    rows.push([
      'Official Website',
      dir.officialSupportWebsite || 'Not available in our verified directory',
    ]);
    if (dir.officialSupportEmail) {
      rows.push(['Support Email', dir.officialSupportEmail]);
    }
    if (dir.officialWhatsApp) {
      rows.push(['WhatsApp Support', dir.officialWhatsApp]);
    }
    if (dir.officialMobileApp) {
      rows.push(['Official App', dir.officialMobileApp]);
    }
    if (dir.networkStatusPage) {
      rows.push(['Network Status Page', dir.networkStatusPage]);
    }
    if (dir.complaintsEscalation) {
      rows.push(['Complaints / Escalation', dir.complaintsEscalation]);
    }
    rows.push(['Verification Source', `${dir.sourceUrl} (Last verified: ${dir.lastVerifiedDate})`]);
    pdf.addKeyValueRows(rows);
  } else if (providerMeta.supportWebsite) {
    pdf.addKeyValueRows([['Official Support Portal', providerMeta.supportWebsite]]);
  } else {
    pdf.addWrappedText(
      'Provider contact details are not available in our verified directory. Check your purchase confirmation email or search your carrier official website.',
      { fontSize: 9, color: COLORS.slate700 }
    );
  }

  const blob = pdf.finalize(
    'Generated by eSIM Diagnostic Assistant | Local Rule Evaluation System | Transient In-Memory Report'
  );

  return {
    blob,
    filename: 'esim-diagnostic-report.pdf',
  };
}

/**
 * Triggers a client-side PDF file download using an in-memory Blob URL, with a
 * clean tab-open fallback for restricted embedded webviews / legacy Safari browsers.
 */
export function downloadOrOpenPdfBlob(blob: Blob, filename: string): void {
  if (!(blob instanceof Blob) || blob.size === 0) {
    throw new Error('Generated PDF was empty.');
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('Browser document environment is unavailable.');
  }

  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    const supportsDownload = 'download' in anchor;

    if (supportsDownload) {
      anchor.href = url;
      anchor.download = filename;
      anchor.rel = 'noopener';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } else {
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (!opened) {
        throw new Error(
          'Your browser blocked the PDF preview window. Please allow pop-ups or use Print.'
        );
      }
    }
  } finally {
    window.setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore cleanup failures
      }
    }, 60_000);
  }
}
