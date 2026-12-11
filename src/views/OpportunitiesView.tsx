/**
 * SEO Opportunity Pipeline View
 * ICE Prioritization (Impact, Confidence, Effort), Business Value calculation & Convert to Task
 */
import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Plus,
  Search,
  CheckSquare,
  ArrowRight,
  TrendingUp,
  DollarSign,
  Trash2,
  CheckCircle,
  ExternalLink
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { Opportunity, OpportunityStatus } from '../types/seo.ts';

export const OpportunitiesView: React.FC = () => {
  const {
    opportunities,
    activeProject,
    saveOpportunity,
    deleteOpportunity,
    convertOpportunityToTask,
    openQuickCreate,
    language,
    isRtl,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const projectOpps = useMemo(
    () => opportunities.filter(o => !activeProject || o.projectId === activeProject.id),
    [opportunities, activeProject]
  );

  const filtered = projectOpps.filter(o => {
    const matchSearch =
      search === '' ||
      o.title.toLowerCase().includes(search.toLowerCase()) ||
      o.rationale.toLowerCase().includes(search.toLowerCase());
    const matchPriority = priorityFilter === 'all' || o.priority.startsWith(priorityFilter);
    return matchSearch && matchPriority;
  });

  const statuses: OpportunityStatus[] = [
    'Inbox',
    'Investigating',
    'Validated',
    'Planned',
    'In Progress',
    'Completed',
  ];

  const handleConvert = async (opp: Opportunity) => {
    try {
      const taskId = await convertOpportunityToTask(opp.id);
      alert(language === 'fa' ? `فرصت رشد به تسک اجرایی تبدیل شد!` : `Converted to task successfully!`);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <h1 className="text-lg font-bold text-foreground">
            {language === 'fa' ? 'فرصت‌های رشد سئو و افزایش فروش' : 'SEO Opportunity Management'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'fa'
              ? 'فرصت‌های شناسایی شده از سرچ کنسول و رقبا با اولویت‌بندی ICE و تبدیل به برنامه اقدام'
              : 'Pipeline from opportunity discovery to validated hypothesis and task execution.'}
          </p>
        </div>

        <button
          onClick={() => openQuickCreate('opportunity')}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded text-xs font-medium shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{language === 'fa' ? 'فرصت جدید' : 'New Opportunity'}</span>
        </button>
      </div>

      {/* Grid of Opportunities */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(opp => (
          <div
            key={opp.id}
            className="p-4 rounded-lg bg-card border border-border hover:border-primary/40 transition-all shadow-xs flex flex-col justify-between space-y-3"
          >
            <div>
              <div className="flex items-center justify-between text-[11px] mb-2">
                <span
                  className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                    opp.priority.startsWith('P1')
                      ? 'bg-destructive/15 text-destructive'
                      : opp.priority.startsWith('P2')
                      ? 'bg-purple-500/10 text-purple-700'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {opp.priority}
                </span>
                <span className="text-muted-foreground font-mono">{opp.status}</span>
              </div>

              <h3 className="font-bold text-foreground text-sm leading-snug">{opp.title}</h3>
              <p className="text-xs text-muted-foreground line-clamp-3 mt-2 leading-relaxed">
                {opp.rationale}
              </p>

              {opp.businessValue && (
                <div className="mt-3 p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-200 text-[11px]">
                  <strong>Value:</strong> {opp.businessValue}
                </div>
              )}

              {/* ICE Matrix Pills */}
              <div className="flex items-center gap-2 mt-3 text-[10px] text-muted-foreground">
                <span className="px-1.5 py-0.5 rounded bg-muted">Impact: {opp.potentialImpact}</span>
                <span className="px-1.5 py-0.5 rounded bg-muted">Confidence: {opp.confidence}</span>
                <span className="px-1.5 py-0.5 rounded bg-muted">Effort: {opp.effort}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
              {!opp.linkedTaskId ? (
                <button
                  onClick={() => handleConvert(opp)}
                  className="flex items-center gap-1 text-primary hover:underline font-medium"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>{language === 'fa' ? 'تبدیل به تسک اجرایی' : 'Create Task'}</span>
                </button>
              ) : (
                <span className="text-[11px] text-primary font-medium flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Task Generated</span>
                </span>
              )}

              <button
                onClick={() => deleteOpportunity(opp.id)}
                className="p-1 text-muted-foreground hover:text-destructive rounded"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
