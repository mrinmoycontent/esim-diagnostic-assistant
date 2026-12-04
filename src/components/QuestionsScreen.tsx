import React, { useState } from 'react';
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
  MapPin,
  Check,
} from 'lucide-react';
import {
  DeviceBrand,
  DiagnosticAnswers,
  DiagnosticQuestion,
  DiagnosticSession,
  IssueType,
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
        return <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />;
      case 'negative':
        return <XCircle className="w-5 h-5 text-rose-600 shrink-0" />;
      default:
        return <QuestionIcon className="w-5 h-5 text-slate-400 shrink-0" />;
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 pt-6 pb-20 sm:py-10 sm:pb-14">
      {/* Session Context & Animated Questionnaire Progress */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs mb-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-medium">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 rounded-lg text-slate-800 border border-slate-200/80">
              <Smartphone className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>{session.device.model || brandMeta.name}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 rounded-lg text-slate-800 border border-slate-200/80">
              <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>{providerName}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-800 rounded-lg border border-blue-200/70 font-semibold">
              <span>{issueMeta.title}</span>
            </span>
          </div>

          <div className="text-slate-500 font-semibold tabular-nums">
            <span>
              {answeredCount} of {questions.length} answered
            </span>
          </div>
        </div>

        {/* Accessible Animated Progress Bar */}
        <div className="pt-1 border-t border-slate-100">
          <div className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-700 mb-2">
            <span id="question-progress-label">
              {hasReliableTotal
                ? `Question ${currentIndex + 1} of ${questions.length}`
                : `Question ${currentIndex + 1}`}
            </span>
            <span className="text-blue-700 font-bold tabular-nums">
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
            className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70 pointer-events-none select-none"
          >
            <div
              id="question-progress-fill"
              style={{ width: `${progressPercent}%` }}
              className="h-full bg-blue-600 rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none pointer-events-none"
            />
          </div>

          {/* Non-interactive per-question step summary bar (fluid, no horizontal scroll on mobile) */}
          <div
            aria-hidden="true"
            className="flex items-center gap-1 mt-2.5 select-none pointer-events-none"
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
                      ? 'bg-blue-600'
                      : isAnswered
                      ? 'bg-emerald-500'
                      : 'bg-slate-200'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Validation Error Banner (if submitted incomplete) */}
      {validationError && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-3"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <div className="text-sm font-semibold">
            {validationError}
          </div>
        </div>
      )}

      {/* Main Question Card */}
      <div className="bg-white rounded-3xl p-5 sm:p-8 border border-slate-200/90 shadow-sm mb-6">
        <div className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-500 mb-4 uppercase tracking-wider">
          <span>
            Diagnostic Question {currentIndex + 1}
            {hasReliableTotal ? ` of ${questions.length}` : ''}
          </span>
          {selectedAnswer ? (
            <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1 shrink-0">
              <Check className="w-3 h-3" /> Answered
            </span>
          ) : (
            <span className="text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full font-bold shrink-0">
              Unanswered
            </span>
          )}
        </div>

        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug tracking-tight mb-2.5">
          {currentQuestion.text}
        </h2>

        {currentQuestion.subtitle && (
          <p className="text-sm sm:text-[15px] text-slate-600 mb-6 sm:mb-7 leading-relaxed">
            {currentQuestion.subtitle}
          </p>
        )}

        {/* Options Selection */}
        <div
          role="radiogroup"
          aria-label={currentQuestion.text}
          className="space-y-3.5 mb-7"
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
                className={`w-full p-4 sm:p-4.5 rounded-2xl border text-left transition-all duration-150 motion-reduce:transition-none flex items-center justify-between gap-3 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/85 ring-2 ring-blue-600/25 shadow-xs'
                    : 'bg-slate-50/70 border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 active:bg-slate-100'
                }`}
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-150 motion-reduce:transition-none ${
                      isSelected
                        ? 'bg-white shadow-xs border border-blue-200'
                        : 'bg-white border border-slate-200 group-hover:border-blue-200'
                    }`}
                  >
                    {getIndicatorIcon(opt.indicator)}
                  </div>
                  <div className="min-w-0">
                    <h3
                      className={`text-sm sm:text-base font-bold leading-snug ${
                        isSelected ? 'text-blue-950' : 'text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </h3>
                    {opt.sublabel && (
                      <p
                        className={`text-xs sm:text-[13px] mt-1 leading-relaxed ${
                          isSelected ? 'text-blue-800/80' : 'text-slate-500'
                        }`}
                      >
                        {opt.sublabel}
                      </p>
                    )}
                  </div>
                </div>

                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors duration-150 motion-reduce:transition-none ${
                    isSelected
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-300 bg-white group-hover:border-blue-400'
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
          <div className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-4 flex items-start gap-3 text-xs text-slate-700">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <strong className="text-blue-900 font-semibold block mb-1">
                How to check on {brandMeta.name}:
              </strong>
              <p className="text-slate-600 leading-relaxed font-mono text-[11px] sm:text-xs break-words">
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
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:text-slate-900 hover:bg-slate-100 hover:border-slate-300 disabled:bg-slate-100/70 disabled:text-slate-400 disabled:border-slate-200/70 disabled:opacity-60 rounded-xl transition-colors duration-150 motion-reduce:transition-none cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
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
            className={`w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 text-white text-sm font-bold rounded-xl shadow-md transition-all duration-150 motion-reduce:transition-none cursor-pointer disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
              allAnswered
                ? 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-blue-600/20'
                : 'bg-slate-300'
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
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-6 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none text-white text-sm font-bold rounded-xl shadow-md shadow-blue-600/20 transition-all duration-150 motion-reduce:transition-none cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <span>Next Question</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
