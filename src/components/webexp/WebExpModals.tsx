/**
 * WebExpModals - Dedicated React Modals replacing all prompt() dialogs
 * PageModal, ComponentModal, DesignRuleModal, QARunModal, ReleaseModal
 */
import React, { useState } from 'react';
import { X, Check, Globe, Layers3, Palette, TestTube2, Rocket } from 'lucide-react';
import {
  WebsitePage,
  WebsiteComponent,
  DesignSystemRule,
  QARecord,
  ReleaseRecord,
} from '../../types/seo.ts';

/* =========================================================
 * 1. PAGE MODAL
 * ========================================================= */
interface PageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<WebsitePage>) => Promise<void>;
  existingPage?: WebsitePage | null;
  projectId: string;
  isRtl: boolean;
}

export const PageModal: React.FC<PageModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingPage,
  projectId,
  isRtl,
}) => {
  const [pageName, setPageName] = useState(existingPage?.pageName || '');
  const [url, setUrl] = useState(existingPage?.url || '');
  const [pageType, setPageType] = useState<WebsitePage['pageType']>(existingPage?.pageType || 'landing page');
  const [purpose, setPurpose] = useState(existingPage?.purpose || '');
  const [screenshotUrl, setScreenshotUrl] = useState(existingPage?.screenshotUrl || '');
  const [status, setStatus] = useState<WebsitePage['status']>(existingPage?.status || 'Active');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pageName.trim() || !url.trim()) return;

    await onSave({
      id: existingPage?.id,
      projectId,
      pageName,
      url,
      pageType,
      purpose,
      screenshotUrl: screenshotUrl || undefined,
      status,
      lastReviewedDate: new Date().toISOString().slice(0, 10),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-[#e8e6e1] w-full max-w-lg flex flex-col overflow-hidden" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8e6e1] bg-[#f8f7f4]">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-[#7c9082]" />
            <h3 className="font-semibold text-slate-800 text-sm">
              {existingPage ? (isRtl ? 'ویرایش صفحه وب‌سایت' : 'Edit Website Page') : (isRtl ? 'ثبت صفحه وب‌سایت جدید' : 'New Website Page')}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'نام صفحه' : 'Page Name'} *</label>
            <input
              type="text"
              required
              value={pageName}
              onChange={e => setPageName(e.target.value)}
              placeholder="e.g. Parquet Catalog Page"
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'آدرس صفحه (URL)' : 'Page URL'} *</label>
            <input
              type="url"
              required
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="https://ariafloor.ir/category/parquet"
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'نوع صفحه' : 'Page Type'}</label>
              <select
                value={pageType}
                onChange={e => setPageType(e.target.value as WebsitePage['pageType'])}
                className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              >
                <option value="homepage">Homepage</option>
                <option value="category">Category</option>
                <option value="product">Product</option>
                <option value="landing page">Landing Page</option>
                <option value="article">Article</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'وضعیت' : 'Status'}</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as WebsitePage['status'])}
                className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              >
                <option value="Active">Active</option>
                <option value="Under Redesign">Under Redesign</option>
                <option value="Staging">Staging</option>
                <option value="Deprecated">Deprecated</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'هدف صفحه (Purpose)' : 'Purpose'}</label>
            <textarea
              rows={2}
              value={purpose}
              onChange={e => setPurpose(e.target.value)}
              placeholder={isRtl ? 'هدف این صفحه از نظر نرخ تبدیل و جذب کاربر' : 'Primary commercial or informational goal'}
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'آدرس اسکرین‌شات صفحه' : 'Screenshot Image URL'}</label>
            <input
              type="text"
              value={screenshotUrl}
              onChange={e => setScreenshotUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#e8e6e1]">
            <button type="button" onClick={onClose} className="px-4 py-2 text-slate-600 rounded-lg hover:bg-slate-100">
              {isRtl ? 'انصراف' : 'Cancel'}
            </button>
            <button type="submit" className="px-4 py-2 bg-[#7c9082] text-white rounded-lg hover:bg-[#6c7f71] flex items-center gap-1.5 font-medium">
              <Check className="w-4 h-4" />
              <span>{isRtl ? 'ذخیره صفحه' : 'Save Page'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =========================================================
 * 2. COMPONENT MODAL
 * ========================================================= */
interface ComponentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<WebsiteComponent>) => Promise<void>;
  existingComponent?: WebsiteComponent | null;
  projectId: string;
  isRtl: boolean;
}

export const ComponentModal: React.FC<ComponentModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingComponent,
  projectId,
  isRtl,
}) => {
  const [name, setName] = useState(existingComponent?.name || '');
  const [componentType, setComponentType] = useState(existingComponent?.componentType || 'UI Block');
  const [description, setDescription] = useState(existingComponent?.description || '');
  const [pages, setPages] = useState(existingComponent?.pages?.join(', ') || '');
  const [currentVersion, setCurrentVersion] = useState(existingComponent?.currentVersion || 'v1.0');
  const [screenshotUrl, setScreenshotUrl] = useState(existingComponent?.screenshotUrl || '');
  const [implementationStatus, setImplementationStatus] = useState<WebsiteComponent['implementationStatus']>(
    existingComponent?.implementationStatus || 'In Development'
  );

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await onSave({
      id: existingComponent?.id,
      projectId,
      name,
      componentType,
      description,
      pages: pages.split(',').map(p => p.trim()).filter(Boolean),
      currentVersion,
      screenshotUrl: screenshotUrl || undefined,
      implementationStatus,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-[#e8e6e1] w-full max-w-lg flex flex-col overflow-hidden" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8e6e1] bg-[#f8f7f4]">
          <div className="flex items-center gap-2.5">
            <Layers3 className="w-5 h-5 text-[#7c9082]" />
            <h3 className="font-semibold text-slate-800 text-sm">
              {existingComponent ? (isRtl ? 'ویرایش کامپوننت' : 'Edit Component') : (isRtl ? 'افزودن کامپوننت جدید' : 'New Component')}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'نام کامپوننت' : 'Component Name'} *</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Product Card 1:1 Grid"
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'نوع کامپوننت' : 'Type'}</label>
              <input
                type="text"
                value={componentType}
                onChange={e => setComponentType(e.target.value)}
                placeholder="e.g. Navigation, Gallery, Banner"
                className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              />
            </div>

            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'وضعیت پیاده‌سازی' : 'Status'}</label>
              <select
                value={implementationStatus}
                onChange={e => setImplementationStatus(e.target.value as WebsiteComponent['implementationStatus'])}
                className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              >
                <option value="Production">Production</option>
                <option value="In Development">In Development</option>
                <option value="Needs QA">Needs QA</option>
                <option value="Deprecated">Deprecated</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'صفحات استفاده شده (با کاما جدا کنید)' : 'Used on Pages (comma-separated URLs)'}</label>
            <input
              type="text"
              value={pages}
              onChange={e => setPages(e.target.value)}
              placeholder="https://ariafloor.ir/, https://ariafloor.ir/category/parquet"
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'توضیحات' : 'Description'}</label>
            <textarea
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder={isRtl ? 'کارکرد و ویژگی‌های کامپوننت' : 'Component purpose and behavior'}
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#e8e6e1]">
            <button type="button" onClick={onClose} className="px-4 py-2 text-slate-600 rounded-lg hover:bg-slate-100">
              {isRtl ? 'انصراف' : 'Cancel'}
            </button>
            <button type="submit" className="px-4 py-2 bg-[#7c9082] text-white rounded-lg hover:bg-[#6c7f71] flex items-center gap-1.5 font-medium">
              <Check className="w-4 h-4" />
              <span>{isRtl ? 'ذخیره کامپوننت' : 'Save Component'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =========================================================
 * 3. DESIGN RULE MODAL
 * ========================================================= */
interface DesignRuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<DesignSystemRule>) => Promise<void>;
  existingRule?: DesignSystemRule | null;
  projectId: string;
  isRtl: boolean;
}

export const DesignRuleModal: React.FC<DesignRuleModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingRule,
  projectId,
  isRtl,
}) => {
  const [name, setName] = useState(existingRule?.name || '');
  const [category, setCategory] = useState<DesignSystemRule['category']>(existingRule?.category || 'Brand Colors & Tokens');
  const [tokenKey, setTokenKey] = useState(existingRule?.tokenKey || '');
  const [specification, setSpecification] = useState(existingRule?.specification || '');
  const [description, setDescription] = useState(existingRule?.description || '');
  const [version, setVersion] = useState(existingRule?.version || '1.0');
  const [status, setStatus] = useState<DesignSystemRule['status']>(existingRule?.status || 'Active');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !specification.trim()) return;

    await onSave({
      id: existingRule?.id,
      projectId,
      name,
      category,
      tokenKey: tokenKey || undefined,
      specification,
      description,
      version,
      status,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-[#e8e6e1] w-full max-w-lg flex flex-col overflow-hidden" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8e6e1] bg-[#f8f7f4]">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-[#7c9082]" />
            <h3 className="font-semibold text-slate-800 text-sm">
              {existingRule ? (isRtl ? 'ویرایش قانون دیزاین سیستم' : 'Edit Design Rule') : (isRtl ? 'ثبت قانون / توکن جدید' : 'New Design System Rule')}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'نام قانون / توکن' : 'Rule / Token Name'} *</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Primary Forest Sage"
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'دسته‌بندی' : 'Category'}</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as DesignSystemRule['category'])}
                className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              >
                <option value="Brand Colors & Tokens">Brand Colors & Tokens</option>
                <option value="Image Specs & Ratios">Image Specs & Ratios</option>
                <option value="Border Radii & Shadows">Border Radii & Shadows</option>
                <option value="Typography & Hierarchy">Typography & Hierarchy</option>
                <option value="Accessibility & Contrast">Accessibility & Contrast</option>
                <option value="Component Patterns">Component Patterns</option>
              </select>
            </div>

            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'کلید متغیر (Token Key)' : 'CSS Token Key'}</label>
              <input
                type="text"
                value={tokenKey}
                onChange={e => setTokenKey(e.target.value)}
                placeholder="--primary: #7c9082"
                className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              />
            </div>
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'مشخصات فنی و مقادیر (Specification)' : 'Specification'} *</label>
            <input
              type="text"
              required
              value={specification}
              onChange={e => setSpecification(e.target.value)}
              placeholder="e.g. #7c9082 - Sage green primary color"
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'راهنمای کاربرد (Description)' : 'Usage Guidance'}</label>
            <textarea
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder={isRtl ? 'در چه جاهایی استفاده شود و چه الزاماتی دارد؟' : 'Where and how this rule should be applied.'}
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#e8e6e1]">
            <button type="button" onClick={onClose} className="px-4 py-2 text-slate-600 rounded-lg hover:bg-slate-100">
              {isRtl ? 'انصراف' : 'Cancel'}
            </button>
            <button type="submit" className="px-4 py-2 bg-[#7c9082] text-white rounded-lg hover:bg-[#6c7f71] flex items-center gap-1.5 font-medium">
              <Check className="w-4 h-4" />
              <span>{isRtl ? 'ذخیره قانون' : 'Save Rule'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =========================================================
 * 4. QA RUN MODAL
 * ========================================================= */
interface QARunModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<QARecord>) => Promise<void>;
  existingQA?: QARecord | null;
  changeRequests?: { id: string; title: string }[];
  projectId: string;
  isRtl: boolean;
}

export const QARunModal: React.FC<QARunModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingQA,
  changeRequests = [],
  projectId,
  isRtl,
}) => {
  const [changeRequestId, setChangeRequestId] = useState(existingQA?.changeRequestId || changeRequests[0]?.id || '');
  const [testedUrl, setTestedUrl] = useState(existingQA?.testedUrl || 'https://staging.ariafloor.ir/');
  const [environment, setEnvironment] = useState<QARecord['environment']>(existingQA?.environment || 'staging');
  const [device, setDevice] = useState(existingQA?.device || 'iPhone 15 Pro & MacBook Pro 16"');
  const [browser, setBrowser] = useState(existingQA?.browser || 'Safari iOS & Chrome Desktop');
  const [viewport, setViewport] = useState(existingQA?.viewport || '390x844 & 1728x1117');
  const [severity, setSeverity] = useState<QARecord['severity']>(existingQA?.severity || 'High');
  const [result, setResult] = useState<QARecord['result']>(existingQA?.result || 'Pass');
  const [expectedResult, setExpectedResult] = useState(existingQA?.expectedResult || '');
  const [actualResult, setActualResult] = useState(existingQA?.actualResult || '');
  const [reportedIssues, setReportedIssues] = useState(existingQA?.reportedIssues || '');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testedUrl.trim()) return;

    await onSave({
      id: existingQA?.id,
      projectId,
      changeRequestId,
      testedUrl,
      environment,
      device,
      browser,
      viewport,
      severity,
      result,
      status: result === 'Pass' ? 'Passed' : result === 'Fail' ? 'Failed' : 'Open',
      expectedResult,
      actualResult,
      reportedIssues: reportedIssues || (result === 'Pass' ? 'All tests passed with zero regression.' : 'Issues detected.'),
      tester: 'Sara Mohammadi (QA)',
      testDate: new Date().toISOString().slice(0, 10),
      checklist: existingQA?.checklist || [
        { id: `c-${Date.now()}-1`, category: 'Responsive', title: 'Layout aligns on target viewports without horizontal scroll', passed: result === 'Pass' },
        { id: `c-${Date.now()}-2`, category: 'Visual & A11y', title: 'Text contrast ratio meets WCAG AA >= 4.5:1', passed: result === 'Pass' },
        { id: `c-${Date.now()}-3`, category: 'Performance', title: 'Image payload is optimized WebP and causes zero CLS', passed: result === 'Pass' },
      ],
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-[#e8e6e1] w-full max-w-lg flex flex-col overflow-hidden" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8e6e1] bg-[#f8f7f4]">
          <div className="flex items-center gap-2.5">
            <TestTube2 className="w-5 h-5 text-[#7c9082]" />
            <h3 className="font-semibold text-slate-800 text-sm">
              {existingQA ? (isRtl ? 'ویرایش تست کنترل کیفیت' : 'Edit QA Run') : (isRtl ? 'ثبت تست QA و کنترل کیفیت' : 'New QA Test Run')}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'درخواست تغییر مرتبط' : 'Linked Change Request'}</label>
            <select
              value={changeRequestId}
              onChange={e => setChangeRequestId(e.target.value)}
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            >
              {changeRequests.map(cr => (
                <option key={cr.id} value={cr.id}>{cr.title}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'محیط تست' : 'Environment'}</label>
              <select
                value={environment}
                onChange={e => setEnvironment(e.target.value as QARecord['environment'])}
                className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              >
                <option value="staging">Staging</option>
                <option value="production">Production</option>
                <option value="local">Local</option>
              </select>
            </div>

            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'نتیجه تست (Result)' : 'Result'}</label>
              <select
                value={result}
                onChange={e => setResult(e.target.value as QARecord['result'])}
                className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg bg-white font-semibold focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              >
                <option value="Pass">Pass (تأیید شد)</option>
                <option value="Fail">Fail (دارای اشکال)</option>
                <option value="Blocked">Blocked</option>
                <option value="Not Tested">Not Tested</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'آدرس صفحه مورد تست' : 'Tested URL'} *</label>
            <input
              type="url"
              required
              value={testedUrl}
              onChange={e => setTestedUrl(e.target.value)}
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'دستگاه' : 'Device'}</label>
              <input
                type="text"
                value={device}
                onChange={e => setDevice(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#e8e6e1] rounded-lg"
              />
            </div>
            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'مرورگر' : 'Browser'}</label>
              <input
                type="text"
                value={browser}
                onChange={e => setBrowser(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#e8e6e1] rounded-lg"
              />
            </div>
            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'شدت اشکال' : 'Severity'}</label>
              <select
                value={severity}
                onChange={e => setSeverity(e.target.value as QARecord['severity'])}
                className="w-full px-2.5 py-1.5 border border-[#e8e6e1] rounded-lg bg-white"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'نتیجه مورد انتظار (Expected Result)' : 'Expected Result'}</label>
            <input
              type="text"
              value={expectedResult}
              onChange={e => setExpectedResult(e.target.value)}
              placeholder="e.g. Hero banner should display clean RTL text without clipping"
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg"
            />
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'نتیجه واقعی و گزارش باگ (Actual / Issues)' : 'Actual Result & Reported Issues'}</label>
            <textarea
              rows={2}
              value={reportedIssues}
              onChange={e => setReportedIssues(e.target.value)}
              placeholder="e.g. Layout shift detected on 375px viewport"
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#e8e6e1]">
            <button type="button" onClick={onClose} className="px-4 py-2 text-slate-600 rounded-lg hover:bg-slate-100">
              {isRtl ? 'انصراف' : 'Cancel'}
            </button>
            <button type="submit" className="px-4 py-2 bg-[#7c9082] text-white rounded-lg hover:bg-[#6c7f71] flex items-center gap-1.5 font-medium">
              <Check className="w-4 h-4" />
              <span>{isRtl ? 'ذخیره تست QA' : 'Save QA Run'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =========================================================
 * 5. RELEASE MODAL
 * ========================================================= */
interface ReleaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<ReleaseRecord>) => Promise<void>;
  existingRelease?: ReleaseRecord | null;
  changeRequests?: { id: string; title: string }[];
  projectId: string;
  isRtl: boolean;
}

export const ReleaseModal: React.FC<ReleaseModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingRelease,
  changeRequests = [],
  projectId,
  isRtl,
}) => {
  const [releaseVersion, setReleaseVersion] = useState(existingRelease?.releaseVersion || 'v2.5.0');
  const [title, setTitle] = useState(existingRelease?.title || '');
  const [scheduledDate, setScheduledDate] = useState(existingRelease?.scheduledDate || '');
  const [status, setStatus] = useState<ReleaseRecord['status']>(existingRelease?.status || 'Planned');
  const [selectedCrIds, setSelectedCrIds] = useState<string[]>(existingRelease?.changeRequestIds || []);
  const [notes, setNotes] = useState(existingRelease?.notes || '');

  if (!isOpen) return null;

  const toggleCr = (id: string) => {
    if (selectedCrIds.includes(id)) {
      setSelectedCrIds(selectedCrIds.filter(i => i !== id));
    } else {
      setSelectedCrIds([...selectedCrIds, id]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!releaseVersion.trim() || !title.trim()) return;

    await onSave({
      id: existingRelease?.id,
      projectId,
      releaseVersion,
      title,
      scheduledDate,
      status,
      changeRequestIds: selectedCrIds,
      notes,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-[#e8e6e1] w-full max-w-lg flex flex-col overflow-hidden" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8e6e1] bg-[#f8f7f4]">
          <div className="flex items-center gap-2.5">
            <Rocket className="w-5 h-5 text-[#7c9082]" />
            <h3 className="font-semibold text-slate-800 text-sm">
              {existingRelease ? (isRtl ? 'ویرایش انتشار و ریلیز' : 'Edit Release') : (isRtl ? 'برنامه‌ریزی ریلیز و انتشار جدید' : 'New Release Plan')}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'نسخه ریلیز (Version)' : 'Release Version'} *</label>
              <input
                type="text"
                required
                value={releaseVersion}
                onChange={e => setReleaseVersion(e.target.value)}
                placeholder="v2.5.0"
                className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg font-mono focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              />
            </div>

            <div>
              <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'وضعیت انتشار' : 'Status'}</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as ReleaseRecord['status'])}
                className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              >
                <option value="Planned">Planned</option>
                <option value="In Staging">In Staging</option>
                <option value="Deployed">Deployed</option>
                <option value="Verified">Verified</option>
                <option value="Rolled Back">Rolled Back</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'عنوان انتشار' : 'Release Title'} *</label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Winter Flooring Campaign & Mobile Polish"
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'تاریخ زمان‌بندی شده انتشار' : 'Scheduled Launch Date'}</label>
            <input
              type="date"
              value={scheduledDate}
              onChange={e => setScheduledDate(e.target.value)}
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1.5">{isRtl ? 'درخواست‌های تغییر گنجانده شده در این نسخه' : 'Bundled Change Requests'}</label>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 border border-[#e8e6e1] rounded-lg bg-slate-50/50">
              {changeRequests.map(cr => {
                const active = selectedCrIds.includes(cr.id);
                return (
                  <button
                    type="button"
                    key={cr.id}
                    onClick={() => toggleCr(cr.id)}
                    className={`text-[11px] px-2.5 py-1 rounded-md transition-all ${
                      active
                        ? 'bg-[#7c9082] text-white font-medium'
                        : 'bg-white border border-[#e8e6e1] text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cr.title}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">{isRtl ? 'یادداشت‌های ریلیز (Release Notes)' : 'Release Notes'}</label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Bundles the new hero banner and fixes category CLS."
              className="w-full px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#e8e6e1]">
            <button type="button" onClick={onClose} className="px-4 py-2 text-slate-600 rounded-lg hover:bg-slate-100">
              {isRtl ? 'انصراف' : 'Cancel'}
            </button>
            <button type="submit" className="px-4 py-2 bg-[#7c9082] text-white rounded-lg hover:bg-[#6c7f71] flex items-center gap-1.5 font-medium">
              <Check className="w-4 h-4" />
              <span>{isRtl ? 'ذخیره ریلیز' : 'Save Release'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
