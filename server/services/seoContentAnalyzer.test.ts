import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSeoContent, validateSitemapXml } from './seoContentAnalyzer.ts';

test('HTML audit extracts SEO metadata, headings, links, images and JSON-LD', () => {
  const html = '<!doctype html>' +
    '<html><head>' +
    '<title>Wood Flooring Guide</title>' +
    '<meta name="description" content="A practical guide to wood flooring.">' +
    '<meta property="og:title" content="Wood Flooring Guide">' +
    '<link rel="canonical" href="https://example.com/guide">' +
    '<script type="application/ld+json">{"@context":"https://schema.org","@type":"Article"}</script>' +
    '</head><body><h1>Wood Flooring Guide</h1><h2>Choosing a floor</h2>' +
    '<p>Wood flooring is durable and useful for many homes.</p>' +
    '<a href="/products">See products</a><a href="https://other.example/reference">Reference</a>' +
    '<img src="/floor.jpg"><img src="/room.jpg" alt="Living room"></body></html>';
  const result = analyzeSeoContent({
    inputType: 'html',
    content: html,
    sourceUrl: 'https://example.com/guide',
    targetKeyword: 'wood flooring',
  });
  assert.equal(result.metadata.title, 'Wood Flooring Guide');
  assert.equal(result.metadata.metaDescription, 'A practical guide to wood flooring.');
  assert.deepEqual(result.metadata.jsonLdTypes, ['Article']);
  assert.equal(result.summary.h1Count, 1);
  assert.equal(result.summary.internalLinkCount, 1);
  assert.equal(result.summary.externalLinkCount, 1);
  assert.equal(result.summary.imagesMissingAlt, 1);
  assert.equal(result.content.keywordInH1, true);
  assert.ok(result.findings.some(item => item.id === 'images-missing-alt'));
  assert.ok(result.ruleCoverage.evaluated > 0);
});

test('HTML audit flags noindex and missing title/H1', () => {
  const result = analyzeSeoContent({
    inputType: 'html',
    content: '<html><head><meta name="robots" content="noindex"></head><body><p>Text only</p></body></html>',
    sourceUrl: 'https://example.com/',
  });
  assert.ok(result.findings.some(item => item.id === 'robots-noindex' && item.severity === 'Critical'));
  assert.ok(result.findings.some(item => item.id === 'missing-title'));
  assert.ok(result.findings.some(item => item.id === 'missing-h1'));
});

test('plain text audit does not claim that HTML checks were evaluated', () => {
  const result = analyzeSeoContent({
    inputType: 'text',
    content: 'First paragraph. Second paragraph.',
    targetKeyword: 'paragraph',
  });
  assert.equal(result.inputType, 'text');
  assert.equal(result.summary.wordCount, 4);
  assert.equal(result.metadata.title, null);
  assert.ok(result.notEvaluated.some(item => item.includes('HTML metadata')));
});

test('sitemap validation detects duplicate, invalid host and missing lastmod', () => {
  const xml = '<?xml version="1.0"?>' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    '<url><loc>https://example.com/</loc><lastmod>2026-01-01</lastmod></url>' +
    '<url><loc>https://example.com/</loc></url>' +
    '<url><loc>https://other.example/path</loc></url>' +
    '<url><loc>not-a-url</loc></url></urlset>';
  const result = validateSitemapXml(xml, 'example.com');
  assert.equal(result.locCount, 4);
  assert.equal(result.duplicateCount, 1);
  assert.equal(result.invalidCount, 3);
  assert.equal(result.missingLastmodCount, 3);
});
