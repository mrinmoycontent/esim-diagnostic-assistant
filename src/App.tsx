import React, { useState, useMemo, useEffect, useCallback } from 'react';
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
import { InternetConnectivityTest } from './components/InternetConnectivityTest';
import { HelpCentreScreen } from './components/HelpCentreScreen';
import { PlanComparisonScreen } from './components/PlanComparisonScreen';

import {
  AppStep,
  DeviceBrand,
  DiagnosticAnswers,
  DiagnosticEvaluation,
  DiagnosticSession,
  EsimProviderId,
  IssueType,
  LocationStatus,
  ProviderCountryCode,
} from './types';
import { DIAGNOSTIC_QUESTIONS, getQuestionsForIssue } from './data/questionsData';
import {
  detectSignalContradiction,
  evaluateDiagnosis,
} from './data/diagnosticRules';

export function createEmptyDiagnosticSession(): DiagnosticSession {
  return {
    device: {
      brand: null,
      model: null,
    },
    provider: {
      providerId: null,
      customName: '',
      countryCode: undefined,
      countryName: '',
    },
    problem: null,
    location: 'unknown',
    answers: {},
  };
}

const TRAVEL_MODE_STORAGE_PREFIX = 'esim_travel_mode_';
const LEGACY_DIAGNOSTIC_KEY_PATTERNS = [
  'esim_diagnostic',
  'esim-diagnostic',
  'diagnostic_session',
  'diagnostic_answers',
  'diagnostic_report',
  'diagnostic_',
  'esim_session',
  'esim_answers',
  'esim_report',
  'esim_provider',
  'esim_device',
];
const DIAGNOSTIC_URL_PARAMS = [
  'diagnostic',
  'session',
  'answers',
  'provider',
  'brand',
  'model',
  'problem',
  'report',
];

export function clearLegacyDiagnosticStorage(): void {
  if (typeof window === 'undefined') return;
  const stores: Storage[] = [];
  try {
    if (window.localStorage) stores.push(window.localStorage);
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  try {
    if (window.sessionStorage) stores.push(window.sessionStorage);
  } catch {
    // Ignore storage access errors in restricted contexts
  }

  for (const store of stores) {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i);
        if (!key) continue;
        if (key.startsWith(TRAVEL_MODE_STORAGE_PREFIX)) continue;
        const lower = key.toLowerCase();
        if (LEGACY_DIAGNOSTIC_KEY_PATTERNS.some((p) => lower.includes(p))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => store.removeItem(key));
    } catch {
      // Ignore storage access errors
    }
  }

  // Strip any stale diagnostic parameters from URL if present without touching unrelated params
  try {
    const url = new URL(window.location.href);
    let urlModified = false;
    DIAGNOSTIC_URL_PARAMS.forEach((param) => {
      if (url.searchParams.has(param)) {
        url.searchParams.delete(param);
        urlModified = true;
      }
    });
    if (urlModified) {
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  } catch {
    // Ignore URL/history errors
  }

  // Remove any legacy diagnostic IndexedDB databases while leaving unrelated DBs untouched
  try {
    const idb = window.indexedDB as IDBFactory & {
      databases?: () => Promise<Array<{ name?: string }>>;
    };
    if (idb && typeof idb.databases === 'function') {
      void idb
        .databases()
        .then((dbs) => {
          dbs.forEach((db) => {
            if (!db.name) return;
            const lower = db.name.toLowerCase();
            if (lower.includes('travel')) return;
            if (lower.includes('diagnostic') || lower.includes('esim_session')) {
              idb.deleteDatabase(db.name);
            }
          });
        })
        .catch(() => {
          // Ignore unsupported browser errors
        });
    }
  } catch {
    // Ignore IndexedDB errors
  }
}

function formatReportTimestamp(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  const [currentStep, setCurrentStep] = useState<AppStep>('home');
  const [session, setSession] = useState<DiagnosticSession>(() =>
    createEmptyDiagnosticSession()
  );
  const [evaluatedSnapshot, setEvaluatedSnapshot] = useState<DiagnosticSession | null>(null);
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [evaluation, setEvaluation] = useState<DiagnosticEvaluation | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isClarificationOpen, setIsClarificationOpen] = useState<boolean>(false);

  const [reportTimestamp, setReportTimestamp] = useState<string>('');
  const [connectivityOrigin, setConnectivityOrigin] = useState<'home' | 'result'>('home');

  const clearDiagnosticSessionState = useCallback(
    (nextStep: AppStep = 'home') => {
      setCurrentStep(nextStep);
      setSession(createEmptyDiagnosticSession());
      setEvaluatedSnapshot(null);
      setQuestionIndex(0);
      setEvaluation(null);
      setValidationError(null);
      setIsClarificationOpen(false);
      setReportTimestamp('');
      setConnectivityOrigin('home');
    },
    []
  );

  // Remove any legacy saved diagnostic-answer keys on startup while preserving Travel Mode storage.
  // Also clear in-memory diagnostic answers/report state on pagehide, beforeunload, or bfcache restore.
  useEffect(() => {
    clearLegacyDiagnosticStorage();

    const handleBeforeUnload = () => {
      setSession(createEmptyDiagnosticSession());
      setEvaluatedSnapshot(null);
      setEvaluation(null);
      setReportTimestamp('');
    };

    const handlePageHide = () => {
      clearDiagnosticSessionState('home');
      clearLegacyDiagnosticStorage();
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        clearDiagnosticSessionState('home');
        clearLegacyDiagnosticStorage();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [clearDiagnosticSessionState]);

  // Dynamically determine questions applicable to chosen problem/issue
  const activeQuestions = useMemo(() => {
    if (!session.problem) return DIAGNOSTIC_QUESTIONS;
    return getQuestionsForIssue(session.problem, session.answers);
  }, [session.problem, session.answers]);

  // Keep questionIndex within bounds if conditional questions change
  useEffect(() => {
    if (activeQuestions.length > 0 && questionIndex >= activeQuestions.length) {
      setQuestionIndex(activeQuestions.length - 1);
    }
  }, [activeQuestions.length, questionIndex]);

  // Check which questions are unanswered
  const missingQuestions = useMemo(() => {
    return activeQuestions
      .filter((q) => session.answers[q.id] === undefined)
      .map((q) => q.id);
  }, [activeQuestions, session.answers]);

  const isSessionValid = missingQuestions.length === 0 && Boolean(session.problem);

  // Handle start from home - always start with a clean session
  const handleStart = () => {
    clearDiagnosticSessionState('brand');
  };

  // Open Travel eSIM Mode dashboard
  const handleOpenTravelMode = () => {
    setValidationError(null);
    setIsClarificationOpen(false);
    setCurrentStep('travel');
  };

  // Open Internet Connectivity Test (transient in-memory state only)
  const handleOpenConnectivityTest = (origin: 'home' | 'result' = 'home') => {
    setValidationError(null);
    setIsClarificationOpen(false);
    setConnectivityOrigin(origin);
    setCurrentStep('connectivity_test');
  };

  // Open Help Centre (transient in-memory state only)
  const handleOpenHelpCentre = () => {
    setValidationError(null);
    setIsClarificationOpen(false);
    setCurrentStep('help_centre');
  };

  // Open eSIM Plan Comparison Calculator (transient in-memory state only)
  const handleOpenPlanComparison = () => {
    setValidationError(null);
    setIsClarificationOpen(false);
    setCurrentStep('plan_comparison');
  };

  // Return from Internet Connectivity Test to diagnosis result or start diagnosis
  const handleReturnFromConnectivityTest = () => {
    if (connectivityOrigin === 'result' && evaluation) {
      setCurrentStep('result');
    } else {
      handleStart();
    }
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
        countryCode: undefined,
        countryName: '',
      },
      problem: null,
      location: 'unknown',
      answers: {},
    });
    setEvaluatedSnapshot(null);
    setEvaluation(null);
    setReportTimestamp('');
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
    setReportTimestamp('');
    setIsClarificationOpen(false);
    setCurrentStep('provider');
  };

  // Handle provider selection
  const handleSelectProvider = (
    selectedProvider: EsimProviderId,
    customName?: string,
    countryCode?: ProviderCountryCode,
    countryName?: string
  ) => {
    setSession((prev) => ({
      ...prev,
      provider: {
        providerId: selectedProvider,
        customName: customName || '',
        countryCode,
        countryName: countryName || '',
      },
      problem: null,
      location: 'unknown',
      answers: {},
    }));
    setEvaluatedSnapshot(null);
    setEvaluation(null);
    setReportTimestamp('');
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
    setReportTimestamp('');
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
    const currentQuestion = activeQuestions[questionIndex];
    if (!currentQuestion || session.answers[currentQuestion.id] === undefined) {
      setValidationError(
        'Please select an answer to the current question before continuing.'
      );
      return;
    }

    setValidationError(null);
    if (questionIndex < activeQuestions.length - 1) {
      setQuestionIndex((prev) => prev + 1);
    } else {
      handleCalculateDiagnosis();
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

    // Check genuine contradictions between primary symptom and signal bar state
    const signalContradiction = detectSignalContradiction(session);

    if (signalContradiction) {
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

    // Record actual report generation date and time
    setReportTimestamp(formatReportTimestamp(new Date()));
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

  // Complete reset of all diagnostic state & generated report state
  const handleReset = () => {
    clearDiagnosticSessionState('home');
  };

  const handleTryAgain = () => {
    clearDiagnosticSessionState('brand');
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
      case 'plan_comparison':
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
    setReportTimestamp(formatReportTimestamp(new Date()));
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
    setReportTimestamp(formatReportTimestamp(new Date()));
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
    <div className="app-shell min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* Top Navbar */}
      <Navbar
        currentStep={currentStep}
        onReset={handleReset}
        onOpenTravelMode={handleOpenTravelMode}
        onOpenHelpCentre={handleOpenHelpCentre}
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
            onOpenConnectivityTest={() => handleOpenConnectivityTest('home')}
            onOpenHelpCentre={handleOpenHelpCentre}
            onOpenPlanComparison={handleOpenPlanComparison}
          />
        )}

        {currentStep === 'plan_comparison' && (
          <PlanComparisonScreen
            onBackToHome={handleReset}
            onStartDiagnosis={handleStart}
            onOpenTravelMode={handleOpenTravelMode}
          />
        )}

        {currentStep === 'help_centre' && (
          <HelpCentreScreen
            onBackToHome={handleReset}
            onStartDiagnosis={handleStart}
            onOpenConnectivityTest={() => handleOpenConnectivityTest('home')}
            onOpenTravelMode={handleOpenTravelMode}
          />
        )}

        {currentStep === 'connectivity_test' && (
          <InternetConnectivityTest
            hasActiveDiagnosis={Boolean(evaluation && connectivityOrigin === 'result')}
            onReturnToDiagnosis={handleReturnFromConnectivityTest}
            onBackToHome={handleReset}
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
            selectedCountryCode={session.provider.countryCode}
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
            onSubmitDiagnosis={handleCalculateDiagnosis}
            validationError={validationError}
          />
        )}

        {currentStep === 'result' && evaluation && (
          <ResultScreen
            session={evaluatedSnapshot || session}
            evaluation={evaluation}
            onTryAgain={handleTryAgain}
            onEditAnswers={handleEditAnswers}
            onOpenConnectivityTest={() => handleOpenConnectivityTest('result')}
            onOpenReport={() => {
              setReportTimestamp(formatReportTimestamp(new Date()));
              setCurrentStep('report');
            }}
          />
        )}

        {currentStep === 'report' && evaluation && (
          <ReportView
            session={evaluatedSnapshot || session}
            snapshotSession={evaluatedSnapshot}
            evaluation={evaluation}
            questions={activeQuestions}
            onBackToResult={() => setCurrentStep('result')}
            onRestartDiagnosis={handleReset}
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
