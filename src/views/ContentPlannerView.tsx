/**
 * Content Planner & Briefs Workspace View
 * Editorial pipeline, content briefs, heading outlines, and 1-click Google Drive export
 */
import React, { useState, useMemo } from 'react';
import {
  FileText,
  Plus,
  Search,
  HardDrive,
  ExternalLink,
  Edit2,
  Trash2,
  CheckCircle,
  Clock,
  Sparkles,
  Link,
  BookOpen
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { ContentBrief, ContentStatus, SearchIntent } from '../types/seo.ts';

export const ContentPlannerView: React.FC = () => {
  const {
    contentBriefs,
    activeProject,
    saveContentBrief,
    deleteContentBrief,
    openQuickCreate,
    openDriveExport,
    language,
    isRtl,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedBrief, setSelectedBrief] = useState<ContentBrief | null>(null);

  const projectBriefs = useMemo(
    () => contentBriefs.filter(b => !activeProject || b.projectId === activeProject.id),
    [contentBriefs, activeProject]
  );

  const filtered = projectBriefs.filter(b => {
    const matchSearch =
      search === '' ||
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.primaryKeyword.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || b.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const statuses: ContentStatus[] = [
    'Idea',
    'Research',
    'Brief Ready',
    'Writing',
    'Editing',
    'Approved',
    'Scheduled',
    'Published',
  ];

  const handleExportBriefToDrive = (brief: ContentBrief) => {
    const markdownContent = `# ${brief.title}
**Target URL:** ${brief.targetUrl}
**Primary Keyword:** ${brief.primaryKeyword}
**Secondary Keywords:** ${brief.secondaryKeywords}
**Search Intent:** ${brief.searchIntent}
**Content Type:** ${brief.contentType}
**Status:** ${brief.status} | **Due Date:** ${brief.dueDate || 'N/A'}

---
## Questions to Answer
${brief.questionsToAnswer || 'N/A'}

## Heading Outline
${brief.outline || 'N/A'}

## Internal Link Suggestions
${brief.internalLinkSuggestions || 'N/A'}

## Editorial Notes
${brief.editorialNotes || 'N/A'}

---
*Exported from SEO Workspace via Google Workspace Drive API*
`;

    openDriveExport({
      title: `Content_Brief_${brief.title.replace(/[^a-zA-Z0-9_\u0600-\u06FF]/g, '_')}.md`,
      content: markdownContent,
      mimeType: 'text/markdown',
    });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <h1 className="text-lg font-bold text-foreground">
            {language === 'fa' ? 'برنامه‌ریز و بریف‌های محتوا' : 'Content Planner & Editorial Briefs'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'fa'
              ? 'تولید ساختار مقالات، سرفصل‌های H2/H3، سوالات کاربران و خروجی مستقیم به گوگل درایو'
              : 'Content briefs with headings, target queries, internal linking recommendations & Drive export.'}
          </p>
        </div>

        <button
          onClick={() => openQuickCreate('brief')}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded text-xs font-medium shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{language === 'fa' ? 'بریف جدید' : 'New Content Brief'}</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-3 p-3 bg-card border border-border rounded-lg shadow-xs">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute start-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={language === 'fa' ? 'جستجوی بریف یا کلمه...' : 'Search briefs or keywords...'}
              className="w-full ps-8 pe-3 py-1.5 text-xs bg-background border border-border rounded focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="text-xs bg-background border border-border rounded px-2.5 py-1.5 focus:outline-none"
          >
            <option value="all">{language === 'fa' ? 'همه وضعیت‌ها' : 'All Statuses'}</option>
            {statuses.map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid of Briefs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(brief => (
          <div
            key={brief.id}
            className="p-4 rounded-lg bg-card border border-border hover:border-primary/40 transition-all shadow-xs flex flex-col justify-between space-y-3"
          >
            <div>
              <div className="flex items-center justify-between text-[11px] mb-1.5">
                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-primary/10 text-primary">
                  {brief.contentType}
                </span>
                <span className="text-muted-foreground font-mono">{brief.status}</span>
              </div>

              <h3 className="font-bold text-foreground text-sm leading-snug line-clamp-2">
                {brief.title}
              </h3>

              <div className="mt-2 text-xs space-y-1">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <strong>Target:</strong>
                  <span className="text-foreground font-medium">{brief.primaryKeyword}</span>
                </div>
                <div className="text-[11px] text-muted-foreground font-mono dir-ltr truncate">
                  {brief.targetUrl}
                </div>
              </div>

              {brief.outline && (
                <div className="mt-3 p-2 bg-muted/30 rounded border border-border text-[11px] text-muted-foreground line-clamp-3 whitespace-pre-wrap font-mono">
                  {brief.outline}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
              <button
                onClick={() => setSelectedBrief(brief)}
                className="text-primary hover:underline font-medium text-xs flex items-center gap-1"
              >
                <span>{language === 'fa' ? 'مشاهده و ویرایش بریف' : 'View Outline & Brief'}</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleExportBriefToDrive(brief)}
                  className="p-1.5 text-muted-foreground hover:text-primary rounded hover:bg-muted"
                  title="Export Brief to Google Drive"
                >
                  <HardDrive className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => deleteContentBrief(brief.id)}
                  className="p-1.5 text-muted-foreground hover:text-destructive rounded hover:bg-destructive/10"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Brief Detail Modal */}
      {selectedBrief && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-100">
          <div className="relative w-full max-w-2xl bg-card border border-border rounded-lg shadow-2xl p-6 text-foreground max-h-[90vh] flex flex-col text-xs space-y-4">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                  {selectedBrief.contentType} • {selectedBrief.searchIntent}
                </span>
                <h3 className="text-base font-bold text-foreground mt-1">{selectedBrief.title}</h3>
              </div>
              <button
                onClick={() => setSelectedBrief(null)}
                className="p-1 text-muted-foreground hover:text-foreground rounded"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pe-1">
              <div className="grid grid-cols-2 gap-3 bg-muted/20 p-2.5 rounded border border-border">
                <div>
                  <span className="text-muted-foreground block text-[10px]">Primary Keyword:</span>
                  <span className="font-semibold text-foreground">{selectedBrief.primaryKeyword}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">Target URL:</span>
                  <span className="font-mono text-primary dir-ltr truncate block">{selectedBrief.targetUrl}</span>
                </div>
              </div>

              <div>
                <span className="text-muted-foreground font-semibold block mb-1">
                  {language === 'fa' ? 'سرفصل‌ها و ساختار نگارش (H1, H2, H3 Outline):' : 'Heading Outline:'}
                </span>
                <pre className="p-3 bg-background border border-border rounded text-xs font-mono whitespace-pre-wrap text-foreground">
                  {selectedBrief.outline}
                </pre>
              </div>

              <div>
                <span className="text-muted-foreground font-semibold block mb-1">
                  {language === 'fa' ? 'سوالات کلیدی کاربران که باید پاسخ داده شود:' : 'Questions to Answer:'}
                </span>
                <p className="p-2.5 bg-muted/30 rounded border border-border text-foreground leading-relaxed">
                  {selectedBrief.questionsToAnswer}
                </p>
              </div>

              <div>
                <span className="text-muted-foreground font-semibold block mb-1">
                  {language === 'fa' ? 'پیشنهادات لینک‌سازی داخلی:' : 'Internal Link Suggestions:'}
                </span>
                <p className="p-2.5 bg-muted/30 rounded border border-border text-foreground leading-relaxed">
                  {selectedBrief.internalLinkSuggestions}
                </p>
              </div>

              {selectedBrief.editorialNotes && (
                <div>
                  <span className="text-muted-foreground font-semibold block mb-1">
                    {language === 'fa' ? 'نکات تحریریه و مراجع:' : 'Editorial Notes & Sources:'}
                  </span>
                  <p className="p-2.5 bg-muted/30 rounded border border-border text-foreground leading-relaxed">
                    {selectedBrief.editorialNotes}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => handleExportBriefToDrive(selectedBrief)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-muted hover:bg-muted/80 text-foreground border border-border rounded font-medium"
              >
                <HardDrive className="w-3.5 h-3.5 text-primary" />
                <span>{language === 'fa' ? 'ذخیره در گوگل درایو' : 'Export to Google Drive'}</span>
              </button>
              <button
                onClick={() => setSelectedBrief(null)}
                className="px-3.5 py-1.5 bg-primary text-primary-foreground rounded font-medium"
              >
                {language === 'fa' ? 'بستن' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
