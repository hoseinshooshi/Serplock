# Third-Party Notices

This file distinguishes source-code use from reference-only evaluation. A GitHub link is not itself a license grant. Repositories marked **Evaluated only** or **Not used** were inspected, but their source code was not copied into Serplock.

## Sources used or referenced by SEO Tools

| Name | Repository / provider | License | Use in Serplock | Attribution / notes |
|---|---|---|---|---|
| Open SEO Crawler | https://github.com/puneetindersingh/open-seo-crawler | MIT | Inspired by | No source files copied. Serplock's crawler worker is an independent implementation informed by the documented crawl checks, robots handling and host pacing concepts. |
| OpenSEO | https://github.com/every-app/open-seo | MIT | Inspired by | No source files copied. Referenced for a server-side provider adapter and transparent per-request cost handling. Copyright Ben Senescu (2026) applies to that upstream project, not to Serplock's new implementation. |
| Awesome SEO Writing Skill | https://github.com/flaqai/Awesome_SEO_Writing_Skill | MIT | Inspired by | No templates or scripts copied. Used as a reference for separating deterministic checks, semantic review and evidence-based fact review. Copyright Flaq AI (2026) applies to upstream files. |
| Google PageSpeed Insights API | https://developers.google.com/speed/docs/insights/v5/reference/pagespeedapi/runpagespeed | Google API terms | External API | API response data is obtained from Google at runtime. Server-side API key only; Google API quotas and terms apply. |
| Google Search Console API | https://developers.google.com/webmaster-tools | Google API terms | Existing integration reused | Existing Serplock OAuth and encrypted token vault are reused; no duplicate OAuth integration is added here. |
| Google Autocomplete | https://www.google.com/ | Google service terms | External service endpoint | Uses Google's public, undocumented autocomplete suggestion endpoint without an API key or per-request provider billing. Suggestions are not search-volume or CPC metrics; the endpoint may be rate-limited or changed by Google. |

## Evaluated repositories — no source code copied

| Repository | Owner / author | Declared license found | Decision |
|---|---|---|---|
| https://github.com/sundios/SEO-Lighthouse-Multiple-URLs | Sundios / contributors | No license file/metadata found | Not copied; official PageSpeed API used directly |
| https://github.com/nkrusch/sitemap-generator | nkrusch | MIT | Evaluated only; browser-extension code not transplanted |
| https://github.com/kemalai/FreeCrawl-SEO-Tool | Kemal Acar | MIT | Evaluated only; Electron/SQLite workspace not transplanted |
| https://github.com/StanGirard/seo-audits-toolkit | Stan Girard | No explicit repository license found | Not copied |
| https://github.com/JustinBeckwith/linkinator | Justin Beckwith / contributors | MIT | Evaluated as the preferred future broken-link library; no package/source copied in the initial integration |
| https://github.com/oguzhan18/seo-tools-api | Oguzhan18 | `UNLICENSED` in package.json | Not copied |
| https://github.com/eneiromatos/NebulaKeywordResearcher | eneiromatos | AGPL-3.0 | Not copied; AGPL obligations were not accepted |
| https://github.com/nitishkgupta/seotoolsuite | Nitish K. Gupta | MIT | Evaluated only; no UI or provider code copied |
| https://github.com/sundios/google-visibility-score | Sundios / contributors | No license file/metadata found | Methodology reference only; no code or spreadsheet copied |
| https://github.com/sethblack/black-seo-analyzer | Seth Black / Fiscus Technology, LLC | Custom LSOL license; separate model notices | Not copied; paid/custom license is not treated as permissive open source |
| https://github.com/hilmanski/contentswift | hilmanski | No license file/metadata found | Not copied; README also describes the project as under heavy development/not production |
| https://github.com/mjebrahimi/SeoTags | Mohammad Javad Ebrahimi | MIT | Evaluated only; C# ASP.NET tag-generation package not imported |

## Direct code / package integrations

No source files from the evaluated repositories above have been vendored into the initial Serplock SEO Tools implementation. No repository copyright or LICENSE file is removed or modified. If a later change vendors code or adds a package such as Linkinator, that change must add the exact upstream LICENSE and copyright text, pin the exact upstream version/commit, record the imported files and update this notice before merging.

## Current application dependencies

The existing Serplock dependency inventory is maintained in `package.json` and `bun.lock`. The SEO Tools additions in this change do not add a new npm dependency. Existing project dependencies retain their respective upstream licenses and are not relicensed by this notice.

## Data and provider attribution

- PageSpeed results originate from Google's PageSpeed Insights/Lighthouse API; metric availability depends on the returned response and CrUX coverage.
- Search Console metrics originate from the signed-in user's existing Google Search Console property.
- Keyword ideas originate from Google's public Autocomplete suggestion endpoint; this source does not return search volume, CPC, competition or keyword difficulty. First-party query clicks, impressions, CTR and average position originate from the signed-in user's Search Console property.
- Search-volume, CTR-model and visibility outputs must retain their data-source labels; an internal visibility ratio is not an official Google metric.
