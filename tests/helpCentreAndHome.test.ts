import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  HELP_CENTRE_CATEGORIES,
  HELP_CENTRE_FAQS,
  HELP_CENTRE_SAFETY_WARNINGS,
  searchHelpCentreFaqs,
} from '../src/data/helpCentreData';

const REQUIRED_CATEGORY_TITLES = [
  'Installation & Activation',
  'QR Code Problems',
  'Network & Connectivity',
  'APN & Roaming',
  'Travel eSIM Help',
  'Account & Provider Support',
];

const REQUIRED_FAQ_QUESTIONS = [
  'How do I install an eSIM?',
  'When should I activate my travel eSIM?',
  'Why is my eSIM showing No Service or SOS?',
  'Why do I have signal but no internet?',
  'What should I do if my eSIM QR code does not scan?',
  'Do I need to enable Data Roaming?',
  'Can I delete and reinstall my eSIM?',
  'Should I change my APN settings?',
  'How can I contact my network provider?',
  'How does the Internet Connectivity Test work?',
];

test('HomeScreen removes unsupported 95% and universal provider claims', () => {
  const homeSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/HomeScreen.tsx'),
    'utf8'
  );

  assert.ok(!homeSource.includes('95%'), 'HomeScreen must not contain 95% claim');
  assert.ok(
    homeSource.includes('Common eSIM Issues We Can Help You Troubleshoot'),
    'HomeScreen must contain updated troubleshooting heading'
  );
  assert.ok(
    !homeSource.includes('Engineered for All Major Travel eSIM Providers'),
    'HomeScreen must not contain universal travel provider claim'
  );
  assert.match(homeSource, /vary(ing)? by provider and country/i);
  assert.match(homeSource, /Visit Help Centre/i);
});

test('Help Centre defines all 6 required categories and all 10 required FAQ questions', () => {
  const titles = HELP_CENTRE_CATEGORIES.map((c) => c.title);
  for (const requiredTitle of REQUIRED_CATEGORY_TITLES) {
    assert.ok(titles.includes(requiredTitle), `Missing category: ${requiredTitle}`);
  }

  const questions = HELP_CENTRE_FAQS.map((q) => q.question);
  for (const requiredQuestion of REQUIRED_FAQ_QUESTIONS) {
    assert.ok(questions.includes(requiredQuestion), `Missing FAQ question: ${requiredQuestion}`);
  }

  const previewItems = HELP_CENTRE_FAQS.filter((q) => q.showOnHomePreview);
  assert.ok(previewItems.length >= 4 && previewItems.length <= 6);
  assert.ok(HELP_CENTRE_SAFETY_WARNINGS.length >= 4);
});

test('Help Centre FAQ answers obey core safety rules (reinstall, domestic roaming, APN, outages)', () => {
  const serialized = JSON.stringify({ HELP_CENTRE_FAQS, HELP_CENTRE_SAFETY_WARNINGS });

  const deleteFaq = HELP_CENTRE_FAQS.find(
    (q) => q.question === 'Can I delete and reinstall my eSIM?'
  );
  assert.ok(deleteFaq);
  assert.match(deleteFaq.answer, /never delete/i);
  assert.match(deleteFaq.answer, /reinstallation or reissue policy/i);

  const roamingFaq = HELP_CENTRE_FAQS.find(
    (q) => q.question === 'Do I need to enable Data Roaming?'
  );
  assert.ok(roamingFaq);
  assert.match(roamingFaq.answer, /Extended Coverage/i);
  assert.match(roamingFaq.answer, /distinct from paid international roaming/i);

  const apnFaq = HELP_CENTRE_FAQS.find(
    (q) => q.question === 'Should I change my APN settings?'
  );
  assert.ok(apnFaq);
  assert.match(apnFaq.answer, /Never type guessed or unverified APN/i);

  assert.match(serialized, /cannot confirm a live carrier outage|offline tool cannot confirm/i);
});

test('searchHelpCentreFaqs filters accurately by keyword and category', () => {
  const roamingResults = searchHelpCentreFaqs('Data Roaming', 'all');
  assert.ok(roamingResults.length >= 1);
  assert.ok(roamingResults.some((r) => r.question === 'Do I need to enable Data Roaming?'));

  const qrResults = searchHelpCentreFaqs('scan', 'qr_code_problems');
  assert.ok(qrResults.some((r) => r.question === 'What should I do if my eSIM QR code does not scan?'));

  const noMatch = searchHelpCentreFaqs('nonexistent-xyz-token', 'all');
  assert.equal(noMatch.length, 0);
});
