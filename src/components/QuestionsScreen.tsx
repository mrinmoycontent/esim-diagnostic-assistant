import React from 'react';
import {
  CheckCircle2,
  XCircle,
  HelpCircle as QuestionIcon,
  ChevronLeft,
  ChevronRight,
  Info,
  Smartphone,
  AlertCircle,
  Building2,
  Check,
} from 'lucide-react';
import {
  DiagnosticQuestion,
  DiagnosticSession,
} from '../types';
import { DEVICE_BRANDS } from '../data/deviceData';
import { getProviderById } from '../data/providerData';
import { ESIM_ISSUES } from '../data/issuesData';

interface QuestionsScreenProps {
  session: DiagnosticSession;
  questions: DiagnosticQuestion[];
  currentIndex: number;
  onAnswer: (questionId: string, optionId: string) => void;
  onPrevQuestion: () => void;
  onNextQuestion: () => void;
  onSubmitDiagnosis: () => void;
  validationError?: string | null;
}

export function calculateQuestionnaireProgress(
  currentIndex: number,
  totalQuestions: number,
  hasCurrentAnswer: boolean,
  allAnswered: boolean
): number {
  if (totalQuestions <= 0) return 0;
  if (allAnswered) return 100;
  const clampedIndex = Math.max(0, Math.min(currentIndex, totalQuestions - 1));
  const units = clampedIndex + (hasCurrentAnswer ? 0.5 : 0);
  const percent = Math.round((units / totalQuestions) * 100);
  return Math.max(0, Math.min(99, percent));
}

export const QuestionsScreen: React.FC<QuestionsScreenProps> = ({
  session,
  questions,
  currentIndex,
  onAnswer,
  onPrevQuestion,
  onNextQuestion,
  onSubmitDiagnosis,
  validationError,
}) => {
  const currentQuestion = questions[currentIndex];
  const brand = session.device.brand;
  const brandMeta =
    DEVICE_BRANDS.find((b) => b.id === brand) || DEVICE_BRANDS[0];
  const providerMeta = getProviderById(session.provider.providerId || 'other');
  const providerName =
    session.provider.providerId === 'other' && session.provider.customName
      ? session.provider.customName
      : providerMeta.providerName || providerMeta.name;
  const issueMeta =
    ESIM_ISSUES.find((i) => i.id === session.problem) || ESIM_ISSUES[0];

  if (!currentQuestion) {
    return null;
  }

  const selectedAnswer = session.answers[currentQuestion.id];
  const isLastQuestion = currentIndex === questions.length - 1;
  const brandTip =
    (brand ? currentQuestion.brandTips?.[brand] : null) || currentQuestion.brandTips?.apple;

  const answeredCount = questions.filter(
    (q) => session.answers[q.id] !== undefined
  ).length;
  const hasReliableTotal = questions.length > 0;
  const allAnswered = hasReliableTotal && answeredCount === questions.length;
  const progressPercent = calculateQuestionnaireProgress(
    currentIndex,
    questions.length,
    selectedAnswer !== undefined,
    allAnswered
  );

  const handleOptionSelect = (optionId: string) => {
    onAnswer(currentQuestion.id, optionId);
  };

  const getIndicatorIcon = (
    indicator?: 'positive' | 'negative' | 'neutral'
  ) => {
    switch (indicator) {
      case 'positive':
        return <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />;
      case 'negative':
        return <XCircle className="w-5 h-5 text-rose-700 shrink-0" />;
      default:
        return <QuestionIcon className="w-5 h-5 text-[#788593] shrink-0" />;
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 pt-5 pb-16 sm:py-8 sm:pb-12">
      {/* Session Context & Conditional Progress Header */}
      <div className="bg-white rounded-xl p-4 sm:p-5 border border-[#DFE5E1] mb-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-medium">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#EDF2EF] rounded-md text-[#182635] border border-[#DFE5E1]">
              <Smartphone className="w-3.5 h-3.5 text-[#087E78] shrink-0" />
              <span>{session.device.model || brandMeta.name}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#EDF2EF] rounded-md text-[#182635] border border-[#DFE5E1]">
              <Building2 className="w-3.5 h-3.5 text-[#536273] shrink-0" />
              <span>{providerName}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#E8F2EF] text-[#087E78] rounded-md border border-[#C9DED8] font-semibold">
              <span>{issueMeta.title}</span>
            </span>
          </div>

          <div className="text-[#536273] font-semibold tabular-nums">
            <span>
              {answeredCount} of {questions.length} active answered
            </span>
          </div>
        </div>

        {/* Accessible Conditional Progress Bar */}
        <div className="pt-3 border-t border-[#DFE5E1]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#182635] mb-2">
            <span id="question-progress-label">
              {hasReliableTotal
                ? `Question ${currentIndex + 1} of ${questions.length} in current path`
                : `Question ${currentIndex + 1}`}
            </span>
            <span className="text-[#087E78] font-bold tabular-nums">
              {progressPercent}%
            </span>
          </div>

          <div
            id="question-progress-indicator"
            role="progressbar"
            aria-labelledby="question-progress-label"
            aria-valuenow={currentIndex + 1}
            aria-valuemin={1}
            aria-valuemax={hasReliableTotal ? questions.length : undefined}
            aria-valuetext={
              hasReliableTotal
                ? `Question ${currentIndex + 1} of ${questions.length}, ${progressPercent}% complete`
                : `Question ${currentIndex + 1}`
            }
            className="w-full h-2 bg-[#EDF2EF] rounded-full overflow-hidden border border-[#DFE5E1] pointer-events-none select-none"
          >
            <div
              id="question-progress-fill"
              style={{ width: `${progressPercent}%` }}
              className="h-full bg-[#087E78] rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none pointer-events-none"
            />
          </div>

          {/* Non-interactive per-question step indicator */}
          <div
            aria-hidden="true"
            className="flex items-center gap-1 mt-2 select-none pointer-events-none"
          >
            {questions.map((q, idx) => {
              const isAnswered = session.answers[q.id] !== undefined;
              const isCurrent = idx === currentIndex;
              return (
                <div
                  key={q.id}
                  data-question-step={idx + 1}
                  className={`flex-1 min-w-0 h-1.5 rounded-full transition-colors duration-300 motion-reduce:transition-none ${
                    isCurrent
                      ? 'bg-[#087E78]'
                      : isAnswered
                      ? 'bg-emerald-600'
                      : 'bg-[#DFE5E1]'
                  }`}
                />
              );
            })}
          </div>

          <p className="text-[11px] text-[#788593] mt-2">
            Questions adapt dynamically based on your answers—some steps may be added or skipped as you respond.
          </p>
        </div>
      </div>

      {/* Validation Error Banner (if submitted incomplete) */}
      {validationError && (
        <div
          role="alert"
          className="mb-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-center gap-3"
        >
          <AlertCircle className="w-5 h-5 text-rose-700 shrink-0" />
          <div className="text-sm font-semibold">
            {validationError}
          </div>
        </div>
      )}

      {/* Main Question Card */}
      <div className="bg-white rounded-xl p-5 sm:p-7 border border-[#DFE5E1] mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#788593] mb-3 uppercase tracking-wider">
          <span>
            Required Question {currentIndex + 1}
            {hasReliableTotal ? ` of ${questions.length}` : ''}
          </span>
          {selectedAnswer ? (
            <span className="text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded font-bold inline-flex items-center gap-1 shrink-0">
              <Check className="w-3 h-3" /> Answered
            </span>
          ) : (
            <span className="text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded font-bold shrink-0">
              Required
            </span>
          )}
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold text-[#182635] leading-snug tracking-tight mb-2">
          {currentQuestion.text}
        </h1>

        {currentQuestion.subtitle && (
          <p className="text-sm text-[#536273] mb-6 leading-relaxed">
            {currentQuestion.subtitle}
          </p>
        )}

        {/* Options Selection */}
        <div
          role="radiogroup"
          aria-label={currentQuestion.text}
          className="space-y-3 mb-6"
        >
          {currentQuestion.options.map((opt) => {
            const isSelected = selectedAnswer === opt.id;
            return (
              <button
                key={opt.id}
                id={`q-${currentQuestion.id}-opt-${opt.id}`}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleOptionSelect(opt.id)}
                className={`w-full p-4 rounded-xl border text-left transition-colors duration-150 motion-reduce:transition-none flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087E78] focus-visible:ring-offset-2 ${
                  isSelected
                    ? 'border-[#087E78] bg-[#E8F2EF] ring-1 ring-[#087E78]'
                    : 'bg-[#F5F6F3] border-[#DFE5E1] hover:border-slate-300 hover:bg-[#EDF2EF]'
                }`}
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                      isSelected
                        ? 'bg-white border-[#C9DED8]'
                        : 'bg-white border-[#DFE5E1]'
                    }`}
                  >
                    {getIndicatorIcon(opt.indicator)}
                  </div>
                  <div className="min-w-0">
                    <h2
                      className={`text-sm sm:text-base font-bold leading-snug ${
                        isSelected ? 'text-[#05524C]' : 'text-[#182635]'
                      }`}
                    >
                      {opt.label}
                    </h2>
                    {opt.sublabel && (
                      <p className="text-xs sm:text-[13px] mt-1 leading-relaxed text-[#536273]">
                        {opt.sublabel}
                      </p>
                    )}
                  </div>
                </div>

                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors duration-150 motion-reduce:transition-none ${
                    isSelected
                      ? 'border-[#087E78] bg-[#087E78] text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {isSelected && (
                    <div className="w-2 h-2 rounded-full bg-white" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Device-Specific Settings Path Helper */}
        {brandTip && (
          <div className="bg-[#EDF2EF] border border-[#DFE5E1] rounded-xl p-4 flex items-start gap-3 text-xs text-[#536273]">
            <Info className="w-4 h-4 text-[#087E78] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <strong className="text-[#182635] font-semibold block mb-1">
                Where to check on {brandMeta.name}:
              </strong>
              <p className="text-[#182635] leading-relaxed font-mono text-[11px] sm:text-xs break-words">
                {brandTip}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
        <button
          id="prev-question-btn"
          type="button"
          onClick={onPrevQuestion}
          disabled={currentIndex === 0}
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#182635] bg-white border border-slate-300 hover:bg-[#EDF2EF] disabled:bg-[#EDF2EF] disabled:text-[#788593] disabled:border-[#DFE5E1] disabled:opacity-60 rounded-lg transition-colors duration-150 motion-reduce:transition-none cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087E78] focus-visible:ring-offset-2"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous</span>
        </button>

        {isLastQuestion ? (
          <button
            id="calculate-diagnosis-btn"
            type="button"
            onClick={onSubmitDiagnosis}
            disabled={!allAnswered}
            className={`w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 text-white text-sm font-bold rounded-lg transition-colors duration-150 motion-reduce:transition-none cursor-pointer disabled:bg-slate-200 disabled:text-[#788593] disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087E78] focus-visible:ring-offset-2 ${
              allAnswered
                ? 'bg-[#087E78] hover:bg-[#06665F] active:bg-[#05524C]'
                : 'bg-slate-200'
            }`}
          >
            <span>Analyze Diagnosis</span>
            <CheckCircle2 className="w-4 h-4" />
          </button>
        ) : (
          <button
            id="next-question-btn"
            type="button"
            onClick={onNextQuestion}
            disabled={!selectedAnswer}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-6 py-3 bg-[#087E78] hover:bg-[#06665F] active:bg-[#05524C] disabled:bg-slate-200 disabled:text-[#788593] text-white text-sm font-bold rounded-lg transition-colors duration-150 motion-reduce:transition-none cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087E78] focus-visible:ring-offset-2"
          >
            <span>Next Question</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
