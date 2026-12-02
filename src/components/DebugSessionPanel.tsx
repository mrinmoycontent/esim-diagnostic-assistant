import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Terminal,
  Play,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Radio,
  MapPin,
  HelpCircle,
  Cpu,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import {
  DiagnosticEvaluation,
  DiagnosticSession,
  DiagnosticQuestion,
} from '../types';

interface DebugSessionPanelProps {
  session: DiagnosticSession;
  activeQuestions: DiagnosticQuestion[];
  evaluation: DiagnosticEvaluation | null;
  isValid: boolean;
  missingQuestions: string[];
  onLoadScenario1: () => void;
  onLoadScenario2: () => void;
  onLoadScenario3: () => void;
  onResetSession: () => void;
}

export const DebugSessionPanel: React.FC<DebugSessionPanelProps> = ({
  session,
  activeQuestions,
  evaluation,
  isValid,
  missingQuestions,
  onLoadScenario1,
  onLoadScenario2,
  onLoadScenario3,
  onResetSession,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'session' | 'answers' | 'tests'>('session');

  const answeredCount = activeQuestions.filter((q) => session.answers[q.id] !== undefined).length;

  return (
    <aside aria-label="Diagnostic Engine Debug Panel" className="fixed bottom-3 right-3 z-50 max-w-lg w-[calc(100vw-24px)] font-mono text-xs no-print">
      {/* Floating Toggle Pill */}
      <div className="flex items-center justify-end">
        <button
          id="debug-panel-toggle-btn"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl font-bold shadow-lg transition-all duration-150 border cursor-pointer ${
            isOpen
              ? 'bg-slate-900 text-white border-slate-700 ring-2 ring-blue-500/50'
              : 'bg-slate-900/90 hover:bg-slate-900 text-slate-200 border-slate-700/80 backdrop-blur-md'
          }`}
        >
          <Terminal className="w-3.5 h-3.5 text-emerald-400" />
          <span>Engine Debug</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
              isValid
                ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                : 'bg-amber-950 text-amber-300 border border-amber-700'
            }`}
          >
            {answeredCount}/{activeQuestions.length}
          </span>
          {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Expanded Modal/Card */}
      {isOpen && (
        <div className="mt-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-2xl shadow-2xl p-4 overflow-hidden max-h-[80vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
            <div className="flex items-center gap-2 text-slate-100 font-bold">
              <Cpu className="w-4 h-4 text-blue-400" />
              <span>Diagnostic Engine State (Local Rule Inspector)</span>
            </div>
            <button
              id="debug-reset-btn"
              onClick={onResetSession}
              title="Reset Engine State"
              className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-400 px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          {/* Sub-navigation tabs */}
          <div className="flex gap-1.5 mb-3 bg-slate-900 p-1 rounded-xl">
            <button
              id="debug-tab-session"
              onClick={() => setActiveTab('session')}
              className={`flex-1 py-1.5 px-2 rounded-lg font-semibold text-center transition-colors cursor-pointer ${
                activeTab === 'session'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Session State
            </button>
            <button
              id="debug-tab-answers"
              onClick={() => setActiveTab('answers')}
              className={`flex-1 py-1.5 px-2 rounded-lg font-semibold text-center transition-colors cursor-pointer ${
                activeTab === 'answers'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Answers ({answeredCount})
            </button>
            <button
              id="debug-tab-tests"
              onClick={() => setActiveTab('tests')}
              className={`flex-1 py-1.5 px-2 rounded-lg font-semibold text-center transition-colors cursor-pointer ${
                activeTab === 'tests'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Dev Scenarios
            </button>
          </div>

          {/* Content Body */}
          <div className="overflow-y-auto pr-1 space-y-3 flex-1 text-[11px] max-h-[380px]">
            {activeTab === 'session' && (
              <div className="space-y-2.5">
                {/* Authoritative State Grid */}
                <div className="space-y-2 bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">DEVICE</span>
                      <span className="text-emerald-400 font-semibold truncate block">
                        {session.device.brand ? `${session.device.brand} : ${session.device.model || 'No model'}` : 'No selection'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">PROVIDER</span>
                      <span className="text-blue-400 font-semibold truncate block">
                        {session.provider.providerId || 'No selection'}
                        {session.provider.customName ? ` (${session.provider.customName})` : ''}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">PROBLEM</span>
                      <span className="text-amber-400 font-semibold truncate block">
                        {session.problem || 'No selection'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">LOCATION</span>
                      <span className="text-purple-400 font-semibold truncate block">
                        {session.location}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Validation Banner */}
                <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                  isValid
                    ? 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300'
                    : 'bg-amber-950/60 border-amber-800/80 text-amber-300'
                }`}>
                  <div className="flex items-center gap-2">
                    {isValid ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-amber-400" />}
                    <span>{isValid ? 'All Questions Answered' : `${missingQuestions.length} Missing Answers`}</span>
                  </div>
                </div>

                {/* Active Evaluation Output */}
                {evaluation && (
                  <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 space-y-1.5">
                    <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">CURRENT DIAGNOSIS</span>
                    <p className="text-white font-bold">{evaluation.title}</p>
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="px-1.5 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">{evaluation.category}</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">{evaluation.confidence || evaluation.evidenceStrength} Confidence</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'answers' && (
              <div className="space-y-1.5">
                {activeQuestions.map((q, idx) => {
                  const val = session.answers[q.id];
                  const opt = q.options.find((o) => o.id === val);
                  return (
                    <div
                      key={q.id}
                      className={`p-2 rounded-lg border flex items-start justify-between gap-2 ${
                        val !== undefined
                          ? 'bg-slate-900 border-slate-800 text-slate-200'
                          : 'bg-slate-950 border-amber-900/40 text-amber-400/80'
                      }`}
                    >
                      <div className="flex-1">
                        <span className="text-slate-500 text-[10px] block">
                          Q{idx + 1}: {q.id}
                        </span>
                        <span className="font-medium text-slate-300 truncate block">
                          {q.text}
                        </span>
                      </div>
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono text-[10px] shrink-0 ${
                          val !== undefined
                            ? 'bg-blue-950 text-blue-300 border border-blue-800'
                            : 'bg-rose-950 text-rose-300 border border-rose-800'
                        }`}
                      >
                        {val ? `${val} (${opt?.label || val})` : 'unanswered'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'tests' && (
              <div className="space-y-3">
                <p className="text-slate-400 text-[11px]">
                  Inject official test scenarios directly into the authoritative session to verify deterministic rules:
                </p>

                {/* Scenario 3 Button (Contradiction Test) */}
                <button
                  id="load-scenario-3-btn"
                  onClick={onLoadScenario3}
                  className="w-full text-left p-3 rounded-xl bg-amber-950/40 hover:bg-amber-900/40 border border-amber-700/60 hover:border-amber-500 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-amber-200 group-hover:text-amber-100 flex items-center gap-1.5">
                      <AlertTriangle className="w-3 h-3 text-amber-400" />
                      Test 3: Contradiction Check (Signal Available vs No Service / APN Not Sure / Basement)
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 text-[9px] border border-amber-800">
                      Optus / iPhone 15 Pro
                    </span>
                  </div>
                  <p className="text-slate-400 text-[10px]">
                    Symptom = Signal available but no internet + Signal = No Service/SOS + APN = Not Sure + Location = Basement.
                    Expected: Detect contradiction, ask ONE clarification question.
                  </p>
                </button>

                {/* Scenario 1 Button */}
                <button
                  id="load-scenario-1-btn"
                  onClick={onLoadScenario1}
                  className="w-full text-left p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-blue-600/50 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-white group-hover:text-blue-400 flex items-center gap-1.5">
                      <Play className="w-3 h-3 text-blue-400" />
                      Test 1: Samsung S23 Ultra / Boost / No Signal
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[9px] border border-emerald-800">
                      home_country
                    </span>
                  </div>
                  <p className="text-slate-400 text-[10px]">
                    Samsung Galaxy S23 Ultra + Boost Mobile + Home country + Signal: No.
                    Expected: Cellular Network Registration / Network Availability Issue.
                  </p>
                </button>

                {/* Scenario 2 Button */}
                <button
                  id="load-scenario-2-btn"
                  onClick={onLoadScenario2}
                  className="w-full text-left p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-purple-600/50 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-white group-hover:text-purple-400 flex items-center gap-1.5">
                      <Play className="w-3 h-3 text-purple-400" />
                      Test 2: iPhone 15 / Airalo / No Internet
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 text-[9px] border border-purple-800">
                      international
                    </span>
                  </div>
                  <p className="text-slate-400 text-[10px]">
                    iPhone 15 + Airalo + International + Signal: Yes + Roaming: No.
                    Expected: Data roaming / mobile data configuration issue.
                  </p>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
