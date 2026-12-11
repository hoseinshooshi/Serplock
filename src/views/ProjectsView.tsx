/**
 * Projects View
 * Multi-project management, isolation, overview tabs and project lifecycle
 */
import React, { useState } from 'react';
import {
  FolderKanban,
  Plus,
  Globe,
  Calendar,
  CheckCircle,
  Archive,
  Layers,
  FileText,
  KeyRound,
  ShieldAlert,
  LineChart,
  Search,
  ExternalLink,
  Edit2,
  Trash2
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { Project, ProjectType } from '../types/seo.ts';

export const ProjectsView: React.FC = () => {
  const {
    projects,
    activeProjectId,
    setActiveProjectId,
    saveProject,
    deleteProject,
    tasks,
    keywords,
    auditFindings,
    contentBriefs,
    pages,
    language,
    isRtl,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [editingProject, setEditingProject] = useState<Partial<Project> | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'keywords' | 'content' | 'audits'>('overview');

  const filteredProjects = projects.filter(
    p => p.name.toLowerCase().includes(search.toLowerCase()) || p.domain.toLowerCase().includes(search.toLowerCase())
  );

  const currentProject = projects.find(p => p.id === activeProjectId) || projects[0];

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject?.name || !editingProject.domain) return;
    await saveProject(editingProject);
    setEditingProject(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <h1 className="text-lg font-bold text-foreground">
            {language === 'fa' ? 'مدیریت پروژه‌های سئو' : 'SEO Projects Management'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'fa'
              ? 'پروژه‌های وب‌سایت مختلف را با ایزولاسیون کامل رکوردها مدیریت کنید'
              : 'Create, edit, archive and isolate workspace data across multiple client or company domains.'}
          </p>
        </div>
        <button
          onClick={() =>
            setEditingProject({
              name: '',
              domain: '',
              description: '',
              projectType: 'ecommerce',
              status: 'active',
            })
          }
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded text-xs font-medium shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{language === 'fa' ? 'پروژه جدید' : 'New Project'}</span>
        </button>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProjects.map(proj => {
          const isActive = proj.id === activeProjectId;
          const projTasks = tasks.filter(t => t.projectId === proj.id);
          const projKws = keywords.filter(k => k.projectId === proj.id);
          const projAudits = auditFindings.filter(a => a.projectId === proj.id);

          return (
            <div
              key={proj.id}
              className={`p-4 rounded-lg bg-card border transition-all shadow-xs flex flex-col justify-between ${
                isActive ? 'border-primary ring-1 ring-primary/20' : 'border-border hover:border-primary/40'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                    {proj.projectType}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {proj.status}
                  </span>
                </div>

                <h3 className="font-bold text-foreground text-sm truncate">{proj.name}</h3>
                <div className="text-xs text-primary font-mono dir-ltr truncate mt-0.5">
                  {proj.domain}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-2 leading-relaxed">
                  {proj.description || 'No description provided.'}
                </p>

                {/* Quick stats for this project */}
                <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-border text-center text-xs">
                  <div>
                    <div className="font-bold text-foreground">{projTasks.length}</div>
                    <div className="text-[10px] text-muted-foreground">Tasks</div>
                  </div>
                  <div>
                    <div className="font-bold text-foreground">{projKws.length}</div>
                    <div className="text-[10px] text-muted-foreground">Keywords</div>
                  </div>
                  <div>
                    <div className="font-bold text-foreground">{projAudits.length}</div>
                    <div className="text-[10px] text-muted-foreground">Audits</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-border text-xs">
                {isActive ? (
                  <span className="text-xs text-primary font-medium flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>{language === 'fa' ? 'پروژه فعال کنونی' : 'Active Workspace'}</span>
                  </span>
                ) : (
                  <button
                    onClick={() => setActiveProjectId(proj.id)}
                    className="text-xs text-primary hover:underline font-medium"
                  >
                    {language === 'fa' ? 'فعال‌سازی این پروژه' : 'Switch to this project'}
                  </button>
                )}

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setEditingProject(proj)}
                    className="p-1.5 text-muted-foreground hover:text-foreground rounded hover:bg-muted"
                    title="Edit"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  {projects.length > 1 && (
                    <button
                      onClick={() => {
                        if (confirm(`Delete project "${proj.name}"?`)) {
                          deleteProject(proj.id);
                        }
                      }}
                      className="p-1.5 text-muted-foreground hover:text-destructive rounded hover:bg-destructive/10"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit / Create Project Modal */}
      {editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-100">
          <div className="relative w-full max-w-lg bg-card border border-border rounded-lg shadow-xl p-6 text-foreground text-xs space-y-4">
            <h2 className="text-base font-semibold text-foreground">
              {editingProject.id ? (language === 'fa' ? 'ویرایش پروژه' : 'Edit Project') : (language === 'fa' ? 'ایجاد پروژه سئو جدید' : 'New SEO Project')}
            </h2>

            <form onSubmit={handleCreateOrUpdate} className="space-y-3">
              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'نام پروژه *' : 'Project Name *'}</label>
                <input
                  type="text"
                  required
                  value={editingProject.name || ''}
                  onChange={e => setEditingProject({ ...editingProject, name: e.target.value })}
                  placeholder="e.g. Aria Flooring Store"
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'دامنه وب‌سایت *' : 'Website Domain *'}</label>
                  <input
                    type="text"
                    required
                    value={editingProject.domain || ''}
                    onChange={e => setEditingProject({ ...editingProject, domain: e.target.value })}
                    placeholder="ariafloor.ir"
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs dir-ltr font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'نوع پروژه' : 'Project Type'}</label>
                  <select
                    value={editingProject.projectType || 'ecommerce'}
                    onChange={e => setEditingProject({ ...editingProject, projectType: e.target.value as ProjectType })}
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    <option value="ecommerce">Ecommerce</option>
                    <option value="content">Content / Publishing</option>
                    <option value="local">Local SEO</option>
                    <option value="saas">SaaS</option>
                    <option value="corporate">Corporate</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'اهداف سئو و کسب‌وکار' : 'Project Goals'}</label>
                <textarea
                  rows={2}
                  value={editingProject.goals || ''}
                  onChange={e => setEditingProject({ ...editingProject, goals: e.target.value })}
                  placeholder="e.g. Dominate transactional keywords and achieve +45% organic revenue"
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'مخاطبان هدف' : 'Target Audience'}</label>
                <input
                  type="text"
                  value={editingProject.targetAudience || ''}
                  onChange={e => setEditingProject({ ...editingProject, targetAudience: e.target.value })}
                  placeholder="e.g. Interior architects and homeowners"
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className="px-3 py-1.5 border border-border hover:bg-muted text-xs font-medium rounded transition-colors"
                >
                  {language === 'fa' ? 'انصراف' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium rounded shadow-xs transition-colors"
                >
                  {language === 'fa' ? 'ذخیره پروژه' : 'Save Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
