import React, { useState, useMemo } from 'react';
import {
  Globe2,
  Check,
  Search,
  HelpCircle,
  Radio,
  MapPin,
  Plane,
  Building2,
  ShieldAlert,
  Info,
} from 'lucide-react';
import { EsimProviderId, ProviderRegionCategory } from '../types';
import { ESIM_PROVIDERS, PROVIDER_REGIONS } from '../data/providerData';

interface ProviderScreenProps {
  selectedProvider?: EsimProviderId | null;
  customProviderName?: string;
  onSelectProvider: (provider: EsimProviderId, customName?: string) => void;
}

export const ProviderScreen: React.FC<ProviderScreenProps> = ({
  selectedProvider = null,
  customProviderName = '',
  onSelectProvider,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ProviderRegionCategory | 'all'>('all');
  const [customName, setCustomName] = useState(customProviderName);
  const [showCustomInput, setShowCustomInput] = useState(selectedProvider === 'other');

  const filteredProviders = useMemo(() => {
    return ESIM_PROVIDERS.filter((p) => {
      // Category filter
      if (activeCategory !== 'all' && p.regionCategory !== activeCategory) {
        return false;
      }

      // Search query filter
      if (!searchQuery.trim()) return true;
      const query = searchQuery.toLowerCase();
      const nameMatch = (p.providerName || p.name).toLowerCase().includes(query);
      const taglineMatch = p.tagline.toLowerCase().includes(query);
      const networkMatch = (p.hostNetwork || '').toLowerCase().includes(query);
      const apnMatch = (p.defaultApn || '').toLowerCase().includes(query);
      const countryMatch = (p.countryOrRegion || p.countryRegion || '').toLowerCase().includes(query);

      return nameMatch || taglineMatch || networkMatch || apnMatch || countryMatch;
    });
  }, [activeCategory, searchQuery]);

  const handleProviderClick = (providerId: EsimProviderId) => {
    if (providerId === 'other') {
      setShowCustomInput(true);
      onSelectProvider('other', customName);
    } else {
      setShowCustomInput(false);
      onSelectProvider(providerId);
    }
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomName(val);
    onSelectProvider('other', val);
  };

  const getRegionIcon = (region: ProviderRegionCategory) => {
    switch (region) {
      case 'australia':
        return <Building2 className="w-3.5 h-3.5 text-amber-600" />;
      case 'travel':
        return <Plane className="w-3.5 h-3.5 text-blue-600" />;
      default:
        return <Globe2 className="w-3.5 h-3.5 text-slate-600" />;
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 sm:py-10">
      <div className="text-center mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1.5 block">
          eSIM Service Provider & Carrier
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Select your eSIM carrier or provider
        </h2>
        <p className="text-sm text-slate-500 mt-2 max-w-xl mx-auto">
          Different carriers require specific APN gateway settings, roaming modes, and network authorizations.
        </p>
      </div>

      {/* Search & Region Filter Bar */}
      <div className="space-y-4 mb-7">
        <div className="relative max-w-md mx-auto">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="provider-search-input"
            type="text"
            placeholder="Search by provider name, country, or APN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md px-1.5 py-0.5"
            >
              Clear
            </button>
          )}
        </div>

        {/* Region Tabs */}
        <div className="flex items-center justify-center flex-wrap gap-2">
          {PROVIDER_REGIONS.map((tab) => {
            const isActive = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                id={`region-tab-${tab.id}`}
                onClick={() => setActiveCategory(tab.id as ProviderRegionCategory | 'all')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.id !== 'all' && getRegionIcon(tab.id as ProviderRegionCategory)}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Providers Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 mb-6">
        {filteredProviders.map((p) => {
          const isSelected = selectedProvider === p.id;
          return (
            <button
              key={p.id}
              id={`provider-select-${p.id}`}
              onClick={() => handleProviderClick(p.id)}
              className={`p-4 rounded-2xl border text-left transition-all duration-150 flex flex-col justify-between group cursor-pointer relative ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/30'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 group-hover:bg-slate-200'
                      }`}
                    >
                      {p.regionCategory === 'travel' ? (
                        <Plane className="w-4 h-4" />
                      ) : p.regionCategory === 'australia' ? (
                        <Building2 className="w-4 h-4" />
                      ) : (
                        <Globe2 className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                        {p.providerName || p.name}
                      </h3>
                      <span className="text-[11px] text-slate-400 font-medium block">
                        {p.countryOrRegion || p.countryRegion}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-1 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>

                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">
                  {p.tagline}
                </p>
              </div>

              {/* Badges / Tech Summary */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                {p.defaultApn && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                    APN: {p.defaultApn.split(' ')[0]}
                  </span>
                )}
                {p.hostNetwork && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                    {p.hostNetwork.split('(')[0].trim()}
                  </span>
                )}
                {p.volteRequired && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-medium">
                    VoLTE Req.
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {filteredProviders.length === 0 && (
        <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-200 mb-6">
          <p className="text-sm text-slate-600 font-medium">
            No providers found matching "{searchQuery}".
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('all');
            }}
            className="mt-2 text-xs font-bold text-blue-600 hover:text-blue-700"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Custom Provider Input if "Other Provider" selected */}
      {showCustomInput && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mb-6">
          <label
            htmlFor="custom-provider-input"
            className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2"
          >
            Enter Provider Name (Optional):
          </label>
          <input
            id="custom-provider-input"
            type="text"
            placeholder="e.g., Maya Mobile, AloSIM, Dent, SimOptions, Local Carrier"
            value={customName}
            onChange={handleCustomChange}
            className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          />
          <p className="text-xs text-slate-500 mt-2 flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
            <span>Universal GSMA roaming standards and APN calibration will be applied.</span>
          </p>
        </div>
      )}

      {/* "I don't know my provider" Helper Notice */}
      {selectedProvider === 'unknown_provider' && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 mb-6">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed">
            <span className="font-bold block mb-0.5">Need help identifying your provider?</span>
            Check your email receipt, confirmation voucher, or physical QR card. The diagnostic engine will guide you through generic network verification and carrier discovery steps.
          </div>
        </div>
      )}
    </div>
  );
};
