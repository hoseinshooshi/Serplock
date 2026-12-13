/**
 * Deterministic HTML/text SEO checks. It reports source evidence only and does
 * not claim to measure Google rankings, search intent or factual correctness.
 */
export type SeoSeverity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Info';
export interface SeoFinding {
  id: string;
  category: string;
  severity: SeoSeverity;
  issue: string;
  description: string;
  evidence: string;
  recommendation: string;
  affectedUrl?: string;
}
export interface SeoContentAuditResult {
  inputType: 'html' | 'text';
  sourceUrl: string | null;
  targetKeyword: string | null;
  summary: {
    wordCount: number;
    paragraphCount: number;
    headingCount: number;
    h1Count: number;
    internalLinkCount: number;
    externalLinkCount: number;
    imageCount: number;
    imagesMissingAlt: number;
    structuredDataBlocks: number;
  };
  metadata: {
    title: string | null;
    titleLength: number;
    metaDescription: string | null;
    descriptionLength: number;
    canonical: string | null;
    robots: string | null;
    openGraph: Record<string, string>;
    twitterCards: Record<string, string>;
    hreflang: Array<{ language: string; href: string }>;
    jsonLdTypes: string[];
    invalidJsonLdBlocks: number;
  };
  headings: { h1: string[]; h2: string[]; h3: string[] };
  links: Array<{ href: string; absoluteUrl: string | null; anchorText: string; internal: boolean; rel: string }>;
  content: {
    keywordOccurrences: number | null;
    keywordInTitle: boolean | null;
    keywordInH1: boolean | null;
    keywordInOpening: boolean | null;
    averageParagraphWords: number;
    longParagraphCount: number;
    averageSentenceWords: number;
    notes: string[];
  };
  ruleCoverage: { passed: number; failed: number; evaluated: number; percentage: number | null; formula: string };
  findings: SeoFinding[];
  notEvaluated: string[];
}

function decodeEntities(value: string): string {
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', copy: '©', reg: '®' };
  return value
    .replace(/&#(x[0-9a-f]+|[0-9]+);?/gi, (_all, code: string) => {
      const n = code[0].toLowerCase() === 'x' ? Number.parseInt(code.slice(1), 16) : Number.parseInt(code, 10);
      return Number.isFinite(n) && n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    })
    .replace(/&([a-z]+);/gi, (all, key: string) => named[key.toLowerCase()] ?? all);
}
function stripMarkup(value: string): string {
  return decodeEntities(value
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]*>/g, ' '))
    .replace(/[\t\r\n\u00a0 ]+/g, ' ').trim();
}
function words(value: string): string[] {
  return value.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? [];
}
function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  const head = tag.replace(/^<\s*[a-z0-9:-]+/i, '').replace(/\/?>\s*$/, '');
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(head))) out[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  return out;
}
function tagValues(html: string, name: string): string[] {
  const re = new RegExp('<' + name + '\\b[^>]*>([\\s\\S]*?)<\\/' + name + '\\s*>', 'gi');
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && out.length < 500) out.push(stripMarkup(m[1]));
  return out;
}
function escapeRegExp(value: string): string {
  const special = ['.', '*', '+', '?', '^', '$', '{', '}', '(', ')', '|', '[', ']', '\\'];
  return Array.from(value).map(c => special.includes(c) ? '\\' + c : c).join('');
}
function phraseCount(text: string, phrase: string): number {
  const normalized = phrase.trim().toLocaleLowerCase();
  if (!normalized) return 0;
  const pattern = normalized.split(/\s+/).map(escapeRegExp).join('\\s+');
  return text.toLocaleLowerCase().match(new RegExp(pattern, 'gu'))?.length ?? 0;
}
function isHttpUrl(value: string): boolean {
  try { const u = new URL(value); return u.protocol === 'https:' || u.protocol === 'http:'; }
  catch { return false; }
}

export function analyzeSeoContent(input: {
  inputType: 'html' | 'text';
  content: string;
  sourceUrl?: string | null;
  targetKeyword?: string | null;
}): SeoContentAuditResult {
  const type = input.inputType;
  const raw = input.content.slice(0, 500_000);
  const html = type === 'html' ? raw : '';
  const text = type === 'html' ? stripMarkup(raw) : raw.replace(/<[^>]*>/g, ' ').replace(/[\t\r\n]+/g, ' ').trim();
  const sourceUrl = input.sourceUrl?.trim() || null;
  let base: URL | null = null;
  try { base = sourceUrl ? new URL(sourceUrl) : null; } catch { base = null; }
  const findings: SeoFinding[] = [];
  const checks: boolean[] = [];
  const add = (id: string, category: string, severity: SeoSeverity, issue: string, description: string, evidence: string, recommendation: string) => {
    findings.push({ id, category, severity, issue, description, evidence, recommendation, ...(sourceUrl ? { affectedUrl: sourceUrl } : {}) });
  };

  let title: string | null = null;
  let description: string | null = null;
  let canonical: string | null = null;
  let robots: string | null = null;
  const og: Record<string, string> = {};
  const twitter: Record<string, string> = {};
  const hreflang: Array<{ language: string; href: string }> = [];
  const schemaTypes = new Set<string>();
  let invalidJsonLd = 0;

  if (type === 'html') {
    title = tagValues(html, 'title')[0] || null;
    for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
      const a = attrs(tag);
      const name = (a.name || a.property || '').toLowerCase();
      const value = a.content?.trim() || '';
      if (name === 'description' && !description) description = value || null;
      if ((name === 'robots' || name === 'googlebot') && !robots) robots = value || null;
      if (name.startsWith('og:') && value) og[name] = value;
      if (name.startsWith('twitter:') && value) twitter[name] = value;
    }
    const canonicals: string[] = [];
    for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
      const a = attrs(tag);
      if ((a.rel || '').toLowerCase().split(/\s+/).includes('canonical') && a.href) canonicals.push(a.href.trim());
      if (a.hreflang && a.href) hreflang.push({ language: a.hreflang, href: a.href });
    }
    canonical = canonicals[0] || null;
    if (canonicals.length > 1) {
      add('multiple-canonical', 'Metadata', 'High', 'Multiple canonical tags', 'The document declares more than one canonical URL.', canonicals.join(' | '), 'Keep one canonical link that identifies the preferred URL.');
      checks.push(false);
    } else checks.push(true);

    const scripts = html.match(/<script\b[^>]*type\s*=\s*(['"])application\/ld\+json\1[^>]*>[\s\S]*?<\/script\s*>/gi) ?? [];
    for (const script of scripts.slice(0, 100)) {
      const body = script.replace(/^<script\b[^>]*>/i, '').replace(/<\/script\s*>$/i, '').trim();
      try {
        const parsed = JSON.parse(body);
        const collect = (v: unknown) => {
          if (Array.isArray(v)) v.forEach(collect);
          else if (v && typeof v === 'object') {
            const obj = v as Record<string, unknown>;
            const t = obj['@type'];
            if (typeof t === 'string') schemaTypes.add(t);
            else if (Array.isArray(t)) t.forEach(x => { if (typeof x === 'string') schemaTypes.add(x); });
            if (Array.isArray(obj['@graph'])) collect(obj['@graph']);
          }
        };
        collect(parsed);
      } catch { invalidJsonLd++; }
    }
    if (invalidJsonLd) {
      add('invalid-jsonld', 'Structured Data', 'Medium', 'Invalid JSON-LD block', 'At least one JSON-LD block could not be parsed as JSON.', invalidJsonLd + ' invalid block(s)', 'Validate each JSON-LD script as JSON and re-check required schema properties.');
      checks.push(false);
    } else checks.push(true);
  }

  const h1 = type === 'html' ? tagValues(html, 'h1') : [];
  const h2 = type === 'html' ? tagValues(html, 'h2') : [];
  const h3 = type === 'html' ? tagValues(html, 'h3') : [];
  if (type === 'html') {
    if (!h1.length) {
      add('missing-h1', 'Headings', 'High', 'Missing H1 heading', 'No H1 heading was found in the supplied HTML.', 'H1 count: 0', 'Add one descriptive H1 that reflects the main page topic.');
      checks.push(false);
    } else checks.push(true);
    if (h1.length > 1) {
      add('multiple-h1', 'Headings', 'Medium', 'Multiple H1 headings', 'More than one H1 element was found. Multiple H1s are not automatically a Google penalty.', 'H1 count: ' + h1.length, 'Review the heading outline and keep one primary H1 when it improves clarity.');
      checks.push(false);
    } else checks.push(true);
    if (!title) {
      add('missing-title', 'Metadata', 'Critical', 'Missing title tag', 'No non-empty HTML title was found.', 'No title text found.', 'Add a unique, descriptive title that accurately represents the page.');
      checks.push(false);
    } else checks.push(title.length <= 70);
    if (!description) {
      add('missing-description', 'Metadata', 'Medium', 'Missing meta description', 'No non-empty meta description was found.', 'No meta description found.', 'Write a concise, page-specific description that accurately summarizes the content.');
      checks.push(false);
    } else checks.push(description.length <= 170);
    if (robots && /(?:^|[,\s])noindex(?:$|[,\s])/i.test(robots)) {
      add('robots-noindex', 'Indexability', 'Critical', 'Page declares noindex', 'The robots meta directive contains noindex.', 'robots=' + robots, 'Confirm the page should stay out of search results. Remove noindex only when indexing is intended.');
      checks.push(false);
    } else checks.push(true);
    if (title && title.length > 70) add('long-title', 'Metadata', 'Low', 'Long title tag', 'The title is longer than the local review guideline and may be truncated.', 'Title length: ' + title.length, 'Consider making the title more concise without removing important meaning.');
    if (description && description.length > 170) add('long-description', 'Metadata', 'Low', 'Long meta description', 'The description is longer than the local review guideline and may be truncated.', 'Description length: ' + description.length, 'Consider shortening it while preserving its main value proposition.');
    if (!canonical) add('missing-canonical', 'Metadata', 'Low', 'No canonical link found', 'No rel=canonical link was found. This is a review item, not proof of misconfiguration.', 'Canonical absent in supplied source.', 'Check whether the page needs a self-referencing or cross-page canonical.');
    else if (base) {
      try {
        const c = new URL(canonical, base);
        if (!['http:', 'https:'].includes(c.protocol)) throw new Error('Unsupported protocol');
        if (c.origin !== base.origin) add('cross-origin-canonical', 'Metadata', 'Medium', 'Canonical points to another origin', 'The canonical URL is on a different origin.', c.toString(), 'Confirm that this cross-domain canonical is intentional.');
      } catch {
        add('invalid-canonical', 'Metadata', 'High', 'Invalid canonical URL', 'The canonical href could not be resolved as an HTTP or HTTPS URL.', canonical, 'Use a valid absolute or page-relative canonical URL.');
      }
    }
    if (!Object.keys(og).length) add('missing-og', 'Metadata', 'Low', 'No Open Graph tags found', 'No og:* metadata was found in the supplied HTML.', 'No Open Graph properties detected.', 'Add Open Graph metadata when social sharing previews matter.');
  }

  const images = type === 'html' ? (html.match(/<img\b[^>]*>/gi) ?? []).slice(0, 5000) : [];
  const missingAlt = images.filter(tag => !Object.prototype.hasOwnProperty.call(attrs(tag), 'alt')).length;
  if (missingAlt) {
    add('images-missing-alt', 'Images', 'Medium', 'Images missing alt attributes', 'Some images have no alt attribute. Decorative images can use an empty alt value.', missingAlt + ' of ' + images.length + ' images have no alt attribute.', 'Add meaningful alt text to informative images and alt=\"\" to decorative images.');
    checks.push(false);
  } else if (type === 'html' && images.length) checks.push(true);

  const links: SeoContentAuditResult['links'] = [];
  const anchorTags = type === 'html' ? (html.match(/<a\b[^>]*>[\s\S]*?<\/a\s*>/gi) ?? []).slice(0, 10_000) : [];
  for (const tag of anchorTags) {
    const opening = tag.match(/^<a\b[^>]*>/i)?.[0] ?? tag;
    const a = attrs(opening);
    const href = (a.href || '').trim();
    if (!href || href.startsWith('#') || /^(?:mailto:|tel:|javascript:|data:)/i.test(href)) continue;
    let absoluteUrl: string | null = null;
    let internal = !/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('/');
    try {
      if (base) {
        const u = new URL(href, base);
        absoluteUrl = u.toString();
        internal = u.origin === base.origin;
      } else if (isHttpUrl(href)) {
        absoluteUrl = new URL(href).toString();
        internal = false;
      }
    } catch { absoluteUrl = null; }
    const anchorText = stripMarkup(tag.replace(/^<a\b[^>]*>/i, '').replace(/<\/a\s*>$/i, '')).slice(0, 500);
    links.push({ href, absoluteUrl, anchorText, internal, rel: a.rel || '' });
  }
  if (links.some(link => !link.anchorText)) {
    add('empty-anchor-text', 'Links', 'Low', 'Links without visible anchor text', 'Some links have no text content. Image-only links should provide an accessible name.', links.filter(link => !link.anchorText).length + ' link(s) have empty text.', 'Add descriptive anchor text or an accessible label for non-text links.');
  }

  const paragraphs = type === 'html' ? tagValues(html, 'p').filter(Boolean) : text.split(/\n{2,}/).filter(Boolean);
  const pCounts = paragraphs.map(p => words(p).length).filter(Boolean);
  const longParagraphCount = pCounts.filter(n => n > 100).length;
  const averageParagraphWords = pCounts.length ? Math.round(pCounts.reduce((s, n) => s + n, 0) / pCounts.length) : 0;
  const sentenceCounts = text.split(/[.!?؟。]+/).map(s => words(s).length).filter(Boolean);
  const averageSentenceWords = sentenceCounts.length ? Math.round(sentenceCounts.reduce((s, n) => s + n, 0) / sentenceCounts.length * 10) / 10 : 0;
  const wordCount = words(text).length;
  const keyword = input.targetKeyword?.trim() || null;
  const keywordOccurrences = keyword ? phraseCount(text, keyword) : null;
  const keywordInTitle = keyword && title ? phraseCount(title, keyword) > 0 : null;
  const keywordInH1 = keyword && h1.length ? h1.some(h => phraseCount(h, keyword) > 0) : null;
  const keywordInOpening = keyword ? phraseCount(words(text).slice(0, 100).join(' '), keyword) > 0 : null;
  if (keyword) {
    if (!keywordOccurrences) {
      add('keyword-not-found', 'Content', 'Medium', 'Target keyword not found in text', 'The exact target phrase was not found. Synonyms and semantic equivalents are not evaluated.', 'Target phrase: ' + keyword, 'Check whether the page addresses the target topic naturally; avoid forced repetitions.');
      checks.push(false);
    } else checks.push(true);
    if (type === 'html' && keywordInTitle === false) add('keyword-not-in-title', 'Content', 'Low', 'Target phrase absent from title', 'The exact target phrase was not found in the title.', 'Target phrase: ' + keyword, 'Check that the title clearly describes the target topic.');
    if (type === 'html' && keywordInH1 === false) add('keyword-not-in-h1', 'Content', 'Low', 'Target phrase absent from H1', 'The exact target phrase was not found in the H1.', 'Target phrase: ' + keyword, 'Check that the primary heading accurately reflects the page subject.');
  }
  if (longParagraphCount) add('long-paragraphs', 'Editorial', 'Low', 'Long paragraphs detected', 'Some paragraphs contain more than 100 words. This is an editorial signal, not a ranking factor.', longParagraphCount + ' paragraph(s) exceed 100 words.', 'Split dense sections where that improves readability.');
  if (type === 'html' && h2.length === 0 && wordCount > 500) add('no-h2-long-page', 'Headings', 'Low', 'Long page without H2 headings', 'The extracted text is substantial but no H2 headings were found.', wordCount + ' words; H2 count: 0', 'Use meaningful section headings where they help readers navigate.');

  const evaluated = checks.length;
  const passed = checks.filter(Boolean).length;
  const notes = [];
  if (!keyword) notes.push('No target keyword was supplied; keyword placement checks were skipped.');
  if (type === 'text') notes.push('HTML metadata, heading tags, image attributes and link attributes were not evaluated for plain text input.');
  notes.push('Keyword counts are evidence only; keyword density is not used as a quality score.');

  return {
    inputType: type,
    sourceUrl,
    targetKeyword: keyword,
    summary: {
      wordCount,
      paragraphCount: paragraphs.length,
      headingCount: h1.length + h2.length + h3.length,
      h1Count: h1.length,
      internalLinkCount: links.filter(link => link.internal).length,
      externalLinkCount: links.filter(link => !link.internal).length,
      imageCount: images.length,
      imagesMissingAlt: missingAlt,
      structuredDataBlocks: schemaTypes.size,
    },
    metadata: {
      title, titleLength: title?.length ?? 0,
      metaDescription: description, descriptionLength: description?.length ?? 0,
      canonical, robots, openGraph: og, twitterCards: twitter, hreflang,
      jsonLdTypes: [...schemaTypes].sort(), invalidJsonLdBlocks: invalidJsonLd,
    },
    headings: { h1, h2, h3 },
    links,
    content: {
      keywordOccurrences, keywordInTitle, keywordInH1, keywordInOpening,
      averageParagraphWords, longParagraphCount, averageSentenceWords, notes,
    },
    ruleCoverage: {
      passed, failed: evaluated - passed, evaluated,
      percentage: evaluated ? Math.round(passed / evaluated * 100) : null,
      formula: 'Passed evaluated deterministic checks / total evaluated checks x 100. Internal checklist coverage, not a Google score.',
    },
    findings,
    notEvaluated: [
      ...(type === 'text' ? [
        'HTML metadata, title, description, canonical, robots, heading tags, image attributes and link attributes were not evaluated for plain text input.',
      ] : []),
      'Search intent and SERP similarity.',
      'Semantic topic coverage and entity relationships.',
      'Fact verification, source credibility and currentness of claims.',
      'Real-user Core Web Vitals and browser-rendered JavaScript content.',
      'HTTP status, response headers, robots.txt and sitemap discovery for pasted HTML.',
      'External link reachability and fragment validation.',
    ],
  };
}

export interface SitemapValidationResult {
  locCount: number;
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
  missingLastmodCount: number;
  urls: Array<{ loc: string; valid: boolean; lastmod: string | null; reason?: string }>;
  findings: Array<{ severity: SeoSeverity; issue: string; evidence: string; recommendation: string }>;
}
export function validateSitemapXml(xml: string, expectedHost?: string): SitemapValidationResult {
  const source = xml.slice(0, 2_000_000);
  const findings: SitemapValidationResult['findings'] = [];
  const entries = [...source.matchAll(/<loc\b[^>]*>([\s\S]*?)<\/loc\s*>/gi)];
  const isSitemapIndex = /<sitemapindex\b/i.test(source);
  const blocks = [...source.matchAll(
    isSitemapIndex
      ? /<sitemap\b[^>]*>([\s\S]*?)<\/sitemap\s*>/gi
      : /<url\b[^>]*>([\s\S]*?)<\/url\s*>/gi,
  )];
  const seen = new Set<string>();
  const urls: SitemapValidationResult['urls'] = [];
  let duplicateCount = 0;
  let missingLastmodCount = 0;
  for (let i = 0; i < entries.length && i < 50_000; i++) {
    const loc = decodeEntities(entries[i][1].trim());
    const lastMatch = (blocks[i]?.[1] ?? '').match(/<lastmod\b[^>]*>([\s\S]*?)<\/lastmod\s*>/i);
    const lastmod = lastMatch ? decodeEntities(lastMatch[1].trim()) : null;
    let valid = false;
    let reason: string | undefined;
    try {
      const u = new URL(loc);
      if (!['http:', 'https:'].includes(u.protocol)) reason = 'Unsupported protocol';
      else if (u.username || u.password) reason = 'URL contains credentials';
      else if (expectedHost && u.hostname.toLowerCase() !== expectedHost.toLowerCase()) reason = 'URL host differs from selected site';
      else valid = true;
    } catch { reason = 'Location is not a valid absolute URL'; }
    if (seen.has(loc)) { duplicateCount++; valid = false; reason = reason ? reason + '; duplicate' : 'Duplicate location'; }
    seen.add(loc);
    if (!lastmod) missingLastmodCount++;
    else if (!Number.isFinite(Date.parse(lastmod))) { valid = false; reason = reason ? reason + '; invalid lastmod' : 'Invalid lastmod date'; }
    urls.push({ loc, valid, lastmod, ...(reason ? { reason } : {}) });
  }
  const validCount = urls.filter(x => x.valid).length;
  const invalidCount = urls.length - validCount;
  if (!entries.length) findings.push({ severity: 'Critical', issue: 'No sitemap URL entries found', evidence: 'No <loc> entries were detected in the supplied XML.', recommendation: 'Check that the input is an XML sitemap or sitemap index using the sitemaps.org format.' });
  if (invalidCount) findings.push({ severity: 'High', issue: 'Invalid or duplicate sitemap locations', evidence: invalidCount + ' of ' + urls.length + ' entries failed validation.', recommendation: 'Fix invalid URL values, remove duplicates and ensure locations belong to the intended site.' });
  if (missingLastmodCount) findings.push({ severity: 'Info', issue: 'Optional lastmod is missing', evidence: missingLastmodCount + ' URL entries have no lastmod value.', recommendation: 'Add lastmod only when you can provide the actual last significant modification date; do not generate arbitrary dates.' });
  return { locCount: urls.length, validCount, invalidCount, duplicateCount, missingLastmodCount, urls, findings };
}
