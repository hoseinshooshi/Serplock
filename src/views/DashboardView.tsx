/**
 * Dashboard View
 * Redesigned to match the reference architecture while strictly preserving the existing color palette.
 * Surfaces workspace KPIs, Google Search Console live card, Image Processing Studio shortcuts,
 * priority SEO execution queue, open audit items, and next-step guidance.
 */
import React, { useMemo } from 'react';
import {
  CheckSquare,
  ShieldAlert,
  KeyRound,
  Layers,
  Plus,
  ChevronRight,
  Wand2,
  Eraser,
  Maximize2,
  FileImage,
  Sparkles,
  Clock,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { GscDashboardCard } from '../components/gsc/GscDashboardCard.tsx';

export const DashboardView: React.FC = () => {
  const {
    activeProject,
    tasks,
    keywords,
    auditFindings,
    opportunities,
    changeRequests,
    visualAssets,
    setActiveRoute,
    setImageStudioTool,
    openQuickCreate,
    language,
    isRtl,
  } = useWorkspace();

  const projectTasks = useMemo(
    () => tasks.filter(t => !activeProject || t.projectId === activeProject.id),
    [tasks, activeProject]
  );
  const projectAudits = useMemo(
    () => auditFindings.filter(a => !activeProject || a.projectId === activeProject.id),
    [auditFindings, activeProject]
  );
  const projectOpps = useMemo(
    () => opportunities.filter(o => !activeProject || o.projectId === activeProject.id),
    [opportunities, activeProject]
  );
  const projectKeywords = useMemo(
    () => keywords.filter(k => !activeProject || k.projectId === activeProject.id),
    [keywords, activeProject]
  );
  const projectChanges = useMemo(
    () => changeRequests.filter(cr => !activeProject || cr.projectId === activeProject.id),
    [changeRequests, activeProject]
  );

  const todayStr = new Date().toISOString().slice(0, 10);
  const overdueTasks = projectTasks.filter(t => t.dueDate && t.dueDate < todayStr && t.status !== 'Completed');
  const completedTasks = projectTasks.filter(t => t.status === 'Completed');
  const openAudits = projectAudits.filter(a => a.status !== 'Verified');
  const criticalAudits = openAudits.filter(a => a.severity === 'Critical');
  const highPriorityOpps = projectOpps.filter(o => o.priority.startsWith('P1') || o.priority.startsWith('P2'));
  const activeChangeRequests = projectChanges.filter(
    cr => cr.status !== 'Live' && cr.status !== 'Verified' && cr.status !== 'Archived'
  );

  const taskCompletionRate =
    projectTasks.length > 0 ? Math.round((completedTasks.length / projectTasks.length) * 100) : 0;
  const totalSearchVolume = projectKeywords.reduce((acc, k) => acc + (k.searchVolume || 0), 0);

  const openStudioTool = (tool: 'overview' | 'remove-bg' | 'upscale' | 'webp') => {
    setImageStudioTool(tool);
    setActiveRoute('image-studio');
  };

  return (
    <div className="space-y-6">
      {/* Eyebrow & Route Flow */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="font-mono tracking-wide">
          {language === 'fa' ? 'فضای کاری · نمای کلی پروژه' : 'WORKSPACE / 01 / OVERVIEW'}
        </span>
        <span>
          {language === 'fa' ? 'استراتژی ← وظایف ← سرچ کنسول ← انتشار' : 'Strategy → Tasks → Search Console → Release'}
        </span>
      </div>

      {/* Main Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            {activeProject?.name || 'SEO Workspace'}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-2xl">
            {activeProject?.goals ||
              'Operations platform connecting SEO research, execution queues, Search Console metrics, and visual media.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openQuickCreate('task')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'وظیفه جدید' : 'Scope a task'}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveRoute('tasks')}
          className="p-4 rounded-lg bg-card border border-border hover:border-primary/50 text-start transition-colors"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-1.5">
            <span className="text-xs font-medium">{language === 'fa' ? 'پیشرفت وظایف' : 'Task Progress'}</span>
            <CheckSquare className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-semibold text-foreground tabular-nums">{taskCompletionRate}%</div>
          <div className="text-[11px] text-muted-foreground mt-1 flex items-center justify-between tabular-nums">
            <span>
              {completedTasks.length} / {projectTasks.length} {language === 'fa' ? 'وظیفه' : 'tasks'}
            </span>
            {overdueTasks.length > 0 && (
              <span className="text-destructive font-medium">
                {overdueTasks.length} {language === 'fa' ? 'معوقه' : 'overdue'}
              </span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveRoute('audit')}
          className="p-4 rounded-lg bg-card border border-border hover:border-primary/50 text-start transition-colors"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-1.5">
            <span className="text-xs font-medium">{language === 'fa' ? 'ممیزی‌های باز' : 'Open Audit Issues'}</span>
            <ShieldAlert className="w-4 h-4 text-destructive" />
          </div>
          <div className="text-2xl font-semibold text-foreground tabular-nums">{openAudits.length}</div>
          <div className="text-[11px] text-muted-foreground mt-1 tabular-nums">
            {criticalAudits.length} {language === 'fa' ? 'مورد بحرانی' : 'critical findings'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveRoute('keywords')}
          className="p-4 rounded-lg bg-card border border-border hover:border-primary/50 text-start transition-colors"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-1.5">
            <span className="text-xs font-medium">{language === 'fa' ? 'حجم کلمات کلیدی' : 'Tracked Search Vol'}</span>
            <KeyRound className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-semibold text-foreground tabular-nums">
            {totalSearchVolume.toLocaleString()}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1 tabular-nums">
            {projectKeywords.length} {language === 'fa' ? 'کلمه کلیدی کلاستر شده' : 'clustered keywords'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveRoute('web-experience', 'change-requests')}
          className="p-4 rounded-lg bg-card border border-border hover:border-primary/50 text-start transition-colors"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-1.5">
            <span className="text-xs font-medium">{language === 'fa' ? 'تغییرات فعال وب‌سایت' : 'Active Web Changes'}</span>
            <Layers className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-semibold text-foreground tabular-nums">{activeChangeRequests.length}</div>
          <div className="text-[11px] text-muted-foreground mt-1 tabular-nums">
            {visualAssets.length} {language === 'fa' ? 'رسانه ثبت شده' : 'visual assets'}
          </div>
        </button>
      </div>

      {/* Dedicated Google Search Console Section */}
      <GscDashboardCard />

      {/* Dedicated Image Processing Studio Shortcut Section */}
      <section aria-label="Image Processing Studio" className="bg-card border border-border rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-md bg-background border border-border flex items-center justify-center text-primary shrink-0">
              <Wand2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {language === 'fa' ? 'استودیو پردازش تصویر' : 'Image Processing Studio'}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {language === 'fa'
                  ? 'حذف پس‌زمینه (rembg)، افزایش رزولوشن (Real-ESRGAN) و بهینه‌سازی WebP (Pillow)'
                  : 'Prepare production website assets with background removal, AI upscaling, and WebP conversion.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openStudioTool('overview')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition-colors whitespace-nowrap shrink-0"
          >
            <span>{language === 'fa' ? 'ورود به استودیو' : 'Open Studio'}</span>
            <ChevronRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => openStudioTool('remove-bg')}
            className="p-3.5 rounded-md border border-border bg-background hover:border-primary/50 text-start flex items-start gap-3 transition-colors"
          >
            <Eraser className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-foreground">Background Remover</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">rembg · Transparent PNG</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => openStudioTool('upscale')}
            className="p-3.5 rounded-md border border-border bg-background hover:border-primary/50 text-start flex items-start gap-3 transition-colors"
          >
            <Maximize2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-foreground">AI Image Upscaler</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Real-ESRGAN · 2x / 4x Scale</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => openStudioTool('webp')}
            className="p-3.5 rounded-md border border-border bg-background hover:border-primary/50 text-start flex items-start gap-3 transition-colors"
          >
            <FileImage className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-foreground">WebP Converter</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Pillow / Sharp · Alpha + Quality</div>
            </div>
          </button>
        </div>
      </section>

      {/* Main 2-Column Operations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left 2 Columns: Priority Tasks Table & Open Audits */}
        <div className="lg:col-span-2 space-y-5">
          {/* Execution Queue */}
          <div className="bg-card border border-border rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  {language === 'fa' ? 'صف وظایف نیازمند اقدام' : 'Tasks Awaiting Action'}
                </h2>
                <span className="text-xs font-mono text-muted-foreground tabular-nums">
                  ({projectTasks.filter(t => t.status !== 'Completed').length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoute('tasks')}
                className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium"
              >
                <span>{language === 'fa' ? 'مشاهده صف کامل' : 'View queue'}</span>
                <ChevronRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
            </div>

            <div className="divide-y divide-border">
              {projectTasks
                .filter(t => t.status !== 'Completed')
                .slice(0, 5)
                .map(task => (
                  <div
                    key={task.id}
                    className={`px-5 py-3 flex items-center justify-between gap-4 ${
                      task.priority === 'Critical' ? 'bg-destructive/5' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground truncate">{task.title}</div>
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-0.5">
                        <span>{task.category}</span>
                        {task.dueDate && (
                          <span className="inline-flex items-center gap-1 font-mono dir-ltr">
                            <Clock className="w-3 h-3" />
                            {task.dueDate}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[11px] font-medium">
                      <span
                        className={`px-2 py-0.5 rounded border ${
                          task.priority === 'Critical'
                            ? 'bg-destructive/10 text-destructive border-destructive/20'
                            : 'bg-background text-muted-foreground border-border'
                        }`}
                      >
                        {task.status}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Open Audit Issues */}
          <div className="bg-card border border-border rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                {language === 'fa' ? 'ممیزی‌های فنی باز' : 'Open Audit Issues'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveRoute('audit')}
                className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium"
              >
                <span>{language === 'fa' ? 'مدیریت ممیزی' : 'Manage Audits'}</span>
                <ChevronRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
            </div>

            <div className="divide-y divide-border">
              {openAudits.slice(0, 4).map(audit => (
                <div key={audit.id} className="px-5 py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-medium ${
                          audit.severity === 'Critical' ? 'text-destructive' : 'text-muted-foreground'
                        }`}
                      >
                        {audit.severity}
                      </span>
                      <span className="text-xs font-medium text-foreground truncate">{audit.title}</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground font-mono dir-ltr truncate mt-0.5">
                      {audit.affectedUrl}
                    </div>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded border border-border bg-background text-muted-foreground shrink-0">
                    {audit.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: What Moves Next + High-Impact Opportunities */}
        <div className="space-y-5">
          <div className="bg-card border border-border rounded-lg p-5 space-y-3.5">
            <h2 className="text-sm font-semibold text-foreground">
              {language === 'fa' ? 'اقدامات بعدی پروژه' : 'What moves next'}
            </h2>
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-md bg-background border border-border">
                <div className="font-semibold text-foreground">
                  1 · {criticalAudits.length > 0 ? 'Resolve critical audit blockers' : 'Review open audit checks'}
                </div>
                <p className="text-muted-foreground mt-1">
                  {criticalAudits.length} critical technical issue{criticalAudits.length === 1 ? '' : 's'} currently open in this project.
                </p>
              </div>
              <div className="p-3 rounded-md bg-background border border-border">
                <div className="font-semibold text-foreground">2 · Sync Search Console queries</div>
                <p className="text-muted-foreground mt-1">
                  Compare top-impression queries with low CTR pages to prioritize metadata optimization.
                </p>
              </div>
              <div className="p-3 rounded-md bg-background border border-border">
                <div className="font-semibold text-foreground">3 · Optimize page visuals</div>
                <p className="text-muted-foreground mt-1">
                  Convert landing banners to WebP in Image Processing Studio before release verification.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">
                  {language === 'fa' ? 'فرصت‌های کلیدی سئو' : 'High-Impact Opportunities'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoute('opportunities')}
                className="text-xs text-primary hover:underline"
              >
                {language === 'fa' ? 'همه' : 'View'}
              </button>
            </div>
            <div className="space-y-2.5">
              {highPriorityOpps.slice(0, 3).map(opp => (
                <div key={opp.id} className="p-3 rounded-md border border-border bg-background">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold text-primary">{opp.priority}</span>
                    <span className="text-muted-foreground">{opp.status}</span>
                  </div>
                  <div className="text-xs font-semibold text-foreground">{opp.title}</div>
                  <div className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{opp.rationale}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
