import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Circle,
  RotateCcw,
  Wrench,
  ArrowRight,
  CheckCheck,
} from 'lucide-react';
import { TravelTripDetails, TravelTroubleshootingId } from '../../types';
import { getArrivalChecklistItems } from '../../data/travelModeData';
import { getCountryName } from '../../data/countriesData';

interface ArrivalChecklistProps {
  trip: TravelTripDetails;
  checkedItems: Record<string, boolean>;
  onToggleItem: (itemId: string) => void;
  onResetChecklist: () => void;
  onOpenTroubleshootingIssue: (issueId: TravelTroubleshootingId) => void;
  onGoToReturnHome: () => void;
}

export const ArrivalChecklist: React.FC<ArrivalChecklistProps> = ({
  trip,
  checkedItems,
  onToggleItem,
  onResetChecklist,
  onOpenTroubleshootingIssue,
  onGoToReturnHome,
}) => {
  const items = useMemo(
    () => getArrivalChecklistItems(trip.os, trip.deviceBrand, trip),
    [trip]
  );

  const completedCount = items.filter((item) => checkedItems[item.id]).length;
  const totalCount = items.length;
  const percent = Math.round((completedCount / totalCount) * 100);
  const allComplete = completedCount === totalCount;
  const destinationName = getCountryName(trip.destinationCountryCode) || 'your destination';
  const osLabel = trip.os === 'ios' ? 'iOS' : 'Android';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-950 tracking-tight">
            Arrival Checklist
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Verify each item after landing in{' '}
            <span className="font-semibold text-slate-800">{destinationName}</span>.
            Progress is saved automatically on this device.
          </p>
        </div>

        <button
          id="travel-reset-checklist-btn"
          type="button"
          onClick={onResetChecklist}
          disabled={completedCount === 0}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Checklist</span>
        </button>
      </div>

      {/* Progress Meter */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-900">
              Completion Progress
            </span>
            <span className="text-xs text-slate-400" aria-hidden="true">·</span>
            <span className="text-xs font-medium text-slate-600 tabular-nums">
              {completedCount} of {totalCount} completed
            </span>
          </div>
          <span
            id="arrival-checklist-percent"
            className={`text-sm font-bold font-mono tabular-nums ${
              allComplete ? 'text-emerald-700' : 'text-blue-700'
            }`}
          >
            {percent}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Arrival checklist completion"
          className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ease-out ${
              allComplete ? 'bg-emerald-600' : 'bg-blue-600'
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>

        {allComplete && (
          <div className="flex items-center gap-2 pt-1 text-sm font-semibold text-emerald-700">
            <CheckCheck className="w-4 h-4 shrink-0" />
            <span>
              All arrival checks complete. You are ready to use your travel eSIM in {destinationName}.
            </span>
          </div>
        )}
      </div>

      {/* Interactive Checklist Items */}
      <div className="border border-slate-200 rounded-2xl bg-white divide-y divide-slate-200 overflow-hidden">
        {items.map((item, idx) => {
          const isChecked = Boolean(checkedItems[item.id]);

          return (
            <div
              key={item.id}
              className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors ${
                isChecked ? 'bg-emerald-50/35' : 'bg-white hover:bg-slate-50/50'
              }`}
            >
              <button
                id={`checklist-item-${item.id}`}
                type="button"
                role="checkbox"
                aria-checked={isChecked}
                onClick={() => onToggleItem(item.id)}
                className="flex items-start gap-3.5 text-left flex-1 min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg cursor-pointer"
              >
                <span className="mt-0.5 shrink-0">
                  {isChecked ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300" />
                  )}
                </span>

                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span
                      className={`text-sm sm:text-base font-bold ${
                        isChecked ? 'text-slate-500 line-through' : 'text-slate-950'
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                  <p className="text-xs text-slate-500 pt-0.5">
                    <span className="font-semibold text-slate-600">{osLabel}:</span>{' '}
                    <code className="font-mono text-slate-700">{item.devicePath}</code>
                  </p>
                </div>
              </button>

              {!isChecked && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenTroubleshootingIssue(item.relatedTroubleshootingId)
                  }
                  className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-slate-600 hover:text-blue-700 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded-lg transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Troubleshoot</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <p className="text-xs text-slate-500">
          Settings vary by smartphone model and travel eSIM provider.
        </p>

        <button
          id="travel-go-return-home-btn"
          type="button"
          onClick={onGoToReturnHome}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>View Returning Home Guide</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
