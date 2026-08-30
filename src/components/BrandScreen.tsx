import React from 'react';
import { Smartphone, Layers, Sparkles, Cpu, ChevronRight } from 'lucide-react';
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
        return <Smartphone className="w-6 h-6 text-slate-800" />;
      case 'Layers':
        return <Layers className="w-6 h-6 text-blue-600" />;
      case 'Sparkles':
        return <Sparkles className="w-6 h-6 text-emerald-600" />;
      case 'Cpu':
      default:
        return <Cpu className="w-6 h-6 text-purple-600" />;
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-8 sm:py-10">
      <div className="text-center mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1.5 block">
          Device Identification
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          What phone are you using?
        </h2>
        <p className="text-sm text-slate-500 mt-2">
          Menu names and SIM settings vary significantly between operating systems.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {DEVICE_BRANDS.map((b) => {
          const isSelected = selectedBrand === b.id;
          return (
            <button
              key={b.id}
              id={`brand-select-${b.id}`}
              onClick={() => onSelectBrand(b.id)}
              className={`p-5 rounded-2xl border text-left transition-all duration-150 flex items-center justify-between group cursor-pointer ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-600/30'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm'
              }`}
            >
              <div className="flex items-center gap-4">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 ${
                    isSelected ? 'bg-white shadow-xs' : 'bg-slate-50 border border-slate-100'
                  }`}
                >
                  {getIcon(b.iconName)}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{b.name}</h3>
                  <p className="text-xs text-slate-500">{b.subname}</p>
                </div>
              </div>
              <ChevronRight
                className={`w-5 h-5 transition-transform group-hover:translate-x-1 ${
                  isSelected ? 'text-blue-600' : 'text-slate-300'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
