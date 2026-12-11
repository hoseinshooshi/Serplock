/**
 * Tasks & Checklists View
 * Redesigned directly after the Figma reference's execution queue,
 * filter bar, inspector detail card, and "What moves next" action panel.
 */
import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  CheckCircle,
  ListTodo,
  Trash2,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { Task, TaskStatus } from '../types/seo.ts';

export const TasksView: React.FC = () => {
  const {
    tasks,
    activeProject,
    saveTask,
    deleteTask,
    toggleTaskChecklistItem,
    applyChecklistTemplateToTask,
    checklistTemplates,
    openQuickCreate,
    setActiveRoute,
    language,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [segmentTab, setSegmentTab] = useState<'all' | 'blockers' | 'completed'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [newChecklistText, setNewChecklistText] = useState('');

  const projectTasks = useMemo(
    () => tasks.filter(t => !activeProject || t.projectId === activeProject.id),
    [tasks, activeProject]
  );

  const filteredTasks = useMemo(() => {
    return projectTasks.filter(t => {
      const matchSearch =
        search === '' ||
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        t.relatedUrl?.toLowerCase().includes(search.toLowerCase()) ||
        t.category.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchPriority = priorityFilter === 'all' || t.priority === priorityFilter;
      const matchSegment =
        segmentTab === 'all'
          ? true
          : segmentTab === 'blockers'
          ? t.status === 'Blocked' || t.priority === 'Critical'
          : t.status === 'Completed';
      return matchSearch && matchStatus && matchPriority && matchSegment;
    });
  }, [projectTasks, search, statusFilter, priorityFilter, segmentTab]);

  const activeInspectorTask = useMemo(() => {
    if (selectedTaskId) {
      return projectTasks.find(t => t.id === selectedTaskId) || filteredTasks[0] || null;
    }
    return projectTasks.find(t => t.status === 'Blocked') || filteredTasks[0] || null;
  }, [selectedTaskId, projectTasks, filteredTasks]);

  const statuses: TaskStatus[] = ['Backlog', 'To Do', 'In Progress', 'Blocked', 'In Review', 'Completed'];

  const blockersCount = projectTasks.filter(t => t.status === 'Blocked' || t.priority === 'Critical').length;
  const completedCount = projectTasks.filter(t => t.status === 'Completed').length;

  const handleAddChecklistItem = async (task: Task) => {
    if (!newChecklistText.trim()) return;
    const newItem = {
      id: `check-${Date.now()}`,
      text: newChecklistText.trim(),
      completed: false,
    };
    await saveTask({
      ...task,
      checklist: [...task.checklist, newItem],
    });
    setNewChecklistText('');
  };

  return (
    <div className="space-y-5">
      {/* Editorial Eyebrow + Workflow Trail */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="font-mono tracking-wide">
          {language === 'fa' ? 'گردش کار · وظایف و اجرا' : 'WORKFLOW · TASKS & EXECUTION'}
        </span>
        <span className="hidden sm:inline">
          {language === 'fa' ? 'استراتژی ← وظایف ← محتوا' : 'Strategy → Tasks → Content'}
        </span>
      </div>

      {/* Page Title & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            {language === 'fa' ? 'صف اجرای وظایف سئو' : 'The SEO execution queue'}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {language === 'fa'
              ? 'یک صف یکپارچه برای کارهای تعریف‌شده، وابستگی‌ها و چک‌لیست‌های اجرایی'
              : 'One queue for scoped work, dependencies, and checklists across your project.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openQuickCreate('task')}
          className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-md text-xs font-medium transition-colors shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{language === 'fa' ? 'تعریف وظیفه' : 'Scope a task'}</span>
        </button>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute start-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={language === 'fa' ? 'فیلتر وظایف...' : 'Search tasks or URLs...'}
              aria-label="Search tasks"
              className="w-full ps-8 pe-3 py-1.5 text-xs bg-card border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="text-xs bg-card border border-border rounded-md px-3 py-1.5 text-foreground focus:outline-none"
          >
            <option value="all">{language === 'fa' ? 'وضعیت: همه' : 'Status: All'}</option>
            {statuses.map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="text-xs bg-card border border-border rounded-md px-3 py-1.5 text-foreground focus:outline-none"
          >
            <option value="all">{language === 'fa' ? 'اولویت: همه' : 'Priority: All'}</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        <div className="text-xs text-muted-foreground tabular-nums">
          {filteredTasks.length} {language === 'fa' ? 'وظیفه' : 'scoped tasks'} · {blockersCount} {language === 'fa' ? 'اولویت بالا/مسدود' : 'blockers'}
        </div>
      </div>

      {/* Segmented Tabs + View Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSegmentTab('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              segmentTab === 'all'
                ? 'bg-foreground text-background'
                : 'bg-card border border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {language === 'fa' ? 'همه موارد' : 'By workflow'}
          </button>
          <button
            type="button"
            onClick={() => setSegmentTab('blockers')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors tabular-nums ${
              segmentTab === 'blockers'
                ? 'bg-foreground text-background'
                : 'bg-card border border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {language === 'fa' ? `مسدود و بحرانی · ${blockersCount}` : `Blockers · ${blockersCount}`}
          </button>
          <button
            type="button"
            onClick={() => setSegmentTab('completed')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors tabular-nums ${
              segmentTab === 'completed'
                ? 'bg-foreground text-background'
                : 'bg-card border border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {language === 'fa' ? `تکمیل شده · ${completedCount}` : `Completed · ${completedCount}`}
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-muted/70 rounded-md">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
              viewMode === 'table' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {language === 'fa' ? 'جدول' : 'Queue Table'}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
              viewMode === 'kanban' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {language === 'fa' ? 'کانبان' : 'Kanban'}
          </button>
        </div>
      </div>

      {/* Main Queue Card */}
      {viewMode === 'table' ? (
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {activeProject?.name || 'Active SEO Scope'}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {language === 'fa'
                  ? 'کلیک روی هر ردیف جزئیات و چک‌لیست اجرایی را در پنل پایین باز می‌کند.'
                  : 'Select a row to inspect acceptance criteria and execution checklists below.'}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="border-b border-border text-[11px] font-medium text-muted-foreground bg-background/60">
                <tr>
                  <th className="px-5 py-3">{language === 'fa' ? 'وظیفه / هدف' : 'Task / acceptance target'}</th>
                  <th className="px-3 py-3">{language === 'fa' ? 'دسته' : 'Stage / category'}</th>
                  <th className="px-3 py-3">{language === 'fa' ? 'اولویت' : 'Priority'}</th>
                  <th className="px-3 py-3">{language === 'fa' ? 'مسئول' : 'Owner'}</th>
                  <th className="px-3 py-3">{language === 'fa' ? 'سررسید' : 'Due'}</th>
                  <th className="px-3 py-3">{language === 'fa' ? 'وضعیت' : 'Status / progress'}</th>
                  <th className="px-4 py-3 text-end">{language === 'fa' ? 'حذف' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                      {language === 'fa' ? 'هیچ وظیفه‌ای با این فیلتر یافت نشد.' : 'No tasks match your current filters.'}
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map(task => {
                    const completedItems = task.checklist.filter(c => c.completed).length;
                    const isBlocker = task.status === 'Blocked' || task.priority === 'Critical';
                    const isSelected = activeInspectorTask?.id === task.id;

                    return (
                      <tr
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className={`cursor-pointer transition-colors ${
                          isBlocker
                            ? 'bg-destructive/5 hover:bg-destructive/10'
                            : isSelected
                            ? 'bg-muted/50'
                            : 'hover:bg-muted/30'
                        }`}
                      >
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-foreground">{task.title}</div>
                          {task.relatedUrl && (
                            <div className="text-[11px] text-muted-foreground font-mono dir-ltr truncate max-w-xs mt-0.5">
                              {task.relatedUrl}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap text-muted-foreground">
                          {task.category}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <span
                            className={`font-medium ${
                              task.priority === 'Critical'
                                ? 'text-destructive'
                                : task.priority === 'High'
                                ? 'text-foreground'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {task.priority}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap text-muted-foreground">
                          {task.assignee || 'Unassigned'}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap font-mono tabular-nums text-muted-foreground">
                          {task.dueDate || '—'}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center gap-2">
                            <select
                              value={task.status}
                              onChange={e => saveTask({ ...task, status: e.target.value as TaskStatus })}
                              aria-label={`Change status for ${task.title}`}
                              className="text-[11px] bg-background border border-border rounded px-2 py-1 font-medium text-foreground"
                            >
                              {statuses.map(st => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                            {task.checklist.length > 0 && (
                              <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                                {completedItems}/{task.checklist.length}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-end whitespace-nowrap" onClick={e => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => deleteTask(task.id)}
                            className="p-1.5 text-muted-foreground hover:text-destructive rounded hover:bg-destructive/10 transition-colors"
                            aria-label={`Delete ${task.title}`}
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
      ) : (
        /* Kanban View */
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 pb-2">
          {statuses.map(st => {
            const colTasks = projectTasks.filter(t => t.status === st);
            return (
              <div key={st} className="bg-card border border-border rounded-lg p-3 flex flex-col h-[480px]">
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-border text-xs">
                  <span className="font-semibold text-foreground truncate">{st}</span>
                  <span className="text-[11px] text-muted-foreground font-mono tabular-nums">
                    {colTasks.length}
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 pe-1">
                  {colTasks.map(task => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => setSelectedTaskId(task.id)}
                      className="w-full text-start p-2.5 bg-background border border-border hover:border-primary/50 rounded-md transition-colors text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{task.category}</span>
                        <span className={task.priority === 'Critical' ? 'text-destructive font-medium' : ''}>
                          {task.priority}
                        </span>
                      </div>
                      <div className="font-medium text-foreground line-clamp-2">{task.title}</div>
                      {task.checklist.length > 0 && (
                        <div className="text-[11px] text-muted-foreground flex items-center gap-1 tabular-nums">
                          <CheckCircle className="w-3 h-3 text-primary" />
                          <span>
                            {task.checklist.filter(c => c.completed).length}/{task.checklist.length}
                          </span>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2-Column Inspector + "What moves next" Split (matching Figma reference bottom half) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left 2/3: Task Inspector & Acceptance Criteria */}
        <div className="lg:col-span-2 bg-card border border-border rounded-lg p-5 space-y-4">
          {activeInspectorTask ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                <div>
                  <h3 className="text-base font-semibold text-foreground">{activeInspectorTask.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {activeInspectorTask.category} · Assigned to {activeInspectorTask.assignee || 'Unassigned'}
                  </p>
                </div>
                <span className="text-xs font-medium text-foreground font-mono">
                  {activeInspectorTask.status}
                </span>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="text-muted-foreground mb-0.5">{language === 'fa' ? 'کلمه کلیدی مرتبط' : 'Related keyword'}</div>
                  <div className="font-medium text-foreground">{activeInspectorTask.relatedKeyword || '—'}</div>
                </div>
                <div>
                  <div className="text-muted-foreground mb-0.5">{language === 'fa' ? 'آدرس مرتبط' : 'Target URL'}</div>
                  <div className="font-mono dir-ltr text-foreground truncate">
                    {activeInspectorTask.relatedUrl || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground mb-0.5">{language === 'fa' ? 'سررسید' : 'Due'}</div>
                  <div className="font-mono tabular-nums text-foreground">{activeInspectorTask.dueDate || 'Not scheduled'}</div>
                </div>
              </div>

              {/* Description / Blocker Callout */}
              {(activeInspectorTask.status === 'Blocked' || activeInspectorTask.priority === 'Critical') && (
                <div className="p-3.5 rounded-md bg-destructive/5 border border-destructive/20 text-xs space-y-1">
                  <div className="font-semibold text-destructive flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{language === 'fa' ? 'نیازمند توجه فوری' : 'Priority / Blocker Note'}</span>
                  </div>
                  <p className="text-foreground/90 leading-relaxed">
                    {activeInspectorTask.description || 'Resolve blocking check before release.'}
                  </p>
                </div>
              )}

              {activeInspectorTask.status !== 'Blocked' && activeInspectorTask.priority !== 'Critical' && activeInspectorTask.description && (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {activeInspectorTask.description}
                </p>
              )}

              {/* Acceptance Criteria / Checklist */}
              <div className="space-y-2.5 pt-2 border-t border-border">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <ListTodo className="w-3.5 h-3.5 text-primary" />
                    <span>{language === 'fa' ? 'معیارهای پذیرش و چک‌لیست' : 'Acceptance criteria'}</span>
                  </h4>
                  <select
                    onChange={e => {
                      if (e.target.value) {
                        applyChecklistTemplateToTask(activeInspectorTask.id, e.target.value);
                      }
                    }}
                    defaultValue=""
                    aria-label="Apply checklist template"
                    className="text-[11px] bg-background border border-border rounded px-2 py-1 text-foreground"
                  >
                    <option value="" disabled>
                      {language === 'fa' ? 'اعمال الگو...' : 'Apply template...'}
                    </option>
                    {checklistTemplates.map(tmpl => (
                      <option key={tmpl.id} value={tmpl.id}>{tmpl.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  {activeInspectorTask.checklist.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-2">
                      {language === 'fa' ? 'هنوز موردی در چک‌لیست ثبت نشده است.' : 'No acceptance criteria items added yet.'}
                    </p>
                  ) : (
                    activeInspectorTask.checklist.map(item => (
                      <label
                        key={item.id}
                        className="flex items-center gap-2.5 py-1.5 px-2 rounded hover:bg-muted/40 cursor-pointer text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={item.completed}
                          onChange={() => toggleTaskChecklistItem(activeInspectorTask.id, item.id)}
                          className="rounded accent-primary"
                        />
                        <span className={item.completed ? 'line-through text-muted-foreground' : 'text-foreground'}>
                          {item.text}
                        </span>
                      </label>
                    ))
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={newChecklistText}
                    onChange={e => setNewChecklistText(e.target.value)}
                    placeholder={language === 'fa' ? 'افزودن معیار جدید...' : 'Add checklist item...'}
                    className="flex-1 px-3 py-1.5 bg-background border border-border rounded-md text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddChecklistItem(activeInspectorTask);
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => handleAddChecklistItem(activeInspectorTask)}
                    className="px-3 py-1.5 bg-foreground text-background rounded-md text-xs font-medium"
                  >
                    {language === 'fa' ? 'افزودن' : 'Add'}
                  </button>
                </div>
              </div>

              {activeInspectorTask.relatedUrl && (
                <div className="flex items-center gap-2 pt-2">
                  <a
                    href={activeInspectorTask.relatedUrl.startsWith('http') ? activeInspectorTask.relatedUrl : `https://${activeProject?.domain || ''}${activeInspectorTask.relatedUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-border rounded-md text-xs font-medium text-foreground hover:bg-muted transition-colors"
                  >
                    <span>{language === 'fa' ? 'باز کردن URL' : 'Open target URL'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveRoute('audit')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-foreground text-background rounded-md text-xs font-medium"
                  >
                    <span>{language === 'fa' ? 'بررسی در ممیزی' : 'Open SEO audit →'}</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="py-8 text-center text-xs text-muted-foreground">
              {language === 'fa' ? 'یک وظیفه را از جدول انتخاب کنید.' : 'Select a task from the queue to inspect its details.'}
            </div>
          )}
        </div>

        {/* Right 1/3: What moves next */}
        <div className="bg-card border border-border rounded-lg p-5 space-y-3">
          <h3 className="text-sm font-semibold text-foreground">
            {language === 'fa' ? 'مراحل بعدی' : 'What moves next'}
          </h3>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-md bg-background border border-border">
              <div className="font-semibold text-foreground">
                1 · {language === 'fa' ? 'رفع موارد مسدود و بحرانی' : 'Resolve open blockers'}
              </div>
              <p className="text-muted-foreground mt-1">
                {blockersCount > 0
                  ? `${blockersCount} task(s) flagged as blocked or critical require verification.`
                  : 'All blocking checks are clear for the current sprint.'}
              </p>
            </div>

            <div className="p-3 rounded-md bg-background border border-border">
              <div className="font-semibold text-foreground">
                2 · {language === 'fa' ? 'آماده‌سازی تصاویر با استودیو' : 'Optimize visuals before publish'}
              </div>
              <p className="text-muted-foreground mt-1">
                {language === 'fa'
                  ? 'بنرها و تصاویر محصول را به فرمت WebP تبدیل کنید.'
                  : 'Convert landing page graphics to WebP in Image Studio to protect Core Web Vitals.'}
              </p>
            </div>

            <div className="p-3 rounded-md bg-background border border-border">
              <div className="font-semibold text-foreground">
                3 · {language === 'fa' ? 'پایش در سرچ کنسول' : 'Measure in Search Console'}
              </div>
              <p className="text-muted-foreground mt-1">
                {language === 'fa'
                  ? 'پس از انتشار، تغییر کلیک و CTR را رصد کنید.'
                  : 'Track real impressions, CTR, and average position after shipping updates.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
