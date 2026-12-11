/**
 * ChangeRequestModal - Comprehensive Creative Brief & Multi-Entity Change Request Editor
 * Features 4 distinct tabs: Basic Info, Creative Brief, Visual Progression, and Interconnected Relations
 */
import React, { useState } from 'react';
import { X, Layers, FileText, Image as ImageIcon, Link2, Check, AlertCircle } from 'lucide-react';
import {
  ChangeRequest,
  ChangeRequestStatus,
  ChangeRequestType,
  CreativeBrief,
  DeviceScope,
  TaskPriority,
} from '../../types/seo.ts';

interface ChangeRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<ChangeRequest>) => Promise<void>;
  existingRequest?: ChangeRequest | null;
  projectId: string;
  isRtl: boolean;
  tasksList?: { id: string; title: string }[];
  assetsList?: { id: string; name: string }[];
  pagesList?: { id: string; pageName: string; url: string }[];
  componentsList?: { id: string; name: string }[];
  opportunitiesList?: { id: string; title: string }[];
  auditsList?: { id: string; issueTitle: string }[];
}

const REQUEST_TYPES: ChangeRequestType[] = [
  'UI/UX improvement',
  'Banner or promotional graphic',
  'Product photography update',
  'Landing page redesign',
  'Navigation or interaction improvement',
  'Design-system compliance update',
  'Reusable component update',
  'Bug fix / visual glitch',
];

const WORKFLOW_STATUSES: ChangeRequestStatus[] = [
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
  'Blocked',
  'Rejected',
  'Archived',
];

export const ChangeRequestModal: React.FC<ChangeRequestModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingRequest,
  projectId,
  isRtl,
  tasksList = [],
  assetsList = [],
  pagesList = [],
  componentsList = [],
  opportunitiesList = [],
  auditsList = [],
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'brief' | 'visuals' | 'relations'>('info');

  // Core fields
  const [title, setTitle] = useState(existingRequest?.title || '');
  const [description, setDescription] = useState(existingRequest?.description || '');
  const [desiredOutcome, setDesiredOutcome] = useState(existingRequest?.desiredOutcome || '');
  const [requestType, setRequestType] = useState<ChangeRequestType>(
    existingRequest?.requestType || 'UI/UX improvement'
  );
  const [priority, setPriority] = useState<TaskPriority>(existingRequest?.priority || 'High');
  const [status, setStatus] = useState<ChangeRequestStatus>(existingRequest?.status || 'Idea');
  const [affectedPageUrl, setAffectedPageUrl] = useState(existingRequest?.affectedPageUrl || '');
  const [pageSectionOrComponent, setPageSectionOrComponent] = useState(
    existingRequest?.pageSectionOrComponent || ''
  );
  const [deviceScope, setDeviceScope] = useState<DeviceScope>(existingRequest?.deviceScope || 'all');
  const [assignee, setAssignee] = useState(existingRequest?.assignee || '');
  const [reviewer, setReviewer] = useState(existingRequest?.reviewer || '');
  const [targetDate, setTargetDate] = useState(existingRequest?.targetDate || '');
  const [expectedImpact, setExpectedImpact] = useState(existingRequest?.expectedImpact || '');

  // Creative Brief fields
  const cb = existingRequest?.creativeBrief;
  const [briefObjective, setBriefObjective] = useState(cb?.objective || '');
  const [briefProblemStatement, setBriefProblemStatement] = useState(cb?.problemStatement || '');
  const [briefProposedDirection, setBriefProposedDirection] = useState(cb?.proposedDirection || '');
  const [briefVisualReferences, setBriefVisualReferences] = useState(cb?.visualReferences || '');
  const [briefCopyHeadlines, setBriefCopyHeadlines] = useState(cb?.copyHeadlines || '');
  const [briefCopyBody, setBriefCopyBody] = useState(cb?.copyBody || '');
  const [briefCtaText, setBriefCtaText] = useState(cb?.callToActionText || '');
  const [briefRequiredDimensions, setBriefRequiredDimensions] = useState(cb?.requiredDimensions || '');
  const [briefResponsiveVariants, setBriefResponsiveVariants] = useState(cb?.responsiveVariants || '');
  const [briefVisualConstraints, setBriefVisualConstraints] = useState(cb?.visualConstraints || '');
  const [briefDeliverables, setBriefDeliverables] = useState(cb?.deliverables || '');
  const [briefAcceptanceCriteria, setBriefAcceptanceCriteria] = useState(
    cb?.acceptanceCriteria || existingRequest?.acceptanceCriteria || ''
  );

  // Visual Progression fields
  const [currentAssetUrl, setCurrentAssetUrl] = useState(existingRequest?.currentAssetUrl || '');
  const [proposedAssetUrl, setProposedAssetUrl] = useState(existingRequest?.proposedAssetUrl || '');
  const [implementedAssetUrl, setImplementedAssetUrl] = useState(existingRequest?.implementedAssetUrl || '');
  const [verifiedAssetUrl, setVerifiedAssetUrl] = useState(existingRequest?.verifiedAssetUrl || '');

  // Multi-entity relationships
  const [relatedTaskIds, setRelatedTaskIds] = useState<string[]>(
    existingRequest?.relatedTaskIds || (existingRequest?.relatedTaskId ? [existingRequest.relatedTaskId] : [])
  );
  const [relatedAssetIds, setRelatedAssetIds] = useState<string[]>(existingRequest?.relatedAssetIds || []);
  const [relatedPageIds, setRelatedPageIds] = useState<string[]>(existingRequest?.relatedPageIds || []);
  const [relatedComponentIds, setRelatedComponentIds] = useState<string[]>(
    existingRequest?.relatedComponentIds || []
  );
  const [relatedOpportunityIds, setRelatedOpportunityIds] = useState<string[]>(
    existingRequest?.relatedOpportunityIds || []
  );
  const [relatedAuditIds, setRelatedAuditIds] = useState<string[]>(
    existingRequest?.relatedAuditIds || (existingRequest?.relatedAuditId ? [existingRequest.relatedAuditId] : [])
  );

  if (!isOpen) return null;

  const toggleRelation = (list: string[], setList: (val: string[]) => void, id: string) => {
    if (list.includes(id)) {
      setList(list.filter(item => item !== id));
    } else {
      setList([...list, id]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const creativeBriefObj: CreativeBrief = {
      objective: briefObjective || title,
      problemStatement: briefProblemStatement || description,
      desiredOutcome: desiredOutcome || undefined,
      proposedDirection: briefProposedDirection || undefined,
      visualReferences: briefVisualReferences || undefined,
      copyHeadlines: briefCopyHeadlines || undefined,
      copyBody: briefCopyBody || undefined,
      callToActionText: briefCtaText || undefined,
      requiredDimensions: briefRequiredDimensions || undefined,
      responsiveVariants: briefResponsiveVariants || undefined,
      visualConstraints: briefVisualConstraints || undefined,
      deliverables: briefDeliverables || undefined,
      acceptanceCriteria: briefAcceptanceCriteria || undefined,
    };

    const newRequest: Partial<ChangeRequest> = {
      id: existingRequest?.id,
      projectId,
      title,
      description,
      desiredOutcome,
      requestType,
      priority,
      status,
      affectedPageUrl,
      pageSectionOrComponent,
      deviceScope,
      assignee,
      reviewer,
      targetDate,
      expectedImpact,
      acceptanceCriteria: briefAcceptanceCriteria,
      creativeBrief: creativeBriefObj,
      currentAssetUrl: currentAssetUrl || undefined,
      proposedAssetUrl: proposedAssetUrl || undefined,
      implementedAssetUrl: implementedAssetUrl || undefined,
      verifiedAssetUrl: verifiedAssetUrl || undefined,
      relatedTaskIds,
      relatedAssetIds,
      relatedPageIds,
      relatedComponentIds,
      relatedOpportunityIds,
      relatedAuditIds,
      updatedDate: new Date().toISOString().slice(0, 10),
      createdDate: existingRequest?.createdDate || new Date().toISOString().slice(0, 10),
      history: existingRequest?.history || [
        {
          timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
          user: 'Sara Mohammadi',
          action: 'Created change request and drafted Creative Brief',
        },
      ],
    };

    await onSave(newRequest);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="bg-[#ffffff] rounded-xl shadow-2xl border border-[#e8e6e1] w-full max-w-3xl max-h-[94vh] flex flex-col overflow-hidden"
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8e6e1] bg-[#f8f7f4]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#7c9082]/15 text-[#7c9082] flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-sm">
                {existingRequest
                  ? (isRtl ? 'ویرایش درخواست تغییر و Creative Brief' : 'Edit Change Request & Creative Brief')
                  : (isRtl ? 'ثبت درخواست تغییر جدید (Creative Brief)' : 'New Change Request & Creative Brief')}
              </h3>
              <p className="text-xs text-slate-500">
                {isRtl ? 'اتصال مستقیم اهداف سئو، بریف دیزاین، فایل‌ها و کنترل کیفیت' : 'Interconnecting SEO goals, creative brief, assets & QA'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab navigation */}
        <div className="flex items-center px-6 border-b border-[#e8e6e1] bg-white gap-2 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`flex items-center gap-1.5 py-3 border-b-2 font-medium transition-colors ${
              activeTab === 'info'
                ? 'border-[#7c9082] text-[#7c9082]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>{isRtl ? 'مشخصات اصلی' : 'Core Details'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('brief')}
            className={`flex items-center gap-1.5 py-3 border-b-2 font-medium transition-colors ${
              activeTab === 'brief'
                ? 'border-[#7c9082] text-[#7c9082]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>{isRtl ? 'بریف خلاقانه (Creative Brief)' : 'Creative Brief'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('visuals')}
            className={`flex items-center gap-1.5 py-3 border-b-2 font-medium transition-colors ${
              activeTab === 'visuals'
                ? 'border-[#7c9082] text-[#7c9082]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>{isRtl ? 'سیر تکامل بصری ۴ مرحله‌ای' : '4-Stage Visuals'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('relations')}
            className={`flex items-center gap-1.5 py-3 border-b-2 font-medium transition-colors ${
              activeTab === 'relations'
                ? 'border-[#7c9082] text-[#7c9082]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Link2 className="w-4 h-4" />
            <span>{isRtl ? 'ارتباطات و اتصالات سئو' : 'Interconnected Records'}</span>
          </button>
        </div>

        {/* Tab Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* TAB 1: CORE DETAILS */}
          {activeTab === 'info' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  {isRtl ? 'عنوان درخواست تغییر' : 'Change Request Title'} *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder={isRtl ? 'مثال: ریدیزاین بنر صفحه اصلی برای جشنواره زمستانه' : 'e.g. Winter Parquet Hero Banner Redesign'}
                  className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    {isRtl ? 'نوع درخواست' : 'Request Type'}
                  </label>
                  <select
                    value={requestType}
                    onChange={e => setRequestType(e.target.value as ChangeRequestType)}
                    className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white"
                  >
                    {REQUEST_TYPES.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    {isRtl ? 'اولویت' : 'Priority'}
                  </label>
                  <select
                    value={priority}
                    onChange={e => setPriority(e.target.value as TaskPriority)}
                    className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    {isRtl ? 'مرحله فرآیند (Status)' : 'Workflow Status'}
                  </label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as ChangeRequestStatus)}
                    className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white font-medium"
                  >
                    {WORKFLOW_STATUSES.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    {isRtl ? 'آدرس اینترنتی صفحه متأثر (URL)' : 'Affected Page URL'}
                  </label>
                  <input
                    type="url"
                    value={affectedPageUrl}
                    onChange={e => setAffectedPageUrl(e.target.value)}
                    placeholder="https://ariafloor.ir/category/parquet-laminate"
                    className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    {isRtl ? 'بخش صفحه یا کامپوننت' : 'Section or Component'}
                  </label>
                  <input
                    type="text"
                    value={pageSectionOrComponent}
                    onChange={e => setPageSectionOrComponent(e.target.value)}
                    placeholder="e.g. Hero Carousel / Product Card Grid"
                    className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    {isRtl ? 'محدوده دستگاه (Device)' : 'Device Scope'}
                  </label>
                  <select
                    value={deviceScope}
                    onChange={e => setDeviceScope(e.target.value as DeviceScope)}
                    className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white"
                  >
                    <option value="all">All Devices (Desktop & Mobile)</option>
                    <option value="desktop">Desktop Only</option>
                    <option value="mobile">Mobile Only</option>
                    <option value="tablet">Tablet Only</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    {isRtl ? 'مسئول طراحی / پیاده‌سازی' : 'Assignee'}
                  </label>
                  <input
                    type="text"
                    value={assignee}
                    onChange={e => setAssignee(e.target.value)}
                    placeholder="Neda (UI Designer)"
                    className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    {isRtl ? 'تاریخ هدف انتشار' : 'Target Date'}
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={e => setTargetDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  {isRtl ? 'توضیحات و بیان مسئله' : 'Description & Problem Statement'}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder={isRtl ? 'مشکل فعلی چیست و چرا نیاز به تغییر داریم؟' : 'What is the current problem and rationale for change?'}
                  className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  {isRtl ? 'نتیجه مورد انتظار (Desired Outcome & Impact)' : 'Desired Outcome & Expected Impact'}
                </label>
                <textarea
                  rows={2}
                  value={desiredOutcome}
                  onChange={e => setDesiredOutcome(e.target.value)}
                  placeholder={isRtl ? 'مثال: افزایش ۳۰ درصدی کلیک روی بنر و کاهش بانس ریت به زیر ۳۵٪' : 'e.g. Increase CTR by 30% and reduce bounce rate to <35%'}
                  className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                />
              </div>
            </div>
          )}

          {/* TAB 2: CREATIVE BRIEF */}
          {activeTab === 'brief' && (
            <div className="space-y-4">
              <div className="p-3 bg-[#7c9082]/10 border border-[#7c9082]/20 rounded-lg text-xs text-slate-700">
                {isRtl
                  ? 'این بریف خلاقانه مشخصات دقیق دیزاین، کپی‌رایتینگ، استانداردهای ریسپانسیو و معیارهای پذیرش را در اختیار طراح و برنامه‌نویس قرار می‌دهد.'
                  : 'This Creative Brief gives designers and developers clear objectives, copy guidelines, dimensional constraints, and acceptance criteria.'}
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  {isRtl ? 'جهت‌گیری پیشنهادی دیزاین (Proposed Direction)' : 'Proposed Direction & Aesthetic'}
                </label>
                <textarea
                  rows={2}
                  value={briefProposedDirection}
                  onChange={e => setBriefProposedDirection(e.target.value)}
                  placeholder={isRtl ? 'مثال: عکاسی طبیعی با نور روز اسکاندیناوی، پالت رنگی گرم چوب بلوط، تایپوگرافی خوانای فارسی' : 'e.g. Warm Scandinavian daylight, authentic oak grain, calm organic aesthetic'}
                  className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    {isRtl ? 'تیتر اصلی کپی (Headlines)' : 'Copy Headlines'}
                  </label>
                  <input
                    type="text"
                    value={briefCopyHeadlines}
                    onChange={e => setBriefCopyHeadlines(e.target.value)}
                    placeholder={isRtl ? 'گرما و اصالت چوب در خانه شما | تخفیف زمستانه' : 'Warmth & Elegance in Every Plank'}
                    className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    {isRtl ? 'متن دکمه کال‌تواکشن (CTA Button)' : 'Call To Action (CTA Text)'}
                  </label>
                  <input
                    type="text"
                    value={briefCtaText}
                    onChange={e => setBriefCtaText(e.target.value)}
                    placeholder={isRtl ? 'دریافت رایگان کاتالوگ و نمونه چوب' : 'Request Free Flooring Samples'}
                    className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    {isRtl ? 'ابعاد الزامی (Dimensions)' : 'Required Dimensions'}
                  </label>
                  <input
                    type="text"
                    value={briefRequiredDimensions}
                    onChange={e => setBriefRequiredDimensions(e.target.value)}
                    placeholder="Desktop: 1920x640 | Tablet: 1024x500 | Mobile: 750x600"
                    className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    {isRtl ? 'محدودیت‌های بصری و برند' : 'Visual Constraints'}
                  </label>
                  <input
                    type="text"
                    value={briefVisualConstraints}
                    onChange={e => setBriefVisualConstraints(e.target.value)}
                    placeholder="Preserve #7c9082 accent, Contrast >= 4.5:1, Max size < 120KB"
                    className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  {isRtl ? 'معیارهای پذیرش (Acceptance Criteria)' : 'Acceptance Criteria'}
                </label>
                <textarea
                  rows={2}
                  value={briefAcceptanceCriteria}
                  onChange={e => setBriefAcceptanceCriteria(e.target.value)}
                  placeholder="1. Tested on Safari iOS & Chrome Desktop. 2. WebP payload < 120KB. 3. Zero CLS."
                  className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                />
              </div>
            </div>
          )}

          {/* TAB 3: 4-STAGE VISUALS */}
          {activeTab === 'visuals' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                {isRtl
                  ? 'ثبت آدرس تصاویر برای سیر تکامل ۴ مرحله‌ای: وضع فعلی، طرح پیشنهادی، پیاده‌سازی شده، و تأیید نهایی'
                  : 'Specify visual URLs for the 4-stage evolution: Current, Proposed, Implemented, and Verified.'}
              </p>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Stage 1: Current Live Asset URL (وضعیت فعلی قبل از تغییر)
                </label>
                <input
                  type="text"
                  value={currentAssetUrl}
                  onChange={e => setCurrentAssetUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Stage 2: Proposed Design URL (طرح پیشنهادی تایید شده)
                </label>
                <input
                  type="text"
                  value={proposedAssetUrl}
                  onChange={e => setProposedAssetUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Stage 3: Implemented Staging URL (پیاده‌سازی در استیجینگ)
                </label>
                <input
                  type="text"
                  value={implementedAssetUrl}
                  onChange={e => setImplementedAssetUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Stage 4: Verified Production URL (تأیید نهایی روی پروداکشن)
                </label>
                <input
                  type="text"
                  value={verifiedAssetUrl}
                  onChange={e => setVerifiedAssetUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                />
              </div>
            </div>
          )}

          {/* TAB 4: INTERCONNECTED RECORDS */}
          {activeTab === 'relations' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                {isRtl
                  ? 'آیتم‌های مرتبط را برای ساخت شبکه یکپارچه بین سئو، مدیریت تسک‌ها و تجربه کاربری انتخاب کنید:'
                  : 'Link related records to build a connected graph between SEO opportunities, assets, and tasks:'}
              </p>

              {/* Tasks */}
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1.5">
                  {isRtl ? 'تسک‌های فنی و اجرایی مرتبط (Tasks):' : 'Related Development Tasks:'}
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 border border-[#e8e6e1] rounded-lg bg-slate-50/50">
                  {tasksList.map(t => {
                    const active = relatedTaskIds.includes(t.id);
                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => toggleRelation(relatedTaskIds, setRelatedTaskIds, t.id)}
                        className={`text-[11px] px-2.5 py-1 rounded-md transition-all ${
                          active
                            ? 'bg-[#7c9082] text-white shadow-xs font-medium'
                            : 'bg-white border border-[#e8e6e1] text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {t.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Assets */}
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1.5">
                  {isRtl ? 'مدیاهای مرتبط در کتابخانه (Visual Assets):' : 'Related Visual Assets:'}
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 border border-[#e8e6e1] rounded-lg bg-slate-50/50">
                  {assetsList.map(a => {
                    const active = relatedAssetIds.includes(a.id);
                    return (
                      <button
                        type="button"
                        key={a.id}
                        onClick={() => toggleRelation(relatedAssetIds, setRelatedAssetIds, a.id)}
                        className={`text-[11px] px-2.5 py-1 rounded-md transition-all ${
                          active
                            ? 'bg-[#7c9082] text-white shadow-xs font-medium'
                            : 'bg-white border border-[#e8e6e1] text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {a.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Opportunities & Audits */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    {isRtl ? 'فرصت سئو مبدأ (SEO Opportunity):' : 'Source SEO Opportunities:'}
                  </label>
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-2 border border-[#e8e6e1] rounded-lg bg-slate-50/50">
                    {opportunitiesList.map(o => {
                      const active = relatedOpportunityIds.includes(o.id);
                      return (
                        <button
                          type="button"
                          key={o.id}
                          onClick={() => toggleRelation(relatedOpportunityIds, setRelatedOpportunityIds, o.id)}
                          className={`text-[11px] px-2 py-0.5 rounded-md ${
                            active
                              ? 'bg-[#7c9082] text-white font-medium'
                              : 'bg-white border border-[#e8e6e1] text-slate-600'
                          }`}
                        >
                          {o.title}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    {isRtl ? 'مشکلات آدیت تکنیکال (Audit Issues):' : 'Technical Audit Findings:'}
                  </label>
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-2 border border-[#e8e6e1] rounded-lg bg-slate-50/50">
                    {auditsList.map(au => {
                      const active = relatedAuditIds.includes(au.id);
                      return (
                        <button
                          type="button"
                          key={au.id}
                          onClick={() => toggleRelation(relatedAuditIds, setRelatedAuditIds, au.id)}
                          className={`text-[11px] px-2 py-0.5 rounded-md ${
                            active
                              ? 'bg-[#7c9082] text-white font-medium'
                              : 'bg-white border border-[#e8e6e1] text-slate-600'
                          }`}
                        >
                          {au.issueTitle}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-[#e8e6e1] bg-[#f8f7f4]">
          <div className="text-xs text-slate-400">
            {isRtl ? 'وضعیت فرآیند:' : 'Workflow:'} <span className="font-semibold text-slate-700">{status}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 rounded-lg hover:bg-slate-200/60 transition-colors"
            >
              {isRtl ? 'انصراف' : 'Cancel'}
            </button>
            <button
              onClick={handleSubmit}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#7c9082] hover:bg-[#6c7f71] text-white text-xs font-medium rounded-lg shadow-xs transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>{isRtl ? 'ذخیره درخواست تغییر' : 'Save Change Request'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
