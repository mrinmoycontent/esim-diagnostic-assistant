import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getQuestionsForIssue } from '../src/data/questionsData';
import { calculateQuestionnaireProgress } from '../src/components/QuestionsScreen';

test('QuestionsScreen removes clickable progress jump buttons and disables Next/Submit when unanswered', () => {
  const qsSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/QuestionsScreen.tsx'),
    'utf8'
  );
  const appSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/App.tsx'),
    'utf8'
  );

  // 1. Question jumping removed completely
  assert.equal(/onJumpToQuestion|handleJumpToQuestion|jump-q-/i.test(qsSource), false);
  assert.equal(/onJumpToQuestion|handleJumpToQuestion/i.test(appSource), false);

  // 2. Non-interactive visual progress indicator present
  assert.match(qsSource, /id="question-progress-indicator"/);
  assert.match(qsSource, /role="progressbar"/);
  assert.match(qsSource, /pointer-events-none/);

  // 3. Next button disabled when current question unanswered & final button disabled when incomplete
  assert.match(qsSource, /id="next-question-btn"[\s\S]*?disabled=\{!selectedAnswer\}/);
  assert.match(qsSource, /id="calculate-diagnosis-btn"[\s\S]*?disabled=\{!allAnswered\}/);

  // 4. App.tsx handleNextQuestion validates current answer before advancing
  assert.match(
    appSource,
    /const handleNextQuestion = \(\) => \{[\s\S]*?session\.answers\[currentQuestion\.id\] === undefined[\s\S]*?setValidationError\([\s\S]*?return;/
  );

  // 5. Previous navigation and central handleCalculateDiagnosis remain intact
  assert.match(appSource, /const handlePrevQuestion = \(\) =>/);
  assert.match(appSource, /const handleCalculateDiagnosis = \(\) => \{[\s\S]*?const unanswered = activeQuestions\.filter/);
});

test('Conditional questions dynamically update when earlier answers change', () => {
  const withInstalled = getQuestionsForIssue('signal_no_internet', { esim_installed: 'yes' });
  const withoutInstalled = getQuestionsForIssue('signal_no_internet', { esim_installed: 'no' });

  assert.ok(withInstalled.length > withoutInstalled.length);
  assert.ok(withInstalled.some((q) => q.id === 'esim_enabled'));
  assert.ok(withInstalled.some((q) => q.id === 'esim_selected_for_data'));
  assert.equal(withoutInstalled.some((q) => q.id === 'esim_enabled'), false);
  assert.equal(withoutInstalled.some((q) => q.id === 'esim_selected_for_data'), false);
});

test('Animated questionnaire progress bar updates forward/backward, adapts to active conditional path, and never reaches 100% before completion', () => {
  const qsSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/QuestionsScreen.tsx'),
    'utf8'
  );

  // Smooth ~300ms width transition, reduced-motion support, accessible attributes, focus styles
  assert.match(qsSource, /transition-\[width\] duration-300 ease-out motion-reduce:transition-none/);
  assert.match(qsSource, /aria-valuetext=/);
  assert.match(qsSource, /focus-visible:ring-2/);

  // Forward, backward, and conditional active-path totals
  const fullPathCount = getQuestionsForIssue('signal_no_internet', { esim_installed: 'yes' }).length;
  const shortenedPathCount = getQuestionsForIssue('signal_no_internet', { esim_installed: 'no' }).length;
  assert.ok(fullPathCount > shortenedPathCount);

  const q1Unanswered = calculateQuestionnaireProgress(0, fullPathCount, false, false);
  const q1Answered = calculateQuestionnaireProgress(0, fullPathCount, true, false);
  const q2Unanswered = calculateQuestionnaireProgress(1, fullPathCount, false, false);
  const backToQ1 = calculateQuestionnaireProgress(0, fullPathCount, true, false);
  const lastUnanswered = calculateQuestionnaireProgress(fullPathCount - 1, fullPathCount, false, false);
  const lastIncomplete = calculateQuestionnaireProgress(fullPathCount - 1, fullPathCount, true, false);
  const completed = calculateQuestionnaireProgress(fullPathCount - 1, fullPathCount, true, true);
  const shortenedQ2 = calculateQuestionnaireProgress(1, shortenedPathCount, false, false);

  assert.equal(q1Unanswered, 0);
  assert.ok(q1Answered > q1Unanswered && q2Unanswered > q1Answered);
  assert.equal(backToQ1, q1Answered);
  assert.ok(lastUnanswered < 100);
  assert.ok(lastIncomplete < 100, 'Must never reach 100% while any required question remains unanswered');
  assert.equal(completed, 100);
  assert.ok(shortenedQ2 > q2Unanswered, 'Progress adapts when conditional questions shorten the active path');
});
