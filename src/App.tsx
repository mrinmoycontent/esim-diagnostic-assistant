import React, { useState, useMemo } from 'react';
import { Navbar } from './components/Navbar';
import { ProgressBar } from './components/ProgressBar';
import { HomeScreen } from './components/HomeScreen';
import { BrandScreen } from './components/BrandScreen';
import { ModelScreen } from './components/ModelScreen';
import { ProviderScreen } from './components/ProviderScreen';
import { IssueScreen } from './components/IssueScreen';
import { QuestionsScreen } from './components/QuestionsScreen';
import { ResultScreen } from './components/ResultScreen';
import { ReportView } from './components/ReportView';
import { DebugSessionPanel } from './components/DebugSessionPanel';
import { ClarificationDialog } from './components/ClarificationDialog';
import { TravelModeDashboard } from './components/travel/TravelModeDashboard';

import {
  AppStep,
  DeviceBrand,
  DiagnosticAnswers,
  DiagnosticEvaluation,
  DiagnosticSession,
  EsimProviderId,
  IssueType,
  LocationStatus,
} from './types';
import { DIAGNOSTIC_QUESTIONS } from './data/questionsData';
import { evaluateDiagnosis } from './data/diagnosticRules';

const INITIAL_EMPTY_SESSION: DiagnosticSession = {
  device: {
    brand: null,
    model: null,
  },
  provider: {
    providerId: null,
    customName: '',
  },
  problem: null,
  location: 'unknown',
  answers: {},
};

export default function App() {
  const [currentStep, setCurrentStep] = useState<AppStep>('home');
  const [session, setSession] = useState<DiagnosticSession>(INITIAL_EMPTY_SESSION);
  const [evaluatedSnapshot, setEvaluatedSnapshot] = useState<DiagnosticSession | null>(null);
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [evaluation, setEvaluation] = useState<DiagnosticEvaluation | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isClarificationOpen, setIsClarificationOpen] = useState<boolean>(false);

  const [reportRefId, setReportRefId] = useState<string>('ESIM-1001');
  const [reportTimestamp, setReportTimestamp] = useState<string>('');

  // Dynamically determine questions applicable to chosen problem/issue
  const activeQuestions = useMemo(() => {
    if (!session.problem) return DIAGNOSTIC_QUESTIONS;
    const filtered = DIAGNOSTIC_QUESTIONS.filter(
      (q) => !q.applicableIssues || q.applicableIssues.includes(session.problem as IssueType)
    );
    return filtered.length > 0 ? filtered : DIAGNOSTIC_QUESTIONS;
  }, [session.problem]);

  // Check which questions are unanswered
  const missingQuestions = useMemo(() => {
    return activeQuestions
      .filter((q) => session.answers[q.id] === undefined)
      .map((q) => q.id);
  }, [activeQuestions, session.answers]);

  const isSessionValid = missingQuestions.length === 0 && Boolean(session.problem);

  // Handle start from home - always start with a clean session
  const handleStart = () => {
    setSession({
      device: { brand: null, model: null },
      provider: { providerId: null, customName: '' },
      problem: null,
      location: 'unknown',
      answers: {},
    });
    setEvaluatedSnapshot(null);
    setEvaluation(null);
    setQuestionIndex(0);
    setValidationError(null);
    setIsClarificationOpen(false);
    setCurrentStep('brand');
  };

  // Open Travel eSIM Mode dashboard
  const handleOpenTravelMode = () => {
    setValidationError(null);
    setIsClarificationOpen(false);
    setCurrentStep('travel');
  };

  // Handle brand selection
  const handleSelectBrand = (selectedBrand: DeviceBrand) => {
    setSession({
      device: {
        brand: selectedBrand,
        model: null,
      },
      provider: {
        providerId: null,
        customName: '',
      },
      problem: null,
      location: 'unknown',
      answers: {},
    });
    setEvaluatedSnapshot(null);
    setEvaluation(null);
    setQuestionIndex(0);
    setValidationError(null);
    setIsClarificationOpen(false);
    setCurrentStep('model');
  };

  // Handle model selection
  const handleSelectModel = (selectedModel: string) => {
    setSession((prev) => ({
      ...prev,
      device: {
        ...prev.device,
        model: selectedModel,
      },
      answers: {},
      location: 'unknown',
    }));
    setEvaluatedSnapshot(null);
    setEvaluation(null);
    setIsClarificationOpen(false);
    setCurrentStep('provider');
  };

  // Handle provider selection
  const handleSelectProvider = (
    selectedProvider: EsimProviderId,
    customName?: string
  ) => {
    setSession((prev) => ({
      ...prev,
      provider: {
        providerId: selectedProvider,
        customName: customName || '',
      },
      problem: null,
      location: 'unknown',
      answers: {},
    }));
    setEvaluatedSnapshot(null);
    setEvaluation(null);
    setIsClarificationOpen(false);
    setCurrentStep('issue');
  };

  // Handle issue selection - resets answers to clean slate
  const handleSelectIssue = (selectedIssue: IssueType) => {
    setSession((prev) => ({
      ...prev,
      problem: selectedIssue,
      answers: {},
      location: 'unknown',
    }));
    setQuestionIndex(0);
    setValidationError(null);
    setEvaluation(null);
    setEvaluatedSnapshot(null);
    setIsClarificationOpen(false);
    setCurrentStep('questions');
  };

  // Handle answering a diagnostic question
  const handleAnswerQuestion = (questionId: string, optionId: string) => {
    setValidationError(null);

    setSession((prev) => {
      let updatedLocation: LocationStatus = prev.location;
      if (questionId === 'is_traveling_abroad') {
        if (optionId === 'home_country' || optionId === 'domestic') {
          updatedLocation = 'home_country';
        } else if (optionId === 'international' || optionId === 'traveling') {
          updatedLocation = 'international';
        } else {
          updatedLocation = 'unknown';
        }
      }

      return {
        ...prev,
        location: updatedLocation,
        answers: {
          ...prev.answers,
          [questionId]: optionId,
        },
      };
    });
  };

  const handlePrevQuestion = () => {
    setValidationError(null);
    if (questionIndex > 0) {
      setQuestionIndex((prev) => prev - 1);
    }
  };

  const handleNextQuestion = () => {
    setValidationError(null);
    if (questionIndex < activeQuestions.length - 1) {
      setQuestionIndex((prev) => prev + 1);
    } else {
      handleCalculateDiagnosis();
    }
  };

  const handleJumpToQuestion = (index: number) => {
    setValidationError(null);
    if (index >= 0 && index < activeQuestions.length) {
      setQuestionIndex(index);
    }
  };

  // Central validation & evaluation
  const handleCalculateDiagnosis = () => {
    // Validate that all required questions have answers
    const unanswered = activeQuestions.filter(
      (q) => session.answers[q.id] === undefined
    );

    if (unanswered.length > 0) {
      setValidationError(
        `Please answer all required questions before continuing. (${unanswered.length} question(s) remaining)`
      );
      const firstUnansweredIndex = activeQuestions.findIndex(
        (q) => session.answers[q.id] === undefined
      );
      if (firstUnansweredIndex !== -1) {
        setQuestionIndex(firstUnansweredIndex);
      }
      return;
    }

    // Check contradiction between primary symptom and signal question
    // Symptom: "Signal available but no internet" AND Signal answer: "No Service/SOS"
    const isContradiction =
      session.problem === 'signal_no_internet' &&
      session.answers.signal_bars === 'no';

    if (isContradiction) {
      setIsClarificationOpen(true);
      return;
    }

    executeEvaluation(session);
  };

  // Helper to run deterministic evaluation and transition to result
  const executeEvaluation = (sessionSnapshot: DiagnosticSession) => {
    const snapshot: DiagnosticSession = JSON.parse(
      JSON.stringify(sessionSnapshot)
    );
    const evalResult = evaluateDiagnosis(snapshot);
    setEvaluation(evalResult);
    setEvaluatedSnapshot(snapshot);
    setSession(snapshot);

    // Generate unique audit reference and timestamp
    const randomRef = 'ESIM-' + Math.floor(100000 + Math.random() * 900000);
    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    setReportRefId(randomRef);
    setReportTimestamp(formattedDate);
    setIsClarificationOpen(false);
    setCurrentStep('result');
  };

  // Clarification Choice 1: "I see signal bars/carrier name" -> DATA/INTERNET branch
  const handleClarificationHasSignal = () => {
    const updatedSession: DiagnosticSession = {
      ...session,
      problem: 'signal_no_internet',
      answers: {
        ...session.answers,
        signal_bars: 'yes',
      },
    };
    executeEvaluation(updatedSession);
  };

  // Clarification Choice 2: "It shows No Service/SOS" -> NO SERVICE branch
  const handleClarificationNoService = () => {
    const updatedSession: DiagnosticSession = {
      ...session,
      problem: 'installed_no_signal',
      answers: {
        ...session.answers,
        signal_bars: 'no',
      },
    };
    executeEvaluation(updatedSession);
  };

  // Clarification Return to Questions
  const handleClarificationBack = () => {
    setIsClarificationOpen(false);
    const signalQIndex = activeQuestions.findIndex(
      (q) => q.id === 'signal_bars'
    );
    if (signalQIndex !== -1) {
      setQuestionIndex(signalQIndex);
    }
  };

  // Complete reset of all state
  const handleReset = () => {
    setCurrentStep('home');
    setSession(INITIAL_EMPTY_SESSION);
    setEvaluatedSnapshot(null);
    setQuestionIndex(0);
    setEvaluation(null);
    setValidationError(null);
    setIsClarificationOpen(false);
  };

  const handleTryAgain = () => {
    setCurrentStep('brand');
    setSession(INITIAL_EMPTY_SESSION);
    setEvaluatedSnapshot(null);
    setQuestionIndex(0);
    setEvaluation(null);
    setValidationError(null);
    setIsClarificationOpen(false);
  };

  const handleEditAnswers = () => {
    setCurrentStep('questions');
    setQuestionIndex(0);
    setValidationError(null);
    setIsClarificationOpen(false);
  };

  // Navigation Back handler
  const handleStepBack = () => {
    setValidationError(null);
    setIsClarificationOpen(false);
    switch (currentStep) {
      case 'brand':
        setCurrentStep('home');
        break;
      case 'model':
        setCurrentStep('brand');
        break;
      case 'provider':
        setCurrentStep('model');
        break;
      case 'issue':
        setCurrentStep('provider');
        break;
      case 'questions':
        if (questionIndex > 0) {
          setQuestionIndex((prev) => prev - 1);
        } else {
          setCurrentStep('issue');
        }
        break;
      case 'result':
        setCurrentStep('questions');
        setQuestionIndex(activeQuestions.length - 1);
        break;
      case 'report':
        setCurrentStep('result');
        break;
      case 'travel':
        setCurrentStep('home');
        break;
      default:
        break;
    }
  };

  // =========================================================================
  // TEST SCENARIO INJECTORS FOR FAST DEVELOPER / TEST VALIDATION
  // =========================================================================
  const handleLoadScenario1 = () => {
    const test1Session: DiagnosticSession = {
      device: {
        brand: 'samsung',
        model: 'Galaxy S23 Ultra',
      },
      provider: {
        providerId: 'boost_mobile',
        customName: '',
      },
      problem: 'installed_no_signal',
      location: 'home_country',
      answers: {
        esim_installed: 'yes',
        esim_enabled: 'yes',
        signal_bars: 'no',
        data_roaming_on: 'yes',
        roaming_enabled: 'yes',
        restarted_device: 'yes',
        carrier_locked: 'unlocked',
        carrier_activation_status: 'active',
        volte_status: 'yes',
        is_traveling_abroad: 'home_country',
        location_scope: 'everywhere',
      },
    };

    setSession(test1Session);
    const evalResult = evaluateDiagnosis(test1Session);
    setEvaluation(evalResult);
    setEvaluatedSnapshot(JSON.parse(JSON.stringify(test1Session)));
    setReportRefId('ESIM-TEST-S23-BOOST');
    setReportTimestamp('Aug 28, 2026, 07:00 PM');
    setIsClarificationOpen(false);
    setCurrentStep('result');
  };

  const handleLoadScenario2 = () => {
    const test2Session: DiagnosticSession = {
      device: {
        brand: 'apple',
        model: 'iPhone 15',
      },
      provider: {
        providerId: 'airalo',
        customName: '',
      },
      problem: 'signal_no_internet',
      location: 'international',
      answers: {
        esim_installed: 'yes',
        esim_enabled: 'yes',
        signal_bars: 'yes',
        mobile_data_turned_on: 'yes',
        esim_selected_for_data: 'yes',
        roaming_enabled: 'no',
        restarted_device: 'yes',
        apn_configured: 'yes',
        carrier_activation_status: 'active',
        is_traveling_abroad: 'international',
        location_scope: 'everywhere',
      },
    };

    setSession(test2Session);
    const evalResult = evaluateDiagnosis(test2Session);
    setEvaluation(evalResult);
    setEvaluatedSnapshot(JSON.parse(JSON.stringify(test2Session)));
    setReportRefId('ESIM-TEST-IP15-AIRALO');
    setReportTimestamp('Aug 28, 2026, 07:00 PM');
    setIsClarificationOpen(false);
    setCurrentStep('result');
  };

  const handleLoadScenario3 = () => {
    // Scenario 3: Contradiction Check (Signal available but no internet + Signal=No Service/SOS + APN=Not Sure + Basement)
    const test3Session: DiagnosticSession = {
      device: {
        brand: 'apple',
        model: 'iPhone 15 Pro',
      },
      provider: {
        providerId: 'optus',
        customName: '',
      },
      problem: 'signal_no_internet',
      location: 'home_country',
      answers: {
        esim_installed: 'yes',
        esim_enabled: 'yes',
        signal_bars: 'no', // Contradiction with signal_no_internet
        mobile_data_turned_on: 'yes',
        esim_selected_for_data: 'yes',
        roaming_enabled: 'yes',
        restarted_device: 'yes',
        apn_configured: 'not_sure',
        carrier_activation_status: 'active',
        is_traveling_abroad: 'home_country',
        location_scope: 'specific_spot', // basement
      },
    };

    setSession(test3Session);
    setEvaluatedSnapshot(null);
    setEvaluation(null);
    setQuestionIndex(10); // Last question
    setCurrentStep('questions');
    setIsClarificationOpen(true); // Open the clarification modal directly
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* Top Navbar */}
      <Navbar
        currentStep={currentStep}
        onReset={handleReset}
        onOpenTravelMode={handleOpenTravelMode}
      />

      {/* Stepper Progress Bar */}
      <ProgressBar
        currentStep={currentStep}
        onBack={handleStepBack}
        canGoBack={currentStep !== 'home' && currentStep !== 'report' && currentStep !== 'travel'}
      />

      {/* Main Content Area */}
      <main
        className={`flex-1 flex flex-col items-center p-2 sm:p-4 md:p-6 w-full ${
          currentStep === 'travel' ? 'justify-start' : 'justify-center'
        }`}
      >
        {currentStep === 'home' && (
          <HomeScreen
            onStart={handleStart}
            onOpenTravelMode={handleOpenTravelMode}
          />
        )}

        {currentStep === 'travel' && (
          <TravelModeDashboard
            onBackToHome={handleReset}
            onStartDiagnostics={handleStart}
          />
        )}

        {currentStep === 'brand' && (
          <BrandScreen
            selectedBrand={session.device.brand}
            onSelectBrand={handleSelectBrand}
          />
        )}

        {currentStep === 'model' && (
          <ModelScreen
            brand={session.device.brand}
            selectedModel={session.device.model}
            onSelectModel={handleSelectModel}
          />
        )}

        {currentStep === 'provider' && (
          <ProviderScreen
            selectedProvider={session.provider.providerId}
            customProviderName={session.provider.customName}
            onSelectProvider={handleSelectProvider}
          />
        )}

        {currentStep === 'issue' && (
          <IssueScreen
            selectedIssue={session.problem}
            onSelectIssue={handleSelectIssue}
          />
        )}

        {currentStep === 'questions' && (
          <QuestionsScreen
            session={session}
            questions={activeQuestions}
            currentIndex={questionIndex}
            onAnswer={handleAnswerQuestion}
            onPrevQuestion={handlePrevQuestion}
            onNextQuestion={handleNextQuestion}
            onJumpToQuestion={handleJumpToQuestion}
            onSubmitDiagnosis={handleCalculateDiagnosis}
            validationError={validationError}
          />
        )}

        {currentStep === 'result' && evaluation && (
          <ResultScreen
            session={session}
            evaluation={evaluation}
            onTryAgain={handleTryAgain}
            onEditAnswers={handleEditAnswers}
            onOpenReport={() => setCurrentStep('report')}
          />
        )}

        {currentStep === 'report' && evaluation && (
          <ReportView
            session={session}
            snapshotSession={evaluatedSnapshot}
            evaluation={evaluation}
            questions={activeQuestions}
            onBackToResult={() => setCurrentStep('result')}
            onRestartDiagnosis={handleReset}
            reportRefId={reportRefId}
            reportTimestamp={reportTimestamp}
          />
        )}
      </main>

      {/* Clarification Dialog for Contradictions */}
      <ClarificationDialog
        isOpen={isClarificationOpen}
        session={session}
        onSelectHasSignal={handleClarificationHasSignal}
        onSelectNoService={handleClarificationNoService}
        onBackToQuestions={handleClarificationBack}
      />

      {/* Interactive Developer / Session State Debug Panel */}
      <DebugSessionPanel
        session={session}
        activeQuestions={activeQuestions}
        evaluation={evaluation}
        isValid={isSessionValid}
        missingQuestions={missingQuestions}
        onLoadScenario1={handleLoadScenario1}
        onLoadScenario2={handleLoadScenario2}
        onLoadScenario3={handleLoadScenario3}
        onResetSession={handleReset}
      />
    </div>
  );
}
