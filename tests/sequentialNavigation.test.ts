import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getQuestionsForIssue } from '../src/data/questionsData';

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
