/**
 * Quick Create Modal
 * Unified fast creator for Tasks, Keywords, Content Briefs, Audit Findings, Opportunities, Change Requests, and Visual Assets
 */
import React, { useState, useEffect } from 'react';
import {
  X,
  CheckSquare,
  KeyRound,
  FileText,
  ShieldAlert,
  Sparkles,
  Layers,
  Image,
  Plus
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import {
  TaskPriority,
  TaskStatus,
  SearchIntent,
  AuditSeverity,
  ChangeRequestType,
  ChangeRequestStatus,
  AssetCategory,
} from '../../types/seo.ts';

export const QuickCreateModal: React.FC = () => {
  const {
    isQuickCreateOpen,
    closeQuickCreate,
    quickCreateType,
    saveTask,
    saveKeyword,
    saveContentBrief,
    saveAuditFinding,
    saveOpportunity,
    saveChangeRequest,
    saveVisualAsset,
    activeProjectId,
    language,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<'task' | 'keyword' | 'brief' | 'audit' | 'opportunity' | 'change-request' | 'asset'>('task');

  useEffect(() => {
    if (quickCreateType) {
      if (quickCreateType === 'note') {
        setActiveTab('task');
      } else {
        setActiveTab(quickCreateType);
      }
    }
  }, [quickCreateType, isQuickCreateOpen]);

  // Form states
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState('Technical SEO');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('Medium');
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('To Do');
  const [taskUrl, setTaskUrl] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');

  const [kwText, setKwText] = useState('');
  const [kwIntent, setKwIntent] = useState<SearchIntent>('Commercial');
  const [kwCluster, setKwCluster] = useState('Parquet Laminate');
  const [kwVol, setKwVol] = useState('12000');
  const [kwDiff, setKwDiff] = useState('45');
  const [kwUrl, setKwUrl] = useState('');

  const [briefTitle, setBriefTitle] = useState('');
  const [briefKeyword, setBriefKeyword] = useState('');
  const [briefType, setBriefType] = useState('Buying Guide');
  const [briefIntent, setBriefIntent] = useState<SearchIntent>('Informational');
  const [briefUrl, setBriefUrl] = useState('');

  const [auditTitle, setAuditTitle] = useState('');
  const [auditCategory, setAuditCategory] = useState('Crawlability');
  const [auditSeverity, setAuditSeverity] = useState<AuditSeverity>('High');
  const [auditUrl, setAuditUrl] = useState('');
  const [auditFix, setAuditFix] = useState('');

  const [oppTitle, setOppTitle] = useState('');
  const [oppImpact, setOppImpact] = useState<'High' | 'Medium' | 'Low'>('High');
  const [oppRationale, setOppRationale] = useState('');

  // Web Exp fields
  const [crTitle, setCrTitle] = useState('');
  const [crType, setCrType] = useState<ChangeRequestType>('UI/UX improvement');
  const [crPriority, setCrPriority] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('High');
  const [crStatus, setCrStatus] = useState<ChangeRequestStatus>('Idea');
  const [crUrl, setCrUrl] = useState('');
  const [crSection, setCrSection] = useState('Hero Banner');
  const [crDesc, setCrDesc] = useState('');

  const [assetName, setAssetName] = useState('');
  const [assetCat, setAssetCat] = useState<AssetCategory>('Homepage banners');
  const [assetUrl, setAssetUrl] = useState('');
  const [assetDims, setAssetDims] = useState('1920x640');
  const [assetAlt, setAssetAlt] = useState('');

  if (!isQuickCreateOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (activeTab === 'task') {
      if (!taskTitle) return;
      await saveTask({
        title: taskTitle,
        category: taskCategory,
        priority: taskPriority,
        status: taskStatus,
        relatedUrl: taskUrl,
        assignee: taskAssignee,
      });
    } else if (activeTab === 'keyword') {
      if (!kwText) return;
      await saveKeyword({
        keyword: kwText,
        searchIntent: kwIntent,
        topicCluster: kwCluster,
        searchVolume: Number(kwVol) || 0,
        keywordDifficulty: Number(kwDiff) || 0,
        targetUrl: kwUrl,
      });
    } else if (activeTab === 'brief') {
      if (!briefTitle) return;
      await saveContentBrief({
        title: briefTitle,
        primaryKeyword: briefKeyword,
        contentType: briefType,
        searchIntent: briefIntent,
        targetUrl: briefUrl,
        outline: 'H1: Overview\nH2: Main Features & Benefits\nH2: FAQs',
      });
    } else if (activeTab === 'audit') {
      if (!auditTitle) return;
      await saveAuditFinding({
        title: auditTitle,
        category: auditCategory,
        severity: auditSeverity,
        affectedUrl: auditUrl,
        recommendedFix: auditFix,
      });
    } else if (activeTab === 'opportunity') {
      if (!oppTitle) return;
      await saveOpportunity({
        title: oppTitle,
        potentialImpact: oppImpact,
        rationale: oppRationale,
      });
    } else if (activeTab === 'change-request') {
      if (!crTitle) return;
      await saveChangeRequest({
        title: crTitle,
        requestType: crType,
        priority: crPriority,
        status: crStatus,
        affectedPageUrl: crUrl,
        pageSectionOrComponent: crSection,
        description: crDesc,
      });
    } else if (activeTab === 'asset') {
      if (!assetName) return;
      await saveVisualAsset({
        name: assetName,
        category: assetCat,
        desktopUrl: assetUrl || 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
        requiredDimensions: assetDims,
        altText: assetAlt,
      });
    }

    closeQuickCreate();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-100">
      <div className="relative w-full max-w-xl bg-card border border-border rounded-lg shadow-xl overflow-hidden p-6 text-foreground">
        <button
          onClick={closeQuickCreate}
          className="absolute top-4 end-4 p-1 text-muted-foreground hover:text-foreground rounded"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-base font-semibold mb-3">
          {language === 'fa' ? 'افزودن سریع رکورد جدید' : 'Quick Create'}
        </h2>

        {/* Tab Selection */}
        <div className="flex items-center gap-1 overflow-x-auto pb-2 mb-4 border-b border-border scrollbar-none text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('task')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-medium shrink-0 transition-colors ${
              activeTab === 'task' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'وظیفه' : 'Task'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('change-request')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-medium shrink-0 transition-colors ${
              activeTab === 'change-request' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'تغییر سایت' : 'Change Request'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('keyword')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-medium shrink-0 transition-colors ${
              activeTab === 'keyword' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'کلمه کلیدی' : 'Keyword'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('brief')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-medium shrink-0 transition-colors ${
              activeTab === 'brief' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'محتوا' : 'Brief'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-medium shrink-0 transition-colors ${
              activeTab === 'audit' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'ممیزی' : 'Audit'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('opportunity')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-medium shrink-0 transition-colors ${
              activeTab === 'opportunity' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'فرصت' : 'Opportunity'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('asset')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-medium shrink-0 transition-colors ${
              activeTab === 'asset' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            <Image className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'رسانه' : 'Asset'}</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {activeTab === 'task' && (
            <>
              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'عنوان وظیفه *' : 'Task Title *'}</label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={e => setTaskTitle(e.target.value)}
                  placeholder="e.g. Audit canonical tag parameters on parquet category"
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'دسته‌بندی' : 'Category'}</label>
                  <select
                    value={taskCategory}
                    onChange={e => setTaskCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    <option value="Technical SEO">Technical SEO</option>
                    <option value="On-Page SEO">On-Page SEO</option>
                    <option value="Content SEO">Content SEO</option>
                    <option value="Internal Linking">Internal Linking</option>
                    <option value="Core Web Vitals">Core Web Vitals</option>
                    <option value="Structured Data">Structured Data</option>
                  </select>
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'اولویت' : 'Priority'}</label>
                  <select
                    value={taskPriority}
                    onChange={e => setTaskPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'آدرس صفحه مرتبط' : 'Related URL'}</label>
                <input
                  type="url"
                  value={taskUrl}
                  onChange={e => setTaskUrl(e.target.value)}
                  placeholder="https://ariafloor.ir/category/..."
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs dir-ltr font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
            </>
          )}

          {activeTab === 'change-request' && (
            <>
              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'عنوان تغییر سایت *' : 'Change Request Title *'}</label>
                <input
                  type="text"
                  required
                  value={crTitle}
                  onChange={e => setCrTitle(e.target.value)}
                  placeholder="e.g. Winter Flooring Campaign Hero Banner Redesign"
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'نوع درخواست' : 'Request Type'}</label>
                  <select
                    value={crType}
                    onChange={e => setCrType(e.target.value as ChangeRequestType)}
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    <option value="Banner or promotional graphic">Banner / Promotional Graphic</option>
                    <option value="Product image or product gallery">Product Image / Gallery</option>
                    <option value="UI/UX improvement">UI/UX Improvement</option>
                    <option value="Page redesign">Page Redesign</option>
                    <option value="Reusable component update">Component Update</option>
                    <option value="Navigation or interaction improvement">Navigation / Interaction</option>
                    <option value="Brand and design-system update">Brand / Design System</option>
                  </select>
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'بخش / کامپوننت' : 'Section / Component'}</label>
                  <input
                    type="text"
                    value={crSection}
                    onChange={e => setCrSection(e.target.value)}
                    placeholder="e.g. Hero Banner, Product Card"
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'آدرس صفحه مربوطه' : 'Affected Page URL'}</label>
                <input
                  type="url"
                  value={crUrl}
                  onChange={e => setCrUrl(e.target.value)}
                  placeholder="https://ariafloor.ir/"
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs dir-ltr font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'شرح و هدف تغییر' : 'Problem Statement & Outcome'}</label>
                <textarea
                  rows={2}
                  value={crDesc}
                  onChange={e => setCrDesc(e.target.value)}
                  placeholder="Describe the issue and expected user experience uplift..."
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
            </>
          )}

          {activeTab === 'keyword' && (
            <>
              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'کلمه کلیدی *' : 'Keyword Phrase *'}</label>
                <input
                  type="text"
                  required
                  value={kwText}
                  onChange={e => setKwText(e.target.value)}
                  placeholder="e.g. قیمت پارکت لمینت متری"
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'قصد جستجو (Intent)' : 'Search Intent'}</label>
                  <select
                    value={kwIntent}
                    onChange={e => setKwIntent(e.target.value as SearchIntent)}
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    <option value="Commercial">Commercial</option>
                    <option value="Transactional">Transactional</option>
                    <option value="Informational">Informational</option>
                    <option value="Navigational">Navigational</option>
                  </select>
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'کلاستر موضوعی' : 'Topic Cluster'}</label>
                  <input
                    type="text"
                    value={kwCluster}
                    onChange={e => setKwCluster(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'حجم جستجوی ماهانه' : 'Search Volume'}</label>
                  <input
                    type="number"
                    value={kwVol}
                    onChange={e => setKwVol(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs dir-ltr focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'سختی (0-100 KD)' : 'Difficulty (KD)'}</label>
                  <input
                    type="number"
                    value={kwDiff}
                    onChange={e => setKwDiff(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs dir-ltr focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'brief' && (
            <>
              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'عنوان محتوا *' : 'Content Title *'}</label>
                <input
                  type="text"
                  required
                  value={briefTitle}
                  onChange={e => setBriefTitle(e.target.value)}
                  placeholder="e.g. راهنمای خرید پارکت لمینت ضد آب"
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'کلمه کلیدی اصلی' : 'Primary Keyword'}</label>
                  <input
                    type="text"
                    value={briefKeyword}
                    onChange={e => setBriefKeyword(e.target.value)}
                    placeholder="e.g. راهنمای خرید پارکت"
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'نوع محتوا' : 'Content Type'}</label>
                  <input
                    type="text"
                    value={briefType}
                    onChange={e => setBriefType(e.target.value)}
                    placeholder="e.g. Pillar Buying Guide"
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'audit' && (
            <>
              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'عنوان ممیزی *' : 'Audit Finding Title *'}</label>
                <input
                  type="text"
                  required
                  value={auditTitle}
                  onChange={e => setAuditTitle(e.target.value)}
                  placeholder="e.g. Missing canonical on faceted filter pages"
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'دسته‌بندی' : 'Category'}</label>
                  <select
                    value={auditCategory}
                    onChange={e => setAuditCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    <option value="Crawlability">Crawlability</option>
                    <option value="Indexability">Indexability</option>
                    <option value="Canonicalization">Canonicalization</option>
                    <option value="Core Web Vitals">Core Web Vitals</option>
                    <option value="Structured Data">Structured Data</option>
                    <option value="Internal Links">Internal Links</option>
                  </select>
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'شدت' : 'Severity'}</label>
                  <select
                    value={auditSeverity}
                    onChange={e => setAuditSeverity(e.target.value as AuditSeverity)}
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {activeTab === 'opportunity' && (
            <>
              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'عنوان فرصت رشد *' : 'Opportunity Title *'}</label>
                <input
                  type="text"
                  required
                  value={oppTitle}
                  onChange={e => setOppTitle(e.target.value)}
                  placeholder="e.g. Target transactional query 'خرید پارکت ضد آب'"
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'توضیح و تحلیل ارزش' : 'Rationale & Expected Value'}</label>
                <textarea
                  rows={2}
                  value={oppRationale}
                  onChange={e => setOppRationale(e.target.value)}
                  placeholder="Why does this opportunity offer high ROI?"
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
            </>
          )}

          {activeTab === 'asset' && (
            <>
              <div>
                <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'نام رسانه / بنر *' : 'Asset Name *'}</label>
                <input
                  type="text"
                  required
                  value={assetName}
                  onChange={e => setAssetName(e.target.value)}
                  placeholder="e.g. Autumn Sale Hero Banner 1920x640"
                  className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'دسته‌بندی' : 'Category'}</label>
                  <select
                    value={assetCat}
                    onChange={e => setAssetCat(e.target.value as AssetCategory)}
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    <option value="Homepage banners">Homepage Banners</option>
                    <option value="Promotional campaign graphics">Promotional Graphics</option>
                    <option value="Product images">Product Images</option>
                    <option value="Product texture close-ups">Product Textures</option>
                    <option value="Category thumbnails">Category Thumbnails</option>
                  </select>
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1">{language === 'fa' ? 'ابعاد الزامی' : 'Dimensions'}</label>
                  <input
                    type="text"
                    value={assetDims}
                    onChange={e => setAssetDims(e.target.value)}
                    placeholder="1920x640, 600x600"
                    className="w-full px-3 py-2 bg-background border border-border rounded text-xs font-mono dir-ltr focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={closeQuickCreate}
              className="px-3 py-1.5 border border-border hover:bg-muted text-xs font-medium rounded transition-colors"
            >
              {language === 'fa' ? 'انصراف' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium rounded shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{language === 'fa' ? 'ذخیره رکورد' : 'Save Record'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
