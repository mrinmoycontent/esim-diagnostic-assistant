import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Plane,
  ShieldAlert,
  Square,
} from 'lucide-react';
import { DeviceBrand } from '../types';
import { buildDualSimSafetyChecklist } from '../data/planSuitability';

interface DualSimSafetyChecklistProps {
  homeCountry: string;
  onOpenTravelMode?: () => void;
}

const DEVICE_BRAND_OPTIONS: { value: DeviceBrand | ''; label: string }[] = [
  { value: '', label: 'General / Select phone brand' },
  { value: 'apple', label: 'Apple iPhone (iOS)' },
  { value: 'samsung', label: 'Samsung Galaxy (Android)' },
  { value: 'google', label: 'Google Pixel (Android)' },
  { value: 'other', label: 'Other Android Smartphone' },
];

export const DualSimSafetyChecklist: React.FC<DualSimSafetyChecklistProps> = ({
  homeCountry,
  onOpenTravelMode,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [deviceBrand, setDeviceBrand] = useState<DeviceBrand | ''>('');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const items = buildDualSimSafetyChecklist(deviceBrand, homeCountry);
  const completedCount = items.filter((item) => checkedItems[item.id]).length;

  const toggleItem = (id: string) => {
    setCheckedItems((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <section
      id="dual-sim-safety-checklist-section"
      className="bg-white rounded-xl border border-[#e4e2dc] mt-6 overflow-hidden"
    >
      <div className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#f3f2ed] text-[#141e2e] border border-[#e4e2dc] text-xs font-bold uppercase tracking-wider mb-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-[#0f766e]" />
            <span>Optional Travel Safety Checklist</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Keeping Your Home SIM Active with a Travel eSIM (Dual-SIM Safety)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Review mobile data selection, data switching, roaming toggles, calls/SMS,
            and Wi-Fi Calling before departure. Progress stays in temporary session
            memory only.
          </p>
        </div>

        <button
          id="toggle-dual-sim-checklist-btn"
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold text-sm rounded-xl border border-slate-300 transition-colors cursor-pointer shrink-0"
        >
          <span>
            {isOpen
              ? `Hide Checklist (${completedCount}/${items.length})`
              : `Open Checklist (${completedCount}/${items.length})`}
          </span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
      </div>

      {isOpen && (
        <div className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-4">
          {/* Critical Roaming Billing Notice */}
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
              <strong>Important billing caution:</strong> Turning off Data Roaming on
              your home SIM does <strong>not</strong> automatically prevent every
              roaming charge. Outgoing/incoming calls, sending SMS, or carrier daily
              roaming passes can have separate billing rules. Always check your own
              home carrier’s official international roaming terms.
            </p>
          </div>

          {/* Device selector + optional link to full Travel Mode */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="w-full sm:w-72">
              <label
                htmlFor="dual-sim-device-brand"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Phone Brand (for Verified Setting Paths)
              </label>
              <select
                id="dual-sim-device-brand"
                value={deviceBrand}
                onChange={(e) =>
                  setDeviceBrand(e.target.value as DeviceBrand | '')
                }
                className="w-full min-h-[44px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {DEVICE_BRAND_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {onOpenTravelMode && (
              <button
                type="button"
                onClick={onOpenTravelMode}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#f0fdfa] hover:bg-teal-100/70 text-[#0f766e] text-xs sm:text-sm font-semibold rounded-lg border border-[#99f6e4] transition-colors cursor-pointer"
              >
                <Plane className="w-4 h-4 text-[#0f766e]" />
                <span>Open Full Guided Travel Mode</span>
              </button>
            )}
          </div>

          {/* Checklist items */}
          <div className="space-y-2.5">
            {items.map((item) => {
              const checked = Boolean(checkedItems[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-pressed={checked}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                    checked
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-slate-50/60 hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className="mt-0.5 text-[#0f766e] shrink-0">
                    {checked ? (
                      <CheckSquare className="w-5 h-5 text-emerald-700" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400" />
                    )}
                  </span>
                  <span className="space-y-1">
                    <span
                      className={`block text-sm font-bold ${
                        checked
                          ? 'text-emerald-950 line-through'
                          : 'text-[#141e2e]'
                      }`}
                    >
                      {item.title}
                    </span>
                    {item.settingPath && (
                      <span className="inline-block text-xs font-mono font-semibold text-[#134e4a] bg-[#f0fdfa] border border-[#99f6e4] rounded-md px-2 py-0.5">
                        {item.settingPath}
                      </span>
                    )}
                    <span className="block text-xs text-slate-700 leading-relaxed">
                      {item.guidance}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
