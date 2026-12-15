import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Coins,
  Info,
  Plus,
  RotateCcw,
  Scale,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import {
  addPlanDraft,
  canAddPlan,
  canRemovePlan,
  ComparisonEvaluationResult,
  createEmptyPlanDraft,
  CURRENCY_CONSISTENCY_NOTE,
  DATA_ALLOWANCE_PRESETS,
  evaluatePlanComparison,
  EvaluatedPlan,
  formatHotspotLabel,
  formatMoney,
  formatNumberCompact,
  HotspotAvailability,
  MAX_COMPARISON_PLANS,
  PLAN_COMPARISON_DISCLAIMER,
  PLAN_CURRENCIES,
  PLAN_PROVIDERS,
  PlanCurrency,
  PlanDraft,
  PlanFieldErrors,
  removePlanDraft,
  UNLIMITED_FAIR_USE_NOTE,
} from '../data/planComparison';

interface PlanComparisonScreenProps {
  onBackToHome: () => void;
  onStartDiagnosis?: () => void;
}

const INITIAL_DRAFTS = (): PlanDraft[] => [
  createEmptyPlanDraft('plan-1', 'Airalo'),
  createEmptyPlanDraft('plan-2', 'Holafly'),
];

export const PlanComparisonScreen: React.FC<PlanComparisonScreenProps> = ({
  onBackToHome,
  onStartDiagnosis,
}) => {
  const nextPlanCounterRef = useRef(3);

  // All comparison state is strictly in React component state (never persisted to storage)
  const [currency, setCurrency] = useState<PlanCurrency>('USD');
  const [drafts, setDrafts] = useState<PlanDraft[]>(INITIAL_DRAFTS);
  const [errorsByPlanId, setErrorsByPlanId] = useState<
    Record<string, PlanFieldErrors>
  >({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [comparisonResult, setComparisonResult] =
    useState<ComparisonEvaluationResult | null>(null);

  const selectedCurrencyMeta =
    PLAN_CURRENCIES.find((c) => c.code === currency) ?? PLAN_CURRENCIES[1];

  const handleUpdateDraft = (
    planId: string,
    patch: Partial<PlanDraft>
  ) => {
    setDrafts((prev) =>
      prev.map((draft) =>
        draft.id === planId ? { ...draft, ...patch } : draft
      )
    );
    setComparisonResult(null);
    setGlobalError(null);
    setErrorsByPlanId((prev) => {
      if (!prev[planId]) return prev;
      const nextPlanErrors = { ...prev[planId] };
      (Object.keys(patch) as (keyof PlanDraft)[]).forEach((field) => {
        if (field in nextPlanErrors) {
          delete nextPlanErrors[field as keyof PlanFieldErrors];
        }
        if (field === 'dataPreset' && patch.dataPreset !== 'custom') {
          delete nextPlanErrors.customDataGbInput;
        }
      });
      return {
        ...prev,
        [planId]: nextPlanErrors,
      };
    });
  };

  const handleCurrencyChange = (nextCurrency: PlanCurrency) => {
    setCurrency(nextCurrency);
    if (comparisonResult && comparisonResult.isValid) {
      setComparisonResult(evaluatePlanComparison(drafts, nextCurrency));
    }
  };

  const handleAddPlan = () => {
    if (!canAddPlan(drafts.length)) return;
    const id = `plan-${nextPlanCounterRef.current}`;
    nextPlanCounterRef.current += 1;
    setDrafts((prev) => addPlanDraft(prev, id, 'Saily'));
    setComparisonResult(null);
    setGlobalError(null);
  };

  const handleRemovePlan = (planId: string) => {
    if (!canRemovePlan(drafts.length)) return;
    setDrafts((prev) => removePlanDraft(prev, planId));
    setComparisonResult(null);
    setGlobalError(null);
    setErrorsByPlanId((prev) => {
      const next = { ...prev };
      delete next[planId];
      return next;
    });
  };

  const handleComparePlans = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const result = evaluatePlanComparison(drafts, currency);
    setErrorsByPlanId(result.errorsByPlanId);
    setGlobalError(result.globalError);
    if (result.isValid) {
      setComparisonResult(result);
    } else {
      setComparisonResult(null);
    }
  };

  const handleClearComparison = () => {
    nextPlanCounterRef.current = 3;
    setCurrency('USD');
    setDrafts(INITIAL_DRAFTS());
    setErrorsByPlanId({});
    setGlobalError(null);
    setComparisonResult(null);
  };

  const getPlanDistinctionBadges = (
    plan: EvaluatedPlan,
    result: ComparisonEvaluationResult
  ): string[] => {
    const badges: string[] = [];
    if (result.highlights.lowestCostPerGbPlanIds.includes(plan.id)) {
      badges.push('Lowest cost per GB');
    }
    if (result.highlights.lowestCostPerDayPlanIds.includes(plan.id)) {
      badges.push('Lowest cost per day');
    }
    if (result.highlights.highestFixedDataPlanIds.includes(plan.id)) {
      badges.push('Highest fixed-data allowance');
    }
    if (result.highlights.longestValidityPlanIds.includes(plan.id)) {
      badges.push('Longest validity');
    }
    return badges;
  };

  const formatHighlightPlanNames = (
    planIds: string[],
    plans: EvaluatedPlan[]
  ): string => {
    if (planIds.length === 0) return 'Not applicable';
    return planIds
      .map((id) => {
        const plan = plans.find((p) => p.id === id);
        return plan ? `${plan.displayProviderName} (${plan.planName})` : '';
      })
      .filter(Boolean)
      .join(' & ');
  };

  const hasUnlimitedInComparison =
    comparisonResult?.plans.some((p) => p.isUnlimited) ?? false;

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-4 py-4 sm:py-6 animate-fade-in">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <button
          id="plan-comparison-back-home-btn"
          type="button"
          onClick={onBackToHome}
          className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm rounded-xl border border-slate-200 shadow-xs transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        {onStartDiagnosis && (
          <button
            id="plan-comparison-start-diagnosis-btn"
            type="button"
            onClick={onStartDiagnosis}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-blue-50 hover:bg-blue-100 text-blue-800 font-semibold text-sm rounded-xl border border-blue-200 shadow-xs transition-colors cursor-pointer"
          >
            <Stethoscope className="w-4 h-4 text-blue-600" />
            <span>Start eSIM Diagnosis</span>
          </button>
        )}
      </div>

      {/* Header & Single Currency Selector */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 mb-5">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-xs font-bold uppercase tracking-wider mb-3">
              <Scale className="w-3.5 h-3.5" />
              <span>Side-by-Side Calculator</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
              eSIM Plan Comparison Calculator
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Enter details for 2 or 3 travel eSIM plans to calculate price per GB,
              price per day, and average daily data side by side. Everything stays
              in temporary memory and clears automatically if you leave or refresh.
            </p>
          </div>

          <div className="w-full md:w-64 shrink-0 bg-slate-50 rounded-xl border border-slate-200 p-4">
            <label
              htmlFor="plan-comparison-currency"
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
            >
              <Coins className="w-4 h-4 text-blue-600" />
              <span>Comparison Currency</span>
            </label>
            <select
              id="plan-comparison-currency"
              value={currency}
              onChange={(e) =>
                handleCurrencyChange(e.target.value as PlanCurrency)
              }
              className="w-full min-h-[44px] px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {PLAN_CURRENCIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-600 leading-relaxed mt-2">
              {CURRENCY_CONSISTENCY_NOTE}
            </p>
          </div>
        </div>

        {/* Manual Input Disclaimer */}
        <div
          id="plan-comparison-disclaimer"
          className="mt-5 p-3.5 sm:p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-amber-950 font-medium leading-relaxed">
            {PLAN_COMPARISON_DISCLAIMER}
          </p>
        </div>
      </section>

      {/* Plan Entry Form */}
      <form onSubmit={handleComparePlans} noValidate className="space-y-5">
        <div
          className={`grid grid-cols-1 gap-4 ${
            drafts.length === 3 ? 'lg:grid-cols-3' : 'md:grid-cols-2'
          }`}
        >
          {drafts.map((draft, index) => {
            const fieldErrors = errorsByPlanId[draft.id] || {};
            const removable = canRemovePlan(drafts.length);

            return (
              <div
                key={draft.id}
                data-plan-card-index={index + 1}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col gap-4"
              >
                {/* Plan Card Header */}
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-blue-600 text-white text-xs font-bold">
                      {index + 1}
                    </span>
                    <h2 className="text-base font-bold text-slate-900">
                      Plan {index + 1}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemovePlan(draft.id)}
                    disabled={!removable}
                    title={
                      removable
                        ? `Remove Plan ${index + 1}`
                        : 'At least 2 plans are required to compare'
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg border transition-colors ${
                      removable
                        ? 'text-red-700 bg-red-50 hover:bg-red-100 border-red-200 cursor-pointer'
                        : 'text-slate-400 bg-slate-50 border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Plan</span>
                  </button>
                </div>

                {/* Provider */}
                <div>
                  <label
                    htmlFor={`${draft.id}-provider`}
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Provider Name
                  </label>
                  <select
                    id={`${draft.id}-provider`}
                    value={draft.provider}
                    onChange={(e) =>
                      handleUpdateDraft(draft.id, {
                        provider: e.target.value as PlanDraft['provider'],
                      })
                    }
                    className="w-full min-h-[44px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {PLAN_PROVIDERS.map((provider) => (
                      <option key={provider} value={provider}>
                        {provider}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Optional custom provider name when Other is chosen */}
                {draft.provider === 'Other' && (
                  <div>
                    <label
                      htmlFor={`${draft.id}-custom-provider`}
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      Custom Provider Name (Optional)
                    </label>
                    <input
                      id={`${draft.id}-custom-provider`}
                      type="text"
                      value={draft.customProviderName}
                      onChange={(e) =>
                        handleUpdateDraft(draft.id, {
                          customProviderName: e.target.value,
                        })
                      }
                      placeholder="e.g., Local Carrier eSIM"
                      className="w-full min-h-[44px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                )}

                {/* Plan Name */}
                <div>
                  <label
                    htmlFor={`${draft.id}-plan-name`}
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Plan Name
                  </label>
                  <input
                    id={`${draft.id}-plan-name`}
                    type="text"
                    value={draft.planName}
                    onChange={(e) =>
                      handleUpdateDraft(draft.id, { planName: e.target.value })
                    }
                    placeholder="e.g., Japan 10GB 30 Days"
                    aria-invalid={Boolean(fieldErrors.planName)}
                    className={`w-full min-h-[44px] px-3 py-2 bg-white border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      fieldErrors.planName
                        ? 'border-red-400 focus:ring-red-500/30 focus:border-red-500'
                        : 'border-slate-300 focus:ring-blue-500 focus:border-blue-500'
                    }`}
                  />
                  {fieldErrors.planName && (
                    <p
                      role="alert"
                      className="mt-1 text-xs font-medium text-red-600"
                    >
                      {fieldErrors.planName}
                    </p>
                  )}
                </div>

                {/* Plan Price & Validity Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor={`${draft.id}-price`}
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      Plan Price ({selectedCurrencyMeta.code})
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-slate-500">
                        {selectedCurrencyMeta.symbol}
                      </span>
                      <input
                        id={`${draft.id}-price`}
                        type="number"
                        step="0.01"
                        min="0"
                        inputMode="decimal"
                        value={draft.priceInput}
                        onChange={(e) =>
                          handleUpdateDraft(draft.id, {
                            priceInput: e.target.value,
                          })
                        }
                        placeholder="0.00"
                        aria-invalid={Boolean(fieldErrors.priceInput)}
                        className={`w-full min-h-[44px] pl-9 pr-3 py-2 bg-white border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                          fieldErrors.priceInput
                            ? 'border-red-400 focus:ring-red-500/30 focus:border-red-500'
                            : 'border-slate-300 focus:ring-blue-500 focus:border-blue-500'
                        }`}
                      />
                    </div>
                    {fieldErrors.priceInput && (
                      <p
                        role="alert"
                        className="mt-1 text-xs font-medium text-red-600"
                      >
                        {fieldErrors.priceInput}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={`${draft.id}-validity`}
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      Validity Period (Days)
                    </label>
                    <input
                      id={`${draft.id}-validity`}
                      type="number"
                      step="1"
                      min="1"
                      inputMode="decimal"
                      value={draft.validityDaysInput}
                      onChange={(e) =>
                        handleUpdateDraft(draft.id, {
                          validityDaysInput: e.target.value,
                        })
                      }
                      placeholder="e.g., 30"
                      aria-invalid={Boolean(fieldErrors.validityDaysInput)}
                      className={`w-full min-h-[44px] px-3 py-2 bg-white border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        fieldErrors.validityDaysInput
                          ? 'border-red-400 focus:ring-red-500/30 focus:border-red-500'
                          : 'border-slate-300 focus:ring-blue-500 focus:border-blue-500'
                      }`}
                    />
                    {fieldErrors.validityDaysInput && (
                      <p
                        role="alert"
                        className="mt-1 text-xs font-medium text-red-600"
                      >
                        {fieldErrors.validityDaysInput}
                      </p>
                    )}
                  </div>
                </div>

                {/* Data Allowance */}
                <div>
                  <label
                    htmlFor={`${draft.id}-data-preset`}
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Data Allowance
                  </label>
                  <select
                    id={`${draft.id}-data-preset`}
                    value={draft.dataPreset}
                    onChange={(e) =>
                      handleUpdateDraft(draft.id, {
                        dataPreset: e.target.value as PlanDraft['dataPreset'],
                      })
                    }
                    className="w-full min-h-[44px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {DATA_ALLOWANCE_PRESETS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </select>

                  {draft.dataPreset === 'custom' && (
                    <div className="mt-2.5">
                      <label
                        htmlFor={`${draft.id}-custom-data`}
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Custom Data Amount (GB)
                      </label>
                      <input
                        id={`${draft.id}-custom-data`}
                        type="number"
                        step="0.1"
                        min="0.1"
                        inputMode="decimal"
                        value={draft.customDataGbInput}
                        onChange={(e) =>
                          handleUpdateDraft(draft.id, {
                            customDataGbInput: e.target.value,
                          })
                        }
                        placeholder="e.g., 15"
                        aria-invalid={Boolean(fieldErrors.customDataGbInput)}
                        className={`w-full min-h-[44px] px-3 py-2 bg-white border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                          fieldErrors.customDataGbInput
                            ? 'border-red-400 focus:ring-red-500/30 focus:border-red-500'
                            : 'border-slate-300 focus:ring-blue-500 focus:border-blue-500'
                        }`}
                      />
                      {fieldErrors.customDataGbInput && (
                        <p
                          role="alert"
                          className="mt-1 text-xs font-medium text-red-600"
                        >
                          {fieldErrors.customDataGbInput}
                        </p>
                      )}
                    </div>
                  )}

                  {draft.dataPreset === 'unlimited' && (
                    <p className="mt-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 leading-relaxed">
                      {UNLIMITED_FAIR_USE_NOTE}
                    </p>
                  )}
                </div>

                {/* Hotspot Availability */}
                <div>
                  <span className="block text-xs font-bold text-slate-700 mb-1.5">
                    Hotspot Availability
                  </span>
                  <div
                    role="group"
                    aria-label={`Hotspot availability for Plan ${index + 1}`}
                    className="grid grid-cols-3 gap-2"
                  >
                    {(['yes', 'no', 'unknown'] as HotspotAvailability[]).map(
                      (option) => {
                        const selected = draft.hotspot === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() =>
                              handleUpdateDraft(draft.id, { hotspot: option })
                            }
                            aria-pressed={selected}
                            className={`min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {formatHotspotLabel(option)}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Optional Notes */}
                <div className="mt-auto">
                  <label
                    htmlFor={`${draft.id}-notes`}
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Optional Notes
                  </label>
                  <input
                    id={`${draft.id}-notes`}
                    type="text"
                    value={draft.notes}
                    onChange={(e) =>
                      handleUpdateDraft(draft.id, { notes: e.target.value })
                    }
                    placeholder="e.g., 5G included, data-only, top-up available"
                    className="w-full min-h-[44px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Validation Banner */}
        {globalError && (
          <div
            id="plan-comparison-validation-error"
            role="alert"
            className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-sm font-medium text-red-800"
          >
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{globalError}</span>
          </div>
        )}

        {/* Controls Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              id="add-plan-btn"
              type="button"
              onClick={handleAddPlan}
              disabled={!canAddPlan(drafts.length)}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl border transition-colors ${
                canAddPlan(drafts.length)
                  ? 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-300 cursor-pointer'
                  : 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>
                Add Plan ({drafts.length}/{MAX_COMPARISON_PLANS})
              </span>
            </button>

            <button
              id="clear-comparison-btn"
              type="button"
              onClick={handleClearComparison}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm rounded-xl border border-slate-300 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Clear Comparison</span>
            </button>
          </div>

          <button
            id="compare-plans-btn"
            type="submit"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-sm sm:text-base rounded-xl shadow-sm transition-colors cursor-pointer"
          >
            <Scale className="w-4 h-4" />
            <span>Compare Plans</span>
          </button>
        </div>
      </form>

      {/* Empty State or Comparison Results */}
      <section className="mt-6" aria-live="polite">
        {!comparisonResult ? (
          <div
            id="plan-comparison-empty-state"
            className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 sm:p-8 text-center"
          >
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 mb-3">
              <Scale className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-1.5">
              Ready to Compare Your Travel eSIM Plans
            </h2>
            <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              Fill in at least 2 plans above with price, data allowance, and
              validity days, then click <strong>Compare Plans</strong> to see
              cost per GB, cost per day, average daily data, and side-by-side
              distinctions.
            </p>
          </div>
        ) : (
          <div id="plan-comparison-results" className="space-y-5">
            {/* Distinction Summary Cards */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-blue-600 shrink-0" />
                  <span>Comparison Highlights</span>
                </h2>
                <span className="text-xs font-semibold text-slate-500">
                  Currency: {currency} (no conversion performed)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-1">
                    Lowest Cost per GB
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {comparisonResult.highlights.lowestCostPerGbPlanIds.length > 0
                      ? formatHighlightPlanNames(
                          comparisonResult.highlights.lowestCostPerGbPlanIds,
                          comparisonResult.plans
                        )
                      : 'Not applicable (Unlimited plans only)'}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200">
                  <div className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-1">
                    Lowest Cost per Day
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {formatHighlightPlanNames(
                      comparisonResult.highlights.lowestCostPerDayPlanIds,
                      comparisonResult.plans
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200">
                  <div className="text-xs font-bold uppercase tracking-wider text-indigo-800 mb-1">
                    Highest Fixed-Data Allowance
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {comparisonResult.highlights.highestFixedDataPlanIds
                      .length > 0
                      ? formatHighlightPlanNames(
                          comparisonResult.highlights.highestFixedDataPlanIds,
                          comparisonResult.plans
                        )
                      : 'Not applicable (no fixed-data plans)'}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Longest Validity
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {formatHighlightPlanNames(
                      comparisonResult.highlights.longestValidityPlanIds,
                      comparisonResult.plans
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5">
                <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  No single plan is declared the overall winner. The best choice
                  depends on your personal requirements, such as trip length,
                  daily data usage, hotspot tethering, and network coverage at your
                  destination.
                </p>
              </div>
            </div>

            {hasUnlimitedInComparison && (
              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-2.5 text-xs sm:text-sm text-blue-950">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  For Unlimited plans, price per GB is{' '}
                  <strong>Not applicable</strong>. {UNLIMITED_FAIR_USE_NOTE}
                </span>
              </div>
            )}

            {/* Mobile Responsive Comparison Cards */}
            <div className="grid grid-cols-1 gap-4 md:hidden">
              {comparisonResult.plans.map((plan) => {
                const badges = getPlanDistinctionBadges(plan, comparisonResult);
                return (
                  <div
                    key={plan.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3"
                  >
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
                        {plan.displayProviderName}
                      </div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {plan.planName}
                      </h3>
                    </div>

                    {badges.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {badges.map((badge) => (
                          <span
                            key={badge}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{badge}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-2 border-t border-slate-100 text-sm">
                      <div>
                        <dt className="text-xs font-semibold text-slate-500">
                          Total Price
                        </dt>
                        <dd className="font-bold text-slate-900">
                          {formatMoney(plan.price, plan.currency)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold text-slate-500">
                          Validity
                        </dt>
                        <dd className="font-bold text-slate-900">
                          {formatNumberCompact(plan.validityDays)} days
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold text-slate-500">
                          Data Allowance
                        </dt>
                        <dd className="font-bold text-slate-900">
                          {plan.isUnlimited
                            ? 'Unlimited'
                            : `${formatNumberCompact(plan.dataAllowanceGb ?? 0)} GB`}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold text-slate-500">
                          Hotspot
                        </dt>
                        <dd className="font-bold text-slate-900">
                          {formatHotspotLabel(plan.hotspot)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold text-slate-500">
                          Cost per GB
                        </dt>
                        <dd className="font-bold text-slate-900">
                          {plan.pricePerGb === null
                            ? 'Not applicable'
                            : `${formatMoney(plan.pricePerGb, plan.currency)} / GB`}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold text-slate-500">
                          Cost per Day
                        </dt>
                        <dd className="font-bold text-slate-900">
                          {formatMoney(plan.pricePerDay, plan.currency)} / day
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-xs font-semibold text-slate-500">
                          Avg. Included Data per Day
                        </dt>
                        <dd className="font-semibold text-slate-900">
                          {plan.avgDataPerDayGb === null
                            ? 'Not applicable (Unlimited; fair-use limits may apply)'
                            : `${formatNumberCompact(plan.avgDataPerDayGb)} GB / day`}
                        </dd>
                      </div>
                      {plan.notes && (
                        <div className="col-span-2 pt-1 border-t border-slate-100">
                          <dt className="text-xs font-semibold text-slate-500">
                            Notes
                          </dt>
                          <dd className="text-xs text-slate-700 mt-0.5">
                            {plan.notes}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                );
              })}
            </div>

            {/* Desktop Side-by-Side Comparison Table */}
            <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="py-4 px-5 text-xs font-bold uppercase tracking-wider text-slate-500 w-52">
                        Metric
                      </th>
                      {comparisonResult.plans.map((plan) => (
                        <th key={plan.id} className="py-4 px-5 align-top">
                          <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
                            {plan.displayProviderName}
                          </div>
                          <div className="text-base font-extrabold text-slate-900 mt-0.5">
                            {plan.planName}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    <tr>
                      <th className="py-3.5 px-5 font-semibold text-slate-600 bg-slate-50/40">
                        Total Price
                      </th>
                      {comparisonResult.plans.map((plan) => (
                        <td
                          key={plan.id}
                          className="py-3.5 px-5 font-bold text-slate-900"
                        >
                          {formatMoney(plan.price, plan.currency)}
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <th className="py-3.5 px-5 font-semibold text-slate-600 bg-slate-50/40">
                        Data Allowance
                      </th>
                      {comparisonResult.plans.map((plan) => {
                        const isHighest =
                          comparisonResult.highlights.highestFixedDataPlanIds.includes(
                            plan.id
                          );
                        return (
                          <td
                            key={plan.id}
                            className="py-3.5 px-5 font-bold text-slate-900"
                          >
                            <div>
                              {plan.isUnlimited
                                ? 'Unlimited'
                                : `${formatNumberCompact(
                                    plan.dataAllowanceGb ?? 0
                                  )} GB`}
                            </div>
                            {plan.isUnlimited && (
                              <div className="text-xs font-normal text-slate-600 mt-0.5">
                                Fair-use limits may apply
                              </div>
                            )}
                            {isHighest && (
                              <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-semibold">
                                Highest fixed data
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>

                    <tr>
                      <th className="py-3.5 px-5 font-semibold text-slate-600 bg-slate-50/40">
                        Validity
                      </th>
                      {comparisonResult.plans.map((plan) => {
                        const isLongest =
                          comparisonResult.highlights.longestValidityPlanIds.includes(
                            plan.id
                          );
                        return (
                          <td
                            key={plan.id}
                            className="py-3.5 px-5 font-bold text-slate-900"
                          >
                            <div>
                              {formatNumberCompact(plan.validityDays)} days
                            </div>
                            {isLongest && (
                              <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold">
                                Longest validity
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>

                    <tr>
                      <th className="py-3.5 px-5 font-semibold text-slate-600 bg-slate-50/40">
                        Hotspot Availability
                      </th>
                      {comparisonResult.plans.map((plan) => (
                        <td
                          key={plan.id}
                          className="py-3.5 px-5 font-semibold text-slate-900"
                        >
                          {formatHotspotLabel(plan.hotspot)}
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <th className="py-3.5 px-5 font-semibold text-slate-600 bg-slate-50/40">
                        Cost per GB
                      </th>
                      {comparisonResult.plans.map((plan) => {
                        const isLowest =
                          comparisonResult.highlights.lowestCostPerGbPlanIds.includes(
                            plan.id
                          );
                        return (
                          <td
                            key={plan.id}
                            className="py-3.5 px-5 font-bold text-slate-900"
                          >
                            <div>
                              {plan.pricePerGb === null
                                ? 'Not applicable'
                                : `${formatMoney(plan.pricePerGb, plan.currency)} / GB`}
                            </div>
                            {isLowest && (
                              <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                                Lowest cost per GB
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>

                    <tr>
                      <th className="py-3.5 px-5 font-semibold text-slate-600 bg-slate-50/40">
                        Cost per Day
                      </th>
                      {comparisonResult.plans.map((plan) => {
                        const isLowest =
                          comparisonResult.highlights.lowestCostPerDayPlanIds.includes(
                            plan.id
                          );
                        return (
                          <td
                            key={plan.id}
                            className="py-3.5 px-5 font-bold text-slate-900"
                          >
                            <div>
                              {formatMoney(plan.pricePerDay, plan.currency)} / day
                            </div>
                            {isLowest && (
                              <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-xs font-semibold">
                                Lowest cost per day
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>

                    <tr>
                      <th className="py-3.5 px-5 font-semibold text-slate-600 bg-slate-50/40">
                        Avg. Data per Day
                      </th>
                      {comparisonResult.plans.map((plan) => (
                        <td
                          key={plan.id}
                          className="py-3.5 px-5 font-semibold text-slate-900"
                        >
                          {plan.avgDataPerDayGb === null
                            ? 'Not applicable (fair-use limits may apply)'
                            : `${formatNumberCompact(plan.avgDataPerDayGb)} GB / day`}
                        </td>
                      ))}
                    </tr>

                    {comparisonResult.plans.some((p) => p.notes.length > 0) && (
                      <tr>
                        <th className="py-3.5 px-5 font-semibold text-slate-600 bg-slate-50/40">
                          Notes
                        </th>
                        {comparisonResult.plans.map((plan) => (
                          <td
                            key={plan.id}
                            className="py-3.5 px-5 text-xs text-slate-700 leading-relaxed"
                          >
                            {plan.notes || '—'}
                          </td>
                        ))}
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
