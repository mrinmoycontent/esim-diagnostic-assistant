import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  Info,
  Mail,
  Scale,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import {
  clearTravelModeStorage,
  getSavedTravelModeKeyCount,
  TRAVEL_MODE_STORAGE_KEYS,
} from '../utils/privacyStorage';

export type LegalPageKind =
  | 'about'
  | 'privacy'
  | 'disclaimer'
  | 'terms'
  | 'contact';

interface LegalInfoScreenProps {
  page: LegalPageKind;
  onBackToHome: () => void;
  onNavigatePage: (page: LegalPageKind) => void;
  onStartDiagnosis?: () => void;
  onOpenHelpCentre?: () => void;
}

export const LegalInfoScreen: React.FC<LegalInfoScreenProps> = ({
  page,
  onBackToHome,
  onNavigatePage,
  onStartDiagnosis,
  onOpenHelpCentre,
}) => {
  const [savedKeyCount, setSavedKeyCount] = useState<number>(() =>
    getSavedTravelModeKeyCount()
  );
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearFeedback, setClearFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleConfirmClearTravelData = () => {
    const result = clearTravelModeStorage();
    setConfirmClearOpen(false);
    setSavedKeyCount(getSavedTravelModeKeyCount());
    if (result.success) {
      setClearFeedback({
        type: 'success',
        message:
          result.removedKeys.length > 0
            ? `Cleared ${result.removedKeys.length} saved Travel Mode storage ${
                result.removedKeys.length === 1 ? 'item' : 'items'
              }. Unrelated localStorage and sessionStorage data was left intact.`
            : 'No saved Travel Mode items were found in browser storage. Unrelated browser data was left untouched.',
      });
    } else {
      setClearFeedback({
        type: 'error',
        message:
          result.error ||
          'Unable to clear saved Travel Mode items in this browser context.',
      });
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          id="legal-back-home-btn"
          type="button"
          onClick={onBackToHome}
          className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] bg-white hover:bg-[#f3f2ed] text-slate-700 font-semibold text-xs sm:text-sm rounded-lg border border-[#e4e2dc] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="navigation"
          aria-label="Information and policy pages"
        >
          {(
            ['about', 'privacy', 'disclaimer', 'terms', 'contact'] as LegalPageKind[]
          ).map((tab) => {
            const labels: Record<LegalPageKind, string> = {
              about: 'About',
              privacy: 'Privacy Policy',
              disclaimer: 'Disclaimer',
              terms: 'Terms of Use',
              contact: 'Contact',
            };
            const active = page === tab;
            return (
              <button
                key={tab}
                id={`legal-tab-${tab}`}
                type="button"
                onClick={() => onNavigatePage(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0f766e] text-white border-[#0f766e]'
                    : 'bg-white text-slate-700 border-[#e4e2dc] hover:bg-[#f3f2ed]'
                }`}
              >
                {labels[tab]}
              </button>
            );
          })}
        </div>
      </div>

      <article className="bg-white rounded-xl border border-[#e4e2dc] p-6 sm:p-8 space-y-6 text-[#141e2e]">
        {/* ======================== ABOUT ======================== */}
        {page === 'about' && (
          <>
            <header className="border-b border-[#e4e2dc] pb-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-2">
                <Info className="w-4 h-4" />
                <span>About This Application</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                About eSIM Diagnostic Assistant
              </h1>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                A structured, browser-based mobile support utility designed to help smartphone users understand, isolate, and troubleshoot common eSIM setup and connectivity problems.
              </p>
            </header>

            <section className="space-y-5 text-sm text-[#475569] leading-relaxed">
              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  What eSIM Diagnostic Assistant Is &amp; Why It Exists
                </h2>
                <p>
                  Mobile eSIM failures often stem from small configuration details rather than a broken service — such as a disabled line toggle, an inactive data line in a dual-SIM setup, data roaming switched off while abroad, a pending number transfer, or an expired QR activation code. eSIM Diagnostic Assistant exists to guide customers logically through those checks before they resort to resetting network settings or deleting an installed eSIM profile.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  Who Can Use It
                </h2>
                <p>
                  Anyone activating a domestic mobile operator eSIM or preparing a travel eSIM for international use can run the diagnostic tool directly in a desktop or mobile browser without creating an account or installing mobile software.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  How the Rule-Based Diagnostic Engine Works
                </h2>
                <p>
                  Instead of guessing with conversational AI or hidden scoring, the diagnostic workflow applies deterministic rules written specifically for telecommunications troubleshooting. You select your device brand and model, country and carrier or travel eSIM provider, primary symptom, and targeted follow-up answers. If answers conflict (for example, reporting no signal symptom while also observing signal bars), the engine pauses with a clarification prompt rather than jumping to an unsupported conclusion. Each result clearly separates customer-reported facts, documented provider policies, and unverified possibilities that still require checking.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  Supported Device Categories &amp; Provider Information
                </h2>
                <p>
                  Device guidance covers Apple iPhone (iOS), Samsung Galaxy, Google Pixel, and general Android smartphones, adapting menu paths (such as Cellular vs. SIM Manager vs. SIMs) and carrier-lock terminology appropriately. Provider rules incorporate documented domestic operators and travel eSIM brands across supported countries and regions alongside manual entry for unlisted carriers. Where a provider does not publish verified APN settings, activation timeframes, or universal toll-free support details, the application explicitly marks them as unverified or unavailable instead of filling gaps with assumptions.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="p-4 rounded-lg bg-[#faf9f6] border border-[#e4e2dc] space-y-1.5">
                  <h3 className="text-sm font-bold text-[#141e2e]">
                    Guided Troubleshooting &amp; Audit Reports
                  </h3>
                  <p className="text-xs leading-relaxed">
                    Generates numbered step-by-step instructions with expected observations, eSIM deletion safety warnings, a tailored flow diagram, carrier escalation text, and a Technical Diagnostic Audit Report that can be copied, printed cleanly to A4, downloaded locally as a PDF, or prepared for email/device sharing.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#faf9f6] border border-[#e4e2dc] space-y-1.5">
                  <h3 className="text-sm font-bold text-[#141e2e]">
                    Travel eSIM Mode &amp; Readiness Checks
                  </h3>
                  <p className="text-xs leading-relaxed">
                    Guides international travellers across four stages — trip setup, before departure readiness, arrival checklists, and returning home — keeping separate instructions for separate travel eSIMs versus home-carrier roaming plans.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#faf9f6] border border-[#e4e2dc] space-y-1.5">
                  <h3 className="text-sm font-bold text-[#141e2e]">
                    Internet Connectivity Testing
                  </h3>
                  <p className="text-xs leading-relaxed">
                    Sends three lightweight HTTPS checks to Cloudflare&apos;s reachability endpoint so users can test whether Mobile Data or Wi-Fi reaches external servers and inspect response latency in milliseconds.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#faf9f6] border border-[#e4e2dc] space-y-1.5">
                  <h3 className="text-sm font-bold text-[#141e2e]">
                    Plan Comparison &amp; Trip Suitability
                  </h3>
                  <p className="text-xs leading-relaxed">
                    Lets travellers manually enter up to three plans to calculate cost per GB, cost per day, and average daily data, and evaluate destination coverage, inclusive trip dates, validity triggers, fair-use limits, and dual-SIM safety reminders.
                  </p>
                </div>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  Privacy-Conscious Browser Functionality
                </h2>
                <p>
                  Core diagnostics, Help Centre searches, connectivity test outputs, and plan comparisons remain in temporary browser memory and clear when restarted or refreshed. Optional Travel Mode progress is stored locally in your browser using six explicit keys so your trip checklist remains available across sessions until you clear it. The application includes no advertising trackers, analytics scripts, logins, or backend customer databases.
                </p>
              </div>
            </section>
          </>
        )}

        {/* ======================== PRIVACY POLICY ======================== */}
        {page === 'privacy' && (
          <>
            <header className="border-b border-[#e4e2dc] pb-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-2">
                <ShieldAlert className="w-4 h-4" />
                <span>Data Handling &amp; Customer Controls</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Privacy Policy
              </h1>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                This policy explains factually how browser memory, local storage, network requests, and report sharing work inside eSIM Diagnostic Assistant.
              </p>
            </header>

            <section className="space-y-5 text-sm text-[#475569] leading-relaxed">
              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  1. Diagnostic, Help Centre &amp; Plan Comparison Information
                </h2>
                <p>
                  Your selected device brand, model, carrier, symptom, diagnostic questionnaire responses, Help Centre searches, and Plan Comparison / Suitability entries are processed transiently inside browser application memory. When you reload the browser tab, close it, or click Restart, those temporary in-memory inputs are cleared. They are distinct from Travel Mode, which optionally persists checklist progress in <code className="text-xs bg-[#f3f2ed] px-1.5 py-0.5 rounded">localStorage</code> as described below.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  2. Travel Mode Browser Storage (<code className="text-xs">localStorage</code>)
                </h2>
                <p className="mb-2.5">
                  To prevent travellers from losing multi-stage trip notes when switching apps or refreshing before a flight, Travel Mode saves your entered trip details, readiness check selections, setup review flags, and arrival/return-home checklist progress locally in your browser&apos;s <code className="text-xs bg-[#f3f2ed] px-1.5 py-0.5 rounded">localStorage</code> under these six exact keys:
                </p>
                <ul className="list-disc pl-5 font-mono text-xs text-[#141e2e] space-y-1 bg-[#faf9f6] border border-[#e4e2dc] rounded-lg p-3.5">
                  {TRAVEL_MODE_STORAGE_KEYS.map((key) => (
                    <li key={key}>{key}</li>
                  ))}
                </ul>
                <p className="mt-2.5">
                  Data is written to those keys only when you enter or update Travel Mode fields or checklists, and can be deleted cleanly at any time using the control below or inside Travel Mode.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  3. Internet Connectivity Testing
                </h2>
                <p>
                  When you click Run Connectivity Test, your browser initiates three HTTPS <code className="text-xs bg-[#f3f2ed] px-1.5 py-0.5 rounded">GET</code> requests to Cloudflare&apos;s connectivity endpoint (<code className="text-xs bg-[#f3f2ed] px-1.5 py-0.5 rounded">one.one.one.one/cdn-cgi/trace</code>). Because these are live network requests from your device, Cloudflare may receive your public IP address and standard HTTP/network request metadata. No diagnostic answers, carrier selections, device selections, or plan inputs are sent in the request body. This reachability check measures only browser access to that endpoint and does not confirm which SIM/eSIM carried the traffic or verify a carrier outage.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  4. Diagnostic &amp; Help Guide Reports
                </h2>
                <p>
                  Downloadable PDF reports and printable views are generated locally inside your browser. Report sharing only takes place when you explicitly click Share / Email Report: if your browser supports file sharing, the Web Share API hands the generated PDF to your operating system&apos;s share menu; otherwise, the PDF saves to your downloads folder and a <code className="text-xs bg-[#f3f2ed] px-1.5 py-0.5 rounded">mailto:</code> link opens a draft inside your default email program. Opening an email composer never automatically sends a message — you choose the recipient and decide whether to send the email.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  5. External Services &amp; Platform Hosting
                </h2>
                <p>
                  Apart from user-triggered Cloudflare reachability requests, standard web assets (including static scripts, styles, and configured font assets when accessed online), and external carrier or support websites that you choose to open via links in the Provider Support Directory or Plan Suitability Checker, this application runs without third-party analytics, advertising networks, or remote application databases. Standard web hosting infrastructure and network providers delivering this site to your browser may process ordinary connection logs or transport metadata outside the client application&apos;s control; exact server-log handling depends on the platform hosting your deployment.
                </p>
              </div>

              {/* 6. Customer Controls */}
              <div
                id="privacy-clear-travel-data-box"
                className="p-4 sm:p-5 rounded-xl bg-[#faf9f6] border border-[#e4e2dc] space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#141e2e]">
                      6. Customer Storage Controls — Clear Saved Travel Mode Data
                    </h2>
                    <p className="text-xs text-[#475569] mt-1">
                      Deleting Travel Mode data removes only the six <code className="text-[11px]">esim_travel_mode_*</code> keys listed above. All unrelated <code className="text-[11px]">localStorage</code> keys and all <code className="text-[11px]">sessionStorage</code> entries are left completely intact. Currently stored Travel Mode keys: <strong className="tabular-nums">{savedKeyCount}</strong> of {TRAVEL_MODE_STORAGE_KEYS.length}.
                    </p>
                  </div>

                  {!confirmClearOpen && (
                    <button
                      id="privacy-request-clear-travel-btn"
                      type="button"
                      onClick={() => {
                        setClearFeedback(null);
                        setConfirmClearOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] bg-white hover:bg-rose-50 text-rose-800 border border-rose-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Travel Mode Data</span>
                    </button>
                  )}
                </div>

                {confirmClearOpen && (
                  <div
                    id="privacy-confirm-clear-panel"
                    role="alertdialog"
                    aria-labelledby="privacy-confirm-clear-title"
                    className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2.5"
                  >
                    <div
                      id="privacy-confirm-clear-title"
                      className="text-xs font-bold text-amber-950 flex items-center gap-1.5"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                      <span>
                        Confirm deletion of saved Travel Mode trip details and checklist progress?
                      </span>
                    </div>
                    <p className="text-xs text-amber-900">
                      This deletes only the 6 <code className="font-mono">esim_travel_mode_*</code> keys from localStorage and leaves all unrelated storage untouched.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        id="privacy-confirm-clear-btn"
                        type="button"
                        onClick={handleConfirmClearTravelData}
                        className="px-3.5 py-1.5 min-h-[36px] bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Yes, Delete Saved Travel Mode Data
                      </button>
                      <button
                        id="privacy-cancel-clear-btn"
                        type="button"
                        onClick={() => setConfirmClearOpen(false)}
                        className="px-3.5 py-1.5 min-h-[36px] bg-white hover:bg-[#f3f2ed] text-slate-700 border border-slate-300 text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {clearFeedback && (
                  <div
                    id="privacy-clear-feedback"
                    role="status"
                    className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                      clearFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{clearFeedback.message}</span>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* ======================== DISCLAIMER ======================== */}
        {page === 'disclaimer' && (
          <>
            <header className="border-b border-[#e4e2dc] pb-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-2">
                <Scale className="w-4 h-4" />
                <span>Troubleshooting Scope &amp; Limitations</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Telecommunications Troubleshooting Disclaimer
              </h1>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                Important boundaries regarding rule-based mobile diagnostics, carrier policies, and device compatibility.
              </p>
            </header>

            <section className="space-y-5 text-sm text-[#475569] leading-relaxed">
              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  1. Informational Diagnostic Guidance Only
                </h2>
                <p>
                  eSIM Diagnostic Assistant provides structured troubleshooting guidance and general educational support. Results and recommended actions are calculated from the answers you supply together with predefined diagnostic rules. Any identified fault category or explanation represents a likely technical cause to investigate, not a confirmed carrier network diagnosis.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  2. No Direct Access to Carrier Systems or Account Status
                </h2>
                <p>
                  Because this tool operates in a web browser, it cannot inspect your carrier account, verify available data or credit balances, check subscriber provisioning, read device identifiers such as EID/IMEI/ICCID, or confirm live tower availability or carrier outages from private network systems.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  3. Device Compatibility, Plans &amp; Provider-Controlled Terms
                </h2>
                <p>
                  Hardware eSIM capability, regional dual-SIM variations, and carrier-unlock requirements depend on your specific device model, region, and mobile operator. Destination coverage, plan prices, validity start triggers, fair-use speed caps, hotspot eligibility, voice/SMS support, and roaming billing rules are determined solely by your mobile operator or travel eSIM provider and may change without notice. Always confirm current plan terms directly on your provider&apos;s official checkout and support pages before purchasing or travelling.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5 text-amber-950">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>4. eSIM Profile Deletion &amp; Recovery Warning</span>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed">
                  Never delete, erase, or reset an installed eSIM profile unless your mobile operator or travel eSIM provider explicitly confirms its recovery, re-download, or QR re-issuance procedure. Many activation QR codes are single-use, and removing a working or pending profile without provider confirmation can temporarily disconnect service until a replacement eSIM is issued.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  5. No Guarantees &amp; Non-Replacement of Official Support
                </h2>
                <p>
                  Use of this assistant does not guarantee successful eSIM installation, activation, mobile coverage, connection speeds, or resolution of network faults. It serves as a self-service diagnostic companion and does not replace official technical support from your mobile carrier, travel eSIM provider, or device manufacturer.
                </p>
              </div>
            </section>
          </>
        )}

        {/* ======================== TERMS OF USE ======================== */}
        {page === 'terms' && (
          <>
            <header className="border-b border-[#e4e2dc] pb-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-2">
                <FileText className="w-4 h-4" />
                <span>Conditions of Use</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Terms of Use
              </h1>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                By using eSIM Diagnostic Assistant, you acknowledge the informational scope, provider dependencies, and safe-use conditions outlined below.
              </p>
            </header>

            <section className="space-y-4 text-sm text-[#475569] leading-relaxed">
              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  1. Permitted Use of the Application
                </h2>
                <p>
                  This web application is intended for personal and customer-support informational use to diagnose eSIM configuration issues, prepare travel checklists, check basic browser internet reachability, and compare manually entered travel plan metrics. You agree not to misuse the application or attempt automated scraping, service disruption, or abusive probe traffic against external reachability endpoints.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  2. Diagnostic Guidance Limitations
                </h2>
                <p>
                  All assessments, confidence indicators, and troubleshooting steps are generated from deterministic client-side rules evaluated against the information you provide. Because browser tools cannot inspect cellular modem telemetry or carrier provisioning records, guidance is advisory only.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  3. Accuracy &amp; Verification of Provider Information
                </h2>
                <p>
                  While reference entries for APN settings, roaming policies, activation rules, and carrier support numbers cite official sources and verification dates where documented, telecommunications operators change settings, numbers, and terms frequently. Where carrier records are unpublished or partially verified, they are marked accordingly. Users remain responsible for verifying critical details directly on the provider&apos;s official website.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  4. Customer Responsibility for Plan Conditions
                </h2>
                <p>
                  Pricing, validity timing, data caps, roaming surcharges, hotspot availability, voice/SMS inclusions, and top-up rules entered in the Plan Comparison Calculator and Suitability Checker are supplied manually by the user and governed exclusively by each provider&apos;s commercial terms. You are responsible for reviewing official checkout terms before purchase.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  5. Safe Handling of eSIM Profiles &amp; QR Codes
                </h2>
                <p>
                  You assume responsibility for device changes you perform, including toggling roaming, editing APN fields, or removing SIM profiles. Follow official provider guidance before deleting an installed eSIM profile or repeatedly scanning activation QR codes.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  6. Report Generation &amp; Sharing
                </h2>
                <p>
                  PDF documents, printable summaries, and escalation text generated in your browser reflect the answers you entered at the time of evaluation. When you copy, download, or share a report via your device&apos;s share sheet or email client, you are responsible for verifying recipients and excluding sensitive personal credentials or active QR activation codes.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  7. External Websites &amp; Third-Party Services
                </h2>
                <p>
                  Links to external mobile carrier websites, outage status pages, official support portals, and the Cloudflare connectivity endpoint lead to third-party services outside our control and subject to those providers&apos; own terms and privacy practices. References to carriers and phone brands do not imply endorsement or affiliation.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  8. Availability &amp; General Limitation of Liability
                </h2>
                <p>
                  This application is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any kind, express or implied, including uninterrupted availability, fitness for a particular purpose, carrier compatibility, or restoration of service. To the maximum extent permitted by applicable law, no liability is accepted for roaming charges, data loss, profile removal, or connectivity interruptions resulting from reliance on informational troubleshooting guidance.
                </p>
              </div>
            </section>
          </>
        )}

        {/* ======================== CONTACT ======================== */}
        {page === 'contact' && (
          <>
            <header className="border-b border-[#e4e2dc] pb-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-2">
                <Mail className="w-4 h-4" />
                <span>Support Channels &amp; Escalation Guide</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                How to Get Support &amp; Contact Your Provider
              </h1>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                Knowing whether to troubleshoot device settings, contact your network operator, or report an issue with this web tool saves time and avoids unnecessary eSIM re-issuance.
              </p>
            </header>

            <section className="space-y-5 text-sm text-[#475569] leading-relaxed">
              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  1. Resolving an Active eSIM Problem (Step by Step)
                </h2>
                <p>
                  Start by running the guided eSIM diagnosis or checking the Help Centre for common installation, QR code, No Service, APN, and roaming answers. If device checks do not restore service — or if your issue involves account provisioning, eKYC verification, number porting, billing, or replacement QR codes — you will need direct support from your mobile operator or travel eSIM provider.
                </p>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-[#faf9f6] border border-[#e4e2dc] space-y-3">
                <h2 className="text-base font-bold text-[#141e2e]">
                  2. Finding Verified Carrier Support Channels
                </h2>
                <p className="text-xs sm:text-sm">
                  At the bottom of your diagnostic results and Technical Diagnostic Audit Report, the <strong>Provider Support Directory</strong> displays documented customer care phone numbers, calling charge conditions (for example, domestic vs. roaming call charges), official support portals, outage pages where published, and source verification dates for supported providers.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {onStartDiagnosis && (
                    <button
                      id="contact-start-diagnosis-btn"
                      type="button"
                      onClick={onStartDiagnosis}
                      className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      <Stethoscope className="w-4 h-4" />
                      <span>Run Diagnosis to View Provider Contacts</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onOpenHelpCentre && (
                    <button
                      id="contact-help-centre-btn"
                      type="button"
                      onClick={onOpenHelpCentre}
                      className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] bg-white hover:bg-[#f3f2ed] text-[#141e2e] border border-slate-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-[#0f766e]" />
                      <span>Browse Help Centre FAQs</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  3. What to Prepare Before Contacting Your Carrier
                </h2>
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                  <li>
                    <strong>Device &amp; OS details:</strong> Exact phone model (e.g., iPhone 15 Pro, Galaxy S24, Pixel 9) and software version.
                  </li>
                  <li>
                    <strong>Order or line identifiers:</strong> Order confirmation reference, SIM/eSIM ICCID (if already installed in Settings), or EID if requested via your carrier&apos;s official app or support chat.
                  </li>
                  <li>
                    <strong>Exact on-screen wording:</strong> Any QR error (&ldquo;Code no longer valid&rdquo;, &ldquo;Unable to Activate eSIM&rdquo;) or status indicator (&ldquo;No Service&rdquo;, &ldquo;SOS Only&rdquo;).
                  </li>
                  <li>
                    <strong>Location &amp; timing:</strong> Whether you are currently in the carrier&apos;s home country or at an international destination, plus when installation or number transfer started.
                  </li>
                </ul>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1.5">
                  4. Using Your Diagnostic Report Safely During Support Conversations
                </h2>
                <p>
                  Every diagnosis generates a ready-to-copy <strong>Support Summary</strong> and a complete <strong>Technical Diagnostic Audit Report</strong> (via <em>Copy for Support Chat</em>, <em>Download PDF</em>, or <em>Email Report</em>). Paste the summary or attach the downloaded PDF in your carrier&apos;s verified support ticket to avoid repeating basic troubleshooting steps. Keep security best practices in mind: never post unused QR codes, one-time verification passcodes, or full identity documents in public forums.
                </p>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-[#f3f2ed] border border-[#e4e2dc] space-y-2">
                <h2 className="text-base font-bold text-[#141e2e]">
                  5. Network-Provider Support vs. Application Feedback
                </h2>
                <p className="text-xs sm:text-sm">
                  <strong>Carrier &amp; Account Issues:</strong> This assistant cannot access mobile accounts, issue replacement QR codes, unlock phones, or resolve outages — always contact your mobile operator or travel eSIM provider directly for service actions.
                </p>
                <p className="text-xs sm:text-sm">
                  <strong>Application Feedback &amp; Bug Reports:</strong> No separate telephone desk or private operator inbox is operated inside this application. To report a software bug, inaccurate carrier documentation, or translation/UI issue in the open-source tool itself, submit an issue via the public project repository:
                </p>
                <a
                  href="https://github.com/mrinmoycontent/esim-diagnostic-assistant/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f766e] hover:text-[#115e59] underline"
                >
                  <span>github.com/mrinmoycontent/esim-diagnostic-assistant/issues</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </section>
          </>
        )}
      </article>
    </div>
  );
};
