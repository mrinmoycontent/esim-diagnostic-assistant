import React, { useState, useMemo } from 'react';
import {
  Globe2,
  Check,
  Search,
  HelpCircle,
  Plane,
  Building2,
  ArrowRight,
  ChevronDown,
  MapPin,
} from 'lucide-react';
import {
  EsimProviderId,
  EsimProviderOption,
  ProviderCountryCode,
} from '../types';
import {
  ESIM_PROVIDERS,
  PROVIDER_COUNTRIES,
  getCountryNameByCode,
  getProviderById,
  getProvidersByCountryCode,
} from '../data/providerData';

interface ProviderScreenProps {
  selectedProvider?: EsimProviderId | null;
  customProviderName?: string;
  selectedCountryCode?: ProviderCountryCode;
  onSelectProvider: (
    provider: EsimProviderId,
    customName?: string,
    countryCode?: ProviderCountryCode,
    countryName?: string
  ) => void;
}

export const ProviderScreen: React.FC<ProviderScreenProps> = ({
  selectedProvider = null,
  customProviderName = '',
  selectedCountryCode,
  onSelectProvider,
}) => {
  const initialCountry: ProviderCountryCode | null = useMemo(() => {
    if (selectedCountryCode) return selectedCountryCode;
    if (selectedProvider && selectedProvider !== 'other' && selectedProvider !== 'unknown') {
      const p = getProviderById(selectedProvider);
      return p.countryCode || 'GLOBAL';
    }
    if (selectedProvider === 'other' || selectedProvider === 'unknown') {
      return 'OTHER';
    }
    return null;
  }, [selectedCountryCode, selectedProvider]);

  const [countryCode, setCountryCode] = useState<ProviderCountryCode | null>(initialCountry);
  const [searchQuery, setSearchQuery] = useState('');
  const [customName, setCustomName] = useState(customProviderName);
  const [showCustomInput, setShowCustomInput] = useState(selectedProvider === 'other');

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const searchMatches = useMemo(() => {
    if (!trimmedQuery) return [];
    return ESIM_PROVIDERS.filter((p) => {
      if (p.id === 'other' || p.id === 'unknown') return false;
      const nameMatch = (p.providerName || p.name || '').toLowerCase().includes(trimmedQuery);
      const taglineMatch = p.tagline.toLowerCase().includes(trimmedQuery);
      const networkMatch = (p.hostNetwork || '').toLowerCase().includes(trimmedQuery);
      const countryMatch = (p.countryOrRegion || p.countryRegion || '').toLowerCase().includes(trimmedQuery);
      return nameMatch || taglineMatch || networkMatch || countryMatch;
    });
  }, [trimmedQuery]);

  const matchingCountrySuggestions = useMemo(() => {
    if (!trimmedQuery) return PROVIDER_COUNTRIES;
    return PROVIDER_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(trimmedQuery) ||
        c.code.toLowerCase() === trimmedQuery ||
        c.regionLabel.toLowerCase().includes(trimmedQuery)
    );
  }, [trimmedQuery]);

  const activeGroups = useMemo(() => {
    if (!countryCode) {
      return { domestic: [], travel: [], other: [] };
    }
    return getProvidersByCountryCode(countryCode);
  }, [countryCode]);

  const activeCountryName = countryCode ? getCountryNameByCode(countryCode) : '';

  const handleSelectCountry = (code: ProviderCountryCode) => {
    setCountryCode(code);
    setSearchQuery('');
    if (code === 'OTHER') {
      setShowCustomInput(true);
    } else {
      setShowCustomInput(false);
    }
  };

  const handleProviderClick = (provider: EsimProviderOption) => {
    if (provider.id === 'other') {
      setShowCustomInput(true);
      return;
    }
    setShowCustomInput(false);
    const resolvedCountryCode =
      provider.countryCode || countryCode || 'OTHER';
    const resolvedCountryName =
      provider.providerType === 'travel_esim'
        ? activeCountryName && countryCode && countryCode !== 'GLOBAL' && countryCode !== 'OTHER'
          ? `Global Travel eSIM (Selected country: ${activeCountryName})`
          : 'Global / Travel eSIM'
        : provider.id === 'unknown'
        ? activeCountryName || 'Unknown'
        : provider.countryOrRegion || getCountryNameByCode(resolvedCountryCode);

    onSelectProvider(
      provider.id,
      undefined,
      resolvedCountryCode,
      resolvedCountryName
    );
  };

  const handleContinueCustom = () => {
    onSelectProvider(
      'other',
      customName.trim(),
      countryCode || 'OTHER',
      activeCountryName || 'Other / Custom Country'
    );
  };

  const renderProviderCard = (p: EsimProviderOption) => {
    const isSelected = selectedProvider === p.id;
    const isTravel = p.providerType === 'travel_esim';
    const isOtherOrUnknown = p.id === 'other' || p.id === 'unknown';

    return (
      <button
        key={p.id}
        id={`provider-select-${p.id}`}
        type="button"
        onClick={() => handleProviderClick(p)}
        className={`p-4 rounded-xl border text-left transition-colors flex flex-col justify-between cursor-pointer relative ${
          isSelected || (p.id === 'other' && showCustomInput)
            ? 'border-[#087E78] bg-[#E8F2EF] ring-1 ring-[#087E78]'
            : 'bg-white border-[#DFE5E1] hover:border-slate-300 hover:bg-[#F5F6F3]'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  isSelected || (p.id === 'other' && showCustomInput)
                    ? 'bg-[#087E78] text-white border-[#087E78]'
                    : isTravel
                    ? 'bg-[#E8F2EF] text-[#087E78] border-[#C9DED8]'
                    : isOtherOrUnknown
                    ? 'bg-[#EDF2EF] text-[#536273] border-[#DFE5E1]'
                    : 'bg-[#EDF2EF] text-[#182635] border-[#DFE5E1]'
                }`}
              >
                {isTravel ? (
                  <Plane className="w-4 h-4" />
                ) : isOtherOrUnknown ? (
                  <HelpCircle className="w-4 h-4" />
                ) : (
                  <Building2 className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-[#182635] text-sm sm:text-base leading-tight truncate">
                  {p.providerName || p.name}
                </h3>
                <span className="text-[11px] text-[#788593] font-medium block truncate">
                  {p.countryOrRegion || p.countryRegion}
                </span>
              </div>
            </div>

            <div
              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-1 ${
                isSelected || (p.id === 'other' && showCustomInput)
                  ? 'border-[#087E78] bg-[#087E78] text-white'
                  : 'border-slate-300 bg-white'
              }`}
            >
              {(isSelected || (p.id === 'other' && showCustomInput)) && (
                <Check className="w-3 h-3 stroke-[3]" />
              )}
            </div>
          </div>

          <p className="text-xs text-[#536273] line-clamp-2 leading-relaxed mb-3">
            {p.tagline}
          </p>
        </div>

        <div className="pt-2 border-t border-[#DFE5E1] flex flex-wrap items-center gap-1.5">
          {p.apnStatus === 'verified' && p.defaultApn ? (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#EDF2EF] text-[#182635] font-medium border border-[#DFE5E1]">
              APN: {p.defaultApn}
            </span>
          ) : p.apnStatus === 'partially_verified' && p.defaultApn ? (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-900 font-medium border border-amber-200">
              APN varies: {p.defaultApn}
            </span>
          ) : p.apnStatus === 'automatic' ? (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EDF2EF] text-[#536273] font-medium border border-[#DFE5E1]">
              APN: Automatic / Verify with carrier
            </span>
          ) : (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-900 font-medium border border-amber-200">
              APN: Unverified / Auto
            </span>
          )}
          {p.providerType === 'domestic_mno' && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-medium border border-emerald-200">
              Domestic Carrier
            </span>
          )}
          {p.providerType === 'domestic_mvno' && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E8F2EF] text-[#087E78] font-medium border border-[#C9DED8]">
              Domestic MVNO
            </span>
          )}
          {isTravel && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EDF2EF] text-[#536273] font-medium border border-[#DFE5E1]">
              Travel eSIM
            </span>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 sm:py-8">
      <div className="mb-6 pb-4 border-b border-[#DFE5E1]">
        <span className="text-xs font-bold uppercase tracking-wider text-[#087E78] mb-1 block">
          Stage 3 · Required Country &amp; Provider Selection
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#182635] tracking-tight">
          Choose your country, then select your provider
        </h1>
        <p className="text-sm text-[#536273] mt-1.5 max-w-2xl leading-relaxed">
          Country and provider selection tailors activation rules, roaming guidance, APN details, and support contacts to your service. Next, you will select your symptom.
        </p>
      </div>

      {/* Quick Global Search Bar */}
      <div className="relative max-w-md mb-6">
        <Search className="w-4 h-4 text-[#788593] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          id="provider-search-input"
          type="text"
          autoComplete="off"
          aria-label="Search country or eSIM provider"
          placeholder="Search country or provider (e.g., India, Jio, AT&T, Airalo)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full min-h-[44px] pl-10 pr-16 py-2 bg-white border border-slate-300 rounded-lg text-sm text-[#182635] placeholder:text-[#788593] focus:outline-none focus:ring-2 focus:ring-[#087E78]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#788593] hover:text-[#182635] bg-[#EDF2EF] hover:bg-slate-200 rounded-md px-2 py-0.5 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* Direct Search Results Mode */}
      {trimmedQuery ? (
        <div className="space-y-6 mb-8">
          {matchingCountrySuggestions.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#788593] mb-2.5">
                Matching Countries
              </h3>
              <div className="flex flex-wrap gap-2">
                {matchingCountrySuggestions.map((c) => (
                  <button
                    key={c.code}
                    id={`country-btn-${c.code}`}
                    type="button"
                    onClick={() => handleSelectCountry(c.code)}
                    className="px-3.5 py-2 rounded-xl bg-white border border-[#DFE5E1] hover:border-[#087E78] hover:bg-[#E8F2EF]/60 text-xs font-bold text-[#182635] cursor-pointer flex items-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#087E78]" />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#788593] mb-2.5">
              Matching Providers ({searchMatches.length})
            </h3>
            {searchMatches.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {searchMatches.map(renderProviderCard)}
              </div>
            ) : (
              <div className="text-center py-8 bg-[#F5F6F3] rounded-2xl border border-[#DFE5E1]">
                <p className="text-sm text-[#536273] font-medium mb-3">
                  No directory provider matched &ldquo;{searchQuery}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCustomName(searchQuery.trim());
                    setSearchQuery('');
                    setCountryCode('OTHER');
                    setShowCustomInput(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#087E78] hover:bg-[#06665F] text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  <span>Enter &ldquo;{searchQuery.trim()}&rdquo; manually</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Step 1: Country Selection Grid / Selector */}
          <div className="bg-white rounded-xl border border-[#DFE5E1] p-4 sm:p-5 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
              <div>
                <h2 className="text-sm font-extrabold text-[#182635]">
                  1. Select Your Country or eSIM Type
                </h2>
                <p className="text-xs text-[#536273]">
                  Pick the home country of your SIM/eSIM carrier, or choose International Travel eSIM.
                </p>
              </div>
              {countryCode && (
                <button
                  type="button"
                  onClick={() => {
                    setCountryCode(null);
                    setShowCustomInput(false);
                  }}
                  className="self-start text-xs font-semibold text-[#087E78] hover:text-[#06665F] inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Show all countries</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {PROVIDER_COUNTRIES.map((c) => {
                const isActive = countryCode === c.code;
                return (
                  <button
                    key={c.code}
                    id={`country-select-${c.code}`}
                    type="button"
                    onClick={() => handleSelectCountry(c.code)}
                    className={`px-3 py-2.5 min-h-[42px] rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isActive
                        ? 'bg-[#182635] text-white border-[#182635]'
                        : 'bg-[#F5F6F3] hover:bg-[#EDF2EF] border-[#DFE5E1] text-[#182635]'
                    }`}
                  >
                    <span className="text-xs font-bold truncate">{c.name}</span>
                    {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}

              <button
                id="country-select-GLOBAL"
                type="button"
                onClick={() => handleSelectCountry('GLOBAL')}
                className={`px-3 py-2.5 min-h-[42px] rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  countryCode === 'GLOBAL'
                    ? 'bg-[#087E78] text-white border-[#087E78]'
                    : 'bg-[#E8F2EF] hover:bg-[#C9DED8]/60 border-[#C9DED8] text-[#087E78]'
                }`}
              >
                <span className="text-xs font-bold flex items-center gap-1.5 truncate">
                  <Plane className="w-3.5 h-3.5 shrink-0" />
                  <span>Travel eSIM</span>
                </span>
                {countryCode === 'GLOBAL' && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>

              <button
                id="country-select-OTHER"
                type="button"
                onClick={() => handleSelectCountry('OTHER')}
                className={`px-3 py-2.5 min-h-[42px] rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  countryCode === 'OTHER'
                    ? 'bg-[#182635] text-white border-[#182635]'
                    : 'bg-white hover:bg-[#EDF2EF] border-[#DFE5E1] text-[#536273]'
                }`}
              >
                <span className="text-xs font-bold flex items-center gap-1.5 truncate">
                  <Globe2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Other Country</span>
                </span>
                {countryCode === 'OTHER' && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            </div>
          </div>

          {/* Step 2: Filtered Provider Sections Based on Country Selection */}
          {countryCode && (
            <div className="space-y-6">
              {/* Domestic Operators Section (only when a supported country is chosen) */}
              {activeGroups.domestic.length > 0 && (
                <section aria-label={`Domestic Mobile Operators in ${activeCountryName}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#182635] flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-emerald-700" />
                        <span>2. Domestic Mobile Operators in {activeCountryName}</span>
                      </h3>
                      <p className="text-xs text-[#788593]">
                        Local mobile networks regulated in {activeCountryName}.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {activeGroups.domestic.map(renderProviderCard)}
                  </div>
                </section>
              )}

              {/* Separate International Travel eSIM Section */}
              <section
                aria-label="International Travel eSIM Providers"
                className="pt-4 border-t border-[#DFE5E1]"
              >
                <div className="mb-3">
                  <h3 className="text-sm font-extrabold text-[#182635] flex items-center gap-1.5">
                    <Plane className="w-4 h-4 text-sky-700" />
                    <span>
                      {countryCode === 'GLOBAL'
                        ? '2. International Travel eSIM Providers'
                        : `Using an International Travel eSIM instead of a local ${activeCountryName} carrier?`}
                    </span>
                  </h3>
                  <p className="text-xs text-[#788593]">
                    Global data-pack eSIM providers kept separate from domestic mobile operators.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {activeGroups.travel.map(renderProviderCard)}
                </div>
              </section>

              {/* Other / Unknown Section */}
              <section
                aria-label="Other or Unknown Provider"
                className="pt-4 border-t border-[#DFE5E1]"
              >
                <div className="mb-3">
                  <h3 className="text-sm font-extrabold text-[#182635] flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-[#536273]" />
                    <span>Other or Unknown Provider</span>
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-4">
                  {activeGroups.other.map(renderProviderCard)}
                </div>
              </section>
            </div>
          )}

          {!countryCode && (
            <div className="text-center py-6 px-4 bg-[#F5F6F3] border border-[#DFE5E1] rounded-2xl text-xs text-[#536273]">
              Select a country above (for example <strong>India</strong>,{' '}
              <strong>Australia</strong>, <strong>United States</strong>, or{' '}
              <strong>Travel eSIM</strong>) to view matching carriers and verified support details.
            </div>
          )}
        </>
      )}

      {/* Custom Provider Manual Entry Panel */}
      {showCustomInput && (
        <div className="bg-white border border-[#C9DED8] rounded-xl p-5 mt-5">
          <label
            htmlFor="custom-provider-input"
            className="block text-xs font-bold text-[#182635] uppercase tracking-wider mb-2"
          >
            Enter Provider / Carrier Name (Optional):
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="custom-provider-input"
              type="text"
              autoComplete="off"
              placeholder="e.g., BSNL, Mint Mobile, giffgaff, Maya Mobile, AloSIM"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleContinueCustom();
              }}
              className="flex-1 min-h-[44px] px-3.5 py-2 bg-[#F5F6F3] border border-slate-300 rounded-lg text-sm text-[#182635] placeholder:text-[#788593] focus:outline-none focus:ring-2 focus:ring-[#087E78]"
            />
            <button
              id="continue-custom-provider-btn"
              type="button"
              onClick={handleContinueCustom}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#087E78] hover:bg-[#06665F] text-white text-sm font-bold rounded-lg cursor-pointer shrink-0"
            >
              <span>
                {customName.trim()
                  ? `Continue with ${customName.trim()}`
                  : 'Continue with Other Provider'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#536273] mt-2.5 flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-[#788593] shrink-0" />
            <span>
              Because this provider is outside our verified directory, we will use standard GSMA checks without inventing unverified APNs or phone numbers.
            </span>
          </p>
        </div>
      )}
    </div>
  );
};
