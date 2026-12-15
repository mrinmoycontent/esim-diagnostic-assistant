import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePlanMetrics,
  computeComparisonHighlights,
  createEmptyPlanDraft,
  detectPlanNameWarnings,
  getHighlightLabel,
  PlanDraft,
} from '../src/data/planComparison.ts';
import {
  buildDualSimSafetyChecklist,
  calculateInclusiveTripDays,
  createEmptyPlanSuitabilityDetails,
  createEmptyTripRequirements,
  evaluatePlanSuitability,
  PlanSuitabilityDetails,
  TripRequirements,
  VALIDITY_UNKNOWN_MESSAGE,
} from '../src/data/planSuitability.ts';

const FIXED_REF_DATE = new Date('2026-07-15T12:00:00Z');

function makeSuitableTrip(
  overrides: Partial<TripRequirements> = {}
): TripRequirements {
  return {
    ...createEmptyTripRequirements(),
    homeCountry: 'Australia',
    destinations: ['Japan', 'Singapore'],
    departureDate: '2026-08-01',
    returnDate: '2026-08-10', // 10 inclusive days
    expectedDataGbInput: '8',
    hotspotRequired: 'required',
    voiceRequired: 'not_required',
    smsRequired: 'not_required',
    ...overrides,
  };
}

function makeSuitableDraft(
  overrides: Partial<PlanDraft> = {}
): PlanDraft {
  return {
    ...createEmptyPlanDraft('plan-1', 'Airalo'),
    planName: 'Asia Regional 10GB 15 Days',
    priceInput: '24',
    dataPreset: '10',
    validityDaysInput: '15',
    hotspot: 'yes',
    ...overrides,
  };
}

function makeSuitableDetails(
  overrides: Partial<PlanSuitabilityDetails> = {}
): PlanSuitabilityDetails {
  return {
    ...createEmptyPlanSuitabilityDetails(),
    officialUrl: 'https://www.example-esim.com/plans/asia-10gb',
    checkedDate: '2026-07-10', // 5 days before FIXED_REF_DATE (<= 30 days)
    coveredDestinationsSummary: 'Japan, Singapore',
    destinationCoverages: {
      japan: 'confirmed_official',
      singapore: 'confirmed_official',
    },
    validityTrigger: 'first_connection',
    expectedValidityStartDate: '2026-08-01',
    fairUseTermsStatus: 'confirmed',
    voiceCalls: 'not_included',
    smsSupport: 'not_included',
    topUpAvailable: 'yes',
    ...overrides,
  };
}

describe('Travel eSIM Plan Suitability Checker & Calculator Improvements', () => {
  it('1. checks multi-country destination coverage accurately (confirmed vs partial not_covered)', () => {
    const trip = makeSuitableTrip({ destinations: ['Japan', 'Singapore', 'Thailand'] });
    const draft = makeSuitableDraft();
    const details = makeSuitableDetails({
      destinationCoverages: {
        japan: 'confirmed_official',
        singapore: 'confirmed_official',
        thailand: 'not_covered',
      },
    });

    const result = evaluatePlanSuitability(draft, details, trip, FIXED_REF_DATE);
    assert.equal(result.coverage.outcome, 'does_not_meet');
    assert.equal(result.overallOutcome, 'does_not_meet');
    assert.ok(result.failingReasons.some((r) => /Thailand.*Not included/i.test(r)));
  });

  it('2. marks coverage marked not_checked as needs_verification and never confirms suitability', () => {
    const trip = makeSuitableTrip({ destinations: ['Japan', 'South Korea'] });
    const draft = makeSuitableDraft();
    const details = makeSuitableDetails({
      destinationCoverages: {
        japan: 'confirmed_official',
        'south korea': 'not_checked',
      },
    });

    const result = evaluatePlanSuitability(draft, details, trip, FIXED_REF_DATE);
    assert.equal(result.coverage.outcome, 'needs_verification');
    assert.equal(result.overallOutcome, 'needs_verification');
    assert.ok(
      result.verificationReasons.some((r) => /South Korea.*not checked/i.test(r))
    );
  });

  it('3. calculates inclusive trip duration across departure and return boundaries accurately', () => {
    const sameDay = calculateInclusiveTripDays('2026-08-01', '2026-08-01');
    assert.equal(sameDay.isValid, true);
    assert.equal(sameDay.days, 1);

    const tenDays = calculateInclusiveTripDays('2026-08-01', '2026-08-10');
    assert.equal(tenDays.isValid, true);
    assert.equal(tenDays.days, 10);

    const monthLeapBoundary = calculateInclusiveTripDays('2024-02-28', '2024-03-01');
    assert.equal(monthLeapBoundary.isValid, true);
    assert.equal(monthLeapBoundary.days, 3);

    const inverted = calculateInclusiveTripDays('2026-08-10', '2026-08-05');
    assert.equal(inverted.isValid, false);
    assert.equal(inverted.days, null);
  });

  it('4. evaluates validity starting at installation and distinguishes installation from activation', () => {
    const trip = makeSuitableTrip({
      departureDate: '2026-08-05',
      returnDate: '2026-08-14', // 10 inclusive days through Aug 14
    });
    const draft = makeSuitableDraft({ validityDaysInput: '15' });
    // Installed 5 days early (July 30) -> 15 inclusive days covers July 30..Aug 13 -> falls 1 day short!
    const earlyInstallDetails = makeSuitableDetails({
      validityTrigger: 'installation',
      expectedValidityStartDate: '2026-07-30',
    });

    const shortfallResult = evaluatePlanSuitability(
      draft,
      earlyInstallDetails,
      trip,
      FIXED_REF_DATE
    );
    assert.equal(shortfallResult.validity.outcome, 'does_not_meet');
    assert.equal(shortfallResult.validity.coverageEndDate, '2026-08-13');
    assert.equal(shortfallResult.overallOutcome, 'does_not_meet');
    assert.match(shortfallResult.validity.activationNote, /upon eSIM installation/i);
  });

  it('5. evaluates validity starting at first connection accurately when trip dates are covered', () => {
    const trip = makeSuitableTrip({
      departureDate: '2026-08-01',
      returnDate: '2026-08-10',
    });
    const draft = makeSuitableDraft({ validityDaysInput: '10' }); // 10 days Aug 1..Aug 10 inclusive
    const details = makeSuitableDetails({
      validityTrigger: 'first_connection',
      expectedValidityStartDate: '2026-08-01',
    });

    const result = evaluatePlanSuitability(draft, details, trip, FIXED_REF_DATE);
    assert.equal(result.validity.outcome, 'suitable');
    assert.equal(result.validity.coverageEndDate, '2026-08-10');
    assert.equal(result.overallOutcome, 'appears_suitable');
  });

  it('6. handles unknown validity trigger or missing start date with required confirmation warning', () => {
    const trip = makeSuitableTrip();
    const draft = makeSuitableDraft({ validityDaysInput: '30' });

    const unknownTrigger = makeSuitableDetails({
      validityTrigger: 'unknown',
      expectedValidityStartDate: '2026-08-01',
    });
    const res1 = evaluatePlanSuitability(draft, unknownTrigger, trip, FIXED_REF_DATE);
    assert.equal(res1.validity.outcome, 'needs_verification');
    assert.ok(res1.validity.message.includes(VALIDITY_UNKNOWN_MESSAGE));
    assert.equal(res1.overallOutcome, 'needs_verification');

    const missingStartDate = makeSuitableDetails({
      validityTrigger: 'first_connection',
      expectedValidityStartDate: '',
    });
    const res2 = evaluatePlanSuitability(draft, missingStartDate, trip, FIXED_REF_DATE);
    assert.equal(res2.validity.outcome, 'needs_verification');
    assert.ok(res2.validity.message.includes(VALIDITY_UNKNOWN_MESSAGE));
    assert.equal(res2.overallOutcome, 'needs_verification');
  });

  it('7. flags insufficient fixed data allowance against customer requirement', () => {
    const trip = makeSuitableTrip({ expectedDataGbInput: '15' });
    const draft = makeSuitableDraft({ dataPreset: '10' });
    const details = makeSuitableDetails();

    const result = evaluatePlanSuitability(draft, details, trip, FIXED_REF_DATE);
    assert.equal(result.data.outcome, 'does_not_meet');
    assert.equal(result.data.label, 'Below expected requirement');
    assert.equal(result.overallOutcome, 'does_not_meet');
  });

  it('8. handles Unlimited plans with fair-use uncertainty cleanly and flags unknown fair-use terms', () => {
    const trip = makeSuitableTrip({ expectedDataGbInput: '25' });
    const unlimitedDraft = makeSuitableDraft({
      planName: 'Unlimited Asia 15 Days',
      dataPreset: 'unlimited',
      validityDaysInput: '15',
    });

    const unknownFairUse = makeSuitableDetails({ fairUseTermsStatus: 'unknown' });
    const resUnknown = evaluatePlanSuitability(
      unlimitedDraft,
      unknownFairUse,
      trip,
      FIXED_REF_DATE
    );
    assert.equal(resUnknown.data.outcome, 'needs_verification');
    assert.equal(resUnknown.overallOutcome, 'needs_verification');
    assert.match(resUnknown.data.fairUseNote ?? '', /fair-use/i);

    // Documented daily cap below trip expectation fails high-speed expectation
    const cappedFairUse = makeSuitableDetails({
      fairUseTermsStatus: 'confirmed',
      dailyHighSpeedAllowanceGbInput: '1', // 1 GB/day * 10 days = 10 GB < 25 GB
      speedThrottlingInfo: '512 kbps after 1 GB/day',
    });
    const resCapped = evaluatePlanSuitability(
      unlimitedDraft,
      cappedFairUse,
      trip,
      FIXED_REF_DATE
    );
    assert.equal(resCapped.data.outcome, 'does_not_meet');
    assert.equal(resCapped.overallOutcome, 'does_not_meet');
  });

  it('9. evaluates hotspot requirements accurately (yes / no / unknown)', () => {
    const trip = makeSuitableTrip({ hotspotRequired: 'required' });
    const details = makeSuitableDetails();

    const noHotspot = makeSuitableDraft({ hotspot: 'no' });
    assert.equal(
      evaluatePlanSuitability(noHotspot, details, trip, FIXED_REF_DATE).features.hotspot
        .outcome,
      'does_not_meet'
    );

    const unknownHotspot = makeSuitableDraft({ hotspot: 'unknown' });
    const resUnknown = evaluatePlanSuitability(
      unknownHotspot,
      details,
      trip,
      FIXED_REF_DATE
    );
    assert.equal(resUnknown.features.hotspot.outcome, 'needs_verification');
    assert.equal(resUnknown.overallOutcome, 'needs_verification');
  });

  it('10. evaluates voice and SMS requirements accurately (included / not_included / limited / unknown)', () => {
    const trip = makeSuitableTrip({
      voiceRequired: 'required',
      smsRequired: 'required',
    });
    const draft = makeSuitableDraft();

    const noVoiceLimitedSms = makeSuitableDetails({
      voiceCalls: 'not_included',
      smsSupport: 'limited',
    });
    const resFail = evaluatePlanSuitability(
      draft,
      noVoiceLimitedSms,
      trip,
      FIXED_REF_DATE
    );
    assert.equal(resFail.features.voice.outcome, 'does_not_meet');
    assert.equal(resFail.features.sms.outcome, 'needs_verification');
    assert.equal(resFail.overallOutcome, 'does_not_meet');

    const includedBoth = makeSuitableDetails({
      voiceCalls: 'included',
      smsSupport: 'included',
    });
    const resPass = evaluatePlanSuitability(
      draft,
      includedBoth,
      trip,
      FIXED_REF_DATE
    );
    assert.equal(resPass.features.voice.outcome, 'suitable');
    assert.equal(resPass.features.sms.outcome, 'suitable');
    assert.equal(resPass.overallOutcome, 'appears_suitable');
  });

  it('11. prevents confirmed coverage & suitability when official source URL is missing or invalid', () => {
    const trip = makeSuitableTrip();
    const draft = makeSuitableDraft();
    const noUrlDetails = makeSuitableDetails({
      officialUrl: '',
    });

    const result = evaluatePlanSuitability(draft, noUrlDetails, trip, FIXED_REF_DATE);
    assert.equal(result.freshness.officialUrlValid, false);
    assert.equal(result.coverage.outcome, 'needs_verification');
    assert.equal(result.overallOutcome, 'needs_verification');
    assert.ok(
      result.verificationReasons.some((r) => /official source URL/i.test(r))
    );
  });

  it('12. flags checked dates older than 30 days with Recheck recommended and prevents appears_suitable', () => {
    const trip = makeSuitableTrip();
    const draft = makeSuitableDraft();
    // 45 days before 2026-07-15 is 2026-05-31
    const staleDetails = makeSuitableDetails({
      checkedDate: '2026-05-31',
    });

    const result = evaluatePlanSuitability(draft, staleDetails, trip, FIXED_REF_DATE);
    assert.equal(result.freshness.recheckRecommended, true);
    assert.equal(result.freshness.daysSinceChecked, 45);
    assert.match(result.freshness.summary, /Recheck recommended/i);
    assert.equal(result.overallOutcome, 'needs_verification');
  });

  it('13. detects plan name vs structured-field mismatches without changing user inputs', () => {
    const unlimitedMismatch = createEmptyPlanDraft('p1', 'Holafly');
    unlimitedMismatch.planName = 'Europe Unlimited 5 Days';
    unlimitedMismatch.dataPreset = '5';
    unlimitedMismatch.validityDaysInput = '30';

    const warnings1 = detectPlanNameWarnings(unlimitedMismatch);
    assert.equal(warnings1.length, 2);
    assert.match(warnings1[0], /Unlimited/i);
    assert.match(warnings1[1], /5 day\(s\).*30 day\(s\)/i);
    // Input preserved untouched
    assert.equal(unlimitedMismatch.dataPreset, '5');
    assert.equal(unlimitedMismatch.validityDaysInput, '30');

    const gbMismatch = createEmptyPlanDraft('p2', 'Airalo');
    gbMismatch.planName = 'Japan 10GB 15 Days';
    gbMismatch.dataPreset = '5';
    gbMismatch.validityDaysInput = '15';

    const warnings2 = detectPlanNameWarnings(gbMismatch);
    assert.equal(warnings2.length, 1);
    assert.match(warnings2[0], /10 GB.*5 GB/i);
  });

  it('14. formats tied comparison highlights clearly with Joint labels', () => {
    const p1 = calculatePlanMetrics({
      id: 'p1',
      provider: 'Airalo',
      planName: 'Plan A',
      currency: 'AUD',
      price: 20, // A$2/GB, A$1/day
      isUnlimited: false,
      dataAllowanceGb: 10,
      validityDays: 20,
      hotspot: 'yes',
    });
    const p2 = calculatePlanMetrics({
      id: 'p2',
      provider: 'Saily',
      planName: 'Plan B',
      currency: 'AUD',
      price: 20, // A$2/GB, A$1/day
      isUnlimited: false,
      dataAllowanceGb: 10,
      validityDays: 20,
      hotspot: 'yes',
    });

    const highlights = computeComparisonHighlights([p1, p2]);
    assert.deepEqual(highlights.lowestCostPerGbPlanIds, ['p1', 'p2']);
    assert.deepEqual(highlights.lowestCostPerDayPlanIds, ['p1', 'p2']);
    assert.deepEqual(highlights.highestFixedDataPlanIds, ['p1', 'p2']);
    assert.deepEqual(highlights.longestValidityPlanIds, ['p1', 'p2']);

    assert.equal(
      getHighlightLabel('lowest_cost_per_gb', highlights.lowestCostPerGbPlanIds.length),
      'Joint lowest cost per GB'
    );
    assert.equal(
      getHighlightLabel('longest_validity', highlights.longestValidityPlanIds.length),
      'Joint longest validity'
    );
    assert.equal(getHighlightLabel('lowest_cost_per_gb', 1), 'Lowest cost per GB');
  });

  it('15. generates Australian home SIM + separate travel eSIM dual-SIM checklist accurately without blanket zero-roaming claims', () => {
    const iphoneList = buildDualSimSafetyChecklist('apple', 'Australia');
    assert.equal(iphoneList.length, 7);
    assert.ok(iphoneList.some((item) => /Cellular Data/i.test(item.settingPath ?? '')));
    assert.ok(
      iphoneList.some((item) => /Allow Cellular Data Switching/i.test(item.settingPath ?? ''))
    );
    assert.ok(
      iphoneList.some((item) => /Turning off Data Roaming alone does NOT prevent/i.test(item.guidance))
    );
    assert.ok(iphoneList.some((item) => /Wi-Fi Calling/i.test(item.title)));

    const samsungList = buildDualSimSafetyChecklist('samsung', 'Australia');
    assert.ok(samsungList.some((item) => /SIM manager/i.test(item.settingPath ?? '')));

    const pixelList = buildDualSimSafetyChecklist('google', 'Singapore');
    assert.ok(
      pixelList.some((item) => /Automatically switch data/i.test(item.settingPath ?? ''))
    );
  });

  it('16. guarantees unknown information never produces an appears_suitable outcome', () => {
    const minimalTrip = createEmptyTripRequirements();
    const emptyDraft = createEmptyPlanDraft('p1', 'Airalo');
    const emptyDetails = createEmptyPlanSuitabilityDetails();

    const emptyResult = evaluatePlanSuitability(
      emptyDraft,
      emptyDetails,
      minimalTrip,
      FIXED_REF_DATE
    );
    assert.equal(emptyResult.overallOutcome, 'needs_verification');
    assert.notEqual(emptyResult.overallOutcome, 'appears_suitable');

    // Even when fixed data, coverage, validity match numerically, unknown voice when voice required -> never suitable
    const partialUnknown = evaluatePlanSuitability(
      makeSuitableDraft(),
      makeSuitableDetails({ topUpAvailable: 'unknown', voiceCalls: 'unknown' }),
      makeSuitableTrip({ voiceRequired: 'required' }),
      FIXED_REF_DATE
    );
    assert.equal(partialUnknown.overallOutcome, 'needs_verification');
  });
});
