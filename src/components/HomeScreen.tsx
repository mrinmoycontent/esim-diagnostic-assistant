import React, { useState } from 'react';
import {
  Compass,
  Sliders,
  ShieldCheck,
  ArrowRight,
  Wifi,
  Sparkles,
  CheckCircle2,
  QrCode,
  Signal,
  AlertTriangle,
  Plane,
  ClipboardCheck,
  Activity,
  BookOpen,
  Scale,
} from 'lucide-react';
import {
  HELP_CENTRE_CATEGORIES,
  HELP_CENTRE_FAQS,
} from '../data/helpCentreData';
import { FaqAccordion } from './FaqAccordion';

interface HomeScreenProps {
  onStart: () => void;
  onOpenTravelMode: () => void;
  onOpenConnectivityTest?: () => void;
  onOpenHelpCentre?: () => void;
  onOpenPlanComparison?: () => void;
  onQuickIssueSelect?: (issueId: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onStart,
  onOpenTravelMode,
  onOpenConnectivityTest,
  onOpenHelpCentre,
  onOpenPlanComparison,
}) => {
  const [expandedPreviewIds, setExpandedPreviewIds] = useState<string[]>([]);
  const previewFaqs = HELP_CENTRE_FAQS.filter((item) => item.showOnHomePreview);

  const handleTogglePreviewFaq = (id: string) => {
    setExpandedPreviewIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };
  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 sm:py-12">
      {/* Hero Box */}
      <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-5 border border-blue-200/70">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          <span>Local Rule-Based Support Tool</span>
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-950 tracking-tight leading-tight mb-4">
          eSIM Diagnostic Assistant
        </h1>

        <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8">
          Find out what's wrong with your eSIM and get step-by-step help.
        </p>

        {/* Primary, Travel Mode & Connectivity Test CTAs */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-center justify-center gap-3.5">
          <button
            id="start-diagnosis-btn"
            onClick={onStart}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-base rounded-xl shadow-lg shadow-blue-600/25 transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-blue-500/20 cursor-pointer whitespace-nowrap"
          >
            <span>Start Diagnosis</span>
            <ArrowRight className="w-5 h-5" />
          </button>

          <button
            id="home-open-travel-mode-btn"
            onClick={onOpenTravelMode}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-900 font-bold text-base rounded-xl border border-slate-300 shadow-xs transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-slate-400/20 cursor-pointer whitespace-nowrap"
          >
            <Plane className="w-5 h-5 text-blue-600" />
            <span>Travel eSIM Mode</span>
          </button>

          {onOpenConnectivityTest && (
            <button
              id="home-connectivity-test-btn"
              type="button"
              onClick={onOpenConnectivityTest}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 bg-emerald-50 hover:bg-emerald-100 active:bg-emerald-200 text-emerald-900 font-bold text-base rounded-xl border border-emerald-200 shadow-xs transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 cursor-pointer whitespace-nowrap"
            >
              <Activity className="w-5 h-5 text-emerald-600" />
              <span>Test My Internet</span>
            </button>
          )}
          {onOpenPlanComparison && (
            <button
              id="home-compare-plans-btn"
              type="button"
              onClick={onOpenPlanComparison}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-800 font-bold text-base rounded-xl border border-slate-300 shadow-xs transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-slate-500/20 cursor-pointer whitespace-nowrap"
            >
              <Scale className="w-5 h-5 text-blue-600" />
              <span>Compare eSIM Plans</span>
            </button>
          )}
        </div>

        <p className="text-xs text-slate-400 mt-3 flex items-center justify-center gap-1.5">
          <Wifi className="w-3.5 h-3.5 text-emerald-600" />
          <span>Runs 100% in your browser • Works completely offline</span>
        </p>
      </div>

      {/* 3 Core Benefits */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-12">
        {/* Benefit 1 */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:border-slate-300 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
            <Compass className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900 mb-2">
            Simple guided diagnosis
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Answer a few quick questions to identify the root cause of connectivity failures in under 2 minutes.
          </p>
        </div>

        {/* Benefit 2 */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:border-slate-300 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
            <Sliders className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900 mb-2">
            Device-specific instructions
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Get exact menu paths, toggle locations, and copyable APN settings tailored for iPhone, Samsung, or Google Pixel.
          </p>
        </div>

        {/* Benefit 3 */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:border-slate-300 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900 mb-2">
            Private, in-memory diagnostics
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Zero tracking, no logins, and no personal details or diagnostic answers saved to browser storage—everything resets on refresh or restart. (Only optional Travel Mode checklists save progress locally on your device.)
          </p>
        </div>
      </div>

      {/* Travel eSIM Mode Dedicated Feature Section */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200 mb-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
            <Plane className="w-4 h-4 shrink-0" />
            <span>International Trip Companion</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-slate-500 font-medium">iOS &amp; Android</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-950">
            Preparing for an international trip? Use Travel eSIM Mode
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Get a personalized pre-departure setup guide, avoid unexpected roaming charges, track your interactive arrival checklist, follow returning-home steps, and solve common travel eSIM issues offline.
          </p>
        </div>

        <button
          id="home-travel-card-btn"
          onClick={onOpenTravelMode}
          className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Open Travel eSIM Mode</span>
        </button>
      </div>

      {/* Common Symptoms Banner */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 text-white mb-10 shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-800">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400 mb-1 block">
              Troubleshooting Coverage
            </span>
            <h3 className="text-lg sm:text-xl font-bold text-white">
              Common eSIM Issues We Can Help You Troubleshoot
            </h3>
          </div>
          <button
            id="home-quick-start-btn"
            onClick={onStart}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-lg transition-colors border border-white/10"
          >
            Launch Diagnostics
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <QrCode className="w-4 h-4 text-blue-400 shrink-0" />
            <span>Invalid QR Codes</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Signal className="w-4 h-4 text-blue-400 shrink-0" />
            <span>"No Service" & SOS</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <AlertTriangle className="w-4 h-4 text-blue-400 shrink-0" />
            <span>Data Roaming Toggle</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
            <span>APN Gateway Setup</span>
          </div>
        </div>
      </div>

      {/* Compact FAQ Preview & Help Centre Entry Point */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200 mb-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 mb-1">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>eSIM Help Centre</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-950">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Quick answers to common setup, roaming, and QR questions. Browse all {HELP_CENTRE_FAQS.length} topics or save a PDF guide inside the Help Centre.
            </p>
          </div>

          {onOpenHelpCentre && (
            <button
              id="home-visit-help-centre-btn"
              type="button"
              onClick={onOpenHelpCentre}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              <span>Visit Help Centre</span>
            </button>
          )}
        </div>

        <FaqAccordion
          items={previewFaqs}
          categories={HELP_CENTRE_CATEGORIES}
          expandedIds={expandedPreviewIds}
          onToggle={handleTogglePreviewFaq}
          showCategoryBadge={false}
          idPrefix="home-faq"
        />
      </div>

      {/* Supported Providers (Honest Scope) */}
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
          Supported Domestic Operators &amp; Travel eSIM Providers
        </p>
        <p className="text-xs text-slate-500 max-w-2xl mx-auto mb-4 leading-relaxed">
          Supports selected domestic mobile carriers and international travel eSIM providers across supported countries, with guidance and support-directory availability varying by provider and country. Unlisted carriers can use manual entry.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {[
            'Airalo',
            'Holafly',
            'Saily',
            'Nomad',
            'Ubigi',
            'Telstra',
            'Jio',
            'AT&T',
            'EE',
            'Rogers',
          ].map((prov) => (
            <span
              key={prov}
              className="px-3 py-1 bg-white text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 shadow-2xs"
            >
              {prov}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
