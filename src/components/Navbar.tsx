import React from 'react';
import { Smartphone, RotateCcw, ShieldCheck, Wifi, Plane, BookOpen } from 'lucide-react';
import { AppStep } from '../types';

interface NavbarProps {
  currentStep: AppStep;
  onReset: () => void;
  onOpenTravelMode?: () => void;
  onOpenHelpCentre?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentStep,
  onReset,
  onOpenTravelMode,
  onOpenHelpCentre,
}) => {
  const isTravelMode = currentStep === 'travel';
  const isHelpCentre = currentStep === 'help_centre';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand / Logo */}
        <button
          id="nav-logo-btn"
          onClick={onReset}
          className="flex items-center gap-3 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg p-1 cursor-pointer min-w-0"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-sm shadow-blue-500/20 group-hover:scale-105 transition-transform shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 tracking-tight text-sm sm:text-lg truncate">
                eSIM Diagnostic Assistant
              </span>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/60 shrink-0">
                v1.0
              </span>
            </div>
            <p className="text-xs text-slate-500 hidden sm:block truncate">
              Rule-Based Client Engine • No AI API Required
            </p>
          </div>
        </button>

        {/* Right Action / Navigation */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {onOpenHelpCentre && (
            <button
              id="nav-help-centre-btn"
              type="button"
              onClick={onOpenHelpCentre}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors border whitespace-nowrap shrink-0 cursor-pointer ${
                isHelpCentre
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Help</span>
              <span className="hidden md:inline">Centre</span>
            </button>
          )}

          {onOpenTravelMode && (
            <button
              id="nav-travel-mode-btn"
              onClick={onOpenTravelMode}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors border whitespace-nowrap shrink-0 cursor-pointer ${
                isTravelMode
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
              }`}
            >
              <Plane className="w-3.5 h-3.5 shrink-0" />
              <span>Travel Mode</span>
            </button>
          )}

          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200/60 text-xs font-medium whitespace-nowrap">
            <Wifi className="w-3.5 h-3.5" />
            <span>Works Offline</span>
          </div>

          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium whitespace-nowrap">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
            <span>100% Private</span>
          </div>

          {currentStep !== 'home' && (
            <button
              id="nav-restart-btn"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              title="Start over from beginning"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">
                {isTravelMode ? 'Diagnostics Home' : 'Restart'}
              </span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
