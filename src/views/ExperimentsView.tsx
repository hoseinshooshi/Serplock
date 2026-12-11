/**
 * SEO Experiments & Change Log View
 * Systematic hypothesis testing, before/after metrics tracking, and change log history
 */
import React, { useState, useMemo } from 'react';
import {
  FlaskConical,
  Plus,
  Search,
  TrendingUp,
  Clock,
  ArrowRight,
  ExternalLink,
  Trash2,
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { Experiment } from '../types/seo.ts';

export const ExperimentsView: React.FC = () => {
  const {
    experiments,
    activeProject,
    saveExperiment,
    deleteExperiment,
    language,
    isRtl,
  } = useWorkspace();

  const [search, setSearch] = useState('');

  const projectExperiments = useMemo(
    () => experiments.filter(e => !activeProject || e.projectId === activeProject.id),
    [experiments, activeProject]
  );

  const filtered = projectExperiments.filter(e => {
    return (
      search === '' ||
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.relatedUrl.toLowerCase().includes(search.toLowerCase()) ||
      e.category.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <h1 className="text-lg font-bold text-foreground">
            {language === 'fa' ? 'آزمایش‌های سئو و تاریخچه تغییرات' : 'SEO Experiments & Change Log'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'fa'
              ? 'ثبت فرضیات سئو، مقایسه تگ‌ها و محتوای قبل و بعد، و ارزیابی تأثیر دقیق بدون ادعای غیرواقعی علیت'
              : 'Log metadata revisions, content updates, and measure outcome before vs after evaluation.'}
          </p>
        </div>

        <button
          onClick={() => {
            const title = prompt('Experiment Title:');
            const url = prompt('Target URL:');
            if (title && url) {
              saveExperiment({
                title,
                relatedUrl: url,
                category: 'Title & Meta',
                hypothesis: 'Improve CTR on target commercial query',
                previousValue: 'Original title',
                newValue: 'Optimized CTR title hook',
                outcome: 'Testing',
              });
            }
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded text-xs font-medium shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{language === 'fa' ? 'ثبت آزمایش جدید' : 'New Experiment'}</span>
        </button>
      </div>

      {/* Grid of Experiments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map(exp => (
          <div key={exp.id} className="p-4 rounded-lg bg-card border border-border shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                {exp.category}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  exp.outcome === 'Positive'
                    ? 'bg-emerald-500/10 text-emerald-600'
                    : exp.outcome === 'Negative'
                    ? 'bg-destructive/10 text-destructive'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {exp.outcome}
              </span>
            </div>

            <h3 className="text-sm font-bold text-foreground">{exp.title}</h3>

            <div className="text-[11px] text-primary font-mono dir-ltr truncate">
              {exp.relatedUrl}
            </div>

            <div className="p-2.5 rounded bg-muted/30 border border-border space-y-2">
              <div>
                <strong className="text-muted-foreground block text-[10px]">Hypothesis:</strong>
                <p className="text-foreground">{exp.hypothesis}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border">
                <div>
                  <span className="text-[10px] text-muted-foreground block">Before (Previous):</span>
                  <span className="font-mono text-[11px] text-foreground truncate block">{exp.previousValue}</span>
                </div>
                <div>
                  <span className="text-[10px] text-primary font-medium block">After (New):</span>
                  <span className="font-mono text-[11px] text-foreground truncate block">{exp.newValue}</span>
                </div>
              </div>
            </div>

            {exp.metricsSummary && (
              <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-200 text-[11px]">
                <strong>Outcome Measurement:</strong> {exp.metricsSummary}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-border text-[10px] text-muted-foreground">
              <span>Applied: {exp.implementationDate}</span>
              <button
                onClick={() => deleteExperiment(exp.id)}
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
