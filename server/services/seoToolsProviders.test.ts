import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeGoogleCountry,
  normalizeGoogleLanguage,
  parseGoogleAutocompletePayload,
} from './seoToolsProviders.ts';

test('Google Autocomplete accepts common language names and BCP-47 codes', () => {
  assert.equal(normalizeGoogleLanguage('Persian'), 'fa');
  assert.equal(normalizeGoogleLanguage('Farsi'), 'fa');
  assert.equal(normalizeGoogleLanguage('English'), 'en');
  assert.equal(normalizeGoogleLanguage('de-DE'), 'de-de');
  assert.equal(normalizeGoogleLanguage('fa_IR'), 'fa-ir');
});

test('Google Autocomplete validates optional country targeting', () => {
  assert.equal(normalizeGoogleCountry('ir'), 'IR');
  assert.equal(normalizeGoogleCountry('DE'), 'DE');
  assert.equal(normalizeGoogleCountry('  '), undefined);
  assert.throws(() => normalizeGoogleCountry('IRN'), /two-letter ISO country code/);
});

test('Google Autocomplete parser trims, deduplicates and excludes the seed phrase', () => {
  const payload = [
    'comfortable sofa',
    [
      'comfortable sofa',
      'comfortable sofa set',
      '  comfortable sofa price  ',
      'COMFORTABLE SOFA SET',
      '',
      null,
      'comfortable sofa design',
    ],
  ];
  assert.deepEqual(
    parseGoogleAutocompletePayload(payload, 'comfortable sofa', 10),
    [
      { keyword: 'comfortable sofa set' },
      { keyword: 'comfortable sofa price' },
      { keyword: 'comfortable sofa design' },
    ],
  );
});

test('Google Autocomplete parser respects the requested limit', () => {
  assert.deepEqual(
    parseGoogleAutocompletePayload(['desk', ['desk setup', 'desk ideas', 'desk size']], 'desk', 2),
    [{ keyword: 'desk setup' }, { keyword: 'desk ideas' }],
  );
});

test('Google Autocomplete parser rejects malformed upstream payloads', () => {
  assert.throws(() => parseGoogleAutocompletePayload({ suggestions: [] }, 'desk', 10), /unexpected response/);
});
