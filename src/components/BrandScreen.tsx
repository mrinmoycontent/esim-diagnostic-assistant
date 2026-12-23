import React from 'react';
import { Smartphone, Layers, Cpu, ChevronRight } from 'lucide-react';
import { DeviceBrand } from '../types';
import { DEVICE_BRANDS } from '../data/deviceData';

interface BrandScreenProps {
  selectedBrand?: DeviceBrand | null;
  onSelectBrand: (brand: DeviceBrand) => void;
}

export const BrandScreen: React.FC<BrandScreenProps> = ({
  selectedBrand,
  onSelectBrand,
}) => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Smartphone':
        return <Smartphone className="w-5 h-5 text-[#141e2e]" />;
      case 'Layers':
        return <Layers className="w-5 h-5 text-[#0f766e]" />;
      case 'Cpu':
      case 'Sparkles':
      default:
        return <Cpu className="w-5 h-5 text-slate-700" />;
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-6 sm:py-8">
      <div className="mb-6 pb-4 border-b border-[#e4e2dc]">
        <span className="text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-1 block">
          Stage 1 · Required Device Information
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#141e2e] tracking-tight">
          Which phone brand are you using?
        </h1>
        <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
          Menu paths and Dual-SIM toggle labels differ significantly across iPhone, Samsung Galaxy, Google Pixel, and other Android devices. Selecting your brand tailors the exact paths in the questions and report.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {DEVICE_BRANDS.map((b) => {
          const isSelected = selectedBrand === b.id;
          return (
            <button
              key={b.id}
              id={`brand-select-${b.id}`}
              type="button"
              onClick={() => onSelectBrand(b.id)}
              aria-pressed={isSelected}
              className={`p-4 sm:p-5 rounded-xl border text-left transition-colors flex items-center justify-between cursor-pointer ${
                isSelected
                  ? 'border-[#0f766e] bg-[#f0fdfa] ring-1 ring-[#0f766e]'
                  : 'bg-white border-[#e4e2dc] hover:border-slate-300 hover:bg-[#faf9f6]'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 border ${
                    isSelected
                      ? 'bg-white border-[#99f6e4]'
                      : 'bg-[#f3f2ed] border-[#e4e2dc]'
                  }`}
                >
                  {getIcon(b.iconName)}
                </div>
                <div className="min-w-0">
                  <h2 className="font-bold text-[#141e2e] text-base">
                    {b.name}
                  </h2>
                  <p className="text-xs text-[#64748b] truncate">{b.subname}</p>
                </div>
              </div>
              <ChevronRight
                className={`w-5 h-5 shrink-0 ${
                  isSelected ? 'text-[#0f766e]' : 'text-slate-400'
                }`}
              />
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[#64748b] mt-5">
        Next: choose your phone model to account for eSIM-only vs physical + eSIM hardware variations.
      </p>
    </div>
  );
};
