/**
 * BacklogIdeaModal - Create & Edit Website Improvement Ideas
 * Supports ICE scoring attributes (Impact, Effort), priority, and SEO opportunity linking
 */
import React, { useState } from 'react';
import { X, Sparkles, Check, Lightbulb } from 'lucide-react';
import { WebsiteImprovementIdea, ImprovementStatus, TaskPriority } from '../../types/seo.ts';

interface BacklogIdeaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (idea: Partial<WebsiteImprovementIdea>) => Promise<void>;
  existingIdea?: WebsiteImprovementIdea | null;
  projectId: string;
  isRtl: boolean;
  opportunitiesList?: { id: string; title: string }[];
}

export const BacklogIdeaModal: React.FC<BacklogIdeaModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingIdea,
  projectId,
  isRtl,
  opportunitiesList = [],
}) => {
  const [title, setTitle] = useState(existingIdea?.title || '');
  const [description, setDescription] = useState(existingIdea?.description || '');
  const [category, setCategory] = useState(existingIdea?.category || 'Innovation & Conversion');
  const [priority, setPriority] = useState<TaskPriority>(existingIdea?.priority || 'High');
  const [impact, setImpact] = useState<'High' | 'Medium' | 'Low'>(existingIdea?.impact || 'High');
  const [effort, setEffort] = useState<'High' | 'Medium' | 'Low'>(existingIdea?.effort || 'Medium');
  const [status, setStatus] = useState<ImprovementStatus>(existingIdea?.status || 'Idea');
  const [relatedPageUrl, setRelatedPageUrl] = useState(existingIdea?.relatedPageUrl || '');
  const [relatedComponent, setRelatedComponent] = useState(existingIdea?.relatedComponent || '');
  const [relatedOpportunityId, setRelatedOpportunityId] = useState(
    existingIdea?.relatedOpportunityId || ''
  );

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    await onSave({
      id: existingIdea?.id,
      projectId,
      title,
      description,
      category,
      priority,
      impact,
      effort,
      status,
      relatedPageUrl: relatedPageUrl || undefined,
      relatedComponent: relatedComponent || undefined,
      relatedOpportunityId: relatedOpportunityId || undefined,
      createdAt: existingIdea?.createdAt || new Date().toISOString().slice(0, 10),
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="bg-[#ffffff] rounded-xl shadow-2xl border border-[#e8e6e1] w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8e6e1] bg-[#f8f7f4]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-600 flex items-center justify-center">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-sm">
                {existingIdea ? (isRtl ? 'ویرایش ایده بهبود وب‌سایت' : 'Edit Improvement Idea') : (isRtl ? 'ثبت ایده بهبود در Backlog' : 'New Improvement Idea')}
              </h3>
              <p className="text-xs text-slate-500">
                {isRtl ? 'ثبت ایده اولیه قبل از تبدیل به بریف رسمی و درخواست تغییر' : 'Capture early concepts before converting to full Change Requests'}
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

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-700 block mb-1">
              {isRtl ? 'عنوان ایده' : 'Idea Title'} *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder={isRtl ? 'مثال: شبیه‌ساز انتخاب پارکت در اتاق با هوش مصنوعی' : 'e.g. AI Room Visualizer for flooring overlay'}
              className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-700 block mb-1">
              {isRtl ? 'دسته‌بندی موضوعی' : 'Category'}
            </label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white"
            >
              <option value="Innovation & Conversion">Innovation & Conversion</option>
              <option value="Product Detail & Usability">Product Detail & Usability</option>
              <option value="Campaign & Branding">Campaign & Branding</option>
              <option value="Social Proof & Trust">Social Proof & Trust</option>
              <option value="Speed & Core Web Vitals">Speed & Core Web Vitals</option>
              <option value="Checkout & Lead Capture">Checkout & Lead Capture</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'میزان تأثیر (Impact)' : 'Impact'}
              </label>
              <select
                value={impact}
                onChange={e => setImpact(e.target.value as 'High' | 'Medium' | 'Low')}
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white"
              >
                <option value="High">High Impact</option>
                <option value="Medium">Medium Impact</option>
                <option value="Low">Low Impact</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'میزان تلاش (Effort)' : 'Effort'}
              </label>
              <select
                value={effort}
                onChange={e => setEffort(e.target.value as 'High' | 'Medium' | 'Low')}
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white"
              >
                <option value="Low">Low Effort (Quick Win)</option>
                <option value="Medium">Medium Effort</option>
                <option value="High">High Effort</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'وضعیت ارزیابی' : 'Status'}
              </label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as ImprovementStatus)}
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white font-medium"
              >
                <option value="Idea">Idea</option>
                <option value="Evaluate">Evaluate</option>
                <option value="Prioritized">Prioritized</option>
                <option value="Brief">Brief</option>
                <option value="Converted">Converted</option>
                <option value="Declined">Declined</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'آدرس صفحه هدف (Target URL)' : 'Target Page URL'}
              </label>
              <input
                type="text"
                value={relatedPageUrl}
                onChange={e => setRelatedPageUrl(e.target.value)}
                placeholder="https://ariafloor.ir/visualizer"
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'اتصال به فرصت سئو' : 'Link SEO Opportunity'}
              </label>
              <select
                value={relatedOpportunityId}
                onChange={e => setRelatedOpportunityId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white"
              >
                <option value="">{isRtl ? '-- بدون وابستگی --' : '-- None --'}</option>
                {opportunitiesList.map(opp => (
                  <option key={opp.id} value={opp.id}>{opp.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-700 block mb-1">
              {isRtl ? 'توضیحات و دلیل نیاز به بهبود' : 'Description & Value Proposition'}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder={isRtl ? 'چه ارزشی برای کاربر ایجاد می‌کند و چه مسئله‌ای را حل خواهد کرد؟' : 'What user problem does this solve and what is the expected conversion impact?'}
              className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-3.5 border-t border-[#e8e6e1] bg-[#f8f7f4]">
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
            <span>{isRtl ? 'ذخیره ایده' : 'Save Idea'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
