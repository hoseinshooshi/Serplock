/**
 * SEO Audit Workspace View
 * Technical & On-Page findings with category triage, CSV import, and 1-click Convert to Task
 */
import React, { useState, useMemo } from 'react';
import {
  ShieldAlert,
  Plus,
  Search,
  Upload,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Trash2,
  CheckSquare,
  Filter
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { AuditFinding, AuditSeverity, AuditStatus } from '../types/seo.ts';

export const AuditView: React.FC = () => {
  const {
    auditFindings,
    activeProject,
    saveAuditFinding,
    deleteAuditFinding,
    convertAuditFindingToTask,
    openQuickCreate,
    language,
    isRtl,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedAudit, setSelectedAudit] = useState<AuditFinding | null>(null);

  const projectAudits = useMemo(
    () => auditFindings.filter(a => !activeProject || a.projectId === activeProject.id),
    [auditFindings, activeProject]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    projectAudits.forEach(a => set.add(a.category));
    return Array.from(set);
  }, [projectAudits]);

  const filtered = projectAudits.filter(a => {
    const matchSearch =
      search === '' ||
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.affectedUrl.toLowerCase().includes(search.toLowerCase());
    const matchSev = severityFilter === 'all' || a.severity === severityFilter;
    const matchStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchCat = categoryFilter === 'all' || a.category === categoryFilter;
    return matchSearch && matchSev && matchStatus && matchCat;
  });

  const handleConvertToTask = async (finding: AuditFinding) => {
    try {
      const taskId = await convertAuditFindingToTask(finding.id);
      alert(language === 'fa' ? `مورد ممیزی با موفقیت به وظیفه تبدیل شد (شناسه: ${taskId})` : `Converted to task successfully!`);
      setSelectedAudit(null);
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
            {language === 'fa' ? 'ممیزی فنی و ساختار سئو' : 'SEO Audit & Technical Findings'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'fa'
              ? 'ردیابی مشکلات ایندکس‌پذیری، کنونیکال، سرعت و تبدیل مستقیم یافته‌ها به وظایف فنی'
              : 'Audit workspace distinguishing observed vs verified fixes with 1-click task conversion.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => openQuickCreate('audit')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded text-xs font-medium shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'مورد ممیزی جدید' : 'New Audit Finding'}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-card border border-border rounded-lg shadow-xs">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute start-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={language === 'fa' ? 'جستجوی ممیزی...' : 'Search issues or URLs...'}
              className="w-full ps-8 pe-3 py-1.5 text-xs bg-background border border-border rounded focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <select
            value={severityFilter}
            onChange={e => setSeverityFilter(e.target.value)}
            className="text-xs bg-background border border-border rounded px-2.5 py-1.5 focus:outline-none"
          >
            <option value="all">{language === 'fa' ? 'همه شدت‌ها' : 'All Severities'}</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="text-xs bg-background border border-border rounded px-2.5 py-1.5 focus:outline-none"
          >
            <option value="all">{language === 'fa' ? 'همه وضعیت‌ها' : 'All Statuses'}</option>
            <option value="Observed">Observed</option>
            <option value="In Progress">In Progress</option>
            <option value="Verified">Verified</option>
          </select>
        </div>

        <div className="text-xs text-muted-foreground font-mono">
          {filtered.length} {language === 'fa' ? 'مورد ثبت شده' : 'findings'}
        </div>
      </div>

      {/* Findings List */}
      <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="px-4 py-3">{language === 'fa' ? 'عنوان مشکل' : 'Issue Headline'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'دسته‌بندی' : 'Category'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'شدت' : 'Severity'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'وضعیت' : 'Status'}</th>
                <th className="px-3 py-3">{language === 'fa' ? 'سختی اجرا' : 'Effort'}</th>
                <th className="px-3 py-3 text-end">{language === 'fa' ? 'اقدامات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    {language === 'fa' ? 'هیچ مورد ممیزی یافت نشد.' : 'No audit findings recorded.'}
                  </td>
                </tr>
              ) : (
                filtered.map(audit => (
                  <tr key={audit.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setSelectedAudit(audit)}
                        className="font-medium text-foreground hover:text-primary text-start truncate block max-w-sm md:max-w-md"
                      >
                        {audit.title}
                      </button>
                      <div className="text-[11px] text-muted-foreground font-mono dir-ltr truncate">
                        {audit.affectedUrl}
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                      {audit.category}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                          audit.severity === 'Critical'
                            ? 'bg-destructive/15 text-destructive'
                            : audit.severity === 'High'
                            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {audit.severity}
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-muted/60 text-muted-foreground">
                        {audit.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                      {audit.effort}
                    </td>
                    <td className="px-3 py-3 text-end whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {!audit.convertedTaskId ? (
                          <button
                            onClick={() => handleConvertToTask(audit)}
                            className="flex items-center gap-1 px-2 py-1 bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground rounded text-[11px] font-medium transition-colors"
                            title="Convert into Task"
                          >
                            <CheckSquare className="w-3 h-3" />
                            <span>{language === 'fa' ? 'تبدیل به وظیفه' : 'Convert to Task'}</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1">
                            <CheckCircle className="w-3 h-3 text-primary" />
                            <span>Task Linked</span>
                          </span>
                        )}
                        <button
                          onClick={() => deleteAuditFinding(audit.id)}
                          className="p-1 text-muted-foreground hover:text-destructive rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Detail Modal */}
      {selectedAudit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-100">
          <div className="relative w-full max-w-xl bg-card border border-border rounded-lg shadow-2xl p-6 text-foreground max-h-[90vh] flex flex-col text-xs space-y-4">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-destructive/10 text-destructive">
                  {selectedAudit.category} • Severity: {selectedAudit.severity}
                </span>
                <h3 className="text-base font-bold text-foreground mt-1">{selectedAudit.title}</h3>
              </div>
              <button
                onClick={() => setSelectedAudit(null)}
                className="p-1 text-muted-foreground hover:text-foreground rounded"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pe-1">
              <div>
                <span className="text-muted-foreground block mb-1">Affected URL:</span>
                <a href={selectedAudit.affectedUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline font-mono dir-ltr block truncate">
                  {selectedAudit.affectedUrl}
                </a>
              </div>

              <div>
                <span className="text-muted-foreground font-semibold block mb-1">Evidence & Observed Crawler Log:</span>
                <pre className="p-3 bg-muted/40 rounded border border-border font-mono text-[11px] text-foreground whitespace-pre-wrap dir-ltr">
                  {selectedAudit.evidence}
                </pre>
              </div>

              <div>
                <span className="text-muted-foreground font-semibold block mb-1">Recommended Solution:</span>
                <p className="p-2.5 bg-background border border-border rounded text-foreground leading-relaxed">
                  {selectedAudit.recommendedFix}
                </p>
              </div>

              {selectedAudit.verificationStatus && (
                <div>
                  <span className="text-muted-foreground font-semibold block mb-1">Verification Status:</span>
                  <p className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded text-foreground">
                    {selectedAudit.verificationStatus}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border">
              {!selectedAudit.convertedTaskId && (
                <button
                  type="button"
                  onClick={() => handleConvertToTask(selectedAudit)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded font-medium"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>{language === 'fa' ? 'تبدیل به وظیفه اجرایی' : 'Convert to Execution Task'}</span>
                </button>
              )}
              <button
                onClick={() => setSelectedAudit(null)}
                className="px-3.5 py-1.5 bg-muted text-foreground border border-border rounded font-medium"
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
