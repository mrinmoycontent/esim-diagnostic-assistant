import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, X, Check } from 'lucide-react';
import { searchCountries, getCountryByCode } from '../../data/countriesData';

interface CountrySearchSelectProps {
  id: string;
  label: string;
  value: string;
  onChange: (countryCode: string) => void;
  placeholder?: string;
  error?: string;
  helperText?: string;
}

export const CountrySearchSelect: React.FC<CountrySearchSelectProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder = 'Search country or region...',
  error,
  helperText,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedCountry = useMemo(() => getCountryByCode(value), [value]);
  const filteredCountries = useMemo(() => searchCountries(query), [query]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setHighlightedIndex(0);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 10);
    }
  }, [isOpen]);

  const handleSelect = (code: string) => {
    onChange(code);
    setIsOpen(false);
    setQuery('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        Math.min(prev + 1, Math.max(0, filteredCountries.length - 1))
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && filteredCountries[highlightedIndex]) {
      e.preventDefault();
      handleSelect(filteredCountries[highlightedIndex].code);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setQuery('');
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-[#182635] mb-1.5"
      >
        {label}
      </label>

      <div className="relative">
        <button
          id={id}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          className={`w-full min-h-[44px] px-3.5 py-2.5 text-left rounded-xl border bg-white flex items-center justify-between gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#087E78] cursor-pointer ${
            error
              ? 'border-red-400 bg-red-50/30'
              : isOpen
              ? 'border-[#087E78] ring-2 ring-[#087E78]/20'
              : 'border-slate-300 hover:border-slate-400'
          }`}
        >
          {selectedCountry ? (
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-xs font-semibold text-[#788593] shrink-0">
                {selectedCountry.code}
              </span>
              <span className="text-sm font-medium text-[#182635] truncate">
                {selectedCountry.name}
              </span>
              <span className="text-xs text-[#788593] hidden sm:inline shrink-0">
                · {selectedCountry.region}
              </span>
            </div>
          ) : (
            <span className="text-sm text-[#788593] truncate">{placeholder}</span>
          )}

          <div className="flex items-center gap-1 shrink-0">
            {selectedCountry && (
              <span
                role="button"
                tabIndex={-1}
                aria-label={`Clear ${label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange('');
                  setQuery('');
                }}
                className="p-1 text-[#788593] hover:text-[#536273] rounded-md hover:bg-[#EDF2EF]"
              >
                <X className="w-3.5 h-3.5" />
              </span>
            )}
            <ChevronDown
              className={`w-4 h-4 text-[#788593] transition-transform duration-150 ${
                isOpen ? 'rotate-180 text-[#087E78]' : ''
              }`}
            />
          </div>
        </button>

        {isOpen && (
          <div
            role="listbox"
            aria-label={label}
            className="absolute z-50 mt-1.5 w-full bg-white border border-[#DFE5E1] rounded-xl shadow-xl overflow-hidden"
          >
            {/* Search Input */}
            <div className="p-2 border-b border-slate-100 bg-[#F5F6F3]">
              <div className="relative">
                <Search className="w-4 h-4 text-[#788593] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  id={`${id}-search-input`}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setHighlightedIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Type country name, code, or region..."
                  className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-[#DFE5E1] rounded-lg text-[#182635] placeholder:text-[#788593] focus:outline-none focus:border-[#087E78]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#788593] hover:text-[#536273] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Results List */}
            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
              {filteredCountries.length === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-[#788593]">
                  No countries match &ldquo;{query}&rdquo;. Try a different spelling or region.
                </div>
              ) : (
                filteredCountries.map((country, idx) => {
                  const isSelected = country.code === value;
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <button
                      key={country.code}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => handleSelect(country.code)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#E8F2EF] text-[#05524C]'
                          : isHighlighted
                          ? 'bg-[#F5F6F3] text-[#182635]'
                          : 'text-[#536273] hover:bg-[#F5F6F3]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs font-semibold text-[#788593] w-6 shrink-0">
                          {country.code}
                        </span>
                        <span className="text-sm font-medium truncate">
                          {country.name}
                        </span>
                        <span className="text-xs text-[#788593] shrink-0">
                          · {country.region}
                        </span>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[#087E78] shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {error ? (
        <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="mt-1.5 text-xs text-[#788593]">{helperText}</p>
      ) : null}
    </div>
  );
};
