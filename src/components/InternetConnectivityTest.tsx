import React, { useState, useEffect, useRef } from 'react';
import {
  Activity,
  Wifi,
  Smartphone,
  Play,
  RotateCcw,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Info,
  ShieldCheck,
  Loader2,
  ServerCrash,
} from 'lucide-react';
import {
  ConnectivityMode,
  ConnectivityProbeResult,
  ConnectivityTestSummary,
} from '../types';
import {
  CONNECTIVITY_ENDPOINT_LABEL,
  CONNECTIVITY_REQUEST_COUNT,
  DEFAULT_CONNECTIVITY_TIMEOUT_MS,
  runConnectivityTest,
} from '../utils/connectivityTest';

interface InternetConnectivityTestProps {
  hasActiveDiagnosis: boolean;
  onReturnToDiagnosis: () => void;
  onBackToHome: () => void;
}

export const InternetConnectivityTest: React.FC<InternetConnectivityTestProps> = ({
  hasActiveDiagnosis,
  onReturnToDiagnosis,
  onBackToHome,
}) => {
  const [selectedMode, setSelectedMode] = useState<ConnectivityMode>('mobile_data');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [liveProbes, setLiveProbes] = useState<ConnectivityProbeResult[]>([]);
  const [summary, setSummary] = useState<ConnectivityTestSummary | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Abort any running test and clear transient results on unmount or page leave/refresh
  useEffect(() => {
    const cancelActiveTest = () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setIsRunning(false);
    };

    const handleVisibilityOrLeave = () => {
      cancelActiveTest();
      setLiveProbes([]);
      setSummary(null);
    };

    window.addEventListener('beforeunload', handleVisibilityOrLeave);
    window.addEventListener('pagehide', handleVisibilityOrLeave);

    return () => {
      cancelActiveTest();
      window.removeEventListener('beforeunload', handleVisibilityOrLeave);
      window.removeEventListener('pagehide', handleVisibilityOrLeave);
    };
  }, []);

  const handleModeChange = (mode: ConnectivityMode) => {
    if (isRunning) return;
    setSelectedMode(mode);
    setLiveProbes([]);
    setSummary(null);
  };

  const handleRunTest = async () => {
    if (isRunning) return;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsRunning(true);
    setLiveProbes([]);
    setSummary(null);

    try {
      const result = await runConnectivityTest({
        mode: selectedMode,
        requestCount: CONNECTIVITY_REQUEST_COUNT,
        timeoutMs: DEFAULT_CONNECTIVITY_TIMEOUT_MS,
        signal: controller.signal,
        onProgress: (probes) => {
          setLiveProbes(probes);
        },
      });
      setSummary(result);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsRunning(false);
    }
  };

  const handleCancelTest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const getOutcomeBannerStyle = (outcome: ConnectivityTestSummary['outcome']) => {
    switch (outcome) {
      case 'Internet reachable':
        return {
          container: 'bg-emerald-50 border-emerald-200 text-emerald-950',
          badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          Icon: CheckCircle2,
          iconColor: 'text-emerald-600',
        };
      case 'Connection unstable':
        return {
          container: 'bg-amber-50 border-amber-200 text-amber-950',
          badge: 'bg-amber-100 text-amber-800 border-amber-300',
          Icon: AlertTriangle,
          iconColor: 'text-amber-600',
        };
      case 'No response':
        return {
          container: 'bg-rose-50 border-rose-200 text-rose-950',
          badge: 'bg-rose-100 text-rose-800 border-rose-300',
          Icon: XCircle,
          iconColor: 'text-rose-600',
        };
      case 'Test incomplete':
      default:
        return {
          container: 'bg-[#EDF2EF] border-slate-300 text-[#182635]',
          badge: 'bg-white text-[#536273] border-slate-300',
          Icon: AlertTriangle,
          iconColor: 'text-[#536273]',
        };
    }
  };

  const renderProbeStatus = (probe: ConnectivityProbeResult) => {
    switch (probe.status) {
      case 'success':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Success ({probe.latencyMs} ms)</span>
          </span>
        );
      case 'timeout':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
            <Clock className="w-3.5 h-3.5" />
            <span>Timed out</span>
          </span>
        );
      case 'server_error':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
            <ServerCrash className="w-3.5 h-3.5" />
            <span>Server HTTP {probe.httpStatus || 'Error'}</span>
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#536273] bg-[#EDF2EF] border border-[#DFE5E1] px-2.5 py-1 rounded-full">
            <span>Cancelled</span>
          </span>
        );
      case 'network_error':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-full">
            <XCircle className="w-3.5 h-3.5" />
            <span>No network reply</span>
          </span>
        );
    }
  };

  const probesToDisplay = summary ? summary.probes : liveProbes;

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-6 sm:py-8">
      {/* Main Utility Panel */}
      <div className="bg-white rounded-xl border border-[#DFE5E1] p-5 sm:p-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-6 border-b border-[#DFE5E1]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#E8F2EF] text-[#087E78] border border-[#C9DED8] flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#087E78] block mb-0.5">
                Browser Reachability Utility
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#182635] tracking-tight">
                Internet Connectivity Test
              </h1>
              <p className="text-xs sm:text-sm text-[#536273] mt-1">
                Sends 3 HTTPS GET requests to the configured Cloudflare endpoint to measure whether your active browser connection is reachable and response latency in milliseconds.
              </p>
            </div>
          </div>
        </div>

        {/* Step 1: Select Connection Type */}
        <div className="mb-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#788593] mb-3">
            1. Choose which connection you are testing
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              id="mode-mobile-data-btn"
              type="button"
              disabled={isRunning}
              onClick={() => handleModeChange('mobile_data')}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer disabled:opacity-60 ${
                selectedMode === 'mobile_data'
                  ? 'border-[#087E78] bg-[#E8F2EF] ring-1 ring-[#087E78]'
                  : 'border-[#DFE5E1] bg-[#F5F6F3] hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <Smartphone
                    className={`w-5 h-5 ${
                      selectedMode === 'mobile_data' ? 'text-[#087E78]' : 'text-[#788593]'
                    }`}
                  />
                  <span className="font-bold text-[#182635] text-sm sm:text-base">
                    Mobile Data
                  </span>
                </div>
                {selectedMode === 'mobile_data' && (
                  <CheckCircle2 className="w-4 h-4 text-[#087E78] shrink-0" />
                )}
              </div>
              <p className="text-xs text-[#536273]">
                Test whether your cellular eSIM / SIM data connection reaches external servers.
              </p>
            </button>

            <button
              id="mode-wifi-btn"
              type="button"
              disabled={isRunning}
              onClick={() => handleModeChange('wifi')}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer disabled:opacity-60 ${
                selectedMode === 'wifi'
                  ? 'border-[#087E78] bg-[#E8F2EF] ring-1 ring-[#087E78]'
                  : 'border-[#DFE5E1] bg-[#F5F6F3] hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <Wifi
                    className={`w-5 h-5 ${
                      selectedMode === 'wifi' ? 'text-[#087E78]' : 'text-[#788593]'
                    }`}
                  />
                  <span className="font-bold text-[#182635] text-sm sm:text-base">
                    Wi-Fi
                  </span>
                </div>
                {selectedMode === 'wifi' && (
                  <CheckCircle2 className="w-4 h-4 text-[#087E78] shrink-0" />
                )}
              </div>
              <p className="text-xs text-[#536273]">
                Verify your Wi-Fi connection before installing an eSIM or comparing with mobile data.
              </p>
            </button>
          </div>
        </div>

        {/* Step 2: Pre-Test Instructions */}
        <div
          id="connectivity-instructions-box"
          className="mb-6 p-4 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]"
        >
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#087E78] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-[#536273] space-y-1.5">
              <strong className="text-[#182635] font-bold block">
                Before You Test ({selectedMode === 'mobile_data' ? 'Mobile Data' : 'Wi-Fi'}):
              </strong>
              {selectedMode === 'mobile_data' ? (
                <ul className="list-disc pl-4 space-y-1 text-[#536273]">
                  <li>
                    <strong>Turn Wi-Fi OFF</strong> on your phone so traffic does not route over Wi-Fi.
                  </li>
                  <li>
                    Verify your intended <strong>eSIM is selected as the active Mobile Data line</strong> and Cellular Data is ON.
                  </li>
                </ul>
              ) : (
                <ul className="list-disc pl-4 space-y-1 text-[#536273]">
                  <li>
                    <strong>Connect to the Wi-Fi network</strong> you want to verify.
                  </li>
                  <li>
                    If testing public/hotel Wi-Fi, complete any browser sign-in / captive portal screen first.
                  </li>
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Run / Re-run Action Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
          <button
            id="run-connectivity-test-btn"
            type="button"
            onClick={handleRunTest}
            disabled={isRunning}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] bg-[#087E78] hover:bg-[#06665F] active:bg-[#05524C] disabled:bg-teal-800/60 text-white font-bold text-sm rounded-lg transition-colors cursor-pointer disabled:cursor-wait"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  Running Check ({liveProbes.length} / {CONNECTIVITY_REQUEST_COUNT})...
                </span>
              </>
            ) : (
              <>
                {summary ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{summary ? 'Run Test Again' : 'Run Connectivity Test'}</span>
              </>
            )}
          </button>

          {isRunning && (
            <button
              id="cancel-connectivity-test-btn"
              type="button"
              onClick={handleCancelTest}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3.5 bg-white hover:bg-[#F5F6F3] border border-slate-300 text-[#536273] text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer"
            >
              <span>Stop Test</span>
            </button>
          )}

          <span className="text-[11px] text-[#788593] sm:ml-auto">
            Endpoint: {CONNECTIVITY_ENDPOINT_LABEL}
          </span>
        </div>

        {/* Live Progress / Results */}
        {summary && (
          <div id="connectivity-summary-section" className="space-y-5 mb-6">
            {(() => {
              const style = getOutcomeBannerStyle(summary.outcome);
              const OutcomeIcon = style.Icon;
              return (
                <div className={`p-5 rounded-2xl border ${style.container}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <OutcomeIcon className={`w-5 h-5 ${style.iconColor} shrink-0`} />
                      <h2
                        id="connectivity-outcome-heading"
                        className="text-lg font-extrabold tracking-tight"
                      >
                        {summary.outcome}
                      </h2>
                    </div>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${style.badge}`}
                    >
                      {summary.reachabilityLabel}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed opacity-95">
                    {summary.explanation}
                  </p>
                </div>
              );
            })()}

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 bg-[#F5F6F3] rounded-xl border border-[#DFE5E1]/80">
                <span className="text-[#788593] font-bold uppercase tracking-wider block mb-1">
                  Reachability
                </span>
                <strong className="text-[#182635] font-bold block">
                  {summary.reachabilityLabel}
                </strong>
              </div>

              <div className="p-3.5 bg-[#F5F6F3] rounded-xl border border-[#DFE5E1]/80">
                <span className="text-[#788593] font-bold uppercase tracking-wider block mb-1">
                  Avg Response Time
                </span>
                <strong className="text-[#182635] font-bold font-mono block">
                  {summary.averageLatencyMs !== null ? `${summary.averageLatencyMs} ms` : '—'}
                </strong>
              </div>

              <div className="p-3.5 bg-[#F5F6F3] rounded-xl border border-[#DFE5E1]/80">
                <span className="text-[#788593] font-bold uppercase tracking-wider block mb-1">
                  Successful
                </span>
                <strong className="text-emerald-700 font-bold block">
                  {summary.successCount} / {summary.totalPlanned}
                </strong>
              </div>

              <div className="p-3.5 bg-[#F5F6F3] rounded-xl border border-[#DFE5E1]/80">
                <span className="text-[#788593] font-bold uppercase tracking-wider block mb-1">
                  Failed
                </span>
                <strong className="text-rose-700 font-bold block">
                  {summary.failedCount} / {summary.totalPlanned}
                </strong>
              </div>
            </div>
          </div>
        )}

        {/* Per-Request Breakdown (shown during & after run) */}
        {probesToDisplay.length > 0 && (
          <div className="mb-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#788593] mb-2.5">
              Individual Test Requests ({probesToDisplay.length} of {CONNECTIVITY_REQUEST_COUNT})
            </h3>
            <div className="space-y-2">
              {probesToDisplay.map((probe) => (
                <div
                  key={probe.attempt}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/70 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#182635]">
                      Request #{probe.attempt}
                    </span>
                    {probe.errorDetail && probe.status !== 'success' && (
                      <span className="text-[#788593] ml-2">({probe.errorDetail})</span>
                    )}
                  </div>
                  {renderProbeStatus(probe)}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Honest Technical Limitations & Privacy Notice */}
        <div className="p-4 rounded-xl bg-[#EDF2EF] border border-[#DFE5E1] mb-6 text-xs text-[#536273] space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-[#182635]">
            <ShieldCheck className="w-4 h-4 text-[#087E78] shrink-0" />
            <span>What This Browser Test Measures &amp; Cannot Verify</span>
          </div>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Measures browser reachability only to its configured external endpoint (<code className="font-mono text-[11px]">one.one.one.one/cdn-cgi/trace</code>). No diagnostic answers are sent in the request body.
            </li>
            <li>
              Does <strong>not</strong> confirm which SIM or eSIM carried the traffic, verify a carrier outage, measure full download/upload internet speed, or read your mobile data balance.
            </li>
            <li>
              Results stay temporarily in memory only and clear automatically on refresh or navigation.
            </li>
          </ul>
        </div>

        {/* Footer Return Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-[#DFE5E1]">
          <button
            id="return-to-diagnosis-btn"
            type="button"
            onClick={onReturnToDiagnosis}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] bg-[#182635] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              {hasActiveDiagnosis ? 'Return to eSIM Diagnosis Results' : 'Return to eSIM Diagnosis'}
            </span>
          </button>

          <button
            id="connectivity-back-home-btn"
            type="button"
            onClick={onBackToHome}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-3 min-h-[44px] bg-white hover:bg-[#EDF2EF] border border-slate-300 text-[#182635] text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
};
