/**
 * Global Workspace Search Modal (Cmd+K)
 * Universal search across tasks, keywords, content briefs, audit findings, pages, opportunities & web experience
 */
import React, { useState, useMemo } from 'react';
import {
  Search,
  X,
  CheckSquare,
  KeyRound,
  FileText,
  ShieldAlert,
  Globe,
  Sparkles,
  Layers,
  Image,
  Palette,
  ExternalLink,
  ArrowRight
} from 'lucide-react';
import { useWorkspace, NavigationRoute, WebExperienceSubTab } from '../../context/WorkspaceContext.tsx';

export const GlobalSearchModal: React.FC = () => {
  const {
    isGlobalSearchOpen,
    closeGlobalSearch,
    tasks,
    keywords,
    contentBriefs,
    auditFindings,
    pages,
    opportunities,
    changeRequests,
    visualAssets,
    designRules,
    setActiveRoute,
    language,
    isRtl,
  } = useWorkspace();

  const [query, setQuery] = useState('');

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];

    const q = query.toLowerCase().trim();
    const results: {
      id: string;
      title: string;
      subtitle: string;
      category: string;
      route: NavigationRoute;
      subTab?: WebExperienceSubTab;
      icon: React.ElementType;
      badgeColor: string;
    }[] = [];

    // Search Change Requests
    changeRequests.forEach(cr => {
      if (
        cr.title.toLowerCase().includes(q) ||
        cr.description.toLowerCase().includes(q) ||
        cr.affectedPageUrl?.toLowerCase().includes(q)
      ) {
        results.push({
          id: cr.id,
          title: cr.title,
          subtitle: `${cr.requestType} • Status: ${cr.status}`,
          category: 'Change Request',
          route: 'web-experience',
          subTab: 'change-requests',
          icon: Layers,
          badgeColor: 'bg-primary/10 text-primary',
        });
      }
    });

    // Search Visual Assets
    visualAssets.forEach(va => {
      if (
        va.name.toLowerCase().includes(q) ||
        va.category.toLowerCase().includes(q) ||
        va.altText?.toLowerCase().includes(q)
      ) {
        results.push({
          id: va.id,
          title: va.name,
          subtitle: `${va.category} • ${va.requiredDimensions}`,
          category: 'Visual Asset',
          route: 'web-experience',
          subTab: 'visual-assets',
          icon: Image,
          badgeColor: 'bg-teal-500/10 text-teal-600',
        });
      }
    });

    // Search Tasks
    tasks.forEach(task => {
      if (
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        task.category?.toLowerCase().includes(q)
      ) {
        results.push({
          id: task.id,
          title: task.title,
          subtitle: `${task.category} • Priority: ${task.priority} • Status: ${task.status}`,
          category: 'Task',
          route: 'tasks',
          icon: CheckSquare,
          badgeColor: 'bg-blue-500/10 text-blue-600',
        });
      }
    });

    // Search Keywords
    keywords.forEach(kw => {
      if (
        kw.keyword.toLowerCase().includes(q) ||
        kw.topicCluster.toLowerCase().includes(q) ||
        kw.notes?.toLowerCase().includes(q)
      ) {
        results.push({
          id: kw.id,
          title: kw.keyword,
          subtitle: `Vol: ${kw.searchVolume.toLocaleString()} • Intent: ${kw.searchIntent} • Cluster: ${kw.topicCluster}`,
          category: 'Keyword',
          route: 'keywords',
          icon: KeyRound,
          badgeColor: 'bg-amber-500/10 text-amber-600',
        });
      }
    });

    // Search Content Briefs
    contentBriefs.forEach(cb => {
      if (
        cb.title.toLowerCase().includes(q) ||
        cb.primaryKeyword.toLowerCase().includes(q) ||
        cb.outline.toLowerCase().includes(q)
      ) {
        results.push({
          id: cb.id,
          title: cb.title,
          subtitle: `Target: ${cb.primaryKeyword} • Status: ${cb.status}`,
          category: 'Content Brief',
          route: 'content',
          icon: FileText,
          badgeColor: 'bg-emerald-500/10 text-emerald-600',
        });
      }
    });

    // Search Audit Findings
    auditFindings.forEach(af => {
      if (
        af.title.toLowerCase().includes(q) ||
        af.category.toLowerCase().includes(q) ||
        af.affectedUrl.toLowerCase().includes(q)
      ) {
        results.push({
          id: af.id,
          title: af.title,
          subtitle: `${af.category} • Severity: ${af.severity} • Status: ${af.status}`,
          category: 'Audit Finding',
          route: 'audit',
          icon: ShieldAlert,
          badgeColor: 'bg-red-500/10 text-red-600',
        });
      }
    });

    // Search Pages
    pages.forEach(p => {
      if (
        p.url.toLowerCase().includes(q) ||
        p.titleTag?.toLowerCase().includes(q) ||
        p.primaryKeyword?.toLowerCase().includes(q)
      ) {
        results.push({
          id: p.id,
          title: p.url,
          subtitle: `Type: ${p.pageType} • Status: ${p.httpStatus} • Index: ${p.indexability}`,
          category: 'Page URL',
          route: 'pages',
          icon: Globe,
          badgeColor: 'bg-indigo-500/10 text-indigo-600',
        });
      }
    });

    // Search Opportunities
    opportunities.forEach(opp => {
      if (
        opp.title.toLowerCase().includes(q) ||
        opp.rationale.toLowerCase().includes(q) ||
        opp.source.toLowerCase().includes(q)
      ) {
        results.push({
          id: opp.id,
          title: opp.title,
          subtitle: `Impact: ${opp.potentialImpact} • Priority: ${opp.priority}`,
          category: 'Opportunity',
          route: 'opportunities',
          icon: Sparkles,
          badgeColor: 'bg-purple-500/10 text-purple-600',
        });
      }
    });

    // Search Design Rules
    designRules.forEach(dr => {
      if (
        dr.name.toLowerCase().includes(q) ||
        dr.specification.toLowerCase().includes(q) ||
        dr.category.toLowerCase().includes(q)
      ) {
        results.push({
          id: dr.id,
          title: dr.name,
          subtitle: `${dr.category} • ${dr.specification.slice(0, 50)}...`,
          category: 'Design Rule',
          route: 'web-experience',
          subTab: 'brand-design-system',
          icon: Palette,
          badgeColor: 'bg-neutral-500/10 text-neutral-600',
        });
      }
    });

    return results.slice(0, 15);
  }, [
    query,
    changeRequests,
    visualAssets,
    tasks,
    keywords,
    contentBriefs,
    auditFindings,
    pages,
    opportunities,
    designRules,
  ]);

  if (!isGlobalSearchOpen) return null;

  const handleSelectResult = (item: typeof searchResults[0]) => {
    setActiveRoute(item.route, item.subTab);
    closeGlobalSearch();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-100">
      <div className="relative w-full max-w-2xl bg-popover border border-border rounded-lg shadow-2xl overflow-hidden text-foreground">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
          <Search className="w-5 h-5 text-muted-foreground shrink-0" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={
              language === 'fa'
                ? 'جستجوی پروژه، وظیفه، کلمه کلیدی، درخواست تغییر، رسانه...'
                : 'Search tasks, keywords, content, audits, change requests, assets...'
            }
            className="flex-1 bg-transparent border-0 text-sm focus:outline-none text-foreground placeholder:text-muted-foreground"
            autoFocus
          />
          <button
            onClick={closeGlobalSearch}
            className="p-1 text-muted-foreground hover:text-foreground rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results Body */}
        <div className="max-h-96 overflow-y-auto p-2">
          {query.trim() === '' ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              <p className="font-medium text-foreground mb-1">
                {language === 'fa' ? 'جستجوی هوشمند در کل ورک‌اسپیس' : 'Search anywhere in the workspace'}
              </p>
              <p>
                {language === 'fa'
                  ? 'کلمه کلیدی، عنوان وظیفه، URL صفحه یا درخواست تغییر مورد نظر را تایپ کنید.'
                  : 'Type a keyword, page URL, task name, audit issue, or design change request.'}
              </p>
            </div>
          ) : searchResults.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              {language === 'fa'
                ? `موردی برای "${query}" یافت نشد.`
                : `No results found matching "${query}".`}
            </div>
          ) : (
            <div className="space-y-1">
              <div className="px-2 py-1 text-[10px] uppercase font-semibold text-muted-foreground">
                {language === 'fa' ? `نتایج (${searchResults.length})` : `Results (${searchResults.length})`}
              </div>
              {searchResults.map(result => {
                const Icon = result.icon;
                return (
                  <button
                    key={`${result.category}-${result.id}`}
                    onClick={() => handleSelectResult(result)}
                    className="w-full flex items-center justify-between p-2.5 rounded hover:bg-muted text-start transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded bg-muted text-foreground shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">
                          {result.title}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate font-mono">
                          {result.subtitle}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${result.badgeColor}`}>
                        {result.category}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 bg-muted/30 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
          <span>{language === 'fa' ? 'انتخاب جهت باز کردن' : 'Click result to jump to section'}</span>
          <span className="font-mono">ESC {language === 'fa' ? 'جهت بستن' : 'to close'}</span>
        </div>
      </div>
    </div>
  );
};
