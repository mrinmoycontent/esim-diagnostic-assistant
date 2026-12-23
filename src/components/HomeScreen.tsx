import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Plane,
  QrCode,
  Scale,
  Signal,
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
    <div className="w-full max-w-5xl mx-auto px-4 py-6 sm:py-10 space-y-8">
      {/* Primary Troubleshooting Entry Point */}
      <section
        aria-labelledby="home-main-heading"
        className="bg-white rounded-xl border border-[#e4e2dc] p-6 sm:p-8"
      >
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-2">
            Rule-Based Mobile Support &amp; Diagnostics
          </p>
          <h1
            id="home-main-heading"
            className="text-2xl sm:text-4xl font-extrabold text-[#141e2e] tracking-tight leading-tight mb-3"
          >
            eSIM Troubleshooting &amp; Diagnostic Support
          </h1>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed mb-6">
            Identify likely causes of eSIM installation, activation, mobile data, roaming, call, and SMS faults using structured device checks and documented carrier policies. Designed for everyday subscribers and international travellers.
          </p>
        </div>

        {/* Prioritized Customer Actions */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pb-6 border-b border-[#e4e2dc]">
          <button
            id="start-diagnosis-btn"
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] bg-[#0f766e] hover:bg-[#115e59] active:bg-[#134e4a] text-white font-bold text-sm sm:text-base rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Start eSIM Diagnosis</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            id="home-open-travel-mode-btn"
            type="button"
            onClick={onOpenTravelMode}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-[#faf9f6] hover:bg-[#f3f2ed] text-[#141e2e] font-semibold text-sm rounded-lg border border-slate-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plane className="w-4 h-4 text-[#0f766e]" />
            <span>Travel eSIM Readiness</span>
          </button>

          {onOpenConnectivityTest && (
            <button
              id="home-connectivity-test-btn"
              type="button"
              onClick={onOpenConnectivityTest}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-[#faf9f6] hover:bg-[#f3f2ed] text-[#141e2e] font-semibold text-sm rounded-lg border border-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Activity className="w-4 h-4 text-[#0f766e]" />
              <span>Test Internet Connectivity</span>
            </button>
          )}

          {onOpenPlanComparison && (
            <button
              id="home-compare-plans-btn"
              type="button"
              onClick={onOpenPlanComparison}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-[#faf9f6] hover:bg-[#f3f2ed] text-[#141e2e] font-semibold text-sm rounded-lg border border-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Scale className="w-4 h-4 text-[#0f766e]" />
              <span>Compare eSIM Plans</span>
            </button>
          )}

          {onOpenHelpCentre && (
            <button
              id="home-open-help-cta-btn"
              type="button"
              onClick={onOpenHelpCentre}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-white hover:bg-[#f3f2ed] text-slate-700 font-semibold text-sm rounded-lg border border-[#e4e2dc] transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-slate-600" />
              <span>Open Help Centre</span>
            </button>
          )}
        </div>

        {/* Scope, Preparation & Honest Limitations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 text-sm">
          <div className="space-y-1.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#141e2e]">
              Who It Helps
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              Customers activating a primary carrier eSIM at home or configuring a secondary travel eSIM alongside their home SIM across Apple iPhone, Samsung Galaxy, Google Pixel, and Android phones.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#141e2e]">
              Information You May Need
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              Your phone model, network provider or travel eSIM brand, whether the profile appears under Cellular/SIM settings, and any activation or QR error shown on screen.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#141e2e]">
              What It Cannot Verify
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              This browser tool cannot inspect your carrier account status, read EID/ICCID/IMEI numbers, confirm live tower outages, or verify third-party plan terms directly.
            </p>
          </div>
        </div>
      </section>

      {/* Common Symptoms & Diagnostic Scope */}
      <section className="bg-white rounded-xl border border-[#e4e2dc] p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-[#e4e2dc]">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0f766e] block mb-1">
              Diagnostic Capabilities
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-[#141e2e]">
              Common eSIM Issues We Can Help You Troubleshoot
            </h2>
          </div>
          <button
            id="home-quick-start-btn"
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] bg-[#f3f2ed] hover:bg-[#eceae3] text-[#141e2e] text-xs font-semibold rounded-lg border border-slate-300 transition-colors cursor-pointer shrink-0"
          >
            <span>Start Guided Check</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm">
          <div className="p-3.5 rounded-lg bg-[#faf9f6] border border-[#e4e2dc] flex items-start gap-2.5">
            <QrCode className="w-4 h-4 text-[#0f766e] shrink-0 mt-0.5" />
            <div>
              <strong className="block text-[#141e2e] font-semibold">QR &amp; Install Faults</strong>
              <span className="text-xs text-[#475569]">Scan errors, already-used messages, and profile checks.</span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#faf9f6] border border-[#e4e2dc] flex items-start gap-2.5">
            <Signal className="w-4 h-4 text-[#0f766e] shrink-0 mt-0.5" />
            <div>
              <strong className="block text-[#141e2e] font-semibold">No Service &amp; SOS</strong>
              <span className="text-xs text-[#475569]">Activation delays, line status, and network registration.</span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#faf9f6] border border-[#e4e2dc] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong className="block text-[#141e2e] font-semibold">Roaming &amp; Data Line</strong>
              <span className="text-xs text-[#475569]">Dual-SIM data routing and country-appropriate roaming rules.</span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#faf9f6] border border-[#e4e2dc] flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#0f766e] shrink-0 mt-0.5" />
            <div>
              <strong className="block text-[#141e2e] font-semibold">APN, Voice &amp; SMS</strong>
              <span className="text-xs text-[#475569]">Verified APN guidance and calling/SMS plan separation.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Secondary Feature Band: Travel Mode + Plan Comparison */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-[#e4e2dc] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e]">
              <Plane className="w-4 h-4" />
              <span>International Trip Companion</span>
            </div>
            <h2 className="text-lg font-bold text-[#141e2e]">
              Travel eSIM Readiness &amp; Arrival Guide
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              Follow a four-stage travel checklist covering before-departure setup, arrival SIM selection, returning-home steps, and travel troubleshooting. Checklist progress is saved locally in your browser until cleared.
            </p>
          </div>
          <div>
            <button
              id="home-travel-card-btn"
              type="button"
              onClick={onOpenTravelMode}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#141e2e] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Open Travel eSIM Mode</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#e4e2dc] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e]">
              <Scale className="w-4 h-4" />
              <span>Manual Comparison &amp; Check</span>
            </div>
            <h2 className="text-lg font-bold text-[#141e2e]">
              Compare Travel eSIM Plans &amp; Trip Suitability
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              Enter 2 or 3 manually verified travel eSIM plans to compare cost per GB and cost per day, and check destinations, travel dates, fair-use limits, and dual-SIM safety reminders in temporary memory.
            </p>
          </div>
          <div>
            {onOpenPlanComparison && (
              <button
                id="home-plan-card-btn"
                type="button"
                onClick={onOpenPlanComparison}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#faf9f6] hover:bg-[#f3f2ed] text-[#141e2e] border border-slate-300 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <Scale className="w-4 h-4 text-[#0f766e]" />
                <span>Open Plan Comparison</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Compact FAQ Preview & Help Centre Entry Point */}
      <section className="bg-white rounded-xl p-6 sm:p-7 border border-[#e4e2dc]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-4 border-b border-[#e4e2dc]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-1">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>eSIM Help Centre</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#141e2e]">
              Common Setup &amp; Troubleshooting Questions
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              Quick factual answers before or during diagnosis. Search all {HELP_CENTRE_FAQS.length} topics or download the complete A4 PDF guide inside the Help Centre.
            </p>
          </div>

          {onOpenHelpCentre && (
            <button
              id="home-visit-help-centre-btn"
              type="button"
              onClick={onOpenHelpCentre}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#0f766e] hover:bg-[#115e59] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
      </section>

      {/* Supported Providers (Honest Scope & Privacy Clarification) */}
      <section className="bg-[#f3f2ed] rounded-xl border border-[#e4e2dc] p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#141e2e]">
            Supported Domestic Operators &amp; Travel eSIM Providers
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
            <Info className="w-3.5 h-3.5 text-[#0f766e]" />
            <span>Diagnostic answers reset on refresh or restart</span>
          </span>
        </div>
        <p className="text-xs text-[#475569] leading-relaxed">
          Supports selected domestic mobile carriers and international travel eSIM providers across supported countries, with guidance and support-directory availability varying by provider and country. Unlisted carriers can use manual entry without fabricated APN or phone numbers.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {[
            'Airalo',
            'Holafly',
            'Saily',
            'Nomad',
            'Ubigi',
            'Telstra',
            'Optus',
            'Jio',
            'AT&T',
            'EE',
            'Rogers',
            'Singtel',
          ].map((prov) => (
            <span
              key={prov}
              className="px-2.5 py-1 bg-white text-[#141e2e] text-xs font-semibold rounded-md border border-[#e4e2dc]"
            >
              {prov}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
};
