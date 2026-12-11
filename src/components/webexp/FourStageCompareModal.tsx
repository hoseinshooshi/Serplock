/**
 * FourStageCompareModal - 4-Stage Visual Evolution Viewer
 * Progression: Current -> Proposed -> Implemented -> Verified
 * Provides stage selector and interactive slider between any two stages
 */
import React, { useState } from 'react';
import { X, Sliders, CheckCircle2, ArrowRight, Calendar, User, Eye } from 'lucide-react';
import { ChangeRequest, StageVisual } from '../../types/seo.ts';

interface FourStageCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: ChangeRequest;
  isRtl: boolean;
}

export const FourStageCompareModal: React.FC<FourStageCompareModalProps> = ({
  isOpen,
  onClose,
  request,
  isRtl,
}) => {
  const fallbackVisuals: StageVisual[] = [
    {
      stage: 'Current',
      imageUrl: request.currentAssetUrl || 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
      version: 'v1.0',
      comment: 'Initial live state on website before redesign',
      date: request.createdDate,
    },
    {
      stage: 'Proposed',
      imageUrl: request.proposedAssetUrl || request.currentAssetUrl || 'https://images.unsplash.com/photo-1581858726788-75bc0f6a952d?auto=format&fit=crop&w=1200&q=80',
      version: 'v2.0',
      comment: 'Proposed design mockup approved by team',
      date: request.updatedDate,
    },
    {
      stage: 'Implemented',
      imageUrl: request.implementedAssetUrl || request.proposedAssetUrl || 'https://images.unsplash.com/photo-1581858726788-75bc0f6a952d?auto=format&fit=crop&w=1200&q=80',
      version: 'v2.1',
      comment: 'Frontend code staged in test environment',
      date: request.targetDate || request.updatedDate,
    },
    {
      stage: 'Verified',
      imageUrl: request.verifiedAssetUrl || request.implementedAssetUrl || 'https://images.unsplash.com/photo-1581858726788-75bc0f6a952d?auto=format&fit=crop&w=1200&q=80',
      version: 'v2.1',
      comment: 'Production verification and cross-device testing passed',
      date: request.verifiedDate || request.updatedDate,
    },
  ];

  const stageList: StageVisual[] = request.stageVisuals && request.stageVisuals.length >= 2
    ? request.stageVisuals
    : fallbackVisuals;

  const [activeStageIndex, setActiveStageIndex] = useState(1);
  const [isSliderMode, setIsSliderMode] = useState(false);
  const [sliderPos, setSliderPos] = useState(50);

  if (!isOpen) return null;

  const currentStage = stageList[activeStageIndex] || stageList[0];
  const beforeStage = stageList[0]; // Current
  const afterStage = currentStage; // Selected stage

  const stageLabelsFa: Record<string, string> = {
    Current: '۱. وضع فعلی (Current)',
    Proposed: '۲. طرح پیشنهادی (Proposed)',
    Implemented: '۳. پیاده‌سازی شده (Implemented)',
    Verified: '۴. تأیید نهایی لایو (Verified)',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="bg-[#ffffff] rounded-xl shadow-2xl border border-[#e8e6e1] w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8e6e1] bg-[#f8f7f4]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#7c9082]/15 text-[#7c9082] flex items-center justify-center">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-sm">
                {isRtl ? 'سیر تکامل بصری ۴ مرحله‌ای (4-Stage Visual Evolution)' : '4-Stage Visual Evolution'}
              </h3>
              <p className="text-xs text-slate-500">
                {request.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSliderMode(!isSliderMode)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                isSliderMode
                  ? 'bg-[#7c9082] text-white border-[#7c9082]'
                  : 'bg-white text-slate-600 border-[#e8e6e1] hover:bg-slate-50'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{isRtl ? 'اسلایدر مقایسه با نسخه اول' : 'Compare with Stage 1'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4-Stage Timeline Stepper */}
        <div className="px-6 py-3 bg-[#f8f7f4]/60 border-b border-[#e8e6e1] overflow-x-auto">
          <div className="flex items-center justify-between min-w-[500px] gap-2">
            {stageList.map((st, idx) => {
              const isSelected = idx === activeStageIndex;
              return (
                <button
                  key={idx}
                  onClick={() => {
                    setActiveStageIndex(idx);
                  }}
                  className={`flex-1 flex flex-col items-center gap-1 p-2 rounded-lg text-xs transition-all ${
                    isSelected
                      ? 'bg-white shadow-xs border border-[#7c9082] font-semibold text-[#7c9082]'
                      : 'hover:bg-white/60 text-slate-600 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      isSelected ? 'bg-[#7c9082] text-white' : 'bg-slate-200 text-slate-600'
                    }`}>
                      {idx + 1}
                    </span>
                    <span>{isRtl ? (stageLabelsFa[st.stage] || st.stage) : st.stage}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono font-normal">
                    {st.version || `v${idx + 1}.0`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Display */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center bg-slate-900/5">
          {isSliderMode ? (
            /* Interactive Slider comparing Current with Selected Stage */
            <div className="w-full max-w-3xl flex flex-col items-center gap-4">
              <div className="relative w-full aspect-16/9 max-h-[440px] rounded-xl overflow-hidden shadow-lg border border-slate-300 select-none bg-slate-800 flex items-center justify-center">
                <img
                  src={afterStage.imageUrl}
                  alt={afterStage.stage}
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                />
                <div
                  className="absolute inset-0 overflow-hidden pointer-events-none"
                  style={{
                    clipPath: isRtl
                      ? `inset(0 0 0 ${100 - sliderPos}%)`
                      : `inset(0 ${100 - sliderPos}% 0 0)`,
                  }}
                >
                  <img
                    src={beforeStage.imageUrl}
                    alt={beforeStage.stage}
                    className="absolute inset-0 w-full h-full object-contain"
                  />
                </div>
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] z-20 pointer-events-none"
                  style={{ [isRtl ? 'right' : 'left']: `${sliderPos}%` }}
                >
                  <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white shadow-md border border-slate-300 flex items-center justify-center text-slate-700 text-xs font-bold">
                    ⇔
                  </div>
                </div>
                <div className="absolute top-3 left-3 z-10 bg-black/70 text-white text-xs px-2.5 py-1 rounded-md font-mono">
                  1. Current
                </div>
                <div className="absolute top-3 right-3 z-10 bg-[#7c9082] text-white text-xs px-2.5 py-1 rounded-md font-mono">
                  {activeStageIndex + 1}. {afterStage.stage}
                </div>
              </div>
              <div className="w-full max-w-md flex items-center gap-3">
                <span className="text-xs text-slate-500">Current</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sliderPos}
                  onChange={e => setSliderPos(Number(e.target.value))}
                  className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-ew-resize accent-[#7c9082]"
                />
                <span className="text-xs text-slate-500">{afterStage.stage}</span>
              </div>
            </div>
          ) : (
            /* Single Stage Detailed View */
            <div className="w-full max-w-3xl flex flex-col gap-4">
              <div className="relative w-full aspect-16/9 max-h-[440px] rounded-xl overflow-hidden shadow-md border border-[#e8e6e1] bg-slate-900 flex items-center justify-center">
                <img
                  src={currentStage.imageUrl}
                  alt={currentStage.stage}
                  className="max-h-full max-w-full object-contain"
                />
                <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-xs text-white text-xs px-3 py-1 rounded-lg font-mono">
                  Stage {activeStageIndex + 1}: {currentStage.stage} ({currentStage.version || 'v1.0'})
                </div>
              </div>

              {/* Stage Notes Box */}
              <div className="p-4 bg-white border border-[#e8e6e1] rounded-xl shadow-xs space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {isRtl ? 'یادداشت این مرحله:' : 'Stage Notes & Changelog:'}
                  </span>
                  <span>{currentStage.date}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {currentStage.comment || (isRtl ? 'بدون یادداشت تکمیلی' : 'No comments provided.')}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-[#e8e6e1] bg-[#f8f7f4] text-xs">
          <div className="text-slate-500">
            {isRtl ? 'وضعیت فعلی در فرآیند:' : 'Current Workflow Status:'} <strong className="text-slate-800">{request.status}</strong>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg transition-colors"
          >
            {isRtl ? 'بستن' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
