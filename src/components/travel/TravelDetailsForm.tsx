import React, { useState } from 'react';
import { ArrowRight, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';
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
  deviceModel?: string;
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

  const modelsForBrand = DEVICE_MODELS[trip.deviceBrand] || [];
  const isCustomModelSelected =
    trip.deviceModel.toLowerCase().includes('other') ||
    trip.deviceModel.toLowerCase().includes('custom');

  const handleBrandChange = (newBrand: DeviceBrand) => {
    const defaultModel = DEVICE_MODELS[newBrand]?.[0]?.name || '';
    const inferredOs: TravelOS = newBrand === 'apple' ? 'ios' : 'android';
    onUpdateTrip({
      ...trip,
      deviceBrand: newBrand,
      deviceModel: defaultModel,
      customModel: '',
      os: inferredOs,
    });
    setErrors((prev) => ({ ...prev, deviceModel: undefined }));
    setSavedNotice(false);
  };

  const handleOsChange = (newOs: TravelOS) => {
    let nextBrand = trip.deviceBrand;
    let nextModel = trip.deviceModel;
    if (newOs === 'ios' && trip.deviceBrand !== 'apple') {
      nextBrand = 'apple';
      nextModel = DEVICE_MODELS.apple[0].name;
    } else if (newOs === 'android' && trip.deviceBrand === 'apple') {
      nextBrand = 'samsung';
      nextModel = DEVICE_MODELS.samsung[0].name;
    }
    onUpdateTrip({
      ...trip,
      os: newOs,
      deviceBrand: nextBrand,
      deviceModel: nextModel,
      customModel: '',
    });
    setSavedNotice(false);
  };

  const validateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: ValidationErrors = {};

    if (!trip.homeCountryCode) {
      nextErrors.homeCountryCode = 'Select your home country.';
    }
    if (!trip.destinationCountryCode) {
      nextErrors.destinationCountryCode = 'Select your destination country.';
    } else if (
      trip.homeCountryCode &&
      trip.destinationCountryCode === trip.homeCountryCode
    ) {
      nextErrors.destinationCountryCode =
        'Destination must be different from your home country for international travel guidance.';
    }

    if (!trip.deviceModel) {
      nextErrors.deviceModel = 'Select your smartphone model.';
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
    <form onSubmit={validateAndSubmit} noValidate className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-5">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-950 tracking-tight">
          Trip &amp; Device Details
        </h2>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Enter your travel route and smartphone details to tailor your setup instructions,
          device menu paths, arrival checklist, and return-home steps.
        </p>
      </div>

      {/* Section 1: Travel Route */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900">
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
            placeholder="Search home country (e.g. Australia, US)..."
            error={errors.homeCountryCode}
            helperText="Country where your primary SIM/carrier is registered."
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
            placeholder="Search destination (e.g. Japan, UK, France)..."
            error={errors.destinationCountryCode}
            helperText="Primary country where you will use your travel eSIM."
          />
        </div>
      </div>

      <hr className="border-slate-200/80" />

      {/* Section 2: Smartphone & Operating System */}
      <div className="space-y-5">
        <h3 className="text-sm font-bold text-slate-900">
          2. Smartphone &amp; Operating System
        </h3>

        {/* OS Segmented Control */}
        <div>
          <span className="block text-sm font-semibold text-slate-800 mb-2">
            Operating system
          </span>
          <div
            role="radiogroup"
            aria-label="Phone operating system"
            className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200/80"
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
                      ? 'bg-white text-slate-950 shadow-xs border border-slate-200/70'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Brand & Model */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="travel-device-brand"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Smartphone brand
            </label>
            <select
              id="travel-device-brand"
              value={trip.deviceBrand}
              onChange={(e) => handleBrandChange(e.target.value as DeviceBrand)}
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            >
              {DEVICE_BRANDS.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name} ({brand.subname})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="travel-device-model"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Smartphone model
            </label>
            <select
              id="travel-device-model"
              value={trip.deviceModel}
              onChange={(e) => {
                onUpdateTrip({
                  ...trip,
                  deviceModel: e.target.value,
                });
                setErrors((prev) => ({ ...prev, deviceModel: undefined }));
                setSavedNotice(false);
              }}
              className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border rounded-xl text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 ${
                errors.deviceModel ? 'border-red-400' : 'border-slate-300'
              }`}
            >
              <option value="">Select model...</option>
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
              className="block text-sm font-semibold text-slate-800 mb-1.5"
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
              placeholder="e.g. iPhone 16 Pro, Galaxy A55, Xiaomi 14T"
              className="w-full max-w-md min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        )}
      </div>

      <hr className="border-slate-200/80" />

      {/* Section 3: Duration & eSIM Ownership */}
      <div className="space-y-5">
        <h3 className="text-sm font-bold text-slate-900">
          3. Travel Duration &amp; eSIM Readiness
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Travel Duration */}
          <div>
            <label
              htmlFor="travel-duration"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Travel duration
            </label>
            <select
              id="travel-duration"
              value={trip.duration}
              onChange={(e) => {
                onUpdateTrip({
                  ...trip,
                  duration: e.target.value as TravelDurationOption,
                });
                setErrors((prev) => ({ ...prev, customDurationDays: undefined }));
                setSavedNotice(false);
              }}
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            >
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
                  className="block text-xs font-semibold text-slate-700 mb-1"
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
                  className={`w-40 min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums bg-white border rounded-xl text-slate-900 focus:outline-none focus:border-blue-600 ${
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

          {/* Already have travel eSIM */}
          <div>
            <span className="block text-sm font-semibold text-slate-800 mb-2">
              Do you already have a travel eSIM?
            </span>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Travel eSIM ownership">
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
                    className={`min-h-[44px] px-3 py-2 text-sm font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Adjusts pre-departure installation steps based on whether you have your QR or activation code ready.
            </p>
          </div>
        </div>

        {/* Connection Method Selector */}
        <div className="pt-1">
          <span className="block text-sm font-semibold text-slate-800 mb-2">
            Planned international connection method
          </span>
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
                  desc: 'Install a dedicated travel eSIM for mobile data abroad while managing your primary SIM separately.',
                },
                {
                  id: 'carrier_roaming',
                  label: 'Existing Carrier Roaming',
                  desc: 'Use your home carrier’s international roaming plan or daily travel pass on your existing SIM.',
                },
              ] as { id: TravelConnectionMethod; label: string; desc: string }[]
            ).map((method) => {
              const selected = (trip.connectionMethod || 'travel_esim') === method.id;
              return (
                <button
                  key={method.id}
                  id={`travel-connection-method-${method.id}`}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    onUpdateTrip({ ...trip, connectionMethod: method.id });
                    setSavedNotice(false);
                  }}
                  className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-blue-50 border-blue-600 text-blue-950'
                      : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-sm font-bold">{method.label}</div>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    {method.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Travel eSIM Provider Selector */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
          <div>
            <label
              htmlFor="travel-esim-provider"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Travel eSIM provider
            </label>
            <select
              id="travel-esim-provider"
              value={trip.travelProviderId || 'not_decided'}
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
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            >
              {TRAVEL_PROVIDER_OPTIONS.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-500">
              Tailors reminders to reference your chosen provider’s official setup and activation instructions.
            </p>
          </div>

          {(trip.travelProviderId || 'not_decided') === 'other' && (
            <div>
              <label
                htmlFor="travel-custom-provider"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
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
                placeholder="e.g. AloSIM, Maya Mobile, local carrier"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          )}
        </div>
      </div>

      {/* Form Validation Summary if needed */}
      {Object.keys(errors).length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>Please fix the highlighted fields above before generating your personalized travel setup guide.</span>
        </div>
      )}

      {savedNotice && Object.keys(errors).length === 0 && (
        <div className="flex items-center gap-2 text-sm text-emerald-700 font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Trip details saved locally in your browser.</span>
        </div>
      )}

      {/* Actions */}
      <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-200">
        <button
          id="travel-reset-details-btn"
          type="button"
          onClick={() => {
            setErrors({});
            setSavedNotice(false);
            onResetTrip();
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Trip Details</span>
        </button>

        <button
          id="travel-generate-guide-btn"
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Continue to Readiness Check</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
};
