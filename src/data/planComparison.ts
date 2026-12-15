/**
 * Pure calculation, validation, and comparison logic for the eSIM Plan Comparison Calculator.
 * Keeps all state transient (caller holds React component state only; never writes to web storage).
 */

export type PlanProviderOption =
  | 'Airalo'
  | 'Holafly'
  | 'Saily'
  | 'Nomad'
  | 'Ubigi'
  | 'Other';

export type PlanCurrency =
  | 'INR'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'AUD'
  | 'CAD'
  | 'SGD'
  | 'JPY';

export type DataAllowancePreset =
  | '1'
  | '3'
  | '5'
  | '10'
  | '20'
  | '50'
  | 'unlimited'
  | 'custom';

export type HotspotAvailability = 'yes' | 'no' | 'unknown';

export interface PlanDraft {
  id: string;
  provider: PlanProviderOption;
  customProviderName: string;
  planName: string;
  priceInput: string;
  dataPreset: DataAllowancePreset;
  customDataGbInput: string;
  validityDaysInput: string;
  hotspot: HotspotAvailability;
  notes: string;
}

export interface PlanFieldErrors {
  provider?: string;
  planName?: string;
  priceInput?: string;
  customDataGbInput?: string;
  validityDaysInput?: string;
}

export interface EvaluatedPlan {
  id: string;
  provider: PlanProviderOption;
  displayProviderName: string;
  planName: string;
  currency: PlanCurrency;
  price: number;
  isUnlimited: boolean;
  dataAllowanceGb: number | null;
  validityDays: number;
  hotspot: HotspotAvailability;
  notes: string;
  pricePerGb: number | null;
  pricePerDay: number;
  avgDataPerDayGb: number | null;
}

export interface ComparisonHighlights {
  lowestCostPerGbPlanIds: string[];
  lowestCostPerDayPlanIds: string[];
  highestFixedDataPlanIds: string[];
  longestValidityPlanIds: string[];
}

export interface ComparisonEvaluationResult {
  isValid: boolean;
  errorsByPlanId: Record<string, PlanFieldErrors>;
  globalError: string | null;
  plans: EvaluatedPlan[];
  highlights: ComparisonHighlights;
}

export const MIN_COMPARISON_PLANS = 2;
export const MAX_COMPARISON_PLANS = 3;

export const PLAN_PROVIDERS: readonly PlanProviderOption[] = [
  'Airalo',
  'Holafly',
  'Saily',
  'Nomad',
  'Ubigi',
  'Other',
];

export const PLAN_CURRENCIES: readonly {
  code: PlanCurrency;
  symbol: string;
  label: string;
}[] = [
  { code: 'INR', symbol: '₹', label: 'INR (₹)' },
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)' },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$)' },
  { code: 'SGD', symbol: 'S$', label: 'SGD (S$)' },
  { code: 'JPY', symbol: '¥', label: 'JPY (¥)' },
];

export const DATA_ALLOWANCE_PRESETS: readonly {
  value: DataAllowancePreset;
  label: string;
}[] = [
  { value: '1', label: '1 GB' },
  { value: '3', label: '3 GB' },
  { value: '5', label: '5 GB' },
  { value: '10', label: '10 GB' },
  { value: '20', label: '20 GB' },
  { value: '50', label: '50 GB' },
  { value: 'unlimited', label: 'Unlimited' },
  { value: 'custom', label: 'Custom GB amount' },
];

export const PLAN_COMPARISON_DISCLAIMER =
  "Plan information is entered manually by the user. Prices, coverage, network speeds and provider availability are not independently verified. Check the provider's official website before purchasing.";

export const CURRENCY_CONSISTENCY_NOTE =
  'All plans in this comparison use this single selected currency. This calculator does not perform currency conversion.';

export const UNLIMITED_FAIR_USE_NOTE =
  'Fair-use limits (such as daily high-speed caps or speed throttling) may apply to Unlimited plans.';

const FLOAT_EPSILON = 1e-9;

export function createEmptyPlanDraft(
  id: string,
  defaultProvider: PlanProviderOption = 'Airalo'
): PlanDraft {
  return {
    id,
    provider: defaultProvider,
    customProviderName: '',
    planName: '',
    priceInput: '',
    dataPreset: '5',
    customDataGbInput: '',
    validityDaysInput: '',
    hotspot: 'unknown',
    notes: '',
  };
}

export function canAddPlan(planCount: number): boolean {
  return planCount < MAX_COMPARISON_PLANS;
}

export function canRemovePlan(planCount: number): boolean {
  return planCount > MIN_COMPARISON_PLANS;
}

export function addPlanDraft(
  plans: PlanDraft[],
  newId: string,
  defaultProvider: PlanProviderOption = 'Saily'
): PlanDraft[] {
  if (!canAddPlan(plans.length)) {
    return plans;
  }
  return [...plans, createEmptyPlanDraft(newId, defaultProvider)];
}

export function removePlanDraft(plans: PlanDraft[], planId: string): PlanDraft[] {
  if (!canRemovePlan(plans.length)) {
    return plans;
  }
  const filtered = plans.filter((plan) => plan.id !== planId);
  return filtered.length >= MIN_COMPARISON_PLANS ? filtered : plans;
}

/**
 * Parses a decimal string strictly (rejects stray non-numeric characters like "10abc").
 */
export function parseStrictFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return parsed;
}

export function validatePlanDraft(draft: PlanDraft): {
  errors: PlanFieldErrors;
  parsedPrice: number | null;
  isUnlimited: boolean;
  parsedDataGb: number | null;
  parsedValidityDays: number | null;
} {
  const errors: PlanFieldErrors = {};

  if (!draft.planName.trim()) {
    errors.planName = 'Enter a plan name.';
  }

  const parsedPrice = parseStrictFiniteNumber(draft.priceInput);
  if (parsedPrice === null || parsedPrice < 0) {
    errors.priceInput = 'Enter a valid non-negative price.';
  }

  const isUnlimited = draft.dataPreset === 'unlimited';
  let parsedDataGb: number | null = null;

  if (!isUnlimited) {
    if (draft.dataPreset === 'custom') {
      parsedDataGb = parseStrictFiniteNumber(draft.customDataGbInput);
      if (parsedDataGb === null || parsedDataGb <= 0) {
        errors.customDataGbInput = 'Enter a data amount greater than 0 GB.';
      }
    } else {
      parsedDataGb = Number(draft.dataPreset);
    }
  }

  const parsedValidityDays = parseStrictFiniteNumber(draft.validityDaysInput);
  if (parsedValidityDays === null || parsedValidityDays <= 0) {
    errors.validityDaysInput = 'Validity period must be greater than 0 days.';
  }

  return {
    errors,
    parsedPrice,
    isUnlimited,
    parsedDataGb,
    parsedValidityDays,
  };
}

export function calculatePlanMetrics(params: {
  id: string;
  provider: PlanProviderOption;
  customProviderName?: string;
  planName: string;
  currency: PlanCurrency;
  price: number;
  isUnlimited: boolean;
  dataAllowanceGb: number | null;
  validityDays: number;
  hotspot: HotspotAvailability;
  notes?: string;
}): EvaluatedPlan {
  if (!Number.isFinite(params.price) || params.price < 0) {
    throw new Error('Plan price must be a non-negative finite number.');
  }
  if (!Number.isFinite(params.validityDays) || params.validityDays <= 0) {
    throw new Error('Validity period must be greater than 0 days.');
  }
  if (
    !params.isUnlimited &&
    (params.dataAllowanceGb === null ||
      !Number.isFinite(params.dataAllowanceGb) ||
      params.dataAllowanceGb <= 0)
  ) {
    throw new Error('Fixed-data plans require a data allowance greater than 0 GB.');
  }

  const displayProviderName =
    params.provider === 'Other' && params.customProviderName?.trim()
      ? params.customProviderName.trim()
      : params.provider;

  const pricePerDay = params.price / params.validityDays;
  const pricePerGb =
    params.isUnlimited || params.dataAllowanceGb === null
      ? null
      : params.price / params.dataAllowanceGb;
  const avgDataPerDayGb =
    params.isUnlimited || params.dataAllowanceGb === null
      ? null
      : params.dataAllowanceGb / params.validityDays;

  return {
    id: params.id,
    provider: params.provider,
    displayProviderName,
    planName: params.planName.trim(),
    currency: params.currency,
    price: params.price,
    isUnlimited: params.isUnlimited,
    dataAllowanceGb: params.isUnlimited ? null : params.dataAllowanceGb,
    validityDays: params.validityDays,
    hotspot: params.hotspot,
    notes: (params.notes ?? '').trim(),
    pricePerGb,
    pricePerDay,
    avgDataPerDayGb,
  };
}

export function computeComparisonHighlights(
  plans: EvaluatedPlan[]
): ComparisonHighlights {
  if (plans.length === 0) {
    return {
      lowestCostPerGbPlanIds: [],
      lowestCostPerDayPlanIds: [],
      highestFixedDataPlanIds: [],
      longestValidityPlanIds: [],
    };
  }

  const fixedDataPlans = plans.filter(
    (p) => !p.isUnlimited && p.pricePerGb !== null && p.dataAllowanceGb !== null
  );

  let lowestCostPerGbPlanIds: string[] = [];
  if (fixedDataPlans.length > 0) {
    const minCostPerGb = Math.min(
      ...fixedDataPlans.map((p) => p.pricePerGb as number)
    );
    lowestCostPerGbPlanIds = fixedDataPlans
      .filter((p) => Math.abs((p.pricePerGb as number) - minCostPerGb) <= FLOAT_EPSILON)
      .map((p) => p.id);
  }

  const minCostPerDay = Math.min(...plans.map((p) => p.pricePerDay));
  const lowestCostPerDayPlanIds = plans
    .filter((p) => Math.abs(p.pricePerDay - minCostPerDay) <= FLOAT_EPSILON)
    .map((p) => p.id);

  let highestFixedDataPlanIds: string[] = [];
  if (fixedDataPlans.length > 0) {
    const maxDataGb = Math.max(
      ...fixedDataPlans.map((p) => p.dataAllowanceGb as number)
    );
    highestFixedDataPlanIds = fixedDataPlans
      .filter((p) => Math.abs((p.dataAllowanceGb as number) - maxDataGb) <= FLOAT_EPSILON)
      .map((p) => p.id);
  }

  const maxValidityDays = Math.max(...plans.map((p) => p.validityDays));
  const longestValidityPlanIds = plans
    .filter((p) => Math.abs(p.validityDays - maxValidityDays) <= FLOAT_EPSILON)
    .map((p) => p.id);

  return {
    lowestCostPerGbPlanIds,
    lowestCostPerDayPlanIds,
    highestFixedDataPlanIds,
    longestValidityPlanIds,
  };
}

export function evaluatePlanComparison(
  drafts: PlanDraft[],
  currency: PlanCurrency
): ComparisonEvaluationResult {
  const emptyHighlights: ComparisonHighlights = {
    lowestCostPerGbPlanIds: [],
    lowestCostPerDayPlanIds: [],
    highestFixedDataPlanIds: [],
    longestValidityPlanIds: [],
  };

  if (
    drafts.length < MIN_COMPARISON_PLANS ||
    drafts.length > MAX_COMPARISON_PLANS
  ) {
    return {
      isValid: false,
      errorsByPlanId: {},
      globalError: `Enter between ${MIN_COMPARISON_PLANS} and ${MAX_COMPARISON_PLANS} plans to compare.`,
      plans: [],
      highlights: emptyHighlights,
    };
  }

  const errorsByPlanId: Record<string, PlanFieldErrors> = {};
  const evaluatedPlans: EvaluatedPlan[] = [];
  let hasErrors = false;

  for (const draft of drafts) {
    const validation = validatePlanDraft(draft);
    if (Object.keys(validation.errors).length > 0) {
      errorsByPlanId[draft.id] = validation.errors;
      hasErrors = true;
      continue;
    }

    evaluatedPlans.push(
      calculatePlanMetrics({
        id: draft.id,
        provider: draft.provider,
        customProviderName: draft.customProviderName,
        planName: draft.planName,
        currency,
        price: validation.parsedPrice as number,
        isUnlimited: validation.isUnlimited,
        dataAllowanceGb: validation.parsedDataGb,
        validityDays: validation.parsedValidityDays as number,
        hotspot: draft.hotspot,
        notes: draft.notes,
      })
    );
  }

  if (hasErrors) {
    return {
      isValid: false,
      errorsByPlanId,
      globalError: 'Please fix the highlighted plan fields before comparing.',
      plans: [],
      highlights: emptyHighlights,
    };
  }

  return {
    isValid: true,
    errorsByPlanId: {},
    globalError: null,
    plans: evaluatedPlans,
    highlights: computeComparisonHighlights(evaluatedPlans),
  };
}

export function getCurrencySymbol(currency: PlanCurrency): string {
  return (
    PLAN_CURRENCIES.find((entry) => entry.code === currency)?.symbol ?? currency
  );
}

export function formatMoney(amount: number, currency: PlanCurrency): string {
  const symbol = getCurrencySymbol(currency);
  const rounded = Math.round(amount * 100) / 100;
  const formatted =
    currency === 'JPY' && Number.isInteger(rounded)
      ? rounded.toLocaleString('en-US', {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        })
      : rounded.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
  return `${symbol}${formatted}`;
}

export function formatNumberCompact(value: number, maxDecimals = 2): string {
  const factor = Math.pow(10, maxDecimals);
  const rounded = Math.round(value * factor) / factor;
  return Number.isInteger(rounded) ? `${rounded}` : `${rounded}`;
}

export function formatHotspotLabel(hotspot: HotspotAvailability): string {
  switch (hotspot) {
    case 'yes':
      return 'Yes';
    case 'no':
      return 'No';
    case 'unknown':
    default:
      return 'Unknown';
  }
}
