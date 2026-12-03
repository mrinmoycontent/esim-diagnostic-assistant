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
  const allAnswered = answeredCount === questions.length;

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
    <div className="w-full max-w-3xl mx-auto px-4 py-6 sm:py-10">
      {/* Session Context Banner */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs mb-6 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 font-medium">
          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 rounded-lg text-slate-800 border border-slate-200">
            <Smartphone className="w-3.5 h-3.5 text-blue-600" />
            <span>{session.device.model || brandMeta.name}</span>
          </span>
          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 rounded-lg text-slate-800 border border-slate-200">
            <Building2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>{providerName}</span>
          </span>
          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-800 rounded-lg border border-blue-200/60 font-semibold">
            <span>{issueMeta.title}</span>
          </span>
        </div>

        <div className="flex items-center gap-2 text-slate-500 font-semibold">
          <span>
            {answeredCount} of {questions.length} answered
          </span>
        </div>
      </div>

      {/* Non-interactive Visual Question Progress Indicator */}
      <div
        id="question-progress-indicator"
        role="progressbar"
        aria-label="Diagnostic question progress"
        aria-valuenow={currentIndex + 1}
        aria-valuemin={1}
        aria-valuemax={questions.length}
        className="flex items-center gap-1.5 mb-6 overflow-x-auto pb-1 select-none"
      >
        {questions.map((q, idx) => {
          const isAnswered = session.answers[q.id] !== undefined;
          const isCurrent = idx === currentIndex;
          return (
            <div
              key={q.id}
              data-question-step={idx + 1}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex-1 min-w-[32px] h-2.5 rounded-full transition-all duration-200 pointer-events-none ${
                isCurrent
                  ? 'bg-blue-600 ring-2 ring-blue-600/30'
                  : isAnswered
                  ? 'bg-emerald-500'
                  : 'bg-slate-200'
              }`}
            />
          );
        })}
      </div>

      {/* Validation Error Banner (if submitted incomplete) */}
      {validationError && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-3 animate-shake">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <div className="text-sm font-semibold">
            {validationError}
          </div>
        </div>
      )}

      {/* Main Question Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm mb-6">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wider">
          <span>Diagnostic Question {currentIndex + 1} of {questions.length}</span>
          {selectedAnswer ? (
            <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1">
              <Check className="w-3 h-3" /> Answered
            </span>
          ) : (
            <span className="text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-bold">
              Unanswered
            </span>
          )}
        </div>

        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug mb-2">
          {currentQuestion.text}
        </h2>

        {currentQuestion.subtitle && (
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            {currentQuestion.subtitle}
          </p>
        )}

        {/* Options Selection */}
        <div className="space-y-3 mb-6">
          {currentQuestion.options.map((opt) => {
            const isSelected = selectedAnswer === opt.id;
            return (
              <button
                key={opt.id}
                id={`q-${currentQuestion.id}-opt-${opt.id}`}
                onClick={() => handleOptionSelect(opt.id)}
                className={`w-full p-4 rounded-2xl border text-left transition-all duration-150 flex items-center justify-between group cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-600/30'
                    : 'bg-slate-50/50 border-slate-200 hover:border-slate-300 hover:bg-slate-100/60'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      isSelected
                        ? 'bg-white shadow-xs'
                        : 'bg-white/80 border border-slate-200'
                    }`}
                  >
                    {getIndicatorIcon(opt.indicator)}
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      {opt.label}
                    </h3>
                    {opt.sublabel && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        {opt.sublabel}
                      </p>
                    )}
                  </div>
                </div>

                <div
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ml-2 ${
                    isSelected
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-300 bg-white group-hover:border-slate-400'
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
          <div className="bg-blue-50/70 border border-blue-200/70 rounded-2xl p-4 flex items-start gap-3 text-xs text-slate-700">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <strong className="text-blue-900 font-semibold block mb-0.5">
                How to check on {brandMeta.name}:
              </strong>
              <p className="text-slate-600 leading-relaxed font-mono text-[11px] sm:text-xs">
                {brandTip}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between gap-4">
        <button
          id="prev-question-btn"
          type="button"
          onClick={onPrevQuestion}
          disabled={currentIndex === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-200/60 disabled:opacity-40 disabled:hover:bg-transparent rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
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
            className={`inline-flex items-center gap-2 px-6 py-3 text-white text-sm font-bold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none ${
              allAnswered
                ? 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-blue-600/20'
                : 'bg-slate-500'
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
            className="inline-flex items-center gap-1.5 px-6 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-slate-400 disabled:opacity-50 disabled:shadow-none text-white text-sm font-bold rounded-xl shadow-md shadow-blue-600/20 transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            <span>Next Question</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
