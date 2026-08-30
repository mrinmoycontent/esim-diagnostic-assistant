import React from 'react';
import {
  Compass,
  Sliders,
  ShieldCheck,
  ArrowRight,
  Wifi,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  QrCode,
  Signal,
  AlertTriangle,
} from 'lucide-react';

interface HomeScreenProps {
  onStart: () => void;
  onQuickIssueSelect?: (issueId: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onStart }) => {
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

        {/* Primary CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            id="start-diagnosis-btn"
            onClick={onStart}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-base rounded-xl shadow-lg shadow-blue-600/25 transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-blue-500/20 cursor-pointer"
          >
            <span>Start Diagnosis</span>
            <ArrowRight className="w-5 h-5" />
          </button>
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
            No personal information required
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Zero tracking, no logins, and no account details or phone numbers collected. Safe, private, and offline.
          </p>
        </div>
      </div>

      {/* Common Symptoms Banner */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 text-white mb-10 shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-800">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400 mb-1 block">
              Troubleshooting Coverage
            </span>
            <h3 className="text-lg sm:text-xl font-bold text-white">
              Resolving 95% of common international eSIM faults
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

      {/* Compatibility Logos / Badges */}
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-4">
          Engineered for All Major Travel eSIM Providers
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          {['Airalo', 'Holafly', 'Saily', 'Nomad', 'Ubigi', 'AloSIM', 'Maya Mobile', 'Dent'].map((prov) => (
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
