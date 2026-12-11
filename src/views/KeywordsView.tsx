/**
 * Keyword Research Database View
 * Table, intent clusters, difficulty scoring, cannibalization alerts, and CSV Import/Export
 */
import React, { useState, useMemo } from 'react';
import {
  KeyRound,
  Plus,
  Search,
  Upload,
  Download,
  AlertTriangle,
  ExternalLink,
  Trash2,
  Edit2,
  TrendingUp,
  Tag,
  CheckCircle2,
  Layers
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { Keyword, SearchIntent, KeywordPriority } from '../types/seo.ts';

export const KeywordsView: React.FC = () => {
  const {
    keywords,
    activeProject,
    saveKeyword,
    deleteKeyword,
    importKeywords,
    openQuickCreate,
    language,
    isRtl,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [intentFilter, setIntentFilter] = useState('all');
  const [clusterFilter, setClusterFilter] = useState('all');
  const [selectedKw, setSelectedKw] = useState<Keyword | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [csvContent, setCsvContent] = useState('');

  const projectKeywords = useMemo(
    () => keywords.filter(k => !activeProject || k.projectId === activeProject.id),
    [keywords, activeProject]
  );

  const clusters = useMemo(() => {
    const set = new Set<string>();
    projectKeywords.forEach(k => {
      if (k.topicCluster) set.add(k.topicCluster);
    });
    return Array.from(set);
  }, [projectKeywords]);

  const filtered = projectKeywords.filter(k => {
    const matchSearch =
      search === '' ||
      k.keyword.toLowerCase().includes(search.toLowerCase()) ||
      k.targetUrl?.toLowerCase().includes(search.toLowerCase());
    const matchIntent = intentFilter === 'all' || k.searchIntent === intentFilter;
    const matchCluster = clusterFilter === 'all' || k.topicCluster === clusterFilter;
    return matchSearch && matchIntent && matchCluster;
  });

  // Cannibalization check: multiple keywords targeting the exact same URL with high difficulty
  const cannibalizationMap = useMemo(() => {
    const map = new Map<string, Keyword[]>();
    projectKeywords.forEach(k => {
      if (k.targetUrl) {
        const arr = map.get(k.targetUrl) || [];
        arr.push(k);
        map.set(k.targetUrl, arr);
      }
    });
    return map;
  }, [projectKeywords]);

  const handleExportCsv = () => {
    const headers = ['Keyword', 'SearchIntent', 'TopicCluster', 'SearchVolume', 'Difficulty', 'CPC', 'TargetUrl', 'Priority', 'Status'];
    const rows = filtered.map(k => [
      `"${k.keyword.replace(/"/g, '""')}"`,
      k.searchIntent,
      `"${k.topicCluster}"`,
      k.searchVolume,
      k.keywordDifficulty,
      k.cpc,
      `"${k.targetUrl || ''}"`,
      k.priority,
      k.researchStatus,
    ]);
    const csvString = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `keywords_${activeProject?.domain || 'export'}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvContent.trim()) return;

    const lines = csvContent.trim().split('\n');
    const imported: Partial<Keyword>[] = [];

    // Simple line parsing
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || (i === 0 && line.toLowerCase().includes('keyword'))) continue;

      const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
      if (cols[0]) {
        imported.push({
          keyword: cols[0],
          searchIntent: (cols[1] as SearchIntent) || 'Commercial',
          topicCluster: cols[2] || 'Imported',
          searchVolume: Number(cols[3]) || 1000,
          keywordDifficulty: Number(cols[4]) || 30,
          cpc: Number(cols[5]) || 0.5,
          targetUrl: cols[6] || '',
          priority: 'Medium',
          researchStatus: 'Identified',
          dataSource: 'CSV Import',
        });
      }
    }

    if (imported.length > 0) {
      await importKeywords(imported);
      setIsImportModalOpen(false);
      setCsvContent('');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <h1 className="text-lg font-bold text-foreground">
            {language === 'fa' ? 'پایگاه داده کلمات کلیدی' : 'Keyword Research Database'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'fa'
              ? 'دسته‌بندی کلمات کلیدی، قصد جستجو، حجم و سختی، بررسی هم‌خواری (Cannibalization) و خروجی CSV'
              : 'Clustered keyword bank with intent mapping, search volume, KD, cannibalization alerts, and CSV.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-border bg-card hover:bg-muted rounded text-xs font-medium transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-muted-foreground" />
            <span>{language === 'fa' ? 'ورود فایل CSV' : 'Import CSV'}</span>
          </button>
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-border bg-card hover:bg-muted rounded text-xs font-medium transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-muted-foreground" />
            <span>{language === 'fa' ? 'خروجی CSV' : 'Export'}</span>
          </button>
          <button
            onClick={() => openQuickCreate('keyword')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded text-xs font-medium shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'کلمه جدید' : 'New Keyword'}</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-card border border-border rounded-lg shadow-xs">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute start-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={language === 'fa' ? 'جستجوی عبارت کلیدی...' : 'Search keywords...'}
              className="w-full ps-8 pe-3 py-1.5 text-xs bg-background border border-border rounded focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <select
            value={intentFilter}
            onChange={e => setIntentFilter(e.target.value)}
            className="text-xs bg-background border border-border rounded px-2.5 py-1.5 focus:outline-none"
          >
            <option value="all">{language === 'fa' ? 'همه مقاصد' : 'All Intents'}</option>
            <option value="Commercial">Commercial</option>
            <option value="Transactional">Transactional</option>
            <option value="Informational">Informational</option>
            <option value="Navigational">Navigational</option>
          </select>

          <select
            value={clusterFilter}
            onChange={e => setClusterFilter(e.target.value)}
            className="text-xs bg-background border border-border rounded px-2.5 py-1.5 focus:outline-none"
          >
            <option value="all">{language === 'fa' ? 'همه کلاسترها' : 'All Clusters'}</option>
            {clusters.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="text-xs text-muted-foreground font-mono">
          {filtered.length} {language === 'fa' ? 'کلمه کلیدی' : 'keywords'}
        </div>
      </div>

      {/* Keywords Table */}
      <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="px-4 py-3">{language === 'fa' ? 'عبارت کلیدی' : 'Keyword'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'قصد (Intent)' : 'Intent'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'کلاستر' : 'Topic Cluster'}</th>
                <th className="px-3 py-3 text-end">{language === 'fa' ? 'حجم ماهانه' : 'Volume'}</th>
                <th className="px-3 py-3 text-end">{language === 'fa' ? 'سختی (KD)' : 'KD'}</th>
                <th className="px-3 py-3 text-end">{language === 'fa' ? 'CPC' : 'CPC'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'صفحه هدف' : 'Target URL'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'اولویت' : 'Priority'}</th>
                <th className="px-3 py-3 text-end">{language === 'fa' ? 'اقدامات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">
                    {language === 'fa' ? 'کلمه‌ای یافت نشد.' : 'No keywords found.'}
                  </td>
                </tr>
              ) : (
                filtered.map(kw => {
                  const hasCannibalization = kw.targetUrl && (cannibalizationMap.get(kw.targetUrl)?.length || 0) > 1;

                  return (
                    <tr key={kw.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-semibold text-foreground">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedKw(kw)}
                            className="hover:text-primary text-start"
                          >
                            {kw.keyword}
                          </button>
                          {hasCannibalization && (
                            <span
                              title="Multiple keywords target the same URL (Check cannibalization)"
                              className="p-0.5 rounded bg-amber-500/10 text-amber-600"
                            >
                              <AlertTriangle className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                            kw.searchIntent === 'Transactional'
                              ? 'bg-emerald-500/10 text-emerald-700'
                              : kw.searchIntent === 'Commercial'
                              ? 'bg-blue-500/10 text-blue-700'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {kw.searchIntent}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                        {kw.topicCluster}
                      </td>
                      <td className="px-3 py-3 text-end whitespace-nowrap font-mono font-medium text-foreground">
                        {kw.searchVolume.toLocaleString()}
                      </td>
                      <td className="px-3 py-3 text-end whitespace-nowrap">
                        <span
                          className={`font-mono text-xs font-semibold ${
                            kw.keywordDifficulty > 60
                              ? 'text-destructive'
                              : kw.keywordDifficulty > 40
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                          }`}
                        >
                          {kw.keywordDifficulty}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-end whitespace-nowrap font-mono text-muted-foreground">
                        ${kw.cpc.toFixed(2)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap font-mono text-[11px] dir-ltr text-muted-foreground truncate max-w-xs">
                        {kw.targetUrl ? (
                          <a href={kw.targetUrl} target="_blank" rel="noreferrer" className="hover:text-primary truncate block">
                            {kw.targetUrl}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-muted text-muted-foreground">
                          {kw.priority}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-end whitespace-nowrap">
                        <button
                          onClick={() => deleteKeyword(kw.id)}
                          className="p-1 text-muted-foreground hover:text-destructive rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CSV Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-100">
          <div className="relative w-full max-w-lg bg-card border border-border rounded-lg shadow-xl p-6 text-foreground text-xs space-y-4">
            <h2 className="text-base font-semibold">{language === 'fa' ? 'ورود کلمات کلیدی با CSV' : 'Import Keywords via CSV'}</h2>
            <p className="text-muted-foreground">
              Format: Keyword, SearchIntent, TopicCluster, SearchVolume, KD, CPC, TargetUrl
            </p>
            <form onSubmit={handleImportSubmit} className="space-y-3">
              <textarea
                rows={6}
                value={csvContent}
                onChange={e => setCsvContent(e.target.value)}
                placeholder={`خرید پارکت لمینت,Commercial,Parquet,14000,45,0.85,https://ariafloor.ir/category/parquet\nقیمت کفپوش پی وی سی,Transactional,PVC Vinyl,9500,38,0.60,https://ariafloor.ir/category/pvc-flooring`}
                className="w-full p-2.5 bg-background border border-border rounded font-mono text-xs focus:ring-1 focus:ring-primary focus:outline-none"
              />
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-3 py-1.5 border border-border rounded font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-primary text-primary-foreground rounded font-medium"
                >
                  Import Keywords
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
