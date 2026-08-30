import React, { useState } from 'react';
import { Check, Edit3, Sparkles } from 'lucide-react';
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
    activeBrand === 'other' || selectedModel === 'Custom' || (Boolean(selectedModel) && !modelList.some((m) => m.name === selectedModel))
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
    <div className="w-full max-w-2xl mx-auto px-4 py-8 sm:py-10">
      <div className="text-center mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1.5 block">
          Model Selection ({brandMeta.name})
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Which {brandMeta.name} model do you have?
        </h2>
        <p className="text-sm text-slate-500 mt-2">
          Allows tailored instructions for dual-SIM tray vs eSIM-only variations.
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
              onClick={() => handleModelClick(m.name)}
              className={`p-4 rounded-xl border text-left transition-all duration-150 flex items-center justify-between group cursor-pointer ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/30'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                    isSelected
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-300 bg-white group-hover:border-slate-400'
                  }`}
                >
                  {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
                <span className="font-semibold text-slate-800 text-sm">{m.name}</span>
              </div>
              {m.popular && (
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  Popular
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Custom Input for Other Models */}
      {(showCustomInput || brand === 'other') && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mt-4">
          <div className="flex items-center gap-2 mb-2">
            <Edit3 className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-800">Specify exact model name (optional):</h3>
          </div>
          <form onSubmit={handleCustomSubmit} className="flex gap-2">
            <input
              id="custom-model-input"
              type="text"
              placeholder={brand === 'apple' ? 'e.g., iPhone XS / 11 Pro' : 'e.g., Galaxy A54, Motorola Edge 40, etc.'}
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              className="flex-1 px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
            <button
              id="save-custom-model-btn"
              type="submit"
              disabled={!customModel.trim()}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              Confirm
            </button>
          </form>
          {selectedModel && (
            <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-blue-600" />
              <span>Currently selected: <strong className="text-slate-800">{selectedModel}</strong></span>
            </p>
          )}
        </div>
      )}
    </div>
  );
};
