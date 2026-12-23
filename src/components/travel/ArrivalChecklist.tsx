import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  RotateCcw,
  Wrench,
  ArrowRight,
  ArrowLeft,
  CheckCheck,
  PlaneLanding,
  Edit3,
} from 'lucide-react';
import { TravelTripDetails, TravelTroubleshootingId } from '../../types';
import {
  ANDROID_MENU_VARIABILITY_NOTE,
  DO_NOT_DELETE_ESIM_WARNING,
  PHASE_B_NO_WIFI_NOTE,
  PHASE_B_WIFI_EXCEPTION_NOTE,
  getArrivalChecklistItems,
  getOsMenuPaths,
} from '../../data/travelModeData';
import { getCountryName } from '../../data/countriesData';
import { TravelWarningBanner } from './TravelWarningBanner';

interface ArrivalChecklistProps {
  trip: TravelTripDetails;
  checkedItems: Record<string, boolean>;
  onToggleItem: (itemId: string) => void;
  onResetChecklist: () => void;
  onOpenTroubleshootingIssue: (issueId: TravelTroubleshootingId) => void;
  onGoToReturnHome: () => void;
  onBack?: () => void;
  onEditDetails?: () => void;
}

export const ArrivalChecklist: React.FC<ArrivalChecklistProps> = ({
  trip,
  checkedItems,
  onToggleItem,
  onResetChecklist,
  onOpenTroubleshootingIssue,
  onGoToReturnHome,
  onBack,
  onEditDetails,
}) => {
  const [osPathMode, setOsPathMode] = useState<'active' | 'both'>('active');

  const items = useMemo(
    () => getArrivalChecklistItems(trip.os, trip.deviceBrand, trip),
    [trip]
  );
  const iosItems = useMemo(
    () => getArrivalChecklistItems('ios', 'apple', trip),
    [trip]
  );
  const androidItems = useMemo(
    () =>
      getArrivalChecklistItems(
        'android',
        trip.deviceBrand === 'apple' ? 'other' : trip.deviceBrand,
        trip
      ),
    [trip]
  );

  const completedCount = items.filter((item) => checkedItems[item.id]).length;
  const totalCount = items.length;
  const percent = Math.round((completedCount / totalCount) * 100);
  const allComplete = completedCount === totalCount;
  const homeName = getCountryName(trip.homeCountryCode) || 'your home country';
  const destinationName = getCountryName(trip.destinationCountryCode) || 'your destination';
  const osLabel = trip.os === 'ios' ? 'iOS' : 'Android';
  const isCarrierRoaming = trip.connectionMethod === 'carrier_roaming';
  const activePaths = getOsMenuPaths(trip.os, trip.deviceBrand);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DFE5E1] pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-700 text-white mb-2">
            <PlaneLanding className="w-3.5 h-3.5" />
            <span>Phase B · Upon Landing (No Wi-Fi Needed)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#182635] tracking-tight">
            Phase B: Arrival Checklist
          </h2>
          <p className="text-sm text-[#536273] mt-1">
            Verify each item after landing in{' '}
            <span className="font-semibold text-[#182635]">{destinationName}</span>.
            Progress is saved automatically on this device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex p-0.5 bg-[#EDF2EF] border border-[#DFE5E1] rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setOsPathMode('active')}
              className={`px-2.5 py-1.5 rounded-md font-semibold cursor-pointer ${
                osPathMode === 'active'
                  ? 'bg-white text-[#182635] shadow-2xs'
                  : 'text-[#536273] hover:text-[#182635]'
              }`}
            >
              {osLabel}
            </button>
            <button
              type="button"
              onClick={() => setOsPathMode('both')}
              className={`px-2.5 py-1.5 rounded-md font-semibold cursor-pointer ${
                osPathMode === 'both'
                  ? 'bg-white text-[#182635] shadow-2xs'
                  : 'text-[#536273] hover:text-[#182635]'
              }`}
            >
              iOS &amp; Android
            </button>
          </div>

          <button
            id="travel-reset-checklist-btn"
            type="button"
            onClick={onResetChecklist}
            disabled={completedCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#536273] hover:text-[#182635] bg-white border border-slate-300 hover:bg-[#F5F6F3] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Checklist</span>
          </button>
        </div>
      </div>

      {/* Connection-Method & No-Wi-Fi Arrival Warnings */}
      {isCarrierRoaming ? (
        <TravelWarningBanner
          severity="info"
          title="Existing Home-Carrier International Roaming"
          message={`Your trip uses your existing ${homeName} carrier’s roaming plan. Do not switch to a separate travel eSIM or automatically turn Data Roaming OFF on your Home SIM—home-carrier roaming settings depend on your carrier’s plan. Verify charges, roaming eligibility, and coverage in ${destinationName} with your carrier.`}
          detail={
            osPathMode === 'both' || trip.os === 'android'
              ? ANDROID_MENU_VARIABILITY_NOTE
              : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          <TravelWarningBanner
            severity="critical"
            title={DO_NOT_DELETE_ESIM_WARNING.title}
            message={DO_NOT_DELETE_ESIM_WARNING.message}
          />
          <TravelWarningBanner
            severity="info"
            title="No Wi-Fi needed for normal network registration"
            message={PHASE_B_NO_WIFI_NOTE}
            detail={`${PHASE_B_WIFI_EXCEPTION_NOTE}${
              osPathMode === 'both' || trip.os === 'android'
                ? ` ${ANDROID_MENU_VARIABILITY_NOTE}`
                : ''
            }`}
          />
        </div>
      )}

      {/* Progress Meter */}
      <div className="p-5 rounded-2xl bg-white border border-[#DFE5E1] space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-[#182635]">
              Completion Progress
            </span>
            <span className="text-xs text-[#788593]" aria-hidden="true">·</span>
            <span className="text-xs font-medium text-[#536273] tabular-nums">
              {completedCount} of {totalCount} completed
            </span>
          </div>
          <span
            id="arrival-checklist-percent"
            className={`text-sm font-bold font-mono tabular-nums ${
              allComplete ? 'text-emerald-700' : 'text-[#087E78]'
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
          className="w-full h-2.5 bg-[#EDF2EF] rounded-full overflow-hidden"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ease-out ${
              allComplete ? 'bg-emerald-600' : 'bg-[#087E78]'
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
      <div className="border border-[#DFE5E1] rounded-2xl bg-white divide-y divide-slate-200 overflow-hidden">
        {items.map((item, idx) => {
          const isChecked = Boolean(checkedItems[item.id]);

          return (
            <div
              key={item.id}
              className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors ${
                isChecked ? 'bg-emerald-50/35' : 'bg-white hover:bg-[#F5F6F3]/50'
              }`}
            >
              <button
                id={`checklist-item-${item.id}`}
                type="button"
                role="checkbox"
                aria-checked={isChecked}
                onClick={() => onToggleItem(item.id)}
                className="flex items-start gap-3.5 text-left flex-1 min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#087E78] rounded-lg cursor-pointer"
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
                    <span className="text-xs font-mono text-[#788593] tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span
                      className={`text-sm sm:text-base font-bold ${
                        isChecked ? 'text-[#788593] line-through' : 'text-[#182635]'
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>
                  <p className="text-sm text-[#536273] leading-relaxed">
                    {item.description}
                  </p>
                  {osPathMode === 'both' ? (
                    <div className="pt-1 space-y-1 text-xs text-[#788593]">
                      <div>
                        <span className="font-semibold text-[#536273] mr-1.5">iOS:</span>
                        <code className="font-mono text-[#536273]">
                          {iosItems[idx]?.devicePath || item.devicePath}
                        </code>
                      </div>
                      <div>
                        <span className="font-semibold text-[#536273] mr-1.5">Android:</span>
                        <code className="font-mono text-[#536273]">
                          {androidItems[idx]?.devicePath || item.devicePath}
                        </code>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#788593] pt-0.5">
                      <span className="font-semibold text-[#536273]">{osLabel}:</span>{' '}
                      <code className="font-mono text-[#536273]">{item.devicePath}</code>
                    </p>
                  )}
                </div>
              </button>

              {!isChecked && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenTroubleshootingIssue(item.relatedTroubleshootingId)
                  }
                  className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-[#536273] hover:text-[#087E78] hover:bg-[#E8F2EF] border border-[#DFE5E1] hover:border-[#C9DED8] rounded-lg transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Troubleshoot</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Stage Navigation */}
      <div className="pt-4 border-t border-[#DFE5E1] space-y-3">
        <p className="text-xs text-[#788593]">
          {trip.os === 'android' || osPathMode === 'both'
            ? `${ANDROID_MENU_VARIABILITY_NOTE} Settings also depend on your provider (e.g., ${activePaths.dataSwitchingToggleName}).`
            : 'Settings vary by smartphone model and provider.'}
        </p>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {onBack && (
              <button
                id="travel-stage-back-btn"
                type="button"
                onClick={onBack}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[#536273] bg-white border border-slate-300 hover:bg-[#F5F6F3] rounded-xl transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back: Before You Travel</span>
              </button>
            )}

            {onEditDetails && (
              <button
                id="travel-arrival-edit-trip-btn"
                type="button"
                onClick={onEditDetails}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-[#536273] hover:text-[#182635] bg-white border border-[#DFE5E1] hover:bg-[#F5F6F3] rounded-xl transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Trip</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenTroubleshootingIssue('no_network_after_arrival')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-[#536273] hover:text-[#087E78] hover:bg-[#E8F2EF] border border-[#DFE5E1] rounded-xl transition-colors cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Having a problem? Troubleshoot</span>
            </button>
          </div>

          <button
            id="travel-stage-next-btn"
            type="button"
            onClick={onGoToReturnHome}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] text-sm font-bold text-white bg-[#087E78] hover:bg-[#06665F] rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Next: Returning Home</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
