/**
 * Sidebar Navigation Component
 * Redesigned to match the reference architecture while preserving the original brand logo and color tokens.
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  KeyRound,
  FileText,
  Network,
  ShieldAlert,
  Globe,
  BookOpen,
  Sparkles,
  Link2,
  FlaskConical,
  Users,
  LineChart,
  Library,
  Settings,
  Palette,
  ChevronDown,
  ChevronRight,
  X,
  LogIn,
  LogOut,
  Layers,
  Image as ImageIcon,
  Layers3,
  TestTube2,
  ChevronLeft,
  Wand2,
  Eraser,
  Maximize2,
  FileImage,
  SearchCheck,
  Check
} from 'lucide-react';
import { useWorkspace, NavigationRoute, WebExperienceSubTab, ImageStudioTool } from '../../context/WorkspaceContext.tsx';
import { BrandLogo } from '../common/BrandLogo.tsx';

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, setMobileOpen }) => {
  const {
    activeRoute,
    setActiveRoute,
    webExpSubTab,
    imageStudioTool,
    setImageStudioTool,
    projects,
    activeProjectId,
    setActiveProjectId,
    activeProject,
    user,
    openAuthModal,
    logout,
    language,
    isRtl,
  } = useWorkspace();

  const [collapsed, setCollapsed] = useState(false);
  const [webExpExpanded, setWebExpExpanded] = useState(false);
  const [studioExpanded, setStudioExpanded] = useState(false);
  const [seoToolsExpanded, setSeoToolsExpanded] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const projectMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeRoute === 'image-studio') {
      setStudioExpanded(true);
    } else if (activeRoute === 'web-experience') {
      setWebExpExpanded(true);
    }
    if (activeRoute === 'seo-tools' || activeRoute.startsWith('seo-tool-')) {
      setSeoToolsExpanded(true);
    }
  }, [activeRoute]);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (projectMenuRef.current && !projectMenuRef.current.contains(e.target as Node)) {
        setProjectMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  const t = {
    dashboard: language === 'fa' ? 'داشبورد' : 'Dashboard',
    projects: language === 'fa' ? 'پروژه‌ها' : 'Projects',
    tasks: language === 'fa' ? 'وظایف و چک‌لیست‌ها' : 'Tasks & Checklists',
    keywords: language === 'fa' ? 'تحقیق کلمات کلیدی' : 'Keyword Research',
    topicalMap: language === 'fa' ? 'نقشه تاپیکال' : 'Topical Map',
    audit: language === 'fa' ? 'ممیزی فنی سئو' : 'SEO Audit',
    pages: language === 'fa' ? 'موجودی صفحات' : 'Page Inventory',
    opportunities: language === 'fa' ? 'فرصت‌های سئو' : 'SEO Opportunities',
    internalLinking: language === 'fa' ? 'لینک‌سازی داخلی' : 'Internal Linking',
    competitors: language === 'fa' ? 'تحلیل رقبا' : 'Competitor Research',
    content: language === 'fa' ? 'برنامه‌ریز محتوا' : 'Content Planner',
    research: language === 'fa' ? 'پایگاه دانش و پژوهش' : 'Research & Knowledge',
    experiments: language === 'fa' ? 'آزمایش‌ها و تغییرات' : 'SEO Experiments',
    imageStudio: language === 'fa' ? 'استودیو پردازش تصویر' : 'Image Processing Studio',
    studioOverview: language === 'fa' ? 'مرکز ابزارها' : 'Studio Overview',
    bgRemover: language === 'fa' ? 'حذف پس‌زمینه' : 'Background Remover',
    upscaler: language === 'fa' ? 'افزایش کیفیت AI' : 'AI Image Upscaler',
    webpConverter: language === 'fa' ? 'تبدیل به WebP' : 'WebP Converter',
    webExperience: language === 'fa' ? 'تجربه وب‌سایت' : 'Website Experience',
    webExpOverview: language === 'fa' ? 'نمای کلی' : 'Overview',
    changeRequests: language === 'fa' ? 'درخواست‌های تغییر' : 'Change Requests',
    visualAssets: language === 'fa' ? 'رسانه‌ها و بنرها' : 'Visual Assets',
    pagesComponents: language === 'fa' ? 'صفحات و کامپوننت‌ها' : 'Pages & Components',
    brandDesignSystem: language === 'fa' ? 'سیستم طراحی' : 'Design System',
    qaReleases: language === 'fa' ? 'کنترل کیفیت و انتشار' : 'QA & Releases',
    searchConsole: language === 'fa' ? 'گوگل سرچ کنسول' : 'Search Console',
    seoTools: language === 'fa' ? 'ابزارهای سئو' : 'SEO Tools',
    seoToolsOverview: language === 'fa' ? 'نمای کلی ابزارها' : 'Tools Overview',
    performanceTool: language === 'fa' ? 'سرعت و Core Web Vitals' : 'Performance & CWV',
    contentAnalyzer: language === 'fa' ? 'تحلیل محتوای سئو' : 'Content Analyzer',
    visibilityTool: language === 'fa' ? 'سرچ کنسول و Visibility' : 'Search Visibility',
    sitemapTool: language === 'fa' ? 'سایت‌مپ و لینک‌سازی' : 'Sitemap & Linking',
    competitorTool: language === 'fa' ? 'رقبا و بک‌لینک' : 'Competitor & Backlinks',
    performance: language === 'fa' ? 'ردیابی عملکرد' : 'Performance Tracking',
    templates: language === 'fa' ? 'کتابخانه الگوها' : 'Templates Library',
    settings: language === 'fa' ? 'تنظیمات' : 'Settings',
    workspaceGroup: language === 'fa' ? 'فضای کاری' : 'WORKSPACE',
    seoGroup: language === 'fa' ? 'سئو' : 'SEO',
    contentGroup: language === 'fa' ? 'محتوا' : 'CONTENT',
    creativeGroup: language === 'fa' ? 'استودیو و وب‌سایت' : 'CREATIVE & WEBSITE',
    measurementGroup: language === 'fa' ? 'سنجش و آمار' : 'MEASUREMENT',
    systemGroup: language === 'fa' ? 'سیستم' : 'SYSTEM',
    signIn: language === 'fa' ? 'ورود با حساب گوگل' : 'Sign in',
    signOut: language === 'fa' ? 'خروج' : 'Sign out',
  };

  const handleNavClick = (route: NavigationRoute, subTab?: WebExperienceSubTab) => {
    setActiveRoute(route, subTab);
    if (window.innerWidth < 1024) {
      setMobileOpen(false);
    }
  };

  const handleStudioToolClick = (tool: ImageStudioTool) => {
    setImageStudioTool(tool);
    setActiveRoute('image-studio');
    if (window.innerWidth < 1024) {
      setMobileOpen(false);
    }
  };

  const navItemClass = (isActive: boolean) =>
    `w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-foreground text-background font-semibold'
        : 'text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-foreground'
    } ${collapsed ? 'justify-center px-2' : ''}`;

  const workspaceItems: Array<{ id: NavigationRoute; label: string; icon: React.ElementType }> = [
    { id: 'dashboard', label: t.dashboard, icon: LayoutDashboard },
    { id: 'projects', label: t.projects, icon: FolderKanban },
  ];

  const seoItems: Array<{ id: NavigationRoute; label: string; icon: React.ElementType }> = [
    { id: 'tasks', label: t.tasks, icon: CheckSquare },
    { id: 'keywords', label: t.keywords, icon: KeyRound },
    { id: 'topical-map', label: t.topicalMap, icon: Network },
    { id: 'audit', label: t.audit, icon: ShieldAlert },
    { id: 'pages', label: t.pages, icon: Globe },
    { id: 'opportunities', label: t.opportunities, icon: Sparkles },
    { id: 'internal-linking', label: t.internalLinking, icon: Link2 },
    { id: 'competitors', label: t.competitors, icon: Users },
  ];

  const seoToolItems: Array<{ id: NavigationRoute; label: string; icon: React.ElementType }> = [
    { id: 'seo-tool-technical', label: t.audit, icon: ShieldAlert },
    { id: 'seo-tool-performance', label: t.performanceTool, icon: LineChart },
    { id: 'seo-tool-keywords', label: t.keywords, icon: KeyRound },
    { id: 'seo-tool-content', label: t.contentAnalyzer, icon: FileText },
    { id: 'seo-tool-visibility', label: t.visibilityTool, icon: SearchCheck },
    { id: 'seo-tool-linking', label: t.sitemapTool, icon: Link2 },
    { id: 'seo-tool-competitors', label: t.competitorTool, icon: Users },
  ];

  const contentItems: Array<{ id: NavigationRoute; label: string; icon: React.ElementType }> = [
    { id: 'content', label: t.content, icon: FileText },
    { id: 'research', label: t.research, icon: BookOpen },
    { id: 'experiments', label: t.experiments, icon: FlaskConical },
  ];

  const measurementItems: Array<{ id: NavigationRoute; label: string; icon: React.ElementType }> = [
    { id: 'search-console', label: t.searchConsole, icon: SearchCheck },
    { id: 'performance', label: t.performance, icon: LineChart },
  ];

  const systemItems: Array<{ id: NavigationRoute; label: string; icon: React.ElementType }> = [
    { id: 'templates', label: t.templates, icon: Library },
    { id: 'settings', label: t.settings, icon: Settings },
  ];

  const studioTools: Array<{ id: ImageStudioTool; label: string; icon: React.ElementType }> = [
    { id: 'remove-bg', label: t.bgRemover, icon: Eraser },
    { id: 'upscale', label: t.upscaler, icon: Maximize2 },
    { id: 'webp', label: t.webpConverter, icon: FileImage },
  ];

  const webExpSubItems: Array<{ id: WebExperienceSubTab; label: string; icon: React.ElementType }> = [
    { id: 'overview', label: t.webExpOverview, icon: LayoutDashboard },
    { id: 'change-requests', label: t.changeRequests, icon: Layers },
    { id: 'visual-assets', label: t.visualAssets, icon: ImageIcon },
    { id: 'pages-components', label: t.pagesComponents, icon: Layers3 },
    { id: 'brand-design-system', label: t.brandDesignSystem, icon: Palette },
    { id: 'qa-releases', label: t.qaReleases, icon: TestTube2 },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-sidebar border-e border-sidebar-border text-sidebar-foreground select-none">
      {/* Brand Lockup using original logo */}
      <div className="px-3.5 py-3 border-b border-sidebar-border flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-2.5 overflow-hidden text-start"
        >
          <BrandLogo size="md" />
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight leading-tight text-foreground truncate">
                SEO Workspace
              </div>
            </div>
          )}
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex p-1.5 text-muted-foreground hover:text-foreground rounded-md hover:bg-sidebar-accent transition-colors"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
            ) : isRtl ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 text-muted-foreground hover:text-foreground rounded-md hover:bg-sidebar-accent"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Project Switcher Dropdown directly in Sidebar (matching Figma reference) */}
      {!collapsed && (
        <div className="px-3 pt-3 pb-1 relative" ref={projectMenuRef}>
          <button
            type="button"
            onClick={() => setProjectMenuOpen(!projectMenuOpen)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-card border border-border hover:border-primary/40 text-xs font-medium text-foreground transition-colors"
          >
            <span className="truncate font-semibold">{activeProject?.name || 'Select Project'}</span>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          </button>

          {projectMenuOpen && (
            <div className="absolute start-3 end-3 top-full mt-1 bg-popover border border-border rounded-md shadow-sm py-1 z-50">
              <div className="max-h-52 overflow-y-auto">
                {projects.map(proj => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => {
                      setActiveProjectId(proj.id);
                      setProjectMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs text-start hover:bg-muted transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">{proj.name}</div>
                      <div className="text-[11px] text-muted-foreground font-mono truncate dir-ltr">
                        {proj.domain}
                      </div>
                    </div>
                    {proj.id === activeProjectId && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Navigation Sections */}
      <nav aria-label="Main workspace navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {/* WORKSPACE */}
        <div>
          {!collapsed && (
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold text-muted-foreground tracking-wider">
              {t.workspaceGroup}
            </div>
          )}
          <div className="space-y-0.5">
            {workspaceItems.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={navItemClass(activeRoute === item.id)}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* SEO */}
        <div>
          {!collapsed && (
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold text-muted-foreground tracking-wider">
              {t.seoGroup}
            </div>
          )}
          <div className="space-y-0.5">
            {seoItems.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={navItemClass(activeRoute === item.id)}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
            <div className="pt-1">
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => handleNavClick('seo-tools')}
                  title={collapsed ? t.seoTools : undefined}
                  className={navItemClass(activeRoute === 'seo-tools' || activeRoute.startsWith('seo-tool-'))}
                >
                  <SearchCheck className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate flex-1 text-start">{t.seoTools}</span>}
                </button>
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => setSeoToolsExpanded(!seoToolsExpanded)}
                    className="p-1.5 text-muted-foreground hover:text-foreground rounded"
                    aria-label="Toggle SEO Tools"
                  >
                    {seoToolsExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
              {!collapsed && seoToolsExpanded && (
                <div className="mt-1 space-y-0.5 ps-4 border-s border-border/80 ms-3">
                  <button
                    type="button"
                    onClick={() => handleNavClick('seo-tools')}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-[11px] transition-colors whitespace-nowrap ${activeRoute === 'seo-tools' ? 'bg-primary text-primary-foreground font-semibold' : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent'}`}
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.seoToolsOverview}</span>
                  </button>
                  {seoToolItems.map(item => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavClick(item.id)}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-[11px] transition-colors whitespace-nowrap ${activeRoute === item.id ? 'bg-primary text-primary-foreground font-semibold' : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent'}`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CONTENT */}
        <div>
          {!collapsed && (
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold text-muted-foreground tracking-wider">
              {t.contentGroup}
            </div>
          )}
          <div className="space-y-0.5">
            {contentItems.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={navItemClass(activeRoute === item.id)}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* CREATIVE & WEBSITE */}
        <div>
          {!collapsed && (
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold text-muted-foreground tracking-wider">
              {t.creativeGroup}
            </div>
          )}
          <div className="space-y-1">
            {/* Image Processing Studio */}
            <div>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => handleStudioToolClick('overview')}
                  title={collapsed ? t.imageStudio : undefined}
                  className={navItemClass(activeRoute === 'image-studio')}
                >
                  <Wand2 className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate flex-1 text-start">{t.imageStudio}</span>}
                </button>
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => setStudioExpanded(!studioExpanded)}
                    className="p-1.5 text-muted-foreground hover:text-foreground rounded"
                    aria-label="Toggle Image Studio tools"
                  >
                    {studioExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>

              {!collapsed && studioExpanded && (
                <div className="mt-1 space-y-0.5 ps-4 border-s border-border/80 ms-3">
                  {studioTools.map(tool => {
                    const ToolIcon = tool.icon;
                    const isToolActive = activeRoute === 'image-studio' && imageStudioTool === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => handleStudioToolClick(tool.id)}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-[11px] transition-colors whitespace-nowrap ${
                          isToolActive
                            ? 'bg-primary text-primary-foreground font-semibold'
                            : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent'
                        }`}
                      >
                        <ToolIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{tool.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Website Experience */}
            <div>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => handleNavClick('web-experience', collapsed ? 'overview' : webExpSubTab)}
                  title={collapsed ? t.webExperience : undefined}
                  className={navItemClass(activeRoute === 'web-experience')}
                >
                  <Palette className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate flex-1 text-start">{t.webExperience}</span>}
                </button>
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => setWebExpExpanded(!webExpExpanded)}
                    className="p-1.5 text-muted-foreground hover:text-foreground rounded"
                    aria-label="Toggle Website Experience subpages"
                  >
                    {webExpExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>

              {!collapsed && webExpExpanded && (
                <div className="mt-1 space-y-0.5 ps-4 border-s border-border/80 ms-3">
                  {webExpSubItems.map(sub => {
                    const SubIcon = sub.icon;
                    const isSubActive = activeRoute === 'web-experience' && webExpSubTab === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleNavClick('web-experience', sub.id)}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-[11px] transition-colors whitespace-nowrap ${
                          isSubActive
                            ? 'bg-primary text-primary-foreground font-semibold'
                            : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent'
                        }`}
                      >
                        <SubIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* MEASUREMENT */}
        <div>
          {!collapsed && (
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold text-muted-foreground tracking-wider">
              {t.measurementGroup}
            </div>
          )}
          <div className="space-y-0.5">
            {measurementItems.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={navItemClass(activeRoute === item.id)}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* SYSTEM */}
        <div>
          {!collapsed && (
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold text-muted-foreground tracking-wider">
              {t.systemGroup}
            </div>
          )}
          <div className="space-y-0.5">
            {systemItems.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={navItemClass(activeRoute === item.id)}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Bottom User Footer (matching reference footer style) */}
      <div className="p-3 border-t border-sidebar-border bg-sidebar">
        {user ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  className="w-7 h-7 rounded-full shrink-0 border border-border object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-primary/15 text-primary flex items-center justify-center font-semibold text-xs shrink-0">
                  {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                </div>
              )}
              {!collapsed && (
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground truncate">
                    {user.displayName || 'SEO Specialist'}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate dir-ltr">
                    {user.email || 'Local Workspace'}
                  </div>
                </div>
              )}
            </div>
            {!collapsed && (
              <button
                type="button"
                onClick={() => logout()}
                className="p-1.5 text-muted-foreground hover:text-destructive rounded hover:bg-sidebar-accent transition-colors shrink-0"
                title={t.signOut}
                aria-label={t.signOut}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => openAuthModal()}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium bg-card border border-border hover:bg-sidebar-accent text-foreground transition-colors ${
              collapsed ? 'justify-center px-1.5' : ''
            }`}
          >
            <LogIn className="w-4 h-4 text-primary shrink-0" />
            {!collapsed && <span>{t.signIn}</span>}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 h-screen sticky top-0 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-xl z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
