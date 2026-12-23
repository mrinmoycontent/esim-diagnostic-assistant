import React, { useState } from 'react';
import { Check, Edit3 } from 'lucide-react';
import { DeviceBrand } from '../types';
import { DEVICE_MODELS, DEVICE_BRANDS } from '../data/deviceData';

interface ModelScreenProps {
  brand?: DeviceBrand | null;
  selectedModel?: string | null;
  onSelectModel: (modelName: string) => void;
}

export const ModelScreen: React.FC<ModelScreenProps> = ({
  brand = 'apple',
  selectedModel = null,
  onSelectModel,
}) => {
  const activeBrand = brand || 'apple';
  const brandMeta = DEVICE_BRANDS.find((b) => b.id === activeBrand) || DEVICE_BRANDS[0];
  const modelList = DEVICE_MODELS[activeBrand] || DEVICE_MODELS.other;

  const [customModel, setCustomModel] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(
    activeBrand === 'other' ||
      selectedModel === 'Custom' ||
      (Boolean(selectedModel) && !modelList.some((m) => m.name === selectedModel))
  );

  const handleModelClick = (modelName: string) => {
    if (modelName.includes('Other') || modelName.includes('Custom')) {
      setShowCustomInput(true);
      onSelectModel(modelName);
    } else {
      setShowCustomInput(false);
      onSelectModel(modelName);
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customModel.trim()) {
      onSelectModel(customModel.trim());
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-6 sm:py-8">
      <div className="mb-6 pb-4 border-b border-[#e4e2dc]">
        <span className="text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-1 block">
          Stage 2 · Model Identification ({brandMeta.name})
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#141e2e] tracking-tight">
          Which {brandMeta.name} model do you have?
        </h1>
        <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
          Helps adjust instructions for Dual-SIM hardware variations and carrier-unlock menus. Next, you will select your country and mobile provider.
        </p>
      </div>

      {/* Model Options Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
        {modelList.map((m) => {
          const isSelected = selectedModel === m.name;
          return (
            <button
              key={m.id}
              id={`model-select-${m.id}`}
              type="button"
              onClick={() => handleModelClick(m.name)}
              aria-pressed={isSelected}
              className={`p-4 min-h-[52px] rounded-xl border text-left transition-colors flex items-center justify-between cursor-pointer ${
                isSelected
                  ? 'border-[#0f766e] bg-[#f0fdfa] ring-1 ring-[#0f766e]'
                  : 'bg-white border-[#e4e2dc] hover:border-slate-300 hover:bg-[#faf9f6]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'border-[#0f766e] bg-[#0f766e] text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
                <span className="font-semibold text-[#141e2e] text-sm truncate">
                  {m.name}
                </span>
              </div>
              {m.popular && (
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-[#f3f2ed] text-[#475569] border border-[#e4e2dc] shrink-0">
                  Common
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Custom Input for Other Models */}
      {(showCustomInput || brand === 'other') && (
        <div className="bg-white border border-[#e4e2dc] rounded-xl p-5 mt-4">
          <label
            htmlFor="custom-model-input"
            className="flex items-center gap-2 text-sm font-bold text-[#141e2e] mb-2"
          >
            <Edit3 className="w-4 h-4 text-[#0f766e]" />
            <span>Specify exact model name (optional)</span>
          </label>
          <form onSubmit={handleCustomSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="custom-model-input"
              type="text"
              placeholder={
                brand === 'apple'
                  ? 'e.g., iPhone XS / 11 Pro'
                  : 'e.g., Galaxy A54, Motorola Edge 40'
              }
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              className="flex-1 min-h-[44px] px-3.5 py-2 bg-[#faf9f6] border border-slate-300 rounded-lg text-sm text-[#141e2e] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
            />
            <button
              id="save-custom-model-btn"
              type="submit"
              disabled={!customModel.trim()}
              className="min-h-[44px] px-5 py-2 bg-[#0f766e] hover:bg-[#115e59] disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              Confirm Model
            </button>
          </form>
          {selectedModel && (
            <p className="text-xs text-[#475569] mt-2.5">
              Currently selected: <strong className="text-[#141e2e]">{selectedModel}</strong>
            </p>
          )}
        </div>
      )}
    </div>
  );
};
