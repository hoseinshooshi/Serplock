/**
 * Website Experience Workspace View - Production Grade Creative + UX + Web Operations
 * Comprehensive management of UI/UX improvements, visual assets, creative briefs, design tokens, QA & releases
 */
import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard,
  Layers,
  Image as ImageIcon,
  Layers3,
  Palette,
  TestTube2,
  Plus,
  Search,
  Filter,
  CheckCircle,
  AlertTriangle,
  Clock,
  ExternalLink,
  ChevronRight,
  Eye,
  Sliders,
  Sparkles,
  ArrowRight,
  Calendar,
  Smartphone,
  Monitor,
  Tablet,
  Check,
  X,
  History,
  FileCheck2,
  Trash2,
  Upload,
  ArrowUpRight,
  Lightbulb,
  GitMerge,
  Copy,
  Columns,
  Table as TableIcon,
  Tag,
  ArrowDownRight,
  Flame,
  CheckCircle2,
} from 'lucide-react';
import { useWorkspace, WebExperienceSubTab } from '../context/WorkspaceContext.tsx';
import {
  ChangeRequest,
  ChangeRequestStatus,
  ChangeRequestType,
  VisualAsset,
  WebsitePage,
  WebsiteComponent,
  DesignSystemRule,
  QARecord,
  ReleaseRecord,
  WebsiteImprovementIdea,
} from '../types/seo.ts';
import { AssetUploadModal } from '../components/webexp/AssetUploadModal.tsx';
import { VersionCompareModal } from '../components/webexp/VersionCompareModal.tsx';
import { FourStageCompareModal } from '../components/webexp/FourStageCompareModal.tsx';
import { ChangeRequestModal } from '../components/webexp/ChangeRequestModal.tsx';
import { BacklogIdeaModal } from '../components/webexp/BacklogIdeaModal.tsx';
import {
  PageModal,
  ComponentModal,
  DesignRuleModal,
  QARunModal,
  ReleaseModal,
} from '../components/webexp/WebExpModals.tsx';
import { SeoUxPipelineView } from '../components/webexp/SeoUxPipelineView.tsx';

export const WebExperienceView: React.FC = () => {
  const {
    webExpSubTab,
    setWebExpSubTab,
    activeProject,
    tasks,
    opportunities,
    auditFindings,
    changeRequests,
    visualAssets,
    websitePages,
    websiteComponents,
    designRules,
    qaRecords,
    releases,
    improvementIdeas,
    webActivities,
    saveChangeRequest,
    deleteChangeRequest,
    updateChangeRequestStatus,
    saveVisualAsset,
    deleteVisualAsset,
    saveWebsitePage,
    deleteWebsitePage,
    saveWebsiteComponent,
    deleteWebsiteComponent,
    saveDesignRule,
    deleteDesignRule,
    saveQARecord,
    deleteQARecord,
    createFollowUpTaskFromQA,
    saveRelease,
    deleteRelease,
    saveImprovementIdea,
    deleteImprovementIdea,
    convertIdeaToChangeRequest,
    addWebExpActivity,
    language,
    isRtl,
    setActiveRoute,
  } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');

  // Selected detail states
  const [selectedRequest, setSelectedRequest] = useState<ChangeRequest | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<VisualAsset | null>(null);
  const [activeAssetVariant, setActiveAssetVariant] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Modals state
  const [isAssetUploadOpen, setIsAssetUploadOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<VisualAsset | null>(null);

  const [isVersionCompareOpen, setIsVersionCompareOpen] = useState(false);
  const [assetToCompare, setAssetToCompare] = useState<VisualAsset | null>(null);

  const [isFourStageOpen, setIsFourStageOpen] = useState(false);
  const [requestForFourStage, setRequestForFourStage] = useState<ChangeRequest | null>(null);

  const [isChangeRequestModalOpen, setIsChangeRequestModalOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState<ChangeRequest | null>(null);

  const [isBacklogModalOpen, setIsBacklogModalOpen] = useState(false);
  const [editingIdea, setEditingIdea] = useState<WebsiteImprovementIdea | null>(null);

  const [isPageModalOpen, setIsPageModalOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<WebsitePage | null>(null);

  const [isComponentModalOpen, setIsComponentModalOpen] = useState(false);
  const [editingComponent, setEditingComponent] = useState<WebsiteComponent | null>(null);

  const [isDesignRuleModalOpen, setIsDesignRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<DesignSystemRule | null>(null);

  const [isQARunModalOpen, setIsQARunModalOpen] = useState(false);
  const [editingQA, setEditingQA] = useState<QARecord | null>(null);

  const [isReleaseModalOpen, setIsReleaseModalOpen] = useState(false);
  const [editingRelease, setEditingRelease] = useState<ReleaseRecord | null>(null);

  // Scoped project items
  const projectRequests = useMemo(
    () => changeRequests.filter(cr => !activeProject || cr.projectId === activeProject.id),
    [changeRequests, activeProject]
  );
  const projectAssets = useMemo(
    () => visualAssets.filter(va => !activeProject || va.projectId === activeProject.id),
    [visualAssets, activeProject]
  );
  const projectPages = useMemo(
    () => websitePages.filter(wp => !activeProject || wp.projectId === activeProject.id),
    [websitePages, activeProject]
  );
  const projectComponents = useMemo(
    () => websiteComponents.filter(wc => !activeProject || wc.projectId === activeProject.id),
    [websiteComponents, activeProject]
  );
  const projectRules = useMemo(
    () => designRules.filter(dr => !activeProject || dr.projectId === activeProject.id),
    [designRules, activeProject]
  );
  const projectQARecords = useMemo(
    () => qaRecords.filter(qa => !activeProject || qa.projectId === activeProject.id),
    [qaRecords, activeProject]
  );
  const projectReleases = useMemo(
    () => releases.filter(r => !activeProject || r.projectId === activeProject.id),
    [releases, activeProject]
  );
  const projectIdeas = useMemo(
    () => (improvementIdeas || []).filter(i => !activeProject || i.projectId === activeProject.id),
    [improvementIdeas, activeProject]
  );

  // Workflow statuses
  const workflowStatuses: ChangeRequestStatus[] = [
    'Idea',
    'Brief Ready',
    'Design in Progress',
    'Awaiting Review',
    'Approved',
    'Ready for Implementation',
    'Implementation in Progress',
    'QA',
    'Ready to Publish',
    'Live',
    'Verified',
  ];

  const subTabs = [
    { id: 'overview' as WebExperienceSubTab, label: isRtl ? 'نمای کلی' : 'Overview', icon: LayoutDashboard },
    { id: 'backlog' as WebExperienceSubTab, label: isRtl ? 'بک‌لاگ ایده‌ها' : 'Backlog', icon: Lightbulb },
    { id: 'change-requests' as WebExperienceSubTab, label: isRtl ? 'درخواست‌های تغییر و بریف' : 'Change Requests', icon: Layers },
    { id: 'visual-assets' as WebExperienceSubTab, label: isRtl ? 'کتابخانه رسانه (Asset Library)' : 'Visual Assets', icon: ImageIcon },
    { id: 'pages-components' as WebExperienceSubTab, label: isRtl ? 'صفحات و کامپوننت‌ها' : 'Pages & Components', icon: Layers3 },
    { id: 'brand-design-system' as WebExperienceSubTab, label: isRtl ? 'سیستم طراحی و برند' : 'Brand & Design System', icon: Palette },
    { id: 'qa-releases' as WebExperienceSubTab, label: isRtl ? 'کنترل کیفیت و انتشارات' : 'QA & Releases', icon: TestTube2 },
    { id: 'seo-pipeline' as WebExperienceSubTab, label: isRtl ? 'زنجیره ارزش سئو و تجربه' : 'SEO ↔ UX Pipeline', icon: GitMerge },
  ];

  const handleCopyToken = (token: string) => {
    navigator.clipboard?.writeText(token);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  /* =========================================================
   * 1. OVERVIEW DASHBOARD
   * ========================================================= */
  const renderOverview = () => {
    const totalRequests = projectRequests.length;
    const pendingDesignApprovals = projectRequests.filter(r => r.status === 'Awaiting Review').length;
    const inImplementation = projectRequests.filter(r => r.status === 'Implementation in Progress').length;
    const assetsInReview = projectAssets.filter(a => a.status === 'In Review').length;
    const qaFailures = projectQARecords.filter(qa => qa.result === 'Fail').length;
    const backlogCount = projectIdeas.filter(i => i.status !== 'Converted' && i.status !== 'Declined').length;

    return (
      <div className="space-y-6">
        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="bg-white p-4 rounded-xl border border-[#e8e6e1] shadow-xs">
            <span className="text-[11px] font-medium text-slate-500 block mb-1">
              {isRtl ? 'درخواست‌های تغییر' : 'Change Requests'}
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-800">{totalRequests}</span>
              <span className="text-[11px] text-[#7c9082] font-medium">Active</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#e8e6e1] shadow-xs">
            <span className="text-[11px] font-medium text-slate-500 block mb-1">
              {isRtl ? 'انتظار تأیید دیزاین' : 'Design Approvals'}
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-amber-600">{pendingDesignApprovals}</span>
              <span className="text-[11px] text-amber-700 font-medium">Awaiting</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#e8e6e1] shadow-xs">
            <span className="text-[11px] font-medium text-slate-500 block mb-1">
              {isRtl ? 'توسعه فرانت‌اند' : 'In Development'}
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-indigo-600">{inImplementation}</span>
              <span className="text-[11px] text-indigo-700 font-medium">Coding</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#e8e6e1] shadow-xs">
            <span className="text-[11px] font-medium text-slate-500 block mb-1">
              {isRtl ? 'رسانه‌های تحت بررسی' : 'Assets in Review'}
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-sky-600">{assetsInReview}</span>
              <span className="text-[11px] text-sky-700 font-medium">Library</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#e8e6e1] shadow-xs">
            <span className="text-[11px] font-medium text-slate-500 block mb-1">
              {isRtl ? 'ایرادات QA و باگ‌ها' : 'QA Issues'}
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-rose-600">{qaFailures}</span>
              <span className="text-[11px] text-rose-700 font-medium">{qaFailures > 0 ? 'Fix needed' : 'Clean'}</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#e8e6e1] shadow-xs">
            <span className="text-[11px] font-medium text-slate-500 block mb-1">
              {isRtl ? 'ایده‌های بک‌لاگ' : 'Backlog Ideas'}
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-800">{backlogCount}</span>
              <span className="text-[11px] text-emerald-700 font-medium">Pipeline</span>
            </div>
          </div>
        </div>

        {/* Quick Action Bar */}
        <div className="flex flex-wrap items-center gap-2.5 p-3.5 bg-white border border-[#e8e6e1] rounded-xl shadow-xs">
          <span className="text-xs font-semibold text-slate-600">
            {isRtl ? 'اقدام سریع:' : 'Quick Actions:'}
          </span>
          <button
            onClick={() => {
              setEditingRequest(null);
              setIsChangeRequestModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#7c9082] hover:bg-[#6c7f71] text-white text-xs font-medium rounded-lg transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isRtl ? 'درخواست تغییر جدید (Creative Brief)' : 'New Change Request'}</span>
          </button>
          <button
            onClick={() => {
              setEditingAsset(null);
              setIsAssetUploadOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#e8e6e1] hover:border-[#7c9082] text-slate-700 text-xs font-medium rounded-lg transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-[#7c9082]" />
            <span>{isRtl ? 'آپلود رسانه جدید' : 'Upload Asset'}</span>
          </button>
          <button
            onClick={() => {
              setEditingIdea(null);
              setIsBacklogModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#e8e6e1] hover:border-amber-500 text-slate-700 text-xs font-medium rounded-lg transition-colors"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            <span>{isRtl ? 'ثبت ایده بهبود' : 'New Improvement Idea'}</span>
          </button>
          <button
            onClick={() => {
              setEditingQA(null);
              setIsQARunModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#e8e6e1] hover:border-indigo-500 text-slate-700 text-xs font-medium rounded-lg transition-colors"
          >
            <TestTube2 className="w-3.5 h-3.5 text-indigo-500" />
            <span>{isRtl ? 'اجرای تست QA' : 'Run Visual QA'}</span>
          </button>
        </div>

        {/* 2-Column: Recent Requests + Activity Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Requests List (2 Columns) */}
          <div className="lg:col-span-2 bg-white border border-[#e8e6e1] rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-semibold text-slate-800">
                {isRtl ? 'درخواست‌های فعال و مراحل پیشرفت' : 'Active Improvement Requests'}
              </h3>
              <button
                onClick={() => setWebExpSubTab('change-requests')}
                className="text-xs text-[#7c9082] hover:underline flex items-center gap-1"
              >
                <span>{isRtl ? 'مشاهده همه' : 'View all'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              {projectRequests.slice(0, 4).map(cr => (
                <div
                  key={cr.id}
                  onClick={() => {
                    setSelectedRequest(cr);
                    setWebExpSubTab('change-requests');
                  }}
                  className="p-3.5 rounded-lg border border-[#e8e6e1] hover:border-[#7c9082]/60 hover:bg-[#f8f7f4]/40 cursor-pointer transition-all flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#7c9082]/10 text-[#7c9082] font-semibold">
                        {cr.requestType}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-md font-medium ${
                        cr.priority === 'Critical' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {cr.priority}
                      </span>
                    </div>
                    <h4 className="text-xs font-semibold text-slate-800">{cr.title}</h4>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{cr.description}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                      {cr.status}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setRequestForFourStage(cr);
                        setIsFourStageOpen(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-[#7c9082] rounded-lg hover:bg-slate-100"
                      title={isRtl ? 'سیر تکامل ۴ مرحله‌ای' : '4-Stage Evolution'}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Activity Feed (1 Column) */}
          <div className="bg-white border border-[#e8e6e1] rounded-xl p-5 shadow-xs flex flex-col">
            <h3 className="text-xs font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <History className="w-4 h-4 text-[#7c9082]" />
              <span>{isRtl ? 'فعالیت‌های اخیر تیم و رسانه‌ها' : 'Recent Experience Activities'}</span>
            </h3>

            <div className="space-y-3.5 flex-1 overflow-y-auto max-h-[380px] pr-1">
              {(webActivities || []).map(act => (
                <div key={act.id} className="flex items-start gap-2.5 text-xs">
                  <div className="w-6 h-6 rounded-full bg-[#7c9082]/15 text-[#7c9082] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="font-semibold text-slate-800">{act.title}</p>
                    <p className="text-[11px] text-slate-500 leading-relaxed">{act.description}</p>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400">
                      <span>{act.user}</span>
                      <span>•</span>
                      <span>{act.timestamp}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  /* =========================================================
   * 2. BACKLOG SECTION
   * ========================================================= */
  const renderBacklog = () => {
    return (
      <div className="space-y-4">
        {/* Header bar */}
        <div className="flex items-center justify-between p-4 bg-white border border-[#e8e6e1] rounded-xl shadow-xs">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">
              {isRtl ? 'بک‌لاگ ایده‌های بهبود وب‌سایت' : 'Website Improvement Backlog'}
            </h2>
            <p className="text-xs text-slate-500">
              {isRtl
                ? 'ثبت، امتیازدهی (تأثیر و تلاش)، اولویت‌بندی ایده‌ها و تبدیل ۱-کلیکه به بریف رسمی و درخواست تغییر'
                : 'Capture, evaluate (Impact & Effort), and convert concepts to full Change Requests in 1 click.'}
            </p>
          </div>

          <button
            onClick={() => {
              setEditingIdea(null);
              setIsBacklogModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#7c9082] hover:bg-[#6c7f71] text-white text-xs font-medium rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? 'افزودن ایده جدید' : 'New Improvement Idea'}</span>
          </button>
        </div>

        {/* Ideas Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projectIdeas.map(idea => (
            <div
              key={idea.id}
              className="bg-white border border-[#e8e6e1] rounded-xl p-4 shadow-xs flex flex-col justify-between hover:border-[#7c9082]/60 transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 font-semibold border border-amber-200">
                    {idea.category}
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    idea.status === 'Converted' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {idea.status}
                  </span>
                </div>

                <h3 className="text-xs font-semibold text-slate-800 leading-snug">{idea.title}</h3>
                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">{idea.description}</p>

                {idea.relatedPageUrl && (
                  <p className="text-[11px] text-slate-400 font-mono truncate">
                    {idea.relatedPageUrl}
                  </p>
                )}

                {/* Impact & Effort tags */}
                <div className="flex items-center gap-2 pt-1 text-[11px]">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                    Impact: {idea.impact}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                    Effort: {idea.effort}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-4 pt-3 border-t border-[#e8e6e1] flex items-center justify-between">
                {idea.status === 'Converted' ? (
                  <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'تبدیل شده به درخواست تغییر' : 'Converted to CR'}</span>
                  </span>
                ) : (
                  <button
                    onClick={async () => {
                      const newId = await convertIdeaToChangeRequest(idea.id);
                      setWebExpSubTab('change-requests');
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#7c9082] hover:bg-[#6c7f71] text-white text-xs font-medium rounded-lg transition-colors"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'تبدیل به درخواست تغییر (Convert to CR)' : 'Convert to Change Request'}</span>
                  </button>
                )}

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingIdea(idea);
                      setIsBacklogModalOpen(true);
                    }}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteImprovementIdea(idea.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  /* =========================================================
   * 3. CHANGE REQUESTS SECTION
   * ========================================================= */
  const renderChangeRequests = () => {
    return (
      <div className="space-y-4">
        {/* Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 bg-white border border-[#e8e6e1] rounded-xl shadow-xs">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 rtl:right-3 rtl:left-auto" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={isRtl ? 'جستجو در درخواست‌های تغییر و بریف‌ها...' : 'Search change requests & briefs...'}
                className="w-full text-xs pl-9 pr-4 rtl:pr-9 rtl:pl-4 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              />
            </div>

            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg bg-white"
            >
              <option value="all">{isRtl ? 'همه وضعیت‌ها' : 'All Statuses'}</option>
              {workflowStatuses.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md ${viewMode === 'table' ? 'bg-white shadow-xs text-slate-800' : 'text-slate-500'}`}
              >
                <TableIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                className={`p-1.5 rounded-md ${viewMode === 'kanban' ? 'bg-white shadow-xs text-slate-800' : 'text-slate-500'}`}
              >
                <Columns className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => {
                setEditingRequest(null);
                setIsChangeRequestModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#7c9082] hover:bg-[#6c7f71] text-white text-xs font-medium rounded-lg shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{isRtl ? 'درخواست تغییر و بریف جدید' : 'New Change Request'}</span>
            </button>
          </div>
        </div>

        {/* View mode table */}
        {viewMode === 'table' ? (
          <div className="bg-white border border-[#e8e6e1] rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left rtl:text-right">
                <thead className="bg-[#f8f7f4] border-b border-[#e8e6e1] text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-4">{isRtl ? 'عنوان و بریف' : 'Title & Scope'}</th>
                    <th className="py-3 px-4">{isRtl ? 'نوع تغییر' : 'Type'}</th>
                    <th className="py-3 px-4">{isRtl ? 'اولویت' : 'Priority'}</th>
                    <th className="py-3 px-4">{isRtl ? 'مرحله' : 'Status'}</th>
                    <th className="py-3 px-4">{isRtl ? 'صفحه متأثر' : 'Target Page'}</th>
                    <th className="py-3 px-4">{isRtl ? 'مسئول' : 'Assignee'}</th>
                    <th className="py-3 px-4 text-center">{isRtl ? 'سیر تکامل' : 'Visuals'}</th>
                    <th className="py-3 px-4 text-right rtl:text-left">{isRtl ? 'عملیات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e6e1]">
                  {projectRequests.map(cr => (
                    <tr
                      key={cr.id}
                      onClick={() => setSelectedRequest(cr)}
                      className={`hover:bg-slate-50/80 cursor-pointer transition-colors ${
                        selectedRequest?.id === cr.id ? 'bg-[#7c9082]/5' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-semibold text-slate-800 max-w-xs">
                        <div className="truncate">{cr.title}</div>
                        {cr.creativeBrief?.objective && (
                          <div className="text-[11px] font-normal text-slate-500 line-clamp-1">
                            {cr.creativeBrief.objective}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[11px]">
                          {cr.requestType}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          cr.priority === 'Critical' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {cr.priority}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={cr.status}
                          onClick={e => e.stopPropagation()}
                          onChange={e => updateChangeRequestStatus(cr.id, e.target.value as ChangeRequestStatus)}
                          className="px-2 py-1 text-[11px] font-medium border border-[#e8e6e1] rounded-md bg-white text-slate-800"
                        >
                          {workflowStatuses.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500 max-w-[150px] truncate">
                        {cr.affectedPageUrl || '-'}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{cr.assignee || 'Unassigned'}</td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            setRequestForFourStage(cr);
                            setIsFourStageOpen(true);
                          }}
                          className="p-1.5 text-slate-500 hover:text-[#7c9082] rounded-md hover:bg-slate-100 transition-colors"
                          title={isRtl ? 'مشاهده سیر ۴ مرحله‌ای' : 'View 4-Stage Evolution'}
                        >
                          <Eye className="w-4 h-4 inline" />
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right rtl:text-left">
                        <div className="flex items-center justify-end rtl:justify-start gap-1">
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              setEditingRequest(cr);
                              setIsChangeRequestModalOpen(true);
                            }}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              deleteChangeRequest(cr.id);
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded-md"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Kanban View */
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-4 min-w-[1200px]">
              {workflowStatuses.slice(0, 7).map(colStatus => {
                const colRequests = projectRequests.filter(r => r.status === colStatus);
                return (
                  <div key={colStatus} className="w-72 shrink-0 bg-slate-50 rounded-xl p-3 border border-[#e8e6e1] flex flex-col">
                    <div className="flex items-center justify-between mb-3 px-1">
                      <span className="text-xs font-semibold text-slate-800">{colStatus}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-mono">
                        {colRequests.length}
                      </span>
                    </div>

                    <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[550px]">
                      {colRequests.map(cr => (
                        <div
                          key={cr.id}
                          onClick={() => setSelectedRequest(cr)}
                          className="bg-white p-3 rounded-lg border border-[#e8e6e1] hover:border-[#7c9082] shadow-2xs cursor-pointer transition-all space-y-2"
                        >
                          <span className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                            cr.priority === 'Critical' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {cr.priority}
                          </span>
                          <h4 className="text-xs font-semibold text-slate-800 line-clamp-2">{cr.title}</h4>
                          <p className="text-[11px] text-slate-500 line-clamp-2">{cr.description}</p>
                          <div className="pt-2 border-t border-[#e8e6e1] flex items-center justify-between text-[11px] text-slate-400">
                            <span>{cr.assignee || 'Unassigned'}</span>
                            <Eye
                              onClick={(e) => {
                                e.stopPropagation();
                                setRequestForFourStage(cr);
                                setIsFourStageOpen(true);
                              }}
                              className="w-3.5 h-3.5 hover:text-[#7c9082]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Selected Request Detail & Creative Brief Drawer */}
        {selectedRequest && (
          <div className="bg-white border border-[#e8e6e1] rounded-xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-[#e8e6e1] pb-4">
              <div>
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#7c9082]/10 text-[#7c9082] font-semibold mb-1 inline-block">
                  {selectedRequest.requestType} • Priority: {selectedRequest.priority}
                </span>
                <h3 className="text-sm font-bold text-slate-800">{selectedRequest.title}</h3>
                <p className="text-xs text-slate-500">{selectedRequest.description}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setRequestForFourStage(selectedRequest);
                    setIsFourStageOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#f8f7f4] border border-[#e8e6e1] hover:border-[#7c9082] text-xs font-medium text-slate-700 rounded-lg transition-colors"
                >
                  <Eye className="w-3.5 h-3.5 text-[#7c9082]" />
                  <span>{isRtl ? 'مشاهده ۴ مرحله تکامل' : '4-Stage Evolution'}</span>
                </button>
                <button
                  onClick={() => {
                    setEditingRequest(selectedRequest);
                    setIsChangeRequestModalOpen(true);
                  }}
                  className="px-3 py-1.5 bg-[#7c9082] text-white text-xs font-medium rounded-lg hover:bg-[#6c7f71] transition-colors"
                >
                  {isRtl ? 'ویرایش بریف کامل' : 'Edit Brief'}
                </button>
              </div>
            </div>

            {/* Creative Brief Full View */}
            {selectedRequest.creativeBrief && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 bg-[#f8f7f4] rounded-lg border border-[#e8e6e1] space-y-1">
                  <span className="font-semibold text-slate-700 block">{isRtl ? 'هدف دیزاین' : 'Creative Objective'}</span>
                  <p className="text-slate-600 leading-relaxed">{selectedRequest.creativeBrief.objective}</p>
                </div>

                <div className="p-3.5 bg-[#f8f7f4] rounded-lg border border-[#e8e6e1] space-y-1">
                  <span className="font-semibold text-slate-700 block">{isRtl ? 'کپی‌رایتینگ و تیتر' : 'Copy Headlines & CTA'}</span>
                  <p className="text-slate-800 font-medium">{selectedRequest.creativeBrief.copyHeadlines || '-'}</p>
                  <p className="text-[#7c9082] font-semibold">{selectedRequest.creativeBrief.callToActionText || '-'}</p>
                </div>

                <div className="p-3.5 bg-[#f8f7f4] rounded-lg border border-[#e8e6e1] space-y-1">
                  <span className="font-semibold text-slate-700 block">{isRtl ? 'ابعاد و ریسپانسیو' : 'Dimensions & Variants'}</span>
                  <p className="text-slate-600">{selectedRequest.creativeBrief.requiredDimensions || '-'}</p>
                  <p className="text-slate-500 text-[11px]">{selectedRequest.creativeBrief.responsiveVariants || '-'}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  /* =========================================================
   * 4. VISUAL ASSETS SECTION
   * ========================================================= */
  const renderVisualAssets = () => {
    return (
      <div className="space-y-4">
        {/* Top bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 bg-white border border-[#e8e6e1] rounded-xl shadow-xs">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">
              {isRtl ? 'کتابخانه رسانه (Asset Library) و نگهداری فایل‌های اصلی' : 'Visual Asset Library & Master Files'}
            </h2>
            <p className="text-xs text-slate-500">
              {isRtl
                ? 'مدیریت فایل‌های واقعی، استخراج ابعاد خودکار، نسخه‌بندی کامل و مقایسه بصری نسخه‌ها'
                : 'Real image uploads, dimension auto-detection, desktop/tablet/mobile variants, and version diffing.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setEditingAsset(null);
                setIsAssetUploadOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#7c9082] hover:bg-[#6c7f71] text-white text-xs font-medium rounded-lg shadow-xs transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>{isRtl ? 'آپلود رسانه جدید' : 'Upload New Asset'}</span>
            </button>
          </div>
        </div>

        {/* Asset Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projectAssets.map(asset => {
            const hasMultipleVersions = asset.versions && asset.versions.length > 1;
            const currentImg = activeAssetVariant === 'mobile' ? (asset.mobileUrl || asset.desktopUrl) : activeAssetVariant === 'tablet' ? (asset.tabletUrl || asset.desktopUrl) : asset.desktopUrl;

            return (
              <div
                key={asset.id}
                className="bg-white border border-[#e8e6e1] rounded-xl overflow-hidden shadow-xs hover:border-[#7c9082] transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Image Preview & Variant preview toggles */}
                  <div className="relative aspect-16/9 bg-slate-900/90 flex items-center justify-center overflow-hidden group">
                    <img
                      src={currentImg}
                      alt={asset.altText || asset.name}
                      className="max-h-full max-w-full object-contain transition-transform group-hover:scale-102"
                    />

                    {/* Top status badge */}
                    <div className="absolute top-2.5 left-2.5 bg-black/70 backdrop-blur-xs text-white text-[10px] px-2 py-0.5 rounded-md font-mono">
                      v{asset.version} • {asset.status}
                    </div>

                    {/* Responsive variant buttons */}
                    <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-xs rounded-md p-0.5 flex items-center gap-0.5 text-white">
                      <button
                        onClick={() => setActiveAssetVariant('desktop')}
                        className={`p-1 rounded-sm text-[10px] ${activeAssetVariant === 'desktop' ? 'bg-[#7c9082]' : 'hover:bg-white/20'}`}
                        title="Desktop View"
                      >
                        <Monitor className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => setActiveAssetVariant('tablet')}
                        className={`p-1 rounded-sm text-[10px] ${activeAssetVariant === 'tablet' ? 'bg-[#7c9082]' : 'hover:bg-white/20'}`}
                        title="Tablet View"
                      >
                        <Tablet className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => setActiveAssetVariant('mobile')}
                        className={`p-1 rounded-sm text-[10px] ${activeAssetVariant === 'mobile' ? 'bg-[#7c9082]' : 'hover:bg-white/20'}`}
                        title="Mobile View"
                      >
                        <Smartphone className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Body Specs */}
                  <div className="p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-[#7c9082] uppercase tracking-wider">
                        {asset.assetType || 'Banner'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {asset.requiredDimensions || '1920x640px'}
                      </span>
                    </div>

                    <h3 className="font-semibold text-slate-800 leading-snug">{asset.name}</h3>
                    <p className="text-slate-500 text-[11px] line-clamp-2">{asset.description}</p>

                    {/* SEO Alt Text box */}
                    {asset.altText && (
                      <div className="p-2 bg-[#f8f7f4] rounded-md border border-[#e8e6e1]/70 text-[11px] text-slate-600">
                        <strong className="text-slate-700 block mb-0.5">Alt Text:</strong>
                        <span className="italic">{asset.altText}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="p-4 pt-2 border-t border-[#e8e6e1] flex items-center justify-between text-xs">
                  {hasMultipleVersions ? (
                    <button
                      onClick={() => {
                        setAssetToCompare(asset);
                        setIsVersionCompareOpen(true);
                      }}
                      className="flex items-center gap-1 text-[#7c9082] font-semibold hover:underline"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>{isRtl ? `مقایسه نسخه (${asset.versions.length})` : `Compare (${asset.versions.length} versions)`}</span>
                    </button>
                  ) : (
                    <span className="text-slate-400 text-[11px]">1 Version</span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingAsset(asset);
                        setIsAssetUploadOpen(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteVisualAsset(asset.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  /* =========================================================
   * 5. PAGES & COMPONENTS SECTION
   * ========================================================= */
  const renderPagesAndComponents = () => {
    return (
      <div className="space-y-6">
        {/* Website Pages */}
        <div className="bg-white border border-[#e8e6e1] rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#e8e6e1] pb-3">
            <div>
              <h3 className="text-xs font-semibold text-slate-800">
                {isRtl ? 'صفحات کلیدی وب‌سایت (Website Pages)' : 'Monitored Website Pages'}
              </h3>
              <p className="text-xs text-slate-500">
                {isRtl ? 'اتصال صفحات به گزارش‌های آدیت سئو و درخواست‌های ریدیزاین' : 'Track page inventory, redesign status, and audits'}
              </p>
            </div>
            <button
              onClick={() => {
                setEditingPage(null);
                setIsPageModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#7c9082] text-white text-xs font-medium rounded-lg hover:bg-[#6c7f71] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isRtl ? 'افزودن صفحه' : 'Add Page'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {projectPages.map(page => (
              <div key={page.id} className="p-3.5 rounded-lg border border-[#e8e6e1] space-y-2 text-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-700">
                      {page.pageType}
                    </span>
                    <span className="text-[10px] text-emerald-700 font-medium">{page.status}</span>
                  </div>
                  <h4 className="font-semibold text-slate-800 mt-1">{page.pageName}</h4>
                  <a
                    href={page.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-[#7c9082] hover:underline flex items-center gap-1 truncate"
                  >
                    <span>{page.url}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                  <p className="text-[11px] text-slate-500 mt-1">{page.purpose}</p>
                </div>

                <div className="pt-2 border-t border-[#e8e6e1] flex items-center justify-between text-[11px] text-slate-400">
                  <span>Last Reviewed: {page.lastReviewedDate}</span>
                  <button
                    onClick={() => deleteWebsitePage(page.id)}
                    className="hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Website Components */}
        <div className="bg-white border border-[#e8e6e1] rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#e8e6e1] pb-3">
            <div>
              <h3 className="text-xs font-semibold text-slate-800">
                {isRtl ? 'کامپوننت‌های قابل استفاده مجدد (Reusable Components)' : 'Design Components & Patterns'}
              </h3>
              <p className="text-xs text-slate-500">
                {isRtl ? 'مدیریت ماژول‌های فرانت‌اند و وضعیت پیاده‌سازی' : 'Track reusable modules across pages'}
              </p>
            </div>
            <button
              onClick={() => {
                setEditingComponent(null);
                setIsComponentModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#7c9082] text-white text-xs font-medium rounded-lg hover:bg-[#6c7f71] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isRtl ? 'افزودن کامپوننت' : 'Add Component'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {projectComponents.map(comp => (
              <div key={comp.id} className="p-3.5 rounded-lg border border-[#e8e6e1] space-y-2 text-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#7c9082]/10 text-[#7c9082] font-semibold">
                      {comp.componentType}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">{comp.implementationStatus}</span>
                  </div>
                  <h4 className="font-semibold text-slate-800 mt-1">{comp.name}</h4>
                  <p className="text-[11px] text-slate-500">{comp.description}</p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Used on {comp.pages?.length || 1} pages
                  </p>
                </div>

                <div className="pt-2 border-t border-[#e8e6e1] flex items-center justify-end">
                  <button
                    onClick={() => deleteWebsiteComponent(comp.id)}
                    className="hover:text-rose-600 text-slate-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  /* =========================================================
   * 6. BRAND & DESIGN SYSTEM
   * ========================================================= */
  const renderDesignSystem = () => {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-white border border-[#e8e6e1] rounded-xl shadow-xs">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">
              {isRtl ? 'سیستم طراحی و استانداردهای برند (Brand Design System)' : 'Brand Design System & Tokens'}
            </h2>
            <p className="text-xs text-slate-500">
              {isRtl ? 'تعریف توکن‌های رنگی، ابعاد تصاویر، رادیوس‌ها و استانداردهای دسترسی‌پذیری' : 'Tokens, aspect ratios, radii, and WCAG accessibility standards.'}
            </p>
          </div>
          <button
            onClick={() => {
              setEditingRule(null);
              setIsDesignRuleModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#7c9082] text-white text-xs font-medium rounded-lg hover:bg-[#6c7f71] shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? 'ثبت قانون / توکن جدید' : 'New Design Token'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projectRules.map(rule => (
            <div key={rule.id} className="bg-white border border-[#e8e6e1] rounded-xl p-4 shadow-xs space-y-2.5 text-xs flex flex-col justify-between">
              <div>
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold">
                  {rule.category}
                </span>
                <h4 className="font-semibold text-slate-800 mt-1">{rule.name}</h4>
                <p className="text-slate-600 font-mono text-[11px] bg-[#f8f7f4] p-2 rounded-md border border-[#e8e6e1]/70">
                  {rule.specification}
                </p>
                <p className="text-slate-500 text-[11px] mt-1">{rule.description}</p>
              </div>

              <div className="pt-2 border-t border-[#e8e6e1] flex items-center justify-between text-[11px]">
                {rule.tokenKey ? (
                  <button
                    onClick={() => handleCopyToken(rule.tokenKey!)}
                    className="text-[#7c9082] font-mono hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedToken === rule.tokenKey ? 'Copied!' : rule.tokenKey}</span>
                  </button>
                ) : (
                  <span className="text-slate-400">Spec</span>
                )}

                <button
                  onClick={() => deleteDesignRule(rule.id)}
                  className="text-slate-400 hover:text-rose-600"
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

  /* =========================================================
   * 7. QA & RELEASES SECTION
   * ========================================================= */
  const renderQAReleases = () => {
    return (
      <div className="space-y-6">
        {/* QA Test Runs */}
        <div className="bg-white border border-[#e8e6e1] rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#e8e6e1] pb-3">
            <div>
              <h3 className="text-xs font-semibold text-slate-800">
                {isRtl ? 'گزارش‌های تست کنترل کیفیت (Visual QA Runs)' : 'Visual QA Runs & Bug Tracking'}
              </h3>
              <p className="text-xs text-slate-500">
                {isRtl ? 'بررسی واکنش‌گرایی، خروجی مورد انتظار و ایجاد ۱-کلیکه تسک رفع باگ' : 'Checklist verification, expected results, and 1-click bug task generation.'}
              </p>
            </div>
            <button
              onClick={() => {
                setEditingQA(null);
                setIsQARunModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#7c9082] text-white text-xs font-medium rounded-lg hover:bg-[#6c7f71] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isRtl ? 'ثبت تست QA' : 'New QA Test'}</span>
            </button>
          </div>

          <div className="space-y-3">
            {projectQARecords.map(qa => (
              <div key={qa.id} className="p-4 rounded-xl border border-[#e8e6e1] bg-[#f8f7f4]/40 space-y-3 text-xs">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-md font-semibold text-[11px] ${
                      qa.result === 'Pass' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {qa.result}
                    </span>
                    <span className="font-semibold text-slate-800">{qa.testedUrl}</span>
                    <span className="text-slate-400 font-mono text-[11px]">({qa.environment})</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {qa.result === 'Fail' && !qa.followUpTaskId && (
                      <button
                        onClick={async () => {
                          await createFollowUpTaskFromQA(qa.id);
                        }}
                        className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-medium rounded-md transition-colors"
                      >
                        {isRtl ? 'ایجاد تسک رفع باگ' : 'Generate Bug Fix Task'}
                      </button>
                    )}
                    <button
                      onClick={() => deleteQARecord(qa.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                  <div>
                    <span className="font-semibold text-slate-600 block mb-0.5">Device & Viewport:</span>
                    <span className="text-slate-500">{qa.device} ({qa.viewport || 'Responsive'})</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-600 block mb-0.5">Tester & Date:</span>
                    <span className="text-slate-500">{qa.tester} • {qa.testDate}</span>
                  </div>
                </div>

                {qa.checklist && qa.checklist.length > 0 && (
                  <div className="pt-2 border-t border-[#e8e6e1]/80 space-y-1.5">
                    <span className="font-semibold text-slate-700 block text-[11px]">Checklist Items:</span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                      {qa.checklist.map(item => (
                        <div key={item.id} className="flex items-center gap-2 text-[11px] text-slate-600">
                          <CheckCircle2 className={`w-3.5 h-3.5 ${item.passed ? 'text-emerald-600' : 'text-slate-300'}`} />
                          <span>{item.title}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Releases Section */}
        <div className="bg-white border border-[#e8e6e1] rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#e8e6e1] pb-3">
            <div>
              <h3 className="text-xs font-semibold text-slate-800">
                {isRtl ? 'انتشارات و ریلیزهای پروداکشن (Releases)' : 'Scheduled Releases & Deployments'}
              </h3>
              <p className="text-xs text-slate-500">
                {isRtl ? 'بسته‌بندی درخواست‌های تغییر در نسخه‌های نرم‌افزاری' : 'Bundle approved change requests into releases'}
              </p>
            </div>
            <button
              onClick={() => {
                setEditingRelease(null);
                setIsReleaseModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#7c9082] text-white text-xs font-medium rounded-lg hover:bg-[#6c7f71] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isRtl ? 'برنامه‌ریزی ریلیز جدید' : 'New Release'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projectReleases.map(rel => (
              <div key={rel.id} className="p-4 rounded-xl border border-[#e8e6e1] space-y-2 text-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-800 text-sm">{rel.releaseVersion}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium text-[10px]">
                      {rel.status}
                    </span>
                  </div>
                  <h4 className="font-semibold text-slate-800 mt-1">{rel.title}</h4>
                  <p className="text-slate-500 text-[11px]">{rel.notes}</p>
                </div>

                <div className="pt-2 border-t border-[#e8e6e1] flex items-center justify-between text-[11px] text-slate-400">
                  <span>Scheduled: {rel.scheduledDate || 'TBD'}</span>
                  <button
                    onClick={() => deleteRelease(rel.id)}
                    className="hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  /* =========================================================
   * MAIN VIEW RENDERER
   * ========================================================= */
  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Sub-tab Navigation */}
      <div className="border-b border-[#e8e6e1] pb-1 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {subTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = webExpSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setWebExpSubTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#7c9082] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Render active subtab content */}
      {webExpSubTab === 'overview' && renderOverview()}
      {webExpSubTab === 'backlog' && renderBacklog()}
      {webExpSubTab === 'change-requests' && renderChangeRequests()}
      {webExpSubTab === 'visual-assets' && renderVisualAssets()}
      {webExpSubTab === 'pages-components' && renderPagesAndComponents()}
      {webExpSubTab === 'brand-design-system' && renderDesignSystem()}
      {webExpSubTab === 'qa-releases' && renderQAReleases()}
      {webExpSubTab === 'seo-pipeline' && <SeoUxPipelineView isRtl={isRtl} />}

      {/* MODALS */}
      {isAssetUploadOpen && (
        <AssetUploadModal
          isOpen={isAssetUploadOpen}
          onClose={() => setIsAssetUploadOpen(false)}
          onSave={saveVisualAsset}
          existingAsset={editingAsset}
          changeRequestOptions={projectRequests.map(r => ({ id: r.id, title: r.title }))}
          projectId={activeProject?.id || 'proj-aria-floor'}
          isRtl={isRtl}
        />
      )}

      {isVersionCompareOpen && assetToCompare && (
        <VersionCompareModal
          isOpen={isVersionCompareOpen}
          onClose={() => setIsVersionCompareOpen(false)}
          asset={assetToCompare}
          isRtl={isRtl}
        />
      )}

      {isFourStageOpen && requestForFourStage && (
        <FourStageCompareModal
          isOpen={isFourStageOpen}
          onClose={() => setIsFourStageOpen(false)}
          request={requestForFourStage}
          isRtl={isRtl}
        />
      )}

      {isChangeRequestModalOpen && (
        <ChangeRequestModal
          isOpen={isChangeRequestModalOpen}
          onClose={() => setIsChangeRequestModalOpen(false)}
          onSave={saveChangeRequest}
          existingRequest={editingRequest}
          projectId={activeProject?.id || 'proj-aria-floor'}
          isRtl={isRtl}
          tasksList={tasks.map(t => ({ id: t.id, title: t.title }))}
          assetsList={projectAssets.map(a => ({ id: a.id, name: a.name }))}
          pagesList={projectPages.map(p => ({ id: p.id, pageName: p.pageName, url: p.url }))}
          componentsList={projectComponents.map(c => ({ id: c.id, name: c.name }))}
          opportunitiesList={opportunities.map(o => ({ id: o.id, title: o.title }))}
          auditsList={auditFindings.map(au => ({ id: au.id, issueTitle: au.title }))}
        />
      )}

      {isBacklogModalOpen && (
        <BacklogIdeaModal
          isOpen={isBacklogModalOpen}
          onClose={() => setIsBacklogModalOpen(false)}
          onSave={saveImprovementIdea}
          existingIdea={editingIdea}
          projectId={activeProject?.id || 'proj-aria-floor'}
          isRtl={isRtl}
          opportunitiesList={opportunities.map(o => ({ id: o.id, title: o.title }))}
        />
      )}

      {isPageModalOpen && (
        <PageModal
          isOpen={isPageModalOpen}
          onClose={() => setIsPageModalOpen(false)}
          onSave={saveWebsitePage}
          existingPage={editingPage}
          projectId={activeProject?.id || 'proj-aria-floor'}
          isRtl={isRtl}
        />
      )}

      {isComponentModalOpen && (
        <ComponentModal
          isOpen={isComponentModalOpen}
          onClose={() => setIsComponentModalOpen(false)}
          onSave={saveWebsiteComponent}
          existingComponent={editingComponent}
          projectId={activeProject?.id || 'proj-aria-floor'}
          isRtl={isRtl}
        />
      )}

      {isDesignRuleModalOpen && (
        <DesignRuleModal
          isOpen={isDesignRuleModalOpen}
          onClose={() => setIsDesignRuleModalOpen(false)}
          onSave={saveDesignRule}
          existingRule={editingRule}
          projectId={activeProject?.id || 'proj-aria-floor'}
          isRtl={isRtl}
        />
      )}

      {isQARunModalOpen && (
        <QARunModal
          isOpen={isQARunModalOpen}
          onClose={() => setIsQARunModalOpen(false)}
          onSave={saveQARecord}
          existingQA={editingQA}
          changeRequests={projectRequests.map(r => ({ id: r.id, title: r.title }))}
          projectId={activeProject?.id || 'proj-aria-floor'}
          isRtl={isRtl}
        />
      )}

      {isReleaseModalOpen && (
        <ReleaseModal
          isOpen={isReleaseModalOpen}
          onClose={() => setIsReleaseModalOpen(false)}
          onSave={saveRelease}
          existingRelease={editingRelease}
          changeRequests={projectRequests.map(r => ({ id: r.id, title: r.title }))}
          projectId={activeProject?.id || 'proj-aria-floor'}
          isRtl={isRtl}
        />
      )}
    </div>
  );
};
