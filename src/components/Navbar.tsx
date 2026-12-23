import React, { useState } from 'react';
import {
  Activity,
  BookOpen,
  Menu,
  Plane,
  RotateCcw,
  Scale,
  Smartphone,
  X,
} from 'lucide-react';
import { AppStep } from '../types';

interface NavbarProps {
  currentStep: AppStep;
  onReset: () => void;
  onStartDiagnosis?: () => void;
  onOpenTravelMode?: () => void;
  onOpenConnectivityTest?: () => void;
  onOpenPlanComparison?: () => void;
  onOpenHelpCentre?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentStep,
  onReset,
  onStartDiagnosis,
  onOpenTravelMode,
  onOpenConnectivityTest,
  onOpenPlanComparison,
  onOpenHelpCentre,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isDiagnosisWizard =
    currentStep === 'brand' ||
    currentStep === 'model' ||
    currentStep === 'provider' ||
    currentStep === 'issue' ||
    currentStep === 'questions' ||
    currentStep === 'result' ||
    currentStep === 'report';
  const isTravelMode = currentStep === 'travel';
  const isConnectivity = currentStep === 'connectivity_test';
  const isPlanComparison = currentStep === 'plan_comparison';
  const isHelpCentre = currentStep === 'help_centre';

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'bg-[#0f766e] text-white border-[#0f766e]'
        : 'bg-white text-slate-700 border-[#e4e2dc] hover:bg-[#f3f2ed] hover:text-slate-900'
    }`;

  const handleMobileAction = (action?: () => void) => {
    setMobileMenuOpen(false);
    action?.();
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#e4e2dc] no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand / Logo */}
        <button
          id="nav-logo-btn"
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onReset();
          }}
          className="flex items-center gap-3 text-left focus-visible:outline-none rounded-lg py-1 pr-2 cursor-pointer min-w-0"
        >
          <div className="w-9 h-9 rounded-lg bg-[#0f766e] flex items-center justify-center text-white shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-[#141e2e] tracking-tight text-sm sm:text-base block truncate">
              eSIM Diagnostic Assistant
            </span>
            <p className="text-xs text-[#64748b] hidden sm:block truncate">
              Rule-Based eSIM Troubleshooting &amp; Travel Guide
            </p>
          </div>
        </button>

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-2 shrink-0"
        >
          {onStartDiagnosis && (
            <button
              id="nav-diagnose-btn"
              type="button"
              onClick={onStartDiagnosis}
              className={navLinkClass(isDiagnosisWizard)}
            >
              <span>Diagnose</span>
            </button>
          )}

          {onOpenTravelMode && (
            <button
              id="nav-travel-mode-btn"
              type="button"
              onClick={onOpenTravelMode}
              className={navLinkClass(isTravelMode)}
            >
              <Plane className="w-3.5 h-3.5 shrink-0" />
              <span>Travel Mode</span>
            </button>
          )}

          {onOpenConnectivityTest && (
            <button
              id="nav-connectivity-btn"
              type="button"
              onClick={onOpenConnectivityTest}
              className={navLinkClass(isConnectivity)}
            >
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span>Connectivity</span>
            </button>
          )}

          {onOpenPlanComparison && (
            <button
              id="nav-plan-comparison-btn"
              type="button"
              onClick={onOpenPlanComparison}
              className={navLinkClass(isPlanComparison)}
            >
              <Scale className="w-3.5 h-3.5 shrink-0" />
              <span>Plans</span>
            </button>
          )}

          {onOpenHelpCentre && (
            <button
              id="nav-help-centre-btn"
              type="button"
              onClick={onOpenHelpCentre}
              className={navLinkClass(isHelpCentre)}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Help Centre</span>
            </button>
          )}

          {currentStep !== 'home' && (
            <button
              id="nav-restart-btn"
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-[#f3f2ed] rounded-lg transition-colors border border-[#e4e2dc] whitespace-nowrap shrink-0 cursor-pointer"
              title="Return to home and reset current diagnostic session"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>{isTravelMode ? 'Home' : 'Restart'}</span>
            </button>
          )}
        </nav>

        {/* Mobile Actions */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          {currentStep !== 'home' && (
            <button
              id="nav-restart-mobile-btn"
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onReset();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-[#e4e2dc] hover:bg-[#f3f2ed] rounded-lg cursor-pointer"
              aria-label="Restart or return home"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
          )}

          <button
            id="nav-mobile-menu-btn"
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-primary-nav"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open navigation menu'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#e4e2dc] bg-white text-slate-700 hover:bg-[#f3f2ed] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#e4e2dc] bg-[#faf9f6] px-4 py-3 space-y-2"
        >
          <div className="grid grid-cols-1 gap-2">
            {onStartDiagnosis && (
              <button
                type="button"
                onClick={() => handleMobileAction(onStartDiagnosis)}
                className={`w-full justify-start min-h-[44px] ${navLinkClass(isDiagnosisWizard)}`}
              >
                <span>Start eSIM Diagnosis</span>
              </button>
            )}
            {onOpenTravelMode && (
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenTravelMode)}
                className={`w-full justify-start min-h-[44px] ${navLinkClass(isTravelMode)}`}
              >
                <Plane className="w-4 h-4 shrink-0" />
                <span>Travel eSIM Mode</span>
              </button>
            )}
            {onOpenConnectivityTest && (
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenConnectivityTest)}
                className={`w-full justify-start min-h-[44px] ${navLinkClass(isConnectivity)}`}
              >
                <Activity className="w-4 h-4 shrink-0" />
                <span>Test Internet Connectivity</span>
              </button>
            )}
            {onOpenPlanComparison && (
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenPlanComparison)}
                className={`w-full justify-start min-h-[44px] ${navLinkClass(isPlanComparison)}`}
              >
                <Scale className="w-4 h-4 shrink-0" />
                <span>Compare eSIM Plans</span>
              </button>
            )}
            {onOpenHelpCentre && (
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenHelpCentre)}
                className={`w-full justify-start min-h-[44px] ${navLinkClass(isHelpCentre)}`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Help Centre &amp; FAQ</span>
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};
