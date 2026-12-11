/**
 * Header Navigation Component
 * Clean single-row top bar matching the reference layout:
 * Left: Mobile sidebar toggle + domain & breadcrumb trail
 * Right: Search workspace (Cmd+K), Quick Create, Drive Export, Language toggle
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Search,
  Plus,
  Globe2,
  HardDrive,
  CheckSquare,
  KeyRound,
  FileText,
  ShieldAlert,
  Sparkles,
  Layers,
  Image as ImageIcon,
} from 'lucide-react';
import { useWorkspace, NavigationRoute } from '../../context/WorkspaceContext.tsx';

interface HeaderProps {
  onOpenMobileSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileSidebar }) => {
  const {
    activeRoute,
    webExpSubTab,
    imageStudioTool,
    activeProject,
    openGlobalSearch,
    openQuickCreate,
    language,
    setLanguage,
    driveAccessToken,
    openDriveExport,
  } = useWorkspace();

  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const quickRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (quickRef.current && !quickRef.current.contains(e.target as Node)) {
        setQuickMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getBreadcrumbLabel = (route: NavigationRoute) => {
    const map: Record<string, { en: string; fa: string }> = {
      dashboard: { en: 'Dashboard', fa: 'داشبورد' },
      projects: { en: 'Projects', fa: 'پروژه‌ها' },
      tasks: { en: 'Tasks & Checklists', fa: 'وظایف و چک‌لیست‌ها' },
      keywords: { en: 'Keyword Research', fa: 'تحقیق کلمات کلیدی' },
      content: { en: 'Content Planner', fa: 'برنامه‌ریز محتوا' },
      'topical-map': { en: 'Topical Map', fa: 'نقشه تاپیکال' },
      audit: { en: 'SEO Audit', fa: 'ممیزی فنی سئو' },
      pages: { en: 'Page Inventory', fa: 'موجودی صفحات' },
      research: { en: 'Research & Knowledge', fa: 'پایگاه دانش' },
      opportunities: { en: 'SEO Opportunities', fa: 'فرصت‌های سئو' },
      'internal-linking': { en: 'Internal Linking', fa: 'لینک‌سازی داخلی' },
      experiments: { en: 'SEO Experiments', fa: 'آزمایش‌ها' },
      competitors: { en: 'Competitor Research', fa: 'تحلیل رقبا' },
      performance: { en: 'Performance Tracking', fa: 'ردیابی عملکرد' },
      'search-console': { en: 'Google Search Console', fa: 'گوگل سرچ کنسول' },
      'image-studio': { en: 'Image Processing Studio', fa: 'استودیو پردازش تصویر' },
      templates: { en: 'Templates Library', fa: 'کتابخانه الگوها' },
      settings: { en: 'Settings', fa: 'تنظیمات' },
      'web-experience': { en: 'Website Experience', fa: 'تجربه وب‌سایت' },
    };

    const base = map[route] ? (language === 'fa' ? map[route].fa : map[route].en) : route;

    if (route === 'image-studio' && imageStudioTool !== 'overview') {
      const toolMap: Record<string, { en: string; fa: string }> = {
        'remove-bg': { en: 'Background Remover', fa: 'حذف پس‌زمینه' },
        upscale: { en: 'AI Image Upscaler', fa: 'افزایش کیفیت AI' },
        webp: { en: 'WebP Converter', fa: 'تبدیل به WebP' },
      };
      const sub = toolMap[imageStudioTool];
      return `${base} / ${language === 'fa' ? sub.fa : sub.en}`;
    }

    if (route === 'web-experience') {
      const subMap: Record<string, { en: string; fa: string }> = {
        overview: { en: 'Overview', fa: 'نمای کلی' },
        'change-requests': { en: 'Change Requests', fa: 'درخواست‌های تغییر' },
        'visual-assets': { en: 'Visual Assets', fa: 'رسانه‌ها و بنرها' },
        'pages-components': { en: 'Pages & Components', fa: 'صفحات و کامپوننت‌ها' },
        'brand-design-system': { en: 'Design System', fa: 'سیستم طراحی' },
        'qa-releases': { en: 'QA & Releases', fa: 'کنترل کیفیت و انتشارات' },
      };
      const subTitle = subMap[webExpSubTab] ? (language === 'fa' ? subMap[webExpSubTab].fa : subMap[webExpSubTab].en) : webExpSubTab;
      return `${base} / ${subTitle}`;
    }

    return base;
  };

  const handleExportWorkspaceToDrive = () => {
    const reportJson = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        project: activeProject,
        note: 'SEO Workspace export',
      },
      null,
      2
    );
    openDriveExport({
      title: `${activeProject?.name || 'SEO_Workspace'}_Report_${new Date().toISOString().slice(0, 10)}.json`,
      content: reportJson,
      mimeType: 'application/json',
    });
  };

  return (
    <header className="sticky top-0 z-40 bg-card border-b border-border h-13 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile drawer trigger + domain breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-1.5 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted shrink-0"
          aria-label="Open navigation sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-xs min-w-0">
          <span className="font-semibold text-foreground dir-ltr truncate max-w-[160px] sm:max-w-[220px]">
            {activeProject?.domain || 'workspace'}
          </span>
          <span className="text-muted-foreground/60 hidden sm:inline" aria-hidden="true">/</span>
          <span className="text-muted-foreground hidden sm:inline truncate">
            {getBreadcrumbLabel(activeRoute)}
          </span>
        </div>
      </div>

      {/* Right: Utility Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={openGlobalSearch}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-background hover:bg-muted border border-border text-xs text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap shrink-0"
          title="Search workspace (Cmd+K)"
        >
          <Search className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="hidden sm:inline">
            {language === 'fa' ? 'جستجوی فضای کاری' : 'Search workspace'}
          </span>
          <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono bg-card border border-border rounded text-muted-foreground">
            ⌘K
          </kbd>
        </button>

        {/* Quick Create */}
        <div className="relative" ref={quickRef}>
          <button
            type="button"
            onClick={() => setQuickMenuOpen(!quickMenuOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{language === 'fa' ? 'ایجاد' : 'Create'}</span>
          </button>

          {quickMenuOpen && (
            <div className="absolute top-full mt-1 end-0 w-52 bg-popover border border-border rounded-md shadow-md py-1 z-50 text-xs">
              <div className="px-3 py-1.5 text-[10px] uppercase font-semibold text-muted-foreground border-b border-border">
                {language === 'fa' ? 'ایجاد سریع' : 'Quick Create'}
              </div>
              <button
                type="button"
                onClick={() => { setQuickMenuOpen(false); openQuickCreate('task'); }}
                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-muted text-start"
              >
                <CheckSquare className="w-3.5 h-3.5 text-primary" />
                <span>{language === 'fa' ? 'وظیفه جدید' : 'New Task'}</span>
              </button>
              <button
                type="button"
                onClick={() => { setQuickMenuOpen(false); openQuickCreate('keyword'); }}
                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-muted text-start"
              >
                <KeyRound className="w-3.5 h-3.5 text-primary" />
                <span>{language === 'fa' ? 'کلمه کلیدی' : 'New Keyword'}</span>
              </button>
              <button
                type="button"
                onClick={() => { setQuickMenuOpen(false); openQuickCreate('brief'); }}
                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-muted text-start"
              >
                <FileText className="w-3.5 h-3.5 text-primary" />
                <span>{language === 'fa' ? 'بریف محتوا' : 'Content Brief'}</span>
              </button>
              <button
                type="button"
                onClick={() => { setQuickMenuOpen(false); openQuickCreate('audit'); }}
                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-muted text-start"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-destructive" />
                <span>{language === 'fa' ? 'مورد ممیزی' : 'Audit Finding'}</span>
              </button>
              <button
                type="button"
                onClick={() => { setQuickMenuOpen(false); openQuickCreate('opportunity'); }}
                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-muted text-start"
              >
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                <span>{language === 'fa' ? 'فرصت سئو' : 'SEO Opportunity'}</span>
              </button>
              <div className="border-t border-border my-1" />
              <button
                type="button"
                onClick={() => { setQuickMenuOpen(false); openQuickCreate('change-request'); }}
                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-muted text-start"
              >
                <Layers className="w-3.5 h-3.5 text-primary" />
                <span>{language === 'fa' ? 'درخواست تغییر' : 'Change Request'}</span>
              </button>
              <button
                type="button"
                onClick={() => { setQuickMenuOpen(false); openQuickCreate('asset'); }}
                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-muted text-start"
              >
                <ImageIcon className="w-3.5 h-3.5 text-primary" />
                <span>{language === 'fa' ? 'رسانه جدید' : 'Visual Asset'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Google Drive Export */}
        <button
          type="button"
          onClick={handleExportWorkspaceToDrive}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md hover:bg-muted border border-border text-xs text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap shrink-0"
          title={driveAccessToken ? 'Export workspace report to Google Drive' : 'Sign in with Google for Drive exports'}
        >
          <HardDrive className={`w-3.5 h-3.5 ${driveAccessToken ? 'text-primary' : 'text-muted-foreground'}`} />
          <span className="hidden xl:inline">Drive</span>
        </button>

        {/* Language Switcher */}
        <button
          type="button"
          onClick={() => setLanguage(language === 'en' ? 'fa' : 'en')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md hover:bg-muted border border-border text-xs text-muted-foreground hover:text-foreground font-medium transition-colors whitespace-nowrap shrink-0"
          title="Switch Language / تغییر زبان"
        >
          <Globe2 className="w-3.5 h-3.5" />
          <span>{language === 'en' ? 'فارسی' : 'EN'}</span>
        </button>
      </div>
    </header>
  );
};
