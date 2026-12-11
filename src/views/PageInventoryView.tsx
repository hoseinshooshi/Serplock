/**
 * Page Inventory Database View
 * Central repository of crawled and indexed website URLs with orphan detection
 */
import React, { useState, useMemo } from 'react';
import {
  Globe,
  Plus,
  Search,
  Upload,
  Download,
  AlertTriangle,
  ExternalLink,
  Trash2,
  CheckCircle,
  FileText
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { PageItem } from '../types/seo.ts';

export const PageInventoryView: React.FC = () => {
  const {
    pages,
    activeProject,
    savePageItem,
    deletePageItem,
    importPages,
    language,
    isRtl,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [indexFilter, setIndexFilter] = useState('all');

  const projectPages = useMemo(
    () => pages.filter(p => !activeProject || p.projectId === activeProject.id),
    [pages, activeProject]
  );

  const filtered = projectPages.filter(p => {
    const matchSearch =
      search === '' ||
      p.url.toLowerCase().includes(search.toLowerCase()) ||
      p.titleTag?.toLowerCase().includes(search.toLowerCase()) ||
      p.primaryKeyword?.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === 'all' || p.pageType === typeFilter;
    const matchIndex = indexFilter === 'all' || p.indexability === indexFilter;
    return matchSearch && matchType && matchIndex;
  });

  const handleExportCsv = () => {
    const headers = ['URL', 'PageType', 'HttpStatus', 'Indexability', 'PrimaryKeyword', 'Inlinks', 'Outlinks'];
    const rows = filtered.map(p => [
      `"${p.url}"`,
      p.pageType,
      p.httpStatus,
      p.indexability,
      `"${p.primaryKeyword || ''}"`,
      p.inlinksCount,
      p.outlinksCount,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `page_inventory_${activeProject?.domain || 'export'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <h1 className="text-lg font-bold text-foreground">
            {language === 'fa' ? 'موجودی و فهرست صفحات سایت' : 'Page Inventory & URL Catalog'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'fa'
              ? 'پایگاه مرکزی تمام URLها، وضعیت ایندکس‌پذیری، تگ کنونیکال و شناسایی صفحات یتیم (Orphan)'
              : 'Central database of indexed URLs, status codes, canonical validation & inlink depth.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-border bg-card hover:bg-muted rounded text-xs font-medium transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-muted-foreground" />
            <span>{language === 'fa' ? 'خروجی CSV' : 'Export CSV'}</span>
          </button>
          <button
            onClick={() => {
              const url = prompt('Enter page URL:');
              if (url) {
                savePageItem({ url, pageType: 'Landing', httpStatus: 200, indexability: 'Indexable' });
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded text-xs font-medium shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'افزودن URL' : 'Add URL'}</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex items-center justify-between gap-3 p-3 bg-card border border-border rounded-lg shadow-xs">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute start-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={language === 'fa' ? 'جستجوی آدرس یا تایتل...' : 'Search URLs or title tags...'}
              className="w-full ps-8 pe-3 py-1.5 text-xs bg-background border border-border rounded focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            className="text-xs bg-background border border-border rounded px-2.5 py-1.5 focus:outline-none"
          >
            <option value="all">{language === 'fa' ? 'همه انواع صفحه' : 'All Page Types'}</option>
            <option value="Homepage">Homepage</option>
            <option value="Category">Category</option>
            <option value="Product">Product</option>
            <option value="Article">Article</option>
          </select>

          <select
            value={indexFilter}
            onChange={e => setIndexFilter(e.target.value)}
            className="text-xs bg-background border border-border rounded px-2.5 py-1.5 focus:outline-none"
          >
            <option value="all">{language === 'fa' ? 'همه وضعیت‌های ایندکس' : 'All Indexability'}</option>
            <option value="Indexable">Indexable</option>
            <option value="Noindex">Noindex</option>
            <option value="Canonicalized">Canonicalized</option>
          </select>
        </div>

        <div className="text-xs text-muted-foreground font-mono">
          {filtered.length} {language === 'fa' ? 'صفحه' : 'URLs'}
        </div>
      </div>

      {/* Pages Table */}
      <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="px-4 py-3">{language === 'fa' ? 'آدرس صفحه (URL)' : 'URL & Title Tag'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'نوع' : 'Type'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'کد وضعیت' : 'HTTP'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'ایندکس‌پذیری' : 'Indexability'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'کلمه هدف' : 'Primary KW'}</th>
                <th className="px-3 py-3 text-end">{language === 'fa' ? 'لینک‌های ورودی' : 'Inlinks'}</th>
                <th className="px-3 py-3 text-end">{language === 'fa' ? 'اقدامات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(page => {
                const isOrphan = page.inlinksCount === 0;

                return (
                  <tr key={page.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <a
                          href={page.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-foreground hover:text-primary font-mono dir-ltr truncate max-w-sm block"
                        >
                          {page.url}
                        </a>
                        {isOrphan && (
                          <span
                            title="Potentially Orphaned Page: 0 internal inlinks"
                            className="px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-700 text-[10px] font-semibold"
                          >
                            Orphan
                          </span>
                        )}
                      </div>
                      {page.titleTag && (
                        <div className="text-[11px] text-muted-foreground truncate max-w-md mt-0.5">
                          {page.titleTag}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                      {page.pageType}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap font-mono">
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 font-bold">
                        {page.httpStatus}
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                      {page.indexability}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-foreground font-medium">
                      {page.primaryKeyword || '—'}
                    </td>
                    <td className="px-3 py-3 text-end whitespace-nowrap font-mono text-foreground">
                      {page.inlinksCount}
                    </td>
                    <td className="px-3 py-3 text-end whitespace-nowrap">
                      <button
                        onClick={() => deletePageItem(page.id)}
                        className="p-1 text-muted-foreground hover:text-destructive rounded"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
