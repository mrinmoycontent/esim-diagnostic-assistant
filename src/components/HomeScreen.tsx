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
import { HomeEsimIllustration } from './illustrations/HomeEsimIllustration';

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
        className="bg-white rounded-xl border border-[#DFE5E1] p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center mb-6">
          <div className="lg:col-span-7">
            <p className="text-sm font-semibold text-[#087E78] mb-2">
              Clear guidance for eSIM setup, connectivity and travel.
            </p>
            <h1
              id="home-main-heading"
              className="text-2xl sm:text-4xl font-extrabold text-[#182635] tracking-tight leading-tight mb-3"
            >
              eSIM Troubleshooting &amp; Diagnostic Support
            </h1>
            <p className="text-sm sm:text-base text-[#536273] leading-relaxed">
              Identify likely causes of eSIM installation, activation, mobile data, roaming, call, and SMS faults using structured device checks and documented carrier policies. Designed for everyday subscribers and international travellers.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#F5F6F3] rounded-xl border border-[#DFE5E1] p-3.5 sm:p-4 max-w-[320px] lg:max-w-none mx-auto">
              <HomeEsimIllustration className="max-h-[175px] sm:max-h-[195px]" />
            </div>
          </div>
        </div>

        {/* Prioritized Customer Actions */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pb-6 border-b border-[#DFE5E1]">
          <button
            id="start-diagnosis-btn"
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] bg-[#087E78] hover:bg-[#06665F] active:bg-[#05524C] text-white font-bold text-sm sm:text-base rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Start eSIM Diagnosis</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            id="home-open-travel-mode-btn"
            type="button"
            onClick={onOpenTravelMode}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-[#F5F6F3] hover:bg-[#EDF2EF] text-[#182635] font-semibold text-sm rounded-lg border border-slate-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plane className="w-4 h-4 text-[#087E78]" />
            <span>Travel eSIM Readiness</span>
          </button>

          {onOpenConnectivityTest && (
            <button
              id="home-connectivity-test-btn"
              type="button"
              onClick={onOpenConnectivityTest}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-[#F5F6F3] hover:bg-[#EDF2EF] text-[#182635] font-semibold text-sm rounded-lg border border-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Activity className="w-4 h-4 text-[#087E78]" />
              <span>Test Internet Connectivity</span>
            </button>
          )}

          {onOpenPlanComparison && (
            <button
              id="home-compare-plans-btn"
              type="button"
              onClick={onOpenPlanComparison}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-[#F5F6F3] hover:bg-[#EDF2EF] text-[#182635] font-semibold text-sm rounded-lg border border-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Scale className="w-4 h-4 text-[#087E78]" />
              <span>Compare eSIM Plans</span>
            </button>
          )}

          {onOpenHelpCentre && (
            <button
              id="home-open-help-cta-btn"
              type="button"
              onClick={onOpenHelpCentre}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-white hover:bg-[#EDF2EF] text-[#536273] font-semibold text-sm rounded-lg border border-[#DFE5E1] transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-[#536273]" />
              <span>Open Help Centre</span>
            </button>
          )}
        </div>

        {/* Scope, Preparation & Honest Limitations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 text-sm">
          <div className="space-y-1.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#182635]">
              Who It Helps
            </h2>
            <p className="text-xs sm:text-sm text-[#536273] leading-relaxed">
              Customers activating a primary carrier eSIM at home or configuring a secondary travel eSIM alongside their home SIM across Apple iPhone, Samsung Galaxy, Google Pixel, and Android phones.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#182635]">
              Information You May Need
            </h2>
            <p className="text-xs sm:text-sm text-[#536273] leading-relaxed">
              Your phone model, network provider or travel eSIM brand, whether the profile appears under Cellular/SIM settings, and any activation or QR error shown on screen.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#182635]">
              What It Cannot Verify
            </h2>
            <p className="text-xs sm:text-sm text-[#536273] leading-relaxed">
              This browser tool cannot inspect your carrier account status, read EID/ICCID/IMEI numbers, confirm live tower outages, or verify third-party plan terms directly.
            </p>
          </div>
        </div>
      </section>

      {/* Common Symptoms & Diagnostic Scope */}
      <section className="bg-white rounded-xl border border-[#DFE5E1] p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-[#DFE5E1]">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#087E78] block mb-1">
              Diagnostic Capabilities
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-[#182635]">
              Common eSIM Issues We Can Help You Troubleshoot
            </h2>
          </div>
          <button
            id="home-quick-start-btn"
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] bg-[#EDF2EF] hover:bg-[#E4EBE7] text-[#182635] text-xs font-semibold rounded-lg border border-slate-300 transition-colors cursor-pointer shrink-0"
          >
            <span>Start Guided Check</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm">
          <div className="p-3.5 rounded-lg bg-[#F5F6F3] border border-[#DFE5E1] flex items-start gap-2.5">
            <QrCode className="w-4 h-4 text-[#087E78] shrink-0 mt-0.5" />
            <div>
              <strong className="block text-[#182635] font-semibold">QR &amp; Install Faults</strong>
              <span className="text-xs text-[#536273]">Scan errors, already-used messages, and profile checks.</span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F5F6F3] border border-[#DFE5E1] flex items-start gap-2.5">
            <Signal className="w-4 h-4 text-[#087E78] shrink-0 mt-0.5" />
            <div>
              <strong className="block text-[#182635] font-semibold">No Service &amp; SOS</strong>
              <span className="text-xs text-[#536273]">Activation delays, line status, and network registration.</span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F5F6F3] border border-[#DFE5E1] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong className="block text-[#182635] font-semibold">Roaming &amp; Data Line</strong>
              <span className="text-xs text-[#536273]">Dual-SIM data routing and country-appropriate roaming rules.</span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F5F6F3] border border-[#DFE5E1] flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#087E78] shrink-0 mt-0.5" />
            <div>
              <strong className="block text-[#182635] font-semibold">APN, Voice &amp; SMS</strong>
              <span className="text-xs text-[#536273]">Verified APN guidance and calling/SMS plan separation.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Secondary Feature Band: Travel Mode + Plan Comparison */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-[#DFE5E1] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#087E78]">
              <Plane className="w-4 h-4" />
              <span>International Trip Companion</span>
            </div>
            <h2 className="text-lg font-bold text-[#182635]">
              Travel eSIM Readiness &amp; Arrival Guide
            </h2>
            <p className="text-xs sm:text-sm text-[#536273] leading-relaxed">
              Follow a four-stage travel checklist covering before-departure setup, arrival SIM selection, returning-home steps, and travel troubleshooting. Checklist progress is saved locally in your browser until cleared.
            </p>
          </div>
          <div>
            <button
              id="home-travel-card-btn"
              type="button"
              onClick={onOpenTravelMode}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#182635] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Open Travel eSIM Mode</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#DFE5E1] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#087E78]">
              <Scale className="w-4 h-4" />
              <span>Manual Comparison &amp; Check</span>
            </div>
            <h2 className="text-lg font-bold text-[#182635]">
              Compare Travel eSIM Plans &amp; Trip Suitability
            </h2>
            <p className="text-xs sm:text-sm text-[#536273] leading-relaxed">
              Enter 2 or 3 manually verified travel eSIM plans to compare cost per GB and cost per day, and check destinations, travel dates, fair-use limits, and dual-SIM safety reminders in temporary memory.
            </p>
          </div>
          <div>
            {onOpenPlanComparison && (
              <button
                id="home-plan-card-btn"
                type="button"
                onClick={onOpenPlanComparison}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#F5F6F3] hover:bg-[#EDF2EF] text-[#182635] border border-slate-300 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <Scale className="w-4 h-4 text-[#087E78]" />
                <span>Open Plan Comparison</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Compact FAQ Preview & Help Centre Entry Point */}
      <section className="bg-white rounded-xl p-6 sm:p-7 border border-[#DFE5E1]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-4 border-b border-[#DFE5E1]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#087E78] mb-1">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>eSIM Help Centre</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#182635]">
              Common Setup &amp; Troubleshooting Questions
            </h2>
            <p className="text-xs sm:text-sm text-[#536273] mt-0.5">
              Quick factual answers before or during diagnosis. Search all {HELP_CENTRE_FAQS.length} topics or download the complete A4 PDF guide inside the Help Centre.
            </p>
          </div>

          {onOpenHelpCentre && (
            <button
              id="home-visit-help-centre-btn"
              type="button"
              onClick={onOpenHelpCentre}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#087E78] hover:bg-[#06665F] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
      <section className="bg-[#EDF2EF] rounded-xl border border-[#DFE5E1] p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#182635]">
            Supported Domestic Operators &amp; Travel eSIM Providers
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#536273]">
            <Info className="w-3.5 h-3.5 text-[#087E78]" />
            <span>Diagnostic answers reset on refresh or restart</span>
          </span>
        </div>
        <p className="text-xs text-[#536273] leading-relaxed">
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
              className="px-2.5 py-1 bg-white text-[#182635] text-xs font-semibold rounded-md border border-[#DFE5E1]"
            >
              {prov}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
};
