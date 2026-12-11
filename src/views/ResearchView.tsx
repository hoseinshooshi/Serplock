/**
 * Research & Knowledge Base View
 * Universal capture inbox, SERP analysis, and competitor investigations
 */
import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Tag,
  Trash2,
  ExternalLink,
  Inbox,
  Lightbulb
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { ResearchNote, ResearchType } from '../types/seo.ts';

export const ResearchView: React.FC = () => {
  const {
    researchNotes,
    activeProject,
    saveResearchNote,
    deleteResearchNote,
    language,
    isRtl,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [quickInboxText, setQuickInboxText] = useState('');

  const projectNotes = useMemo(
    () => researchNotes.filter(r => !activeProject || r.projectId === activeProject.id),
    [researchNotes, activeProject]
  );

  const filtered = projectNotes.filter(
    n => n.title.toLowerCase().includes(search.toLowerCase()) || n.summary.toLowerCase().includes(search.toLowerCase())
  );

  const handleQuickCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInboxText.trim()) return;

    await saveResearchNote({
      title: quickInboxText.trim().slice(0, 50),
      summary: quickInboxText.trim(),
      detailedNotes: quickInboxText.trim(),
      researchType: 'General Note',
      tags: 'Inbox',
    });
    setQuickInboxText('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <h1 className="text-lg font-bold text-foreground">
            {language === 'fa' ? 'پایگاه دانش و پژوهش‌های سئو' : 'Research & Knowledge Base'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'fa'
              ? 'مستندسازی مطالعات SERP، تحلیل رقبا، یادداشت‌های فنی و اینباکس ثبت سریع ایده‌ها'
              : 'SERP studies, competitor observations, and universal inbox for instant idea capture.'}
          </p>
        </div>
      </div>

      {/* Universal Quick Capture Inbox Bar */}
      <div className="p-3.5 rounded-lg bg-card border border-border shadow-xs space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <Inbox className="w-4 h-4 text-primary" />
          <span>{language === 'fa' ? 'اینباکس ثبت سریع ایده یا نکته پژوهشی:' : 'Universal Quick Capture Inbox:'}</span>
        </div>
        <form onSubmit={handleQuickCapture} className="flex gap-2">
          <input
            type="text"
            value={quickInboxText}
            onChange={e => setQuickInboxText(e.target.value)}
            placeholder={
              language === 'fa'
                ? 'ایده، نکته SERP یا مشاهده جدید را بنویسید و اینتر بزنید...'
                : 'Jot down an unclassified SEO observation, competitor move, or idea...'
            }
            className="flex-1 px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
          />
          <button
            type="submit"
            className="px-3.5 py-2 bg-primary text-primary-foreground rounded text-xs font-medium hover:bg-primary/90 shrink-0"
          >
            {language === 'fa' ? 'ثبت سریع' : 'Capture'}
          </button>
        </form>
      </div>

      {/* Grid of Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map(note => (
          <div key={note.id} className="p-4 rounded-lg bg-card border border-border shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                {note.researchType}
              </span>
              <span className="text-muted-foreground font-mono text-[10px]">
                {note.createdAt ? note.createdAt.slice(0, 10) : ''}
              </span>
            </div>

            <h3 className="text-sm font-bold text-foreground">{note.title}</h3>

            <p className="text-xs text-muted-foreground leading-relaxed">
              {note.summary}
            </p>

            {note.detailedNotes && note.detailedNotes !== note.summary && (
              <div className="p-2.5 rounded bg-muted/30 border border-border text-[11px] text-foreground leading-relaxed">
                {note.detailedNotes}
              </div>
            )}

            {note.decision && (
              <div className="p-2 rounded bg-primary/5 border border-primary/20 text-foreground text-[11px]">
                <strong>Decision / Next Action:</strong> {note.decision}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-border text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <Tag className="w-3 h-3 text-muted-foreground" />
                <span>{note.tags || 'General'}</span>
              </span>
              <button
                onClick={() => deleteResearchNote(note.id)}
                className="text-destructive hover:underline"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
