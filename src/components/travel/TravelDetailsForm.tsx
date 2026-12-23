import React, { useState } from 'react';
import {
  ArrowRight,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react';
import {
  DeviceBrand,
  TravelConnectionMethod,
  TravelDurationOption,
  TravelEsimStatus,
  TravelOS,
  TravelTripDetails,
} from '../../types';
import { DEVICE_BRANDS, DEVICE_MODELS } from '../../data/deviceData';
import {
  TRAVEL_DURATION_OPTIONS,
  TRAVEL_PROVIDER_OPTIONS,
} from '../../data/travelModeData';
import { CountrySearchSelect } from './CountrySearchSelect';

interface TravelDetailsFormProps {
  trip: TravelTripDetails;
  onUpdateTrip: (updated: TravelTripDetails) => void;
  onContinueToGuide: () => void;
  onResetTrip: () => void;
}

interface ValidationErrors {
  homeCountryCode?: string;
  destinationCountryCode?: string;
  os?: string;
  deviceBrand?: string;
  deviceModel?: string;
  connectionMethod?: string;
  customDurationDays?: string;
}

export const TravelDetailsForm: React.FC<TravelDetailsFormProps> = ({
  trip,
  onUpdateTrip,
  onContinueToGuide,
  onResetTrip,
}) => {
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [savedNotice, setSavedNotice] = useState(false);
  const [showOptionalDetails, setShowOptionalDetails] = useState(
    Boolean(
      trip.travelProviderId ||
        trip.customProviderName ||
        trip.duration ||
        trip.hasTravelEsim
    )
  );

  const modelsForBrand = trip.deviceBrand ? DEVICE_MODELS[trip.deviceBrand] || [] : [];
  const isCustomModelSelected =
    trip.deviceModel.toLowerCase().includes('other') ||
    trip.deviceModel.toLowerCase().includes('custom');

  const handleBrandChange = (newBrand: DeviceBrand | '') => {
    const inferredOs: TravelOS | '' =
      newBrand === '' ? trip.os : newBrand === 'apple' ? 'ios' : 'android';
    onUpdateTrip({
      ...trip,
      deviceBrand: newBrand,
      deviceModel: '',
      customModel: '',
      os: inferredOs,
    });
    setErrors((prev) => ({
      ...prev,
      deviceBrand: undefined,
      deviceModel: undefined,
      os: undefined,
    }));
    setSavedNotice(false);
  };

  const handleOsChange = (newOs: TravelOS) => {
    let nextBrand = trip.deviceBrand;
    let nextModel = trip.deviceModel;
    if (newOs === 'ios' && trip.deviceBrand !== 'apple') {
      nextBrand = 'apple';
      nextModel = '';
    } else if (newOs === 'android' && (trip.deviceBrand === 'apple' || !trip.deviceBrand)) {
      nextBrand = trip.deviceBrand === 'apple' ? '' : trip.deviceBrand;
      nextModel = '';
    }
    onUpdateTrip({
      ...trip,
      os: newOs,
      deviceBrand: nextBrand,
      deviceModel: nextModel,
      customModel: '',
    });
    setErrors((prev) => ({
      ...prev,
      os: undefined,
      deviceBrand: undefined,
      deviceModel: undefined,
    }));
    setSavedNotice(false);
  };

  const validateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: ValidationErrors = {};

    if (!trip.homeCountryCode) {
      nextErrors.homeCountryCode = 'Please select your home country.';
    }
    if (!trip.destinationCountryCode) {
      nextErrors.destinationCountryCode = 'Please select your destination country.';
    } else if (
      trip.homeCountryCode &&
      trip.destinationCountryCode === trip.homeCountryCode
    ) {
      nextErrors.destinationCountryCode =
        'Destination must differ from your home country for international travel guidance.';
    }

    if (!trip.os) {
      nextErrors.os = 'Please choose iOS (iPhone) or Android.';
    }
    if (!trip.deviceBrand) {
      nextErrors.deviceBrand = 'Please choose your phone brand.';
    }
    if (!trip.deviceModel) {
      nextErrors.deviceModel = 'Please choose your phone model.';
    }

    if (!trip.connectionMethod) {
      nextErrors.connectionMethod =
        'Please choose either a separate travel eSIM or your home carrier’s roaming plan.';
    }

    if (trip.duration === 'custom') {
      const days = Number(trip.customDurationDays);
      if (!trip.customDurationDays || Number.isNaN(days) || days < 1 || days > 365) {
        nextErrors.customDurationDays = 'Enter a travel duration between 1 and 365 days.';
      }
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length === 0) {
      setSavedNotice(true);
      onContinueToGuide();
    }
  };

  return (
    <form onSubmit={validateAndSubmit} noValidate className="space-y-7">
      {/* Header */}
      <div className="border-b border-[#DFE5E1] pb-4">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#087E78] block mb-1">
          Step 1 of 4 · Your Trip
        </span>
        <h2 className="text-xl sm:text-2xl font-bold text-[#182635] tracking-tight">
          Tell Us About Your Trip &amp; Phone
        </h2>
        <p className="text-sm text-[#536273] mt-1 max-w-2xl">
          Choose your route, phone, and how you plan to connect abroad so every step matches your actual setup.
        </p>
      </div>

      {/* Section 1: Travel Route */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-[#182635]">
          1. Travel Route
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <CountrySearchSelect
            id="travel-home-country"
            label="Home country"
            value={trip.homeCountryCode}
            onChange={(code) => {
              onUpdateTrip({ ...trip, homeCountryCode: code });
              setErrors((prev) => ({
                ...prev,
                homeCountryCode: undefined,
                destinationCountryCode: undefined,
              }));
              setSavedNotice(false);
            }}
            placeholder="Select home country..."
            error={errors.homeCountryCode}
            helperText="Country where your regular primary SIM/carrier is registered."
          />

          <CountrySearchSelect
            id="travel-destination-country"
            label="Destination country"
            value={trip.destinationCountryCode}
            onChange={(code) => {
              onUpdateTrip({ ...trip, destinationCountryCode: code });
              setErrors((prev) => ({
                ...prev,
                destinationCountryCode: undefined,
              }));
              setSavedNotice(false);
            }}
            placeholder="Select destination country..."
            error={errors.destinationCountryCode}
            helperText="Primary country you are visiting."
          />
        </div>
      </div>

      <hr className="border-[#DFE5E1]/80" />

      {/* Section 2: Smartphone & Operating System */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-[#182635]">
          2. Phone Brand, Model &amp; Operating System
        </h3>

        {/* OS Segmented Control */}
        <div>
          <span className="block text-sm font-semibold text-[#182635] mb-2">
            Operating system
          </span>
          <div
            role="radiogroup"
            aria-label="Phone operating system"
            className="inline-flex p-1 bg-[#EDF2EF] rounded-xl border border-[#DFE5E1]/80"
          >
            {(
              [
                { id: 'ios', label: 'iOS (iPhone)' },
                { id: 'android', label: 'Android' },
              ] as { id: TravelOS; label: string }[]
            ).map((option) => {
              const active = trip.os === option.id;
              return (
                <button
                  key={option.id}
                  id={`travel-os-${option.id}`}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleOsChange(option.id)}
                  className={`px-5 py-2 min-h-[40px] text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#182635] shadow-xs border border-[#DFE5E1]/70'
                      : 'text-[#536273] hover:text-[#182635]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          {errors.os && (
            <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
              {errors.os}
            </p>
          )}
        </div>

        {/* Brand & Model */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="travel-device-brand"
              className="block text-sm font-semibold text-[#182635] mb-1.5"
            >
              Smartphone brand
            </label>
            <select
              id="travel-device-brand"
              value={trip.deviceBrand}
              onChange={(e) => handleBrandChange(e.target.value as DeviceBrand | '')}
              className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border rounded-xl text-[#182635] focus:outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/20 ${
                errors.deviceBrand ? 'border-red-400' : 'border-slate-300'
              }`}
            >
              <option value="">Select phone brand...</option>
              {DEVICE_BRANDS.filter((b) =>
                trip.os === 'ios'
                  ? b.id === 'apple'
                  : trip.os === 'android'
                  ? b.id !== 'apple'
                  : true
              ).map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name} ({brand.subname})
                </option>
              ))}
            </select>
            {errors.deviceBrand && (
              <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                {errors.deviceBrand}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="travel-device-model"
              className="block text-sm font-semibold text-[#182635] mb-1.5"
            >
              Smartphone model
            </label>
            <select
              id="travel-device-model"
              value={trip.deviceModel}
              disabled={!trip.deviceBrand}
              onChange={(e) => {
                onUpdateTrip({
                  ...trip,
                  deviceModel: e.target.value,
                });
                setErrors((prev) => ({ ...prev, deviceModel: undefined }));
                setSavedNotice(false);
              }}
              className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border rounded-xl text-[#182635] disabled:bg-[#F5F6F3] disabled:text-[#788593] focus:outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/20 ${
                errors.deviceModel ? 'border-red-400' : 'border-slate-300'
              }`}
            >
              <option value="">
                {trip.deviceBrand ? 'Select phone model...' : 'Choose a brand first...'}
              </option>
              {modelsForBrand.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
            {errors.deviceModel && (
              <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                {errors.deviceModel}
              </p>
            )}
          </div>
        </div>

        {/* Optional Custom Model Name Input */}
        {isCustomModelSelected && (
          <div>
            <label
              htmlFor="travel-custom-model"
              className="block text-sm font-semibold text-[#182635] mb-1.5"
            >
              Enter your exact phone model (optional)
            </label>
            <input
              id="travel-custom-model"
              type="text"
              value={trip.customModel || ''}
              onChange={(e) => {
                onUpdateTrip({ ...trip, customModel: e.target.value });
                setSavedNotice(false);
              }}
              placeholder="e.g. iPhone 16 Pro, Galaxy A55, Pixel 9"
              className="w-full max-w-md min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-[#182635] placeholder:text-[#788593] focus:outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/20"
            />
          </div>
        )}
      </div>

      <hr className="border-[#DFE5E1]/80" />

      {/* Section 3: How Will You Connect Abroad? */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-[#182635]">
          3. How Will You Connect Abroad?
        </h3>
        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          role="radiogroup"
          aria-label="International connection method"
        >
          {(
            [
              {
                id: 'travel_esim',
                label: 'Separate Travel eSIM',
                desc: 'Use a dedicated travel eSIM for mobile data abroad while keeping your home SIM protected from roaming fees.',
              },
              {
                id: 'carrier_roaming',
                label: 'Existing Home-Carrier Roaming',
                desc: 'Use your existing home carrier’s international roaming plan or daily travel pass on your current SIM.',
              },
            ] as { id: TravelConnectionMethod; label: string; desc: string }[]
          ).map((method) => {
            const selected = trip.connectionMethod === method.id;
            return (
              <button
                key={method.id}
                id={`travel-connection-method-${method.id}`}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  onUpdateTrip({ ...trip, connectionMethod: method.id });
                  setErrors((prev) => ({ ...prev, connectionMethod: undefined }));
                  setSavedNotice(false);
                }}
                className={`p-4 text-left rounded-xl border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#E8F2EF] border-[#087E78] text-[#182635] shadow-2xs'
                    : 'bg-white border-slate-300 text-[#182635] hover:bg-[#F5F6F3]'
                }`}
              >
                <div className="text-sm font-bold">{method.label}</div>
                <p className="text-xs text-[#536273] mt-1 leading-relaxed">
                  {method.desc}
                </p>
              </button>
            );
          })}
        </div>
        {errors.connectionMethod && (
          <p className="text-xs font-medium text-red-600" role="alert">
            {errors.connectionMethod}
          </p>
        )}
      </div>

      {/* Expandable Optional Details: Provider, eSIM Ownership & Trip Duration */}
      <div className="rounded-2xl border border-[#DFE5E1] bg-[#F5F6F3]">
        <button
          id="travel-optional-details-toggle"
          type="button"
          aria-expanded={showOptionalDetails}
          onClick={() => setShowOptionalDetails((prev) => !prev)}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <div>
            <span className="text-sm font-semibold text-[#182635] block">
              Optional: Provider, eSIM Readiness &amp; Trip Duration
            </span>
            <span className="text-xs text-[#788593]">
              Skip or expand to tailor guidance for a specific provider or trip length.
            </span>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#788593] shrink-0 transition-transform ${
              showOptionalDetails ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showOptionalDetails && (
          <div className="px-4 pb-4 pt-2 border-t border-[#DFE5E1]/70 space-y-5 bg-white rounded-b-2xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Optional Travel eSIM Provider */}
              <div>
                <label
                  htmlFor="travel-esim-provider"
                  className="block text-sm font-semibold text-[#182635] mb-1.5"
                >
                  Provider (optional)
                </label>
                <select
                  id="travel-esim-provider"
                  value={trip.travelProviderId || ''}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    onUpdateTrip({
                      ...trip,
                      travelProviderId: nextId,
                      customProviderName:
                        nextId === 'other' ? trip.customProviderName || '' : '',
                    });
                    setSavedNotice(false);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-[#182635] focus:outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/20"
                >
                  <option value="">Optional / Not decided yet</option>
                  {TRAVEL_PROVIDER_OPTIONS.filter((p) => p.id !== 'not_decided').map(
                    (provider) => (
                      <option key={provider.id} value={provider.id}>
                        {provider.label}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Optional Trip Duration */}
              <div>
                <label
                  htmlFor="travel-duration"
                  className="block text-sm font-semibold text-[#182635] mb-1.5"
                >
                  Trip duration (optional)
                </label>
                <select
                  id="travel-duration"
                  value={trip.duration}
                  onChange={(e) => {
                    onUpdateTrip({
                      ...trip,
                      duration: e.target.value as TravelDurationOption | '',
                    });
                    setErrors((prev) => ({ ...prev, customDurationDays: undefined }));
                    setSavedNotice(false);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-[#182635] focus:outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/20"
                >
                  <option value="">Optional / Not specified</option>
                  {TRAVEL_DURATION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label} — {opt.hint}
                    </option>
                  ))}
                </select>

                {trip.duration === 'custom' && (
                  <div className="mt-3">
                    <label
                      htmlFor="travel-custom-days"
                      className="block text-xs font-semibold text-[#536273] mb-1"
                    >
                      Number of days
                    </label>
                    <input
                      id="travel-custom-days"
                      type="number"
                      min={1}
                      max={365}
                      value={trip.customDurationDays || ''}
                      onChange={(e) => {
                        onUpdateTrip({ ...trip, customDurationDays: e.target.value });
                        setErrors((prev) => ({ ...prev, customDurationDays: undefined }));
                      }}
                      placeholder="e.g. 10"
                      className={`w-40 min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums bg-white border rounded-xl text-[#182635] focus:outline-none focus:border-[#087E78] ${
                        errors.customDurationDays ? 'border-red-400' : 'border-slate-300'
                      }`}
                    />
                    {errors.customDurationDays && (
                      <p className="mt-1 text-xs font-medium text-red-600" role="alert">
                        {errors.customDurationDays}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {trip.travelProviderId === 'other' && (
              <div>
                <label
                  htmlFor="travel-custom-provider"
                  className="block text-sm font-semibold text-[#182635] mb-1.5"
                >
                  Custom provider name (optional)
                </label>
                <input
                  id="travel-custom-provider"
                  type="text"
                  value={trip.customProviderName || ''}
                  onChange={(e) => {
                    onUpdateTrip({ ...trip, customProviderName: e.target.value });
                    setSavedNotice(false);
                  }}
                  placeholder="e.g. Local carrier or regional travel eSIM"
                  className="w-full max-w-md min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-[#182635] placeholder:text-[#788593] focus:outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/20"
                />
              </div>
            )}

            {trip.connectionMethod !== 'carrier_roaming' && (
              <div>
                <span className="block text-sm font-semibold text-[#182635] mb-2">
                  Do you already have a travel eSIM? (optional)
                </span>
                <div
                  className="grid grid-cols-3 gap-2 max-w-md"
                  role="radiogroup"
                  aria-label="Travel eSIM ownership"
                >
                  {(
                    [
                      { id: 'yes', label: 'Yes' },
                      { id: 'no', label: 'Not yet' },
                      { id: 'unsure', label: 'Not sure' },
                    ] as { id: TravelEsimStatus; label: string }[]
                  ).map((option) => {
                    const selected = trip.hasTravelEsim === option.id;
                    return (
                      <button
                        key={option.id}
                        id={`travel-has-esim-${option.id}`}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          onUpdateTrip({ ...trip, hasTravelEsim: option.id });
                          setSavedNotice(false);
                        }}
                        className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-[#087E78] text-white border-[#087E78]'
                            : 'bg-white text-[#536273] border-slate-300 hover:border-slate-400 hover:bg-[#F5F6F3]'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Form Validation Summary */}
      {Object.keys(errors).length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            Please complete the required trip, device, and connection choices above to continue.
          </span>
        </div>
      )}

      {savedNotice && Object.keys(errors).length === 0 && (
        <div className="flex items-center gap-2 text-sm text-emerald-700 font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Trip details saved locally on this device.</span>
        </div>
      )}

      {/* Stage 1 Bottom Actions */}
      <div className="pt-3 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[#DFE5E1]">
        <button
          id="travel-reset-details-btn"
          type="button"
          onClick={() => {
            setErrors({});
            setSavedNotice(false);
            onResetTrip();
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[#536273] hover:text-[#182635] hover:bg-[#EDF2EF] rounded-xl transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Trip Details</span>
        </button>

        <button
          id="travel-stage-next-btn"
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] text-sm font-bold text-white bg-[#087E78] hover:bg-[#06665F] active:bg-[#05524C] rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Next: Before You Travel</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
};
