import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addPlanDraft,
  calculatePlanMetrics,
  canAddPlan,
  canRemovePlan,
  computeComparisonHighlights,
  createEmptyPlanDraft,
  CURRENCY_CONSISTENCY_NOTE,
  evaluatePlanComparison,
  formatMoney,
  MAX_COMPARISON_PLANS,
  MIN_COMPARISON_PLANS,
  PLAN_COMPARISON_DISCLAIMER,
  PlanDraft,
  removePlanDraft,
  UNLIMITED_FAIR_USE_NOTE,
} from '../src/data/planComparison.ts';

function makeDraft(overrides: Partial<PlanDraft> & { id: string }): PlanDraft {
  return {
    ...createEmptyPlanDraft(overrides.id),
    planName: `Plan ${overrides.id}`,
    priceInput: '20',
    dataPreset: '10',
    validityDaysInput: '10',
    ...overrides,
  };
}

describe('eSIM Plan Comparison Calculator', () => {
  it('1. calculates Price per GB accurately for fixed-data plans', () => {
    const metrics = calculatePlanMetrics({
      id: 'p1',
      provider: 'Airalo',
      planName: 'Japan 10GB',
      currency: 'USD',
      price: 18,
      isUnlimited: false,
      dataAllowanceGb: 10,
      validityDays: 30,
      hotspot: 'yes',
    });

    assert.ok(metrics.pricePerGb !== null);
    assert.ok(Math.abs(metrics.pricePerGb - 1.8) < 1e-9);
  });

  it('2. calculates Price per day accurately', () => {
    const metrics = calculatePlanMetrics({
      id: 'p1',
      provider: 'Saily',
      planName: 'Europe 30d',
      currency: 'EUR',
      price: 29.99,
      isUnlimited: false,
      dataAllowanceGb: 20,
      validityDays: 30,
      hotspot: 'yes',
    });

    assert.ok(Math.abs(metrics.pricePerDay - 29.99 / 30) < 1e-9);
  });

  it('3. calculates Average included data per day accurately for fixed-data plans', () => {
    const metrics = calculatePlanMetrics({
      id: 'p1',
      provider: 'Nomad',
      planName: 'APAC 15GB',
      currency: 'SGD',
      price: 25,
      isUnlimited: false,
      dataAllowanceGb: 15,
      validityDays: 10,
      hotspot: 'unknown',
    });

    assert.ok(metrics.avgDataPerDayGb !== null);
    assert.ok(Math.abs(metrics.avgDataPerDayGb - 1.5) < 1e-9);
  });

  it('4. handles Unlimited data plans (price per day calculated, price per GB Not applicable)', () => {
    const draft = makeDraft({
      id: 'u1',
      provider: 'Holafly',
      planName: 'USA Unlimited 7 Days',
      priceInput: '27.30',
      dataPreset: 'unlimited',
      validityDaysInput: '7',
      hotspot: 'no',
    });
    const fixedDraft = makeDraft({
      id: 'f1',
      provider: 'Airalo',
      planName: 'USA 10GB 30 Days',
      priceInput: '26',
      dataPreset: '10',
      validityDaysInput: '30',
      hotspot: 'yes',
    });

    const result = evaluatePlanComparison([draft, fixedDraft], 'USD');
    assert.equal(result.isValid, true);
    const unlimitedPlan = result.plans.find((p) => p.id === 'u1');
    assert.ok(unlimitedPlan);
    assert.equal(unlimitedPlan.isUnlimited, true);
    assert.equal(unlimitedPlan.dataAllowanceGb, null);
    assert.equal(unlimitedPlan.pricePerGb, null);
    assert.equal(unlimitedPlan.avgDataPerDayGb, null);
    assert.ok(Math.abs(unlimitedPlan.pricePerDay - 3.9) < 1e-9);
    assert.match(UNLIMITED_FAIR_USE_NOTE, /fair-use/i);
  });

  it('5. handles decimal prices and custom decimal data allowances cleanly', () => {
    const draftA = makeDraft({
      id: 'd1',
      provider: 'Ubigi',
      planName: 'Promo 2.5GB',
      priceInput: '12.45',
      dataPreset: 'custom',
      customDataGbInput: '2.5',
      validityDaysInput: '7',
    });
    const draftB = makeDraft({
      id: 'd2',
      provider: 'Other',
      customProviderName: 'LocalTravel',
      planName: 'Standard 5.5GB',
      priceInput: '19.80',
      dataPreset: 'custom',
      customDataGbInput: '5.5',
      validityDaysInput: '11',
    });

    const result = evaluatePlanComparison([draftA, draftB], 'AUD');
    assert.equal(result.isValid, true);
    assert.equal(result.plans[1].displayProviderName, 'LocalTravel');
    assert.ok(Math.abs((result.plans[0].pricePerGb ?? 0) - 12.45 / 2.5) < 1e-9);
    assert.ok(Math.abs(result.plans[0].pricePerDay - 12.45 / 7) < 1e-9);
    assert.ok(Math.abs((result.plans[0].avgDataPerDayGb ?? 0) - 2.5 / 7) < 1e-9);
    assert.ok(Math.abs((result.plans[1].pricePerGb ?? 0) - 19.8 / 5.5) < 1e-9);
    assert.ok(Math.abs(result.plans[1].pricePerDay - 19.8 / 11) < 1e-9);
    assert.ok(Math.abs((result.plans[1].avgDataPerDayGb ?? 0) - 0.5) < 1e-9);
  });

  it('6. rejects invalid, empty, or negative numeric inputs with field-level errors', () => {
    const invalidDraft = makeDraft({
      id: 'bad1',
      planName: '   ',
      priceInput: '-10',
      dataPreset: 'custom',
      customDataGbInput: '-2',
      validityDaysInput: '14',
    });
    const nonNumericDraft = makeDraft({
      id: 'bad2',
      planName: 'Valid Name',
      priceInput: '12abc',
      dataPreset: 'custom',
      customDataGbInput: 'abc',
      validityDaysInput: '-5',
    });

    const result = evaluatePlanComparison([invalidDraft, nonNumericDraft], 'USD');
    assert.equal(result.isValid, false);
    assert.ok(result.globalError);
    assert.ok(result.errorsByPlanId['bad1'].planName);
    assert.ok(result.errorsByPlanId['bad1'].priceInput);
    assert.ok(result.errorsByPlanId['bad1'].customDataGbInput);
    assert.ok(result.errorsByPlanId['bad2'].priceInput);
    assert.ok(result.errorsByPlanId['bad2'].customDataGbInput);
    assert.ok(result.errorsByPlanId['bad2'].validityDaysInput);
  });

  it('7. rejects zero validity days safely without division by zero', () => {
    const zeroValidityDraft = makeDraft({
      id: 'z1',
      planName: 'Zero Days',
      priceInput: '15',
      dataPreset: '5',
      validityDaysInput: '0',
    });
    const validDraft = makeDraft({
      id: 'v1',
      planName: 'Valid Plan',
      priceInput: '20',
      dataPreset: '10',
      validityDaysInput: '15',
    });

    const result = evaluatePlanComparison([zeroValidityDraft, validDraft], 'USD');
    assert.equal(result.isValid, false);
    assert.ok(result.errorsByPlanId['z1'].validityDaysInput);
    assert.throws(() =>
      calculatePlanMetrics({
        id: 'z1',
        provider: 'Airalo',
        planName: 'Zero',
        currency: 'USD',
        price: 15,
        isUnlimited: false,
        dataAllowanceGb: 5,
        validityDays: 0,
        hotspot: 'yes',
      })
    );
  });

  it('8. enforces a single currency across all compared plans with no currency conversion', () => {
    const planA = makeDraft({
      id: 'c1',
      provider: 'Airalo',
      planName: 'India 10GB',
      priceInput: '1200',
      dataPreset: '10',
      validityDaysInput: '30',
    });
    const planB = makeDraft({
      id: 'c2',
      provider: 'Saily',
      planName: 'India 20GB',
      priceInput: '2000',
      dataPreset: '20',
      validityDaysInput: '30',
    });

    const result = evaluatePlanComparison([planA, planB], 'INR');
    assert.equal(result.isValid, true);
    assert.equal(result.plans[0].currency, 'INR');
    assert.equal(result.plans[1].currency, 'INR');
    assert.match(formatMoney(1200, 'INR'), /^₹/);
    assert.match(CURRENCY_CONSISTENCY_NOTE, /does not perform currency conversion/i);
    assert.equal(
      PLAN_COMPARISON_DISCLAIMER,
      "Plan information is entered manually by the user. Prices, coverage, network speeds and provider availability are not independently verified. Check the provider's official website before purchasing."
    );
  });

  it('9. computes comparison highlights accurately and excludes Unlimited from fixed-data highlights', () => {
    const planA = calculatePlanMetrics({
      id: 'a',
      provider: 'Airalo',
      planName: 'Budget 10GB',
      currency: 'USD',
      price: 15, // $1.50/GB, $1.00/day
      isUnlimited: false,
      dataAllowanceGb: 10,
      validityDays: 15,
      hotspot: 'yes',
    });
    const planB = calculatePlanMetrics({
      id: 'b',
      provider: 'Nomad',
      planName: 'Long Stay 20GB',
      currency: 'USD',
      price: 36, // $1.80/GB, $1.20/day
      isUnlimited: false,
      dataAllowanceGb: 20, // Highest fixed data
      validityDays: 30, // Longest validity
      hotspot: 'yes',
    });
    const planC = calculatePlanMetrics({
      id: 'c',
      provider: 'Holafly',
      planName: 'Unlimited Week',
      currency: 'USD',
      price: 21, // N/A/GB, $3.00/day
      isUnlimited: true,
      dataAllowanceGb: null,
      validityDays: 7,
      hotspot: 'no',
    });

    const highlights = computeComparisonHighlights([planA, planB, planC]);
    assert.deepEqual(highlights.lowestCostPerGbPlanIds, ['a']);
    assert.deepEqual(highlights.lowestCostPerDayPlanIds, ['a']);
    assert.deepEqual(highlights.highestFixedDataPlanIds, ['b']);
    assert.deepEqual(highlights.longestValidityPlanIds, ['b']);
  });

  it('10. enforces adding and removing plans strictly between 2 and 3 plans', () => {
    const initial: PlanDraft[] = [
      createEmptyPlanDraft('plan-1', 'Airalo'),
      createEmptyPlanDraft('plan-2', 'Holafly'),
    ];
    assert.equal(initial.length, MIN_COMPARISON_PLANS);
    assert.equal(canAddPlan(initial.length), true);
    assert.equal(canRemovePlan(initial.length), false);

    // Cannot remove below 2
    const stillTwo = removePlanDraft(initial, 'plan-2');
    assert.equal(stillTwo.length, 2);

    // Can add up to 3
    const three = addPlanDraft(stillTwo, 'plan-3', 'Saily');
    assert.equal(three.length, MAX_COMPARISON_PLANS);
    assert.equal(canAddPlan(three.length), false);
    assert.equal(canRemovePlan(three.length), true);

    // Cannot add a 4th plan
    const stillThree = addPlanDraft(three, 'plan-4', 'Nomad');
    assert.equal(stillThree.length, 3);

    // Can remove back down to 2
    const backToTwo = removePlanDraft(stillThree, 'plan-2');
    assert.equal(backToTwo.length, 2);
    assert.deepEqual(
      backToTwo.map((p) => p.id),
      ['plan-1', 'plan-3']
    );
  });
});
