export type SeoToolId =
  | 'technical-audit'
  | 'performance'
  | 'keyword-research'
  | 'content-analyzer'
  | 'search-visibility'
  | 'internal-linking'
  | 'competitor-research';

export type SeoToolBaseStatus = 'ready' | 'worker-required' | 'provider-required' | 'existing-integration';

export interface SeoToolSource {
  name: string;
  repository: string;
  url: string;
  license: string;
  integrationType: 'inspired-by' | 'external-api' | 'existing-integration' | 'evaluated-only';
  note: string;
}

export interface SeoToolDefinition {
  id: SeoToolId;
  route: string;
  name: string;
  nameFa: string;
  category: 'technical' | 'content' | 'research' | 'measurement' | 'authority';
  description: string;
  descriptionFa: string;
  baseStatus: SeoToolBaseStatus;
  needsApiKey: boolean;
  possibleExternalCost: boolean;
  sources: SeoToolSource[];
  capabilities: string[];
  unavailableCapabilities: string[];
}

const source = (
  name: string,
  repository: string,
  license: string,
  integrationType: SeoToolSource['integrationType'],
  note: string,
  url?: string,
): SeoToolSource => ({
  name,
  repository,
  url: url || 'https://github.com/' + repository,
  license,
  integrationType,
  note,
});

export const SEO_TOOL_REGISTRY: SeoToolDefinition[] = [
  {
    id: 'technical-audit',
    route: 'seo-tool-technical',
    name: 'Technical SEO Audit',
    nameFa: 'ممیزی فنی سئو',
    category: 'technical',
    description: 'Crawl a verified project website, inspect indexability, metadata, headings, redirects, robots and sitemap coverage.',
    descriptionFa: 'خزش سایت پروژه و بررسی ایندکس‌پذیری، متادیتا، هدینگ‌ها، ریدایرکت‌ها، robots و پوشش سایت‌مپ.',
    baseStatus: 'worker-required',
    needsApiKey: false,
    possibleExternalCost: false,
    sources: [
      source('Open SEO Crawler', 'puneetindersingh/open-seo-crawler', 'MIT', 'inspired-by', 'No source files copied; crawl checks and polite-crawling behavior were independently implemented.'),
      source('FreeCrawl SEO Tool', 'kemalai/FreeCrawl-SEO-Tool', 'MIT', 'evaluated-only', 'Reviewed as a feature reference; Electron and SQLite application code is not included.'),
      source('SEO Audits Toolkit', 'StanGirard/seo-audits-toolkit', 'No license found', 'evaluated-only', 'No source code copied; an explicit repository license was not found.'),
      source('Black SEO Analyzer', 'sethblack/black-seo-analyzer', 'Custom LSOL', 'evaluated-only', 'Not copied; the repository uses a custom paid ownership license and separate model notices.'),
      source('SEO Lighthouse Multiple URLs', 'sundios/SEO-Lighthouse-Multiple-URLs', 'No license found', 'evaluated-only', 'No source code copied; PageSpeed is called through the official API instead.'),
    ],
    capabilities: ['robots.txt-aware crawl', 'page metadata and headings', 'HTTP status and redirect chains', 'duplicate title/description checks', 'sitemap coverage candidates'],
    unavailableCapabilities: ['JavaScript rendering', 'external link reachability', 'very large crawls beyond configured worker caps'],
  },
  {
    id: 'performance',
    route: 'seo-tool-performance',
    name: 'Performance & Core Web Vitals',
    nameFa: 'سرعت و Core Web Vitals',
    category: 'technical',
    description: 'Run a single-URL Lighthouse test through the official Google PageSpeed Insights API.',
    descriptionFa: 'اجرای تست Lighthouse برای یک URL با API رسمی Google PageSpeed Insights.',
    baseStatus: 'provider-required',
    needsApiKey: true,
    possibleExternalCost: false,
    sources: [
      source('PageSpeed Insights API', 'Google PageSpeed Insights API', 'Google API Terms', 'external-api', 'Official Google API; a server-side API key and Google quota are required by this workspace configuration.', 'https://developers.google.com/speed/docs/insights/v5/reference/pagespeedapi/runpagespeed'),
      source('SEO Lighthouse Multiple URLs', 'sundios/SEO-Lighthouse-Multiple-URLs', 'No license found', 'evaluated-only', 'No code copied; this repository did not expose a license grant.'),
    ],
    capabilities: ['mobile and desktop single-URL test', 'Performance, Accessibility, Best Practices and SEO categories', 'LCP, CLS and available CrUX field metrics'],
    unavailableCapabilities: ['multi-URL batch jobs on Vercel', 'metrics not present in the PageSpeed response'],
  },
  {
    id: 'keyword-research',
    route: 'seo-tool-keywords',
    name: 'Keyword Research',
    nameFa: 'تحقیق کلمات کلیدی',
    category: 'research',
    description: 'Request real keyword suggestions and metrics from one optional DataForSEO provider.',
    descriptionFa: 'دریافت پیشنهاد و دادهٔ واقعی کلمات کلیدی از یک اتصال اختیاری DataForSEO.',
    baseStatus: 'provider-required',
    needsApiKey: true,
    possibleExternalCost: true,
    sources: [
      source('OpenSEO', 'every-app/open-seo', 'MIT', 'inspired-by', 'No source files copied; its server-side provider and cost-metering pattern informed the adapter.'),
      source('SEOToolSuite', 'nitishkgupta/seotoolsuite', 'MIT', 'evaluated-only', 'Compared feature coverage; no app or provider code copied.'),
      source('Nebula Keyword Researcher', 'eneiromatos/NebulaKeywordResearcher', 'AGPL-3.0', 'evaluated-only', 'Not copied; AGPL obligations were not accepted for this product.'),
    ],
    capabilities: ['long-tail keyword suggestions', 'search volume when returned', 'CPC and competition when returned', 'provider-reported request cost'],
    unavailableCapabilities: ['metrics omitted by the provider database', 'SERP similarity clustering without SERP data'],
  },
  {
    id: 'content-analyzer',
    route: 'seo-tool-content',
    name: 'Content SEO Analyzer',
    nameFa: 'تحلیل محتوای سئو',
    category: 'content',
    description: 'Analyze pasted HTML or text for measurable metadata, headings, links, images, structured data and keyword placement.',
    descriptionFa: 'تحلیل HTML یا متن از نظر متادیتا، هدینگ، لینک، تصویر، دادهٔ ساختاریافته و جایگاه کلمهٔ کلیدی.',
    baseStatus: 'ready',
    needsApiKey: false,
    possibleExternalCost: false,
    sources: [
      source('Awesome SEO Writing Skill', 'flaqai/Awesome_SEO_Writing_Skill', 'MIT', 'inspired-by', 'No templates or scripts copied; the deterministic/evidence-first review approach was used as a design reference.'),
      source('SeoTags', 'mjebrahimi/SeoTags', 'MIT', 'evaluated-only', 'C# tag-generation library reviewed for metadata/schema terminology; no code imported.'),
      source('ContentSwift', 'hilmanski/contentswift', 'No license found', 'evaluated-only', 'No source code copied; README describes an experimental personal-use project.'),
    ],
    capabilities: ['HTML metadata and heading extraction', 'Open Graph, Twitter and JSON-LD parsing', 'image alt and link relationship analysis', 'target-keyword placement evidence', 'deterministic rule coverage'],
    unavailableCapabilities: ['SERP-based intent and competitor content gaps', 'semantic entity coverage and fact checking', 'browser-rendered JavaScript inspection'],
  },
  {
    id: 'search-visibility',
    route: 'seo-tool-visibility',
    name: 'Search Console & Visibility',
    nameFa: 'سرچ کنسول و میزان دیده‌شدن',
    category: 'measurement',
    description: 'Reuse the existing Google Search Console connection and calculate a transparent, user-configurable keyword visibility ratio.',
    descriptionFa: 'استفاده از اتصال فعلی سرچ کنسول و محاسبهٔ شاخص شفاف و قابل تنظیم دیده‌شدن کلمات کلیدی.',
    baseStatus: 'existing-integration',
    needsApiKey: false,
    possibleExternalCost: false,
    sources: [
      source('Google Visibility Score', 'sundios/google-visibility-score', 'No license found', 'evaluated-only', 'The published formula description was reviewed; no code or workbook copied.'),
    ],
    capabilities: ['existing GSC OAuth and properties', 'clicks, impressions, CTR and average position', 'volume-weighted CTR-based visibility with provenance labels'],
    unavailableCapabilities: ['volume for keywords that do not have a user or provider-supplied value', 'queries outside the selected GSC property/date range'],
  },
  {
    id: 'internal-linking',
    route: 'seo-tool-linking',
    name: 'Internal Linking & Sitemap',
    nameFa: 'لینک‌سازی داخلی و سایت‌مپ',
    category: 'technical',
    description: 'Inspect links from supplied HTML and validate an uploaded or pasted XML sitemap. Whole-site graphs require the SEO Worker.',
    descriptionFa: 'بررسی لینک‌های HTML و اعتبارسنجی XML سایت‌مپ؛ گراف کامل سایت به Worker نیاز دارد.',
    baseStatus: 'ready',
    needsApiKey: false,
    possibleExternalCost: false,
    sources: [
      source('Linkinator', 'JustinBeckwith/linkinator', 'MIT', 'evaluated-only', 'Preferred future link-reachability library; not bundled as a dependency in this release.'),
      source('Sitemap Generator', 'nkrusch/sitemap-generator', 'MIT', 'evaluated-only', 'Browser extension reviewed; no code imported.'),
      source('Open SEO Crawler', 'puneetindersingh/open-seo-crawler', 'MIT', 'inspired-by', 'Sitemap-vs-crawl coverage concepts only; no source files copied.'),
    ],
    capabilities: ['single-document internal/external link extraction', 'anchor text review', 'sitemap URL, duplicate and lastmod validation'],
    unavailableCapabilities: ['live broken-link and fragment checking', 'full-site orphan/depth graph until worker crawl completes'],
  },
  {
    id: 'competitor-research',
    route: 'seo-tool-competitors',
    name: 'Backlink & Competitor Research',
    nameFa: 'تحلیل رقبا و بک‌لینک',
    category: 'authority',
    description: 'External competitor and backlink data is kept separate from first-party Search Console metrics.',
    descriptionFa: 'دادهٔ رقبا و بک‌لینک از داده‌های سرچ کنسول سایت خودتان جدا نگه داشته می‌شود.',
    baseStatus: 'provider-required',
    needsApiKey: true,
    possibleExternalCost: true,
    sources: [
      source('OpenSEO', 'every-app/open-seo', 'MIT', 'inspired-by', 'Provider integration approach only; no code copied.'),
      source('SEOToolSuite', 'nitishkgupta/seotoolsuite', 'MIT', 'evaluated-only', 'Competitor/backlink feature coverage reviewed; no code copied.'),
      source('SEO Tools API', 'oguzhan18/seo-tools-api', 'UNLICENSED', 'evaluated-only', 'No code copied; package.json marks the package UNLICENSED.'),
    ],
    capabilities: [],
    unavailableCapabilities: ['domain overview', 'competitor keywords and keyword gap', 'backlink overview and referring domains', 'traffic estimates'],
  },
];

export const SEO_TOOL_BY_ROUTE = Object.fromEntries(
  SEO_TOOL_REGISTRY.map((tool) => [tool.route, tool]),
) as Record<string, SeoToolDefinition | undefined>;

export const SEO_TOOL_SOURCES = SEO_TOOL_REGISTRY.flatMap((tool) =>
  tool.sources.map((item) => ({ ...item, toolId: tool.id, toolName: tool.name })),
);
