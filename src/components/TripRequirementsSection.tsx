import React, { useState } from 'react';
import { Calendar, Globe2, Plus, Wifi, Phone, MessageSquare, X } from 'lucide-react';
import { COUNTRIES } from '../data/countriesData';
import {
  calculateInclusiveTripDays,
  normalizeDestinationKey,
  RequirementNeed,
  TripRequirements,
} from '../data/planSuitability';

interface TripRequirementsSectionProps {
  trip: TripRequirements;
  onChange: (patch: Partial<TripRequirements>) => void;
}

const FEATURED_COUNTRY_NAMES = [
  'Australia',
  'India',
  'United Kingdom',
  'United States',
  'Canada',
  'Singapore',
  'Japan',
  'New Zealand',
  'Thailand',
  'Indonesia',
  'France',
  'Germany',
];

const COUNTRY_SUGGESTIONS = [
  ...FEATURED_COUNTRY_NAMES,
  ...COUNTRIES.map((c) => c.name).filter(
    (name) => !FEATURED_COUNTRY_NAMES.includes(name)
  ),
];

export const TripRequirementsSection: React.FC<TripRequirementsSectionProps> = ({
  trip,
  onChange,
}) => {
  const [destinationDraft, setDestinationDraft] = useState('');

  const tripDuration = calculateInclusiveTripDays(
    trip.departureDate,
    trip.returnDate
  );

  const handleAddDestination = () => {
    const trimmed = destinationDraft.trim();
    if (!trimmed) return;
    const key = normalizeDestinationKey(trimmed);
    const alreadyExists = trip.destinations.some(
      (existing) => normalizeDestinationKey(existing) === key
    );
    if (!alreadyExists) {
      onChange({ destinations: [...trip.destinations, trimmed] });
    }
    setDestinationDraft('');
  };

  const handleRemoveDestination = (destToRemove: string) => {
    const key = normalizeDestinationKey(destToRemove);
    onChange({
      destinations: trip.destinations.filter(
        (d) => normalizeDestinationKey(d) !== key
      ),
    });
  };

  const renderRequirementToggle = (
    idPrefix: string,
    label: string,
    icon: React.ReactNode,
    value: RequirementNeed,
    field: 'hotspotRequired' | 'voiceRequired' | 'smsRequired'
  ) => (
    <div className="bg-slate-50 rounded-xl border border-slate-200 p-3">
      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-2">
        {icon}
        <span>{label}</span>
      </div>
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={label}>
        {(['required', 'not_required'] as RequirementNeed[]).map((option) => {
          const active = value === option;
          return (
            <button
              key={option}
              id={`${idPrefix}-${option}`}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ [field]: option })}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
              }`}
            >
              {option === 'required' ? 'Required' : 'Not required'}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <section
      id="trip-requirements-section"
      className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 mb-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100 mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-blue-600 shrink-0" />
            <span>Customer Trip Requirements (Suitability Checker)</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Enter your own trip details so each plan can be checked against your
            destinations, travel dates, data expectation, and required features.
          </p>
        </div>

        {trip.departureDate && trip.returnDate && (
          <div
            id="trip-duration-summary"
            className={`shrink-0 px-3 py-1.5 rounded-xl border text-xs font-bold ${
              tripDuration.isValid && tripDuration.days !== null
                ? 'bg-blue-50 text-blue-800 border-blue-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
          >
            {tripDuration.isValid && tripDuration.days !== null
              ? `Trip duration: ${tripDuration.days} inclusive ${
                  tripDuration.days === 1 ? 'day' : 'days'
                }`
              : tripDuration.error}
          </div>
        )}
      </div>

      <datalist id="suitability-country-suggestions">
        {COUNTRY_SUGGESTIONS.map((country) => (
          <option key={country} value={country} />
        ))}
      </datalist>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {/* Home Country */}
        <div>
          <label
            htmlFor="trip-home-country"
            className="block text-xs font-bold text-slate-700 mb-1.5"
          >
            Home Country
          </label>
          <input
            id="trip-home-country"
            type="text"
            list="suitability-country-suggestions"
            value={trip.homeCountry}
            onChange={(e) => onChange({ homeCountry: e.target.value })}
            placeholder="e.g., Australia, India, UK"
            className="w-full min-h-[44px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Departure Date */}
        <div>
          <label
            htmlFor="trip-departure-date"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1.5"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>Departure Date</span>
          </label>
          <input
            id="trip-departure-date"
            type="date"
            value={trip.departureDate}
            onChange={(e) => onChange({ departureDate: e.target.value })}
            className="w-full min-h-[44px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Return Date */}
        <div>
          <label
            htmlFor="trip-return-date"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1.5"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>Return Date</span>
          </label>
          <input
            id="trip-return-date"
            type="date"
            value={trip.returnDate}
            onChange={(e) => onChange({ returnDate: e.target.value })}
            className="w-full min-h-[44px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Expected Data GB */}
        <div>
          <label
            htmlFor="trip-expected-data-gb"
            className="block text-xs font-bold text-slate-700 mb-1.5"
          >
            Expected Total Mobile Data (GB)
          </label>
          <input
            id="trip-expected-data-gb"
            type="number"
            step="0.5"
            min="0.1"
            inputMode="decimal"
            value={trip.expectedDataGbInput}
            onChange={(e) => onChange({ expectedDataGbInput: e.target.value })}
            placeholder="e.g., 10"
            className="w-full min-h-[44px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Multi-Destination Input */}
      <div className="mb-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
        <label
          htmlFor="trip-destination-input"
          className="block text-xs font-bold text-slate-700 mb-1.5"
        >
          Destination Country or Multiple Destinations
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="trip-destination-input"
            type="text"
            list="suitability-country-suggestions"
            value={destinationDraft}
            onChange={(e) => setDestinationDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddDestination();
              }
            }}
            placeholder="Type or select a destination (e.g., Japan, Singapore)"
            className="flex-1 min-h-[44px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          <button
            id="add-destination-btn"
            type="button"
            onClick={handleAddDestination}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Destination</span>
          </button>
        </div>

        {trip.destinations.length > 0 ? (
          <div className="flex flex-wrap gap-2 mt-3">
            {trip.destinations.map((dest) => (
              <span
                key={dest}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-blue-200 text-xs font-semibold text-blue-900 shadow-2xs"
              >
                <span>{dest}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveDestination(dest)}
                  aria-label={`Remove ${dest}`}
                  className="p-0.5 text-slate-400 hover:text-red-600 rounded-full cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 mt-2">
            Add one or more countries to verify destination coverage inside each
            plan card below.
          </p>
        )}
      </div>

      {/* Required Features */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {renderRequirementToggle(
          'req-hotspot',
          'Hotspot / Tethering',
          <Wifi className="w-3.5 h-3.5 text-slate-600" />,
          trip.hotspotRequired,
          'hotspotRequired'
        )}
        {renderRequirementToggle(
          'req-voice',
          'Voice Calls',
          <Phone className="w-3.5 h-3.5 text-slate-600" />,
          trip.voiceRequired,
          'voiceRequired'
        )}
        {renderRequirementToggle(
          'req-sms',
          'SMS Texting',
          <MessageSquare className="w-3.5 h-3.5 text-slate-600" />,
          trip.smsRequired,
          'smsRequired'
        )}
      </div>
    </section>
  );
};
