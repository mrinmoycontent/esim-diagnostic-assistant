/**
 * Pure deterministic analysis engine for the Travel eSIM Plan Suitability Checker.
 * Preserves full transparency around unverified or missing provider terms.
 * Never infers coverage, pricing, or entitlements from provider names or defaults.
 */

import { DeviceBrand, TravelOS } from '../types';
import { getOsMenuPaths } from './travelModeData';
import {
  formatHotspotLabel,
  formatNumberCompact,
  HotspotAvailability,
  parseStrictFiniteNumber,
  PlanDraft,
} from './planComparison';

export type CoverageStatus = 'confirmed_official' | 'not_covered' | 'not_checked';

export type ValidityStartTrigger =
  | 'purchase'
  | 'installation'
  | 'first_connection'
  | 'manual_activation'
  | 'unknown';

export type FairUseTermsStatus = 'confirmed' | 'unknown';

export type FeatureSupportStatus =
  | 'included'
  | 'not_included'
  | 'limited'
  | 'unknown';

export type TopUpAvailability = 'yes' | 'no' | 'unknown';

export type RequirementNeed = 'required' | 'not_required';

export type CheckOutcome =
  | 'suitable'
  | 'needs_verification'
  | 'does_not_meet'
  | 'not_required';

export type OverallSuitabilityOutcome =
  | 'appears_suitable'
  | 'needs_verification'
  | 'does_not_meet';

export interface TripRequirements {
  homeCountry: string;
  destinations: string[];
  departureDate: string; // YYYY-MM-DD
  returnDate: string; // YYYY-MM-DD
  expectedDataGbInput: string;
  hotspotRequired: RequirementNeed;
  voiceRequired: RequirementNeed;
  smsRequired: RequirementNeed;
}

export interface PlanSuitabilityDetails {
  officialUrl: string;
  checkedDate: string; // YYYY-MM-DD
  coveredDestinationsSummary: string;
  destinationCoverages: Record<string, CoverageStatus>;
  validityTrigger: ValidityStartTrigger;
  expectedValidityStartDate: string; // YYYY-MM-DD
  fairUseTermsStatus: FairUseTermsStatus;
  documentedHighSpeedLimitGbInput: string;
  dailyHighSpeedAllowanceGbInput: string;
  speedThrottlingInfo: string;
  voiceCalls: FeatureSupportStatus;
  smsSupport: FeatureSupportStatus;
  topUpAvailable: TopUpAvailability;
}

export interface TripDurationResult {
  isValid: boolean;
  days: number | null;
  error: string | null;
}

export interface InformationFreshnessResult {
  hasOfficialSource: boolean;
  officialUrlValid: boolean;
  hasValidCheckedDate: boolean;
  invalidCheckedDate: boolean;
  daysSinceChecked: number | null;
  recheckRecommended: boolean;
  summary: string;
}

export interface DestinationCheckItem {
  destination: string;
  normalizedKey: string;
  status: CoverageStatus;
  outcome: Exclude<CheckOutcome, 'not_required'>;
  message: string;
}

export interface CoverageEvaluation {
  outcome: Exclude<CheckOutcome, 'not_required'>;
  items: DestinationCheckItem[];
  reasons: string[];
}

export interface ValidityEvaluation {
  outcome: Exclude<CheckOutcome, 'not_required'>;
  tripDurationDays: number | null;
  planValidityDays: number | null;
  coverageEndDate: string | null;
  triggerLabel: string;
  message: string;
  activationNote: string;
}

export interface DataEvaluation {
  outcome: Exclude<CheckOutcome, 'not_required'>;
  label: string;
  message: string;
  fairUseNote: string | null;
}

export interface FeatureCheckResult {
  feature: 'hotspot' | 'voice' | 'sms';
  label: string;
  required: boolean;
  planSupportLabel: string;
  outcome: CheckOutcome;
  message: string;
}

export interface TopUpEvaluation {
  availability: TopUpAvailability;
  message: string;
}

export interface PlanSuitabilityEvaluation {
  planId: string;
  providerLabel: string;
  planName: string;
  overallOutcome: OverallSuitabilityOutcome;
  overallHeadline: string;
  suitabilityDisclaimer: string;
  freshness: InformationFreshnessResult;
  coverage: CoverageEvaluation;
  validity: ValidityEvaluation;
  data: DataEvaluation;
  features: {
    hotspot: FeatureCheckResult;
    voice: FeatureCheckResult;
    sms: FeatureCheckResult;
  };
  topUp: TopUpEvaluation;
  failingReasons: string[];
  verificationReasons: string[];
  supportingReasons: string[];
}

export interface DualSimChecklistItem {
  id: string;
  title: string;
  settingPath?: string;
  guidance: string;
}

export const VALIDITY_UNKNOWN_MESSAGE =
  'Validity coverage cannot be confirmed. Check when the provider starts counting plan validity.';

export const SUITABILITY_CHECK_FRESHNESS_THRESHOLD_DAYS = 30;

export const RECHECK_RECOMMENDED_NOTICE =
  'Recheck recommended — provider pricing, coverage, and plan terms change frequently. A reminder alone does not guarantee earlier details remained unchanged; verify official checkout information before purchasing.';

export const SUITABILITY_NON_GUARANTEE_NOTICE =
  'No plan is guaranteed to work in every location or device configuration. This result reflects manually entered details and unverified items require checking the provider’s official terms before checkout.';

export const VALIDITY_TRIGGER_LABELS: Record<ValidityStartTrigger, string> = {
  purchase: 'Starts at purchase',
  installation: 'Starts at eSIM installation',
  first_connection: 'Starts at first network connection',
  manual_activation: 'Starts at manual activation',
  unknown: 'Unknown',
};

export const FEATURE_SUPPORT_LABELS: Record<FeatureSupportStatus, string> = {
  included: 'Included',
  not_included: 'Not included',
  limited: 'Limited',
  unknown: 'Unknown',
};

export const COVERAGE_STATUS_LABELS: Record<CoverageStatus, string> = {
  confirmed_official: 'Confirmed on official provider page',
  not_covered: 'Not covered',
  not_checked: 'Not checked',
};

const MS_PER_DAY = 86_400_000;

export function createEmptyTripRequirements(): TripRequirements {
  return {
    homeCountry: '',
    destinations: [],
    departureDate: '',
    returnDate: '',
    expectedDataGbInput: '',
    hotspotRequired: 'not_required',
    voiceRequired: 'not_required',
    smsRequired: 'not_required',
  };
}

export function createEmptyPlanSuitabilityDetails(): PlanSuitabilityDetails {
  return {
    officialUrl: '',
    checkedDate: '',
    coveredDestinationsSummary: '',
    destinationCoverages: {},
    validityTrigger: 'unknown',
    expectedValidityStartDate: '',
    fairUseTermsStatus: 'unknown',
    documentedHighSpeedLimitGbInput: '',
    dailyHighSpeedAllowanceGbInput: '',
    speedThrottlingInfo: '',
    voiceCalls: 'unknown',
    smsSupport: 'unknown',
    topUpAvailable: 'unknown',
  };
}

export function normalizeDestinationKey(destination: string): string {
  return destination.trim().toLowerCase();
}

export function parseUtcDate(dateStr: string): number | null {
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const utcMs = Date.UTC(year, month - 1, day);
  const check = new Date(utcMs);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return utcMs;
}

export function formatUtcDateString(utcMs: number): string {
  const date = new Date(utcMs);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateInclusiveTripDays(
  departureDate: string,
  returnDate: string
): TripDurationResult {
  if (!departureDate.trim() || !returnDate.trim()) {
    return {
      isValid: false,
      days: null,
      error: 'Enter both departure and return dates to calculate trip length.',
    };
  }

  const depUtc = parseUtcDate(departureDate);
  const retUtc = parseUtcDate(returnDate);

  if (depUtc === null || retUtc === null) {
    return {
      isValid: false,
      days: null,
      error: 'Use valid calendar dates (YYYY-MM-DD) for departure and return.',
    };
  }

  if (retUtc < depUtc) {
    return {
      isValid: false,
      days: null,
      error: 'Return date must be on or after the departure date.',
    };
  }

  const days = Math.round((retUtc - depUtc) / MS_PER_DAY) + 1;
  return {
    isValid: true,
    days,
    error: null,
  };
}

export function isValidHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function evaluateInformationFreshness(
  officialUrl: string,
  checkedDate: string,
  referenceDate: Date = new Date()
): InformationFreshnessResult {
  const officialUrlValid = isValidHttpUrl(officialUrl);
  const checkedTrimmed = checkedDate.trim();
  const checkedUtc = checkedTrimmed ? parseUtcDate(checkedTrimmed) : null;

  if (!checkedTrimmed) {
    return {
      hasOfficialSource: officialUrlValid,
      officialUrlValid,
      hasValidCheckedDate: false,
      invalidCheckedDate: false,
      daysSinceChecked: null,
      recheckRecommended: false,
      summary: officialUrlValid
        ? 'Official source link provided, but the checked date is missing.'
        : 'Official plan URL and checked date are missing.',
    };
  }

  if (checkedUtc === null) {
    return {
      hasOfficialSource: officialUrlValid,
      officialUrlValid,
      hasValidCheckedDate: false,
      invalidCheckedDate: true,
      daysSinceChecked: null,
      recheckRecommended: false,
      summary: 'Checked date is not a valid calendar date (YYYY-MM-DD).',
    };
  }

  const todayUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
  const rawDiffDays = Math.round((todayUtc - checkedUtc) / MS_PER_DAY);

  // Allow 1-day clock/timezone tolerance (e.g. local tomorrow vs UTC today)
  if (rawDiffDays < -1) {
    return {
      hasOfficialSource: officialUrlValid,
      officialUrlValid,
      hasValidCheckedDate: false,
      invalidCheckedDate: true,
      daysSinceChecked: null,
      recheckRecommended: false,
      summary: 'Checked date cannot be in the future.',
    };
  }

  const daysSinceChecked = Math.max(0, rawDiffDays);
  const recheckRecommended =
    daysSinceChecked > SUITABILITY_CHECK_FRESHNESS_THRESHOLD_DAYS;

  if (recheckRecommended) {
    return {
      hasOfficialSource: officialUrlValid,
      officialUrlValid,
      hasValidCheckedDate: true,
      invalidCheckedDate: false,
      daysSinceChecked,
      recheckRecommended: true,
      summary: `Recheck recommended — checked ${daysSinceChecked} days ago (${checkedTrimmed}). A reminder is not a guarantee that the offer stayed unchanged; verify the official checkout page.`,
    };
  }

  return {
    hasOfficialSource: officialUrlValid,
    officialUrlValid,
    hasValidCheckedDate: true,
    invalidCheckedDate: false,
    daysSinceChecked,
    recheckRecommended: false,
    summary: `User-checked on ${checkedTrimmed} (${daysSinceChecked === 0 ? 'today' : `${daysSinceChecked} day(s) ago`}). Verify official checkout details before purchasing.`,
  };
}

export function evaluateCoverage(
  destinations: string[],
  details: PlanSuitabilityDetails,
  freshness: InformationFreshnessResult
): CoverageEvaluation {
  const cleanedDestinations = destinations
    .map((d) => d.trim())
    .filter((d) => d.length > 0);

  if (cleanedDestinations.length === 0) {
    return {
      outcome: 'needs_verification',
      items: [],
      reasons: ['Add at least one destination country in Trip Requirements.'],
    };
  }

  const items: DestinationCheckItem[] = cleanedDestinations.map((dest) => {
    const key = normalizeDestinationKey(dest);
    const status = details.destinationCoverages[key] ?? 'not_checked';

    if (status === 'not_covered') {
      return {
        destination: dest,
        normalizedKey: key,
        status,
        outcome: 'does_not_meet',
        message: `${dest}: Not included on this plan.`,
      };
    }

    if (status === 'confirmed_official') {
      if (!freshness.officialUrlValid || !freshness.hasValidCheckedDate) {
        return {
          destination: dest,
          normalizedKey: key,
          status,
          outcome: 'needs_verification',
          message: `${dest}: Marked confirmed, but requires a valid official source URL and checked date.`,
        };
      }
      return {
        destination: dest,
        normalizedKey: key,
        status,
        outcome: 'suitable',
        message: `${dest}: Included according to the user-supplied official source.`,
      };
    }

    return {
      destination: dest,
      normalizedKey: key,
      status: 'not_checked',
      outcome: 'needs_verification',
      message: `${dest}: Coverage not checked yet.`,
    };
  });

  const failing = items.filter((i) => i.outcome === 'does_not_meet');
  if (failing.length > 0) {
    return {
      outcome: 'does_not_meet',
      items,
      reasons: failing.map((i) => i.message),
    };
  }

  const unverified = items.filter((i) => i.outcome === 'needs_verification');
  if (unverified.length > 0) {
    return {
      outcome: 'needs_verification',
      items,
      reasons: unverified.map((i) => i.message),
    };
  }

  return {
    outcome: 'suitable',
    items,
    reasons: [],
  };
}

function getValidityTriggerGuidance(trigger: ValidityStartTrigger): string {
  switch (trigger) {
    case 'purchase':
      return 'Validity begins at purchase, so buying days ahead uses part of the validity window before departure.';
    case 'installation':
      return 'Validity begins upon eSIM installation (separate from arrival/activation). Installing early at home can start the countdown before your trip.';
    case 'first_connection':
      return 'Validity begins when the eSIM first connects to a supported destination network—usually ideal when installing before departure, subject to provider terms.';
    case 'manual_activation':
      return 'Validity begins only when manually activated in the provider app/portal or device settings.';
    case 'unknown':
    default:
      return VALIDITY_UNKNOWN_MESSAGE;
  }
}

export function evaluateTripValidity(
  trip: TripRequirements,
  validityDaysInput: string,
  details: PlanSuitabilityDetails
): ValidityEvaluation {
  const tripDuration = calculateInclusiveTripDays(
    trip.departureDate,
    trip.returnDate
  );
  const planValidityDays = parseStrictFiniteNumber(validityDaysInput);
  const validPlanDays =
    planValidityDays !== null && planValidityDays > 0 ? planValidityDays : null;
  const triggerLabel = VALIDITY_TRIGGER_LABELS[details.validityTrigger];
  const activationNote = getValidityTriggerGuidance(details.validityTrigger);

  if (!tripDuration.isValid || tripDuration.days === null) {
    return {
      outcome: 'needs_verification',
      tripDurationDays: null,
      planValidityDays: validPlanDays,
      coverageEndDate: null,
      triggerLabel,
      message:
        details.validityTrigger === 'unknown' ||
        !details.expectedValidityStartDate.trim()
          ? `${tripDuration.error ?? 'Trip dates incomplete.'} ${VALIDITY_UNKNOWN_MESSAGE}`
          : tripDuration.error ?? 'Enter valid departure and return dates.',
      activationNote,
    };
  }

  if (validPlanDays === null) {
    return {
      outcome: 'needs_verification',
      tripDurationDays: tripDuration.days,
      planValidityDays: null,
      coverageEndDate: null,
      triggerLabel,
      message: 'Enter a valid plan validity duration (> 0 days).',
      activationNote,
    };
  }

  const startUtc = details.expectedValidityStartDate.trim()
    ? parseUtcDate(details.expectedValidityStartDate)
    : null;

  if (details.validityTrigger === 'unknown' || startUtc === null) {
    return {
      outcome: 'needs_verification',
      tripDurationDays: tripDuration.days,
      planValidityDays: validPlanDays,
      coverageEndDate: null,
      triggerLabel,
      message: `${VALIDITY_UNKNOWN_MESSAGE} (Trip: ${tripDuration.days} inclusive days; plan validity: ${formatNumberCompact(validPlanDays)} days.)`,
      activationNote,
    };
  }

  const depUtc = parseUtcDate(trip.departureDate) as number;
  const retUtc = parseUtcDate(trip.returnDate) as number;

  // Inclusive coverage end date when validity starts at expectedValidityStartDate
  const wholeSpanDays = Math.floor(validPlanDays);
  const coverageEndUtc = startUtc + Math.max(0, wholeSpanDays - 1) * MS_PER_DAY;
  const coverageEndDate = formatUtcDateString(coverageEndUtc);
  const startFormatted = formatUtcDateString(startUtc);

  if (coverageEndUtc < retUtc) {
    const shortfallDays = Math.round((retUtc - coverageEndUtc) / MS_PER_DAY);
    return {
      outcome: 'does_not_meet',
      tripDurationDays: tripDuration.days,
      planValidityDays: validPlanDays,
      coverageEndDate,
      triggerLabel,
      message: `Does not cover the full ${tripDuration.days}-day trip: ${formatNumberCompact(validPlanDays)} days starting ${startFormatted} ends ${coverageEndDate}, leaving a ${shortfallDays}-day shortfall before your return on ${trip.returnDate}.`,
      activationNote,
    };
  }

  if (startUtc > depUtc) {
    const preActivationGap = Math.round((startUtc - depUtc) / MS_PER_DAY);
    return {
      outcome: 'needs_verification',
      tripDurationDays: tripDuration.days,
      planValidityDays: validPlanDays,
      coverageEndDate,
      triggerLabel,
      message: `Expected validity start (${startFormatted}) is ${preActivationGap} day(s) after departure (${trip.departureDate}); coverage extends through ${coverageEndDate}. Confirm whether transit/early arrival days need data.`,
      activationNote,
    };
  }

  return {
    outcome: 'suitable',
    tripDurationDays: tripDuration.days,
    planValidityDays: validPlanDays,
    coverageEndDate,
    triggerLabel,
    message: `Covers the full ${tripDuration.days}-day inclusive trip (${trip.departureDate} to ${trip.returnDate}): ${formatNumberCompact(validPlanDays)} days from ${startFormatted} through ${coverageEndDate}.`,
    activationNote,
  };
}

export function evaluateDataSuitability(
  trip: TripRequirements,
  draft: PlanDraft,
  details: PlanSuitabilityDetails,
  tripDurationDays: number | null
): DataEvaluation {
  const expectedGb = parseStrictFiniteNumber(trip.expectedDataGbInput);
  if (expectedGb === null || expectedGb <= 0) {
    return {
      outcome: 'needs_verification',
      label: 'Needs more information',
      message: 'Enter your expected total mobile data requirement (GB) in Trip Requirements.',
      fairUseNote:
        draft.dataPreset === 'unlimited'
          ? 'Fair-use and speed-throttling limits on Unlimited plans must also be checked.'
          : null,
    };
  }

  const highSpeedLimitGb = parseStrictFiniteNumber(
    details.documentedHighSpeedLimitGbInput
  );
  const dailyHighSpeedGb = parseStrictFiniteNumber(
    details.dailyHighSpeedAllowanceGbInput
  );
  const throttlingText = details.speedThrottlingInfo.trim();

  if (draft.dataPreset === 'unlimited') {
    const termsParts: string[] = [];
    if (highSpeedLimitGb !== null && highSpeedLimitGb > 0) {
      termsParts.push(`documented high-speed limit: ${formatNumberCompact(highSpeedLimitGb)} GB`);
    }
    if (dailyHighSpeedGb !== null && dailyHighSpeedGb > 0) {
      termsParts.push(`daily high-speed cap: ${formatNumberCompact(dailyHighSpeedGb)} GB/day`);
    }
    if (throttlingText) {
      termsParts.push(`throttling terms: ${throttlingText}`);
    }

    const fairUseNote =
      termsParts.length > 0
        ? `User-noted Unlimited conditions (${termsParts.join('; ')}). Never assume unrestricted high-speed data without checking official fair-use terms.`
        : 'Unlimited plans frequently apply fair-use limits, daily high-speed caps, or speed throttling. High-speed data allowance is not automatically unlimited.';

    if (details.fairUseTermsStatus === 'unknown') {
      return {
        outcome: 'needs_verification',
        label: 'Needs verification (fair-use terms unknown)',
        message: `Unlimited plan cannot be confirmed sufficient for ${formatNumberCompact(expectedGb)} GB high-speed need because fair-use / speed-throttling terms are marked Unknown.`,
        fairUseNote,
      };
    }

    if (
      highSpeedLimitGb !== null &&
      highSpeedLimitGb > 0 &&
      highSpeedLimitGb < expectedGb
    ) {
      return {
        outcome: 'does_not_meet',
        label: 'Below expected high-speed requirement',
        message: `Documented high-speed cap (${formatNumberCompact(highSpeedLimitGb)} GB before throttling) is below your expected ${formatNumberCompact(expectedGb)} GB requirement.`,
        fairUseNote,
      };
    }

    if (
      dailyHighSpeedGb !== null &&
      dailyHighSpeedGb > 0 &&
      tripDurationDays !== null &&
      dailyHighSpeedGb * tripDurationDays < expectedGb
    ) {
      const totalHighSpeed = dailyHighSpeedGb * tripDurationDays;
      return {
        outcome: 'does_not_meet',
        label: 'Daily high-speed cap below expected total',
        message: `Daily high-speed allowance (${formatNumberCompact(dailyHighSpeedGb)} GB/day × ${tripDurationDays} days = ${formatNumberCompact(totalHighSpeed)} GB max full speed) is below your expected ${formatNumberCompact(expectedGb)} GB.`,
        fairUseNote,
      };
    }

    return {
      outcome: 'suitable',
      label: 'Meets requirement subject to confirmed fair-use terms',
      message: `Fair-use terms marked Confirmed${termsParts.length > 0 ? ` (${termsParts.join('; ')})` : ''}. Expected ${formatNumberCompact(expectedGb)} GB should still be checked against speed-throttling rules.`,
      fairUseNote,
    };
  }

  const fixedGb =
    draft.dataPreset === 'custom'
      ? parseStrictFiniteNumber(draft.customDataGbInput)
      : Number(draft.dataPreset);

  if (fixedGb === null || fixedGb <= 0) {
    return {
      outcome: 'needs_verification',
      label: 'Needs more information',
      message: 'Enter a valid fixed data allowance (> 0 GB) on this plan.',
      fairUseNote: null,
    };
  }

  if (fixedGb >= expectedGb) {
    return {
      outcome: 'suitable',
      label: 'Sufficient according to entered requirement',
      message: `Entered ${formatNumberCompact(fixedGb)} GB meets or exceeds your ${formatNumberCompact(expectedGb)} GB requirement.`,
      fairUseNote: throttlingText
        ? `User-noted fair-use/speed detail: ${throttlingText}`
        : null,
    };
  }

  const shortfall = expectedGb - fixedGb;
  return {
    outcome: 'does_not_meet',
    label: 'Below expected requirement',
    message: `Entered ${formatNumberCompact(fixedGb)} GB is ${formatNumberCompact(shortfall)} GB below your ${formatNumberCompact(expectedGb)} GB requirement.`,
    fairUseNote: null,
  };
}

function evaluateHotspotFeature(
  required: RequirementNeed,
  hotspot: HotspotAvailability
): FeatureCheckResult {
  const isReq = required === 'required';
  const planSupportLabel = formatHotspotLabel(hotspot);

  if (!isReq) {
    return {
      feature: 'hotspot',
      label: 'Hotspot / tethering',
      required: false,
      planSupportLabel,
      outcome: 'not_required',
      message: `Not required for your trip (plan states: ${planSupportLabel}).`,
    };
  }

  if (hotspot === 'yes') {
    return {
      feature: 'hotspot',
      label: 'Hotspot / tethering',
      required: true,
      planSupportLabel,
      outcome: 'suitable',
      message: 'Included according to entered plan details.',
    };
  }

  if (hotspot === 'no') {
    return {
      feature: 'hotspot',
      label: 'Hotspot / tethering',
      required: true,
      planSupportLabel,
      outcome: 'does_not_meet',
      message: 'Hotspot is required, but entered plan details mark hotspot as No.',
    };
  }

  return {
    feature: 'hotspot',
    label: 'Hotspot / tethering',
    required: true,
    planSupportLabel,
    outcome: 'needs_verification',
    message: 'Needs verification — hotspot is required, but availability is Unknown.',
  };
}

function evaluateCommFeature(
  feature: 'voice' | 'sms',
  label: string,
  required: RequirementNeed,
  status: FeatureSupportStatus
): FeatureCheckResult {
  const isReq = required === 'required';
  const planSupportLabel = FEATURE_SUPPORT_LABELS[status];

  if (!isReq) {
    return {
      feature,
      label,
      required: false,
      planSupportLabel,
      outcome: 'not_required',
      message: `Not required for your trip (plan states: ${planSupportLabel}).`,
    };
  }

  if (status === 'included') {
    return {
      feature,
      label,
      required: true,
      planSupportLabel,
      outcome: 'suitable',
      message: `${label} marked Included in entered plan details.`,
    };
  }

  if (status === 'limited') {
    return {
      feature,
      label,
      required: true,
      planSupportLabel,
      outcome: 'needs_verification',
      message: `Needs verification — ${label} is marked Limited. Verify exact calling/SMS allowances (many travel eSIMs restrict outgoing calls or SMS).`,
    };
  }

  if (status === 'not_included') {
    return {
      feature,
      label,
      required: true,
      planSupportLabel,
      outcome: 'does_not_meet',
      message: `${label} is required, but this plan is marked Not included.`,
    };
  }

  return {
    feature,
    label,
    required: true,
    planSupportLabel,
    outcome: 'needs_verification',
    message: `Needs verification — ${label} is required, but plan support is Unknown.`,
  };
}

export function evaluateTopUpAvailability(
  topUp: TopUpAvailability
): TopUpEvaluation {
  switch (topUp) {
    case 'yes':
      return {
        availability: 'yes',
        message:
          'User-entered terms indicate top-ups are available. Confirm top-up rates and expiry rules before relying on an extension.',
      };
    case 'no':
      return {
        availability: 'no',
        message:
          'Top-ups are marked Unavailable. Do not assume additional data or replacement profiles can be added mid-trip.',
      };
    case 'unknown':
    default:
      return {
        availability: 'unknown',
        message:
          'Top-up availability is Unknown. Do not assume a top-up or replacement plan can be purchased without checking official terms.',
      };
  }
}

export function evaluatePlanSuitability(
  draft: PlanDraft,
  details: PlanSuitabilityDetails,
  trip: TripRequirements,
  referenceDate: Date = new Date()
): PlanSuitabilityEvaluation {
  const providerLabel =
    draft.provider === 'Other' && draft.customProviderName.trim()
      ? draft.customProviderName.trim()
      : draft.provider;
  const planName = draft.planName.trim() || 'Unnamed plan';

  const freshness = evaluateInformationFreshness(
    details.officialUrl,
    details.checkedDate,
    referenceDate
  );
  const coverage = evaluateCoverage(trip.destinations, details, freshness);
  const validity = evaluateTripValidity(trip, draft.validityDaysInput, details);
  const data = evaluateDataSuitability(
    trip,
    draft,
    details,
    validity.tripDurationDays
  );

  const hotspot = evaluateHotspotFeature(trip.hotspotRequired, draft.hotspot);
  const voice = evaluateCommFeature(
    'voice',
    'Voice calls',
    trip.voiceRequired,
    details.voiceCalls
  );
  const sms = evaluateCommFeature(
    'sms',
    'SMS',
    trip.smsRequired,
    details.smsSupport
  );
  const topUp = evaluateTopUpAvailability(details.topUpAvailable);

  const failingReasons: string[] = [];
  const verificationReasons: string[] = [];
  const supportingReasons: string[] = [];

  // Freshness / official source verification checks
  if (!freshness.officialUrlValid) {
    verificationReasons.push(
      'Official plan source URL is missing or invalid—add the provider’s official plan link before relying on this check.'
    );
  }
  if (!freshness.hasValidCheckedDate) {
    verificationReasons.push(
      freshness.invalidCheckedDate
        ? freshness.summary
        : 'Date information was checked is missing—record when you verified the official plan page.'
    );
  } else if (freshness.recheckRecommended) {
    verificationReasons.push(
      `Recheck recommended: details were checked ${freshness.daysSinceChecked} days ago (more than 30 days ago).`
    );
  }

  // Coverage
  if (coverage.outcome === 'does_not_meet') {
    failingReasons.push(...coverage.reasons);
  } else if (coverage.outcome === 'needs_verification') {
    verificationReasons.push(...coverage.reasons);
  } else {
    supportingReasons.push(
      `Destination coverage confirmed for ${coverage.items.map((i) => i.destination).join(', ')} via user-supplied source.`
    );
  }

  // Validity
  if (validity.outcome === 'does_not_meet') {
    failingReasons.push(validity.message);
  } else if (validity.outcome === 'needs_verification') {
    verificationReasons.push(validity.message);
  } else {
    supportingReasons.push(validity.message);
  }

  // Data
  if (data.outcome === 'does_not_meet') {
    failingReasons.push(data.message);
  } else if (data.outcome === 'needs_verification') {
    verificationReasons.push(data.message);
  } else {
    supportingReasons.push(data.message);
  }

  // Feature requirements (only fail/verify if required by trip)
  for (const feat of [hotspot, voice, sms]) {
    if (feat.outcome === 'does_not_meet') {
      failingReasons.push(feat.message);
    } else if (feat.outcome === 'needs_verification') {
      verificationReasons.push(feat.message);
    } else if (feat.outcome === 'suitable') {
      supportingReasons.push(`${feat.label}: ${feat.message}`);
    }
  }

  let overallOutcome: OverallSuitabilityOutcome;
  let overallHeadline: string;

  if (failingReasons.length > 0) {
    overallOutcome = 'does_not_meet';
    overallHeadline = 'Does not meet one or more selected requirements';
  } else if (verificationReasons.length > 0) {
    overallOutcome = 'needs_verification';
    overallHeadline = 'Needs verification before purchase';
  } else {
    overallOutcome = 'appears_suitable';
    overallHeadline = 'Appears suitable based on entered information';
  }

  return {
    planId: draft.id,
    providerLabel,
    planName,
    overallOutcome,
    overallHeadline,
    suitabilityDisclaimer: SUITABILITY_NON_GUARANTEE_NOTICE,
    freshness,
    coverage,
    validity,
    data,
    features: { hotspot, voice, sms },
    topUp,
    failingReasons,
    verificationReasons,
    supportingReasons,
  };
}

/**
 * Generates an optional, device-specific Dual-SIM Travel Safety Checklist
 * for travellers using a home SIM alongside a separate travel eSIM (including Australia and worldwide).
 * Reuses existing verified OS menu paths without modifying Travel Mode.
 */
export function buildDualSimSafetyChecklist(
  deviceBrand: DeviceBrand | '',
  homeCountry?: string
): DualSimChecklistItem[] {
  const os: TravelOS | '' =
    deviceBrand === 'apple'
      ? 'ios'
      : deviceBrand
        ? 'android'
        : '';
  const paths = getOsMenuPaths(os, deviceBrand);
  const homeCarrierLabel = homeCountry?.trim()
    ? `your ${homeCountry.trim()} home carrier`
    : 'your home carrier';

  return [
    {
      id: 'mobile_data_sim',
      title: 'Select your Travel eSIM as the Mobile Data line',
      settingPath: paths.selectDataLine,
      guidance:
        'Set mobile data specifically to the travel eSIM rather than your home SIM so data traffic does not default to your home carrier abroad.',
    },
    {
      id: 'data_switching_off',
      title: 'Check Automatic Data Switching',
      settingPath: paths.dataSwitchingToggle,
      guidance:
        'Turn OFF automatic cellular/mobile data switching so your phone does not silently fall back onto your home SIM for data if the travel eSIM briefly loses signal.',
    },
    {
      id: 'home_sim_roaming',
      title: 'Review Home SIM Data Roaming settings',
      settingPath: `${paths.esimMenu} > [Home SIM] > Data Roaming`,
      guidance: `Keep Data Roaming OFF on your home SIM unless you deliberately intend to use ${homeCarrierLabel}'s roaming pass. Turning off Data Roaming alone does NOT prevent every roaming charge (calls, SMS, or daily roaming triggers may still bill separately).`,
    },
    {
      id: 'travel_esim_roaming',
      title: 'Check Travel eSIM Data Roaming settings',
      settingPath: paths.dataRoamingLine,
      guidance:
        'Check your travel eSIM provider’s official setup instructions—many international travel eSIMs require Data Roaming ON specifically on the travel eSIM line to connect to partner networks abroad.',
    },
    {
      id: 'calls_sms_home_sim',
      title: 'Check Default Voice & SMS line on your Home SIM',
      settingPath: paths.voiceLineSetting,
      guidance:
        'Review which SIM handles outgoing calls and SMS. Sending SMS or answering/placing calls on your home SIM abroad can incur international roaming charges depending on your plan.',
    },
    {
      id: 'home_carrier_charges',
      title: 'Verify Home-Carrier Roaming & Daily Pass Terms',
      guidance: `Confirm ${homeCarrierLabel}'s official international roaming pricing before departure. Some carriers charge a flat daily fee automatically as soon as you send an SMS, answer/make a call, or connect data—check carrier rules for incoming SMS and voicemail triggers too.`,
    },
    {
      id: 'wifi_calling',
      title: 'Check Wi-Fi Calling Billing Rules',
      guidance: `If you enable Wi-Fi Calling on your home SIM, verify with ${homeCarrierLabel} whether calls or texts sent over Wi-Fi from overseas are billed at domestic rates or restricted/charged as international usage.`,
    },
  ];
}
