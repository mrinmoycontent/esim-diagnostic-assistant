import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Info,
  Mail,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  clearTravelModeStorage,
  getSavedTravelModeKeyCount,
  TRAVEL_MODE_STORAGE_KEYS,
} from '../utils/privacyStorage';

export type LegalPageKind = 'about' | 'privacy' | 'terms' | 'contact';

interface LegalInfoScreenProps {
  page: LegalPageKind;
  onBackToHome: () => void;
  onNavigatePage: (page: LegalPageKind) => void;
}

export const LegalInfoScreen: React.FC<LegalInfoScreenProps> = ({
  page,
  onBackToHome,
  onNavigatePage,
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

        <div className="flex flex-wrap items-center gap-1.5" role="navigation" aria-label="Information pages">
          {(['about', 'privacy', 'terms', 'contact'] as LegalPageKind[]).map((tab) => {
            const labels: Record<LegalPageKind, string> = {
              about: 'About',
              privacy: 'Privacy Policy',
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
        {page === 'about' && (
          <>
            <header className="border-b border-[#e4e2dc] pb-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-2">
                <Info className="w-4 h-4" />
                <span>About This Tool</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                About eSIM Diagnostic Assistant
              </h1>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                Rule-based troubleshooting, setup guidance, internet reachability checks, and plan comparison tools running client-side in your browser.
              </p>
            </header>

            <section className="space-y-3 text-sm text-[#475569] leading-relaxed">
              <h2 className="text-base font-bold text-[#141e2e]">What It Does</h2>
              <p>
                eSIM Diagnostic Assistant helps mobile subscribers troubleshoot common eSIM issues — including QR code errors, activation delays, No Service/SOS states, missing mobile data despite signal bars, calling/SMS problems, and international roaming setup.
              </p>
              <h2 className="text-base font-bold text-[#141e2e] pt-2">Rule-Based Diagnostic Approach</h2>
              <p>
                All diagnostic evaluations use deterministic rules built directly into the application. It does not call external AI services or access carrier backends. Instead, it separates your reported symptoms from documented carrier reference policies and highlights items you need to confirm directly with your carrier or device settings.
              </p>
              <h2 className="text-base font-bold text-[#141e2e] pt-2">Independent Scope &amp; Placeholders</h2>
              <p>
                This tool is an independent informational assistant and has no carrier partnerships, official certifications, or backend customer support desk.
              </p>
              <div className="p-4 rounded-lg bg-[#f3f2ed] border border-[#e4e2dc] text-xs text-[#475569]">
                <strong className="text-[#141e2e] block mb-1">
                  [Placeholder — Legal &amp; Ownership Details Pending Review]
                </strong>
                Registered entity details, official operator disclosures, and legal jurisdiction information are marked as placeholders until supplied by the site owner.
              </div>
            </section>
          </>
        )}

        {page === 'privacy' && (
          <>
            <header className="border-b border-[#e4e2dc] pb-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-2">
                <ShieldAlert className="w-4 h-4" />
                <span>Data Handling &amp; Browser Controls</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Privacy Policy
              </h1>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                This notice accurately describes what information this application handles in memory, saves locally, or transmits when you explicitly trigger a network tool or share action.
              </p>
            </header>

            <section className="space-y-4 text-sm text-[#475569] leading-relaxed">
              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  1. In-Memory Diagnostics &amp; Plan Comparison
                </h2>
                <p>
                  Answers entered during the eSIM Diagnostic Wizard, Help Centre searches, and Plan Comparison / Suitability inputs are processed strictly in temporary application memory and cleared when you restart, clear, or refresh the page.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  2. Travel Mode Browser Storage (localStorage)
                </h2>
                <p className="mb-2">
                  When you use Travel Mode, your trip details, readiness answers, and checklist progress are saved locally in your browser&apos;s <code className="text-xs bg-[#f3f2ed] px-1.5 py-0.5 rounded">localStorage</code> under these six explicit keys so progress survives page reloads:
                </p>
                <ul className="list-disc pl-5 font-mono text-xs text-[#141e2e] space-y-1 bg-[#faf9f6] border border-[#e4e2dc] rounded-lg p-3">
                  {TRAVEL_MODE_STORAGE_KEYS.map((key) => (
                    <li key={key}>{key}</li>
                  ))}
                </ul>
              </div>

              {/* Interactive Travel Mode Clear-Data Control */}
              <div
                id="privacy-clear-travel-data-box"
                className="p-4 sm:p-5 rounded-xl bg-[#faf9f6] border border-[#e4e2dc] space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#141e2e]">
                      Clear Saved Travel Mode Data
                    </h3>
                    <p className="text-xs text-[#475569] mt-0.5">
                      Removes only the six Travel Mode storage keys above (trip details and checklist progress). Unrelated browser storage and <code className="text-[11px]">sessionStorage</code> remain untouched. Currently stored keys: <strong className="tabular-nums">{savedKeyCount}</strong> of {TRAVEL_MODE_STORAGE_KEYS.length}.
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
                      This will delete only the 6 <code className="font-mono">esim_travel_mode_*</code> keys from localStorage.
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

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  3. Internet Connectivity Test Requests
                </h2>
                <p>
                  When you click Run Test inside the Internet Connectivity Test, your browser sends three HTTPS <code className="text-xs bg-[#f3f2ed] px-1.5 py-0.5 rounded">GET</code> requests to Cloudflare&apos;s connectivity endpoint (<code className="text-xs bg-[#f3f2ed] px-1.5 py-0.5 rounded">one.one.one.one/cdn-cgi/trace</code>). Cloudflare may receive your public IP address and standard HTTP/network request metadata. No diagnostic answers, provider selections, or personal inputs are included in connectivity request bodies.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  4. Local PDF Generation &amp; User-Initiated Sharing
                </h2>
                <p>
                  Diagnostic reports and Help Centre PDF guides are generated locally inside your browser. Report sharing occurs only when you click Share / Email Report: if supported, your browser&apos;s Web Share API opens your device&apos;s operating-system share sheet for the generated PDF; otherwise, the PDF downloads to your device and a <code className="text-xs bg-[#f3f2ed] px-1.5 py-0.5 rounded">mailto:</code> link opens your local email composer. Opening an email composer never sends an email automatically — you choose the recipient and decide whether to send it.
                </p>
              </div>

              <div className="pt-2 border-t border-[#e4e2dc]">
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  5. Operator Identity, Privacy Contact &amp; Hosting-Log Retention
                </h2>
                <p>
                  The application operator&apos;s formal legal identity, dedicated privacy contact information, and applicable web-hosting or server-log retention details are not yet listed and must be formally provided by the operator. No regulatory compliance certification is claimed here.
                </p>
              </div>
            </section>
          </>
        )}

        {page === 'terms' && (
          <>
            <header className="border-b border-[#e4e2dc] pb-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-2">
                <FileText className="w-4 h-4" />
                <span>Informational Service Terms</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Terms of Use
              </h1>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                Please read the scope and limitations of this browser-based troubleshooting tool.
              </p>
            </header>

            <section className="space-y-4 text-sm text-[#475569] leading-relaxed">
              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  1. Informational &amp; Diagnostic Purpose Only
                </h2>
                <p>
                  This tool provides general and device-oriented eSIM troubleshooting guidance based on information you supply. It is not a carrier provisioning tool and has no direct control over mobile networks, eSIM activation servers, or account status.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  2. No Guarantee of Compatibility, Activation, Coverage, or Fix
                </h2>
                <p>
                  We do not guarantee eSIM device compatibility, activation success, mobile coverage, network speeds, or fault resolution. Results reflect rule-based possibilities rather than confirmed network telemetry.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  3. Provider Terms &amp; Profile Safety
                </h2>
                <p>
                  Service eligibility, roaming fees, APN policies, QR re-issuance, and refund/reinstallation rules remain solely under your mobile operator or travel eSIM provider&apos;s terms. Always follow your official provider&apos;s instructions before deleting, transferring, or resetting an installed eSIM profile.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#141e2e] mb-1">
                  4. Independent Status
                </h2>
                <p>
                  References to domestic mobile carriers, travel eSIM providers, and device manufacturers are solely for customer identification and troubleshooting context. No carrier affiliation or endorsement is implied.
                </p>
              </div>

              <div className="p-4 rounded-lg bg-[#f3f2ed] border border-[#e4e2dc] text-xs text-[#475569]">
                <strong className="text-[#141e2e] block mb-1">
                  [Placeholder — Governing Law, Liability Terms &amp; Owner Details Pending Review]
                </strong>
                Legal entity name, governing jurisdiction, and formal warranty/liability wording should be reviewed and supplied by the application owner before commercial release.
              </div>
            </section>
          </>
        )}

        {page === 'contact' && (
          <>
            <header className="border-b border-[#e4e2dc] pb-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-2">
                <Mail className="w-4 h-4" />
                <span>Support &amp; Enquiries</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Contact Information
              </h1>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                For account, billing, SIM provisioning, or QR-reissue issues on your eSIM service, contact your mobile operator or travel eSIM provider directly.
              </p>
            </header>

            <section className="space-y-4 text-sm text-[#475569] leading-relaxed">
              <div
                id="contact-placeholder-notice"
                className="p-4 sm:p-5 rounded-xl bg-amber-50 border border-amber-200 space-y-2"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-amber-900">
                  [Placeholder — Application Owner Contact Details Pending]
                </div>
                <p className="text-xs sm:text-sm text-amber-950">
                  An official operator email address, support inbox, or mailing address for the maintainer of this web tool has not yet been published here. Do not send sensitive account details, eSIM QR codes, or identity documents until verified owner contact channels are configured.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#faf9f6] border border-[#e4e2dc] space-y-2 text-xs sm:text-sm">
                <h2 className="font-bold text-[#141e2e]">
                  Need Carrier Support for an Active eSIM Fault?
                </h2>
                <p>
                  Run a diagnosis and open the <strong>Provider Support Directory</strong> at the bottom of your diagnostic results or report to view verified carrier customer-care numbers and official support links where available.
                </p>
              </div>
            </section>
          </>
        )}
      </article>
    </div>
  );
};
