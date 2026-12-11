/**
 * Competitor Research Workspace View
 * Competitor domain analysis, content gaps, and ranking URLs
 */
import React, { useState, useMemo } from 'react';
import {
  Users,
  Plus,
  Search,
  ExternalLink,
  Trash2,
  TrendingDown,
  Globe,
  AlertCircle
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { Competitor } from '../types/seo.ts';

export const CompetitorView: React.FC = () => {
  const {
    competitors,
    activeProject,
    saveCompetitor,
    deleteCompetitor,
    language,
    isRtl,
  } = useWorkspace();

  const [search, setSearch] = useState('');

  const projectCompetitors = useMemo(
    () => competitors.filter(c => !activeProject || c.projectId === activeProject.id),
    [competitors, activeProject]
  );

  const filtered = projectCompetitors.filter(
    c => c.domain.toLowerCase().includes(search.toLowerCase()) || c.notes.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <h1 className="text-lg font-bold text-foreground">
            {language === 'fa' ? 'تحلیل و مانیتورینگ رقبا' : 'Competitor Research & Gap Analysis'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'fa'
              ? 'بررسی دامنه‌های رقیب در نتایج گوگل، شناسایی شکاف محتوایی (Content Gaps) و ویژگی‌های SERP'
              : 'Benchmark competitor domains, capture content gaps, and identify organic weaknesses.'}
          </p>
        </div>

        <button
          onClick={() => {
            const domain = prompt('Competitor Domain (e.g. competitor.com):');
            if (domain) {
              saveCompetitor({
                domain,
                competitorType: 'Direct SERP Competitor',
                market: 'National',
                contentGaps: 'Identified missing subtopics',
                notes: 'Monitored in monthly review',
              });
            }
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded text-xs font-medium shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{language === 'fa' ? 'افزودن رقیب' : 'Add Competitor'}</span>
        </button>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map(comp => (
          <div key={comp.id} className="p-4 rounded-lg bg-card border border-border shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                {comp.competitorType}
              </span>
              <span className="text-muted-foreground font-mono">{comp.market}</span>
            </div>

            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-primary shrink-0" />
              <h3 className="text-base font-bold text-foreground font-mono dir-ltr">{comp.domain}</h3>
            </div>

            <div className="space-y-2 p-2.5 rounded bg-muted/30 border border-border">
              <div>
                <strong className="text-muted-foreground block text-[10px]">Content Gaps (شکاف محتوایی ما نسبت به رقیب):</strong>
                <p className="text-foreground leading-relaxed">{comp.contentGaps || 'None documented.'}</p>
              </div>

              {comp.serpObservations && (
                <div>
                  <strong className="text-muted-foreground block text-[10px]">SERP Observations:</strong>
                  <p className="text-foreground">{comp.serpObservations}</p>
                </div>
              )}
            </div>

            <p className="text-muted-foreground leading-relaxed">{comp.notes}</p>

            <div className="flex items-center justify-end pt-2 border-t border-border">
              <button
                onClick={() => deleteCompetitor(comp.id)}
                className="text-destructive hover:underline text-[11px]"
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
