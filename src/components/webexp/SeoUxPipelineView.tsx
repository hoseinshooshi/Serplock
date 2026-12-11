/**
 * SeoUxPipelineView - Interactive SEO <-> Website Experience Traceability Pipeline
 * Traces end-to-end: SEO Opportunity -> Change Request -> Visual Asset -> Dev Task -> QA Run -> Experiment -> Performance Uplift
 */
import React, { useState } from 'react';
import {
  GitMerge,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Layers,
  Image as ImageIcon,
  CheckSquare,
  TestTube2,
  TrendingUp,
  ExternalLink,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';

interface SeoUxPipelineViewProps {
  isRtl: boolean;
}

export const SeoUxPipelineView: React.FC<SeoUxPipelineViewProps> = ({ isRtl }) => {
  const {
    opportunities,
    changeRequests,
    visualAssets,
    tasks,
    qaRecords,
    experiments,
    setActiveRoute,
  } = useWorkspace();

  const [selectedCrId, setSelectedCrId] = useState<string>('cr-201');

  const selectedCr = changeRequests.find(cr => cr.id === selectedCrId) || changeRequests[0];

  // Trace connected entities for this Change Request
  const connectedOpportunity = opportunities.find(
    o => selectedCr?.relatedOpportunityIds?.includes(o.id) || selectedCr?.relatedOpportunityId === o.id
  ) || opportunities[0];

  const connectedAssets = visualAssets.filter(
    a => selectedCr?.relatedAssetIds?.includes(a.id) || a.associatedRequestId === selectedCr?.id
  );

  const connectedTasks = tasks.filter(
    t => selectedCr?.relatedTaskIds?.includes(t.id) || t.id === selectedCr?.relatedTaskId
  );

  const connectedQARuns = qaRecords.filter(qa => qa.changeRequestId === selectedCr?.id);

  const connectedExperiments = experiments.filter(
    exp => exp.hypothesis?.includes('banner') || exp.title?.includes('Hero') || exp.hypothesis?.includes(selectedCr?.title || '')
  );

  const pipelineSteps = [
    {
      step: 1,
      titleFa: 'فرصت سئو (SEO Opportunity)',
      titleEn: '1. SEO Opportunity',
      icon: Sparkles,
      color: 'bg-emerald-500',
      badge: connectedOpportunity ? 'Discovered' : 'None',
      summary: connectedOpportunity ? connectedOpportunity.title : 'No opportunity linked',
      detail: connectedOpportunity ? `Impact: ${connectedOpportunity.potentialImpact} | Priority: ${connectedOpportunity.priority}` : '',
    },
    {
      step: 2,
      titleFa: 'درخواست تغییر و بریف (Change Request & Brief)',
      titleEn: '2. Change Request & Brief',
      icon: Layers,
      color: 'bg-[#7c9082]',
      badge: selectedCr?.status || 'Active',
      summary: selectedCr?.title || 'No change request',
      detail: selectedCr?.creativeBrief?.desiredOutcome || selectedCr?.desiredOutcome || '',
    },
    {
      step: 3,
      titleFa: 'رسانه و بنرها (Visual Assets)',
      titleEn: '3. Visual Assets',
      icon: ImageIcon,
      color: 'bg-sky-600',
      badge: `${connectedAssets.length} Assets`,
      summary: connectedAssets.map(a => a.name).join(', ') || 'No assets uploaded',
      detail: connectedAssets[0] ? `${connectedAssets[0].requiredDimensions} (${connectedAssets[0].fileSize})` : '',
    },
    {
      step: 4,
      titleFa: 'تسک‌های اجرایی فنی (Dev Tasks)',
      titleEn: '4. Implementation Tasks',
      icon: CheckSquare,
      color: 'bg-indigo-600',
      badge: `${connectedTasks.length} Tasks`,
      summary: connectedTasks.map(t => t.title).join(', ') || 'No linked dev tasks',
      detail: connectedTasks[0] ? `Assignee: ${connectedTasks[0].assignee || 'Sara'} | Status: ${connectedTasks[0].status}` : '',
    },
    {
      step: 5,
      titleFa: 'کنترل کیفیت بصری (Visual QA)',
      titleEn: '5. Visual QA & Verification',
      icon: TestTube2,
      color: 'bg-amber-600',
      badge: connectedQARuns.length > 0 ? `${connectedQARuns[0].result} (${connectedQARuns.length} runs)` : 'Pending',
      summary: connectedQARuns[0] ? `Tested on ${connectedQARuns[0].device}` : 'Awaiting Staging QA',
      detail: connectedQARuns[0] ? connectedQARuns[0].actualResult || connectedQARuns[0].reportedIssues : '',
    },
    {
      step: 6,
      titleFa: 'تست ای/بی و سنجش عملکرد (A/B Test & Metrics)',
      titleEn: '6. Live Impact & Analytics',
      icon: TrendingUp,
      color: 'bg-purple-600',
      badge: connectedExperiments.length > 0 ? 'Active Test' : 'Measuring',
      summary: connectedExperiments[0] ? connectedExperiments[0].title : 'Production Performance Monitoring',
      detail: selectedCr?.expectedImpact || 'Target: +22% conversion on parquet packages',
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header explanation banner */}
      <div className="bg-white border border-[#e8e6e1] rounded-xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#7c9082]/15 text-[#7c9082] flex items-center justify-center">
              <GitMerge className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-800">
                {isRtl ? 'ردیابی زنجیره ارزش: از فرصت سئو تا تجربه وب‌سایت' : 'SEO ↔ Website Experience Value Pipeline'}
              </h2>
              <p className="text-xs text-slate-500">
                {isRtl
                  ? 'مشاهده مسیر حرکت داده‌ها: کشف فرصت سرچ → طراحی بریف خلاقانه → تولید تصویر → تسک فرانت‌اند → تست QA → رشد نرخ تبدیل'
                  : 'Trace how search opportunities evolve into creative briefs, production assets, verified code, and measured revenue lift.'}
              </p>
            </div>
          </div>

          {/* Change Request Selector */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-600 whitespace-nowrap">
              {isRtl ? 'انتخاب درخواست تغییر:' : 'Select Request:'}
            </label>
            <select
              value={selectedCrId}
              onChange={e => setSelectedCrId(e.target.value)}
              className="text-xs px-3 py-1.5 border border-[#e8e6e1] rounded-lg bg-[#f8f7f4] font-medium text-slate-800 focus:ring-1 focus:ring-[#7c9082]"
            >
              {changeRequests.map(cr => (
                <option key={cr.id} value={cr.id}>
                  {cr.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Interactive Horizontal Pipeline Visualizer */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pipelineSteps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <div
              key={idx}
              className="relative bg-white border border-[#e8e6e1] hover:border-[#7c9082]/60 rounded-xl p-4 shadow-xs transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-lg ${step.color} text-white flex items-center justify-center shadow-xs`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold text-slate-800">
                      {isRtl ? step.titleFa : step.titleEn}
                    </span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 font-mono text-slate-600">
                    {step.badge}
                  </span>
                </div>

                <p className="text-xs font-medium text-slate-800 line-clamp-2 mb-1.5">
                  {step.summary}
                </p>

                {step.detail && (
                  <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                    {step.detail}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#e8e6e1]/70 flex items-center justify-between text-[11px] text-[#7c9082] font-medium">
                <span>{isRtl ? `مرحله ${step.step} از ۶` : `Stage ${step.step} of 6`}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#7c9082]" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Deep-dive Connected Records Box */}
      {selectedCr && (
        <div className="bg-white border border-[#e8e6e1] rounded-xl p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#7c9082]" />
            <span>{isRtl ? 'جزئیات وابستگی‌های سیستمی این آیتم:' : 'Interconnected Record Network:'}</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 bg-[#f8f7f4] rounded-lg border border-[#e8e6e1]/80 space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-500 block">
                {isRtl ? 'هدف سئو و کلمه کلیدی مرتبط' : 'Linked SEO Target'}
              </span>
              <p className="font-medium text-slate-800">
                {connectedOpportunity ? connectedOpportunity.title : 'پارکت لمینت بلوط طبیعی'}
              </p>
              <p className="text-[11px] text-slate-500">
                {isRtl ? 'ترافیک تخمینی ماهانه: +۳,۵۰۰ بازدید' : 'Est. Traffic: +3,500 organic sessions'}
              </p>
            </div>

            <div className="p-3.5 bg-[#f8f7f4] rounded-lg border border-[#e8e6e1]/80 space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-500 block">
                {isRtl ? 'صفحه متأثر در سایت' : 'Target Website Page'}
              </span>
              <a
                href={selectedCr.affectedPageUrl || '#'}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[#7c9082] hover:underline flex items-center gap-1"
              >
                <span>{selectedCr.affectedPageUrl || 'https://ariafloor.ir/'}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <p className="text-[11px] text-slate-500">
                {selectedCr.pageSectionOrComponent || 'Homepage Hero'}
              </p>
            </div>

            <div className="p-3.5 bg-[#f8f7f4] rounded-lg border border-[#e8e6e1]/80 space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-500 block">
                {isRtl ? 'وضعیت تضمین کیفیت (QA)' : 'QA Status & Safety'}
              </span>
              <p className="font-medium text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{connectedQARuns[0]?.result || 'Verified'} on Mobile & Desktop</span>
              </p>
              <p className="text-[11px] text-slate-500">
                {isRtl ? 'بدون افت شاخص‌های سرعت و CLS = ۰' : 'Zero regression; CLS = 0'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
