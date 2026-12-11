/**
 * VersionCompareModal - Side-by-side & Interactive Split-Slider Asset Comparison
 * Allows comparing any two versions of an asset (or two assets) with metadata inspection
 */
import React, { useState } from 'react';
import { X, Sliders, Columns, Check, Calendar, HardDrive, Maximize2, User } from 'lucide-react';
import { VisualAsset, AssetVersionItem } from '../../types/seo.ts';

interface VersionCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  asset: VisualAsset;
  isRtl: boolean;
}

export const VersionCompareModal: React.FC<VersionCompareModalProps> = ({
  isOpen,
  onClose,
  asset,
  isRtl,
}) => {
  const versions = asset.versions && asset.versions.length > 0
    ? asset.versions
    : [{ version: 1, url: asset.desktopUrl, uploadedAt: 'Initial', uploadedBy: 'Team' }];

  const [versionAIndex, setVersionAIndex] = useState(0);
  const [versionBIndex, setVersionBIndex] = useState(Math.max(0, versions.length - 1));
  const [compareMode, setCompareMode] = useState<'slider' | 'side-by-side'>('slider');
  const [sliderPosition, setSliderPosition] = useState(50);

  if (!isOpen) return null;

  const verA: AssetVersionItem = versions[versionAIndex] || versions[0];
  const verB: AssetVersionItem = versions[versionBIndex] || versions[versions.length - 1];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="bg-[#ffffff] rounded-xl shadow-2xl border border-[#e8e6e1] w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden"
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8e6e1] bg-[#f8f7f4]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#7c9082]/15 text-[#7c9082] flex items-center justify-center">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-sm">
                {isRtl ? `مقایسه تصویری نسخه‌های: ${asset.name}` : `Compare Versions: ${asset.name}`}
              </h3>
              <p className="text-xs text-slate-500">
                {isRtl ? 'بررسی تغییرات بصری با اسلایدر تفکیک و نمای دوتایی' : 'Interactive split slider & side-by-side comparison'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Mode switch */}
            <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setCompareMode('slider')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition-all ${
                  compareMode === 'slider' ? 'bg-white shadow-xs text-slate-800' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{isRtl ? 'اسلایدر متحرک' : 'Split Slider'}</span>
              </button>
              <button
                type="button"
                onClick={() => setCompareMode('side-by-side')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition-all ${
                  compareMode === 'side-by-side' ? 'bg-white shadow-xs text-slate-800' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>{isRtl ? 'کنار هم' : 'Side by Side'}</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Version Pickers Bar */}
        <div className="flex items-center justify-between px-6 py-3 bg-[#f8f7f4]/50 border-b border-[#e8e6e1] text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-600">{isRtl ? 'نسخه چپ (اصلی):' : 'Left Version (A):'}</span>
            <select
              value={versionAIndex}
              onChange={e => setVersionAIndex(Number(e.target.value))}
              className="px-2.5 py-1 border border-[#e8e6e1] rounded-md bg-white font-medium text-slate-800"
            >
              {versions.map((v, i) => (
                <option key={i} value={i}>
                  v{v.version} - {v.uploadedAt} ({v.notes || 'No note'})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-600">{isRtl ? 'نسخه راست (جدید):' : 'Right Version (B):'}</span>
            <select
              value={versionBIndex}
              onChange={e => setVersionBIndex(Number(e.target.value))}
              className="px-2.5 py-1 border border-[#e8e6e1] rounded-md bg-white font-medium text-slate-800"
            >
              {versions.map((v, i) => (
                <option key={i} value={i}>
                  v{v.version} - {v.uploadedAt} ({v.notes || 'No note'})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Interactive Comparison Canvas */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center bg-slate-900/5 min-h-[380px]">
          {compareMode === 'slider' ? (
            <div className="w-full max-w-3xl flex flex-col items-center gap-4">
              <div className="relative w-full aspect-16/9 max-h-[460px] rounded-xl overflow-hidden shadow-lg border border-slate-300 select-none bg-slate-800 flex items-center justify-center">
                {/* Background Image: Version B (Right / Newer) */}
                <img
                  src={verB.url}
                  alt={`Version ${verB.version}`}
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                />

                {/* Foreground Image: Version A (Left / Older) with clip-path */}
                <div
                  className="absolute inset-0 overflow-hidden pointer-events-none"
                  style={{
                    clipPath: isRtl
                      ? `inset(0 0 0 ${100 - sliderPosition}%)`
                      : `inset(0 ${100 - sliderPosition}% 0 0)`,
                  }}
                >
                  <img
                    src={verA.url}
                    alt={`Version ${verA.version}`}
                    className="absolute inset-0 w-full h-full object-contain"
                  />
                </div>

                {/* Vertical Divider line */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] z-20 pointer-events-none"
                  style={{
                    [isRtl ? 'right' : 'left']: `${sliderPosition}%`,
                  }}
                >
                  <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white shadow-md border border-slate-300 flex items-center justify-center text-slate-700 text-xs font-bold cursor-ew-resize">
                    ⇔
                  </div>
                </div>

                {/* Badges */}
                <div className="absolute top-3 left-3 z-10 bg-black/70 backdrop-blur-xs text-white text-xs px-2.5 py-1 rounded-md font-mono">
                  v{verA.version} ({isRtl ? 'قبل' : 'Before'})
                </div>
                <div className="absolute top-3 right-3 z-10 bg-[#7c9082] text-white text-xs px-2.5 py-1 rounded-md font-mono shadow-xs">
                  v{verB.version} ({isRtl ? 'بعد' : 'After'})
                </div>
              </div>

              {/* Slider Controller */}
              <div className="w-full max-w-xl flex items-center gap-3 px-4">
                <span className="text-xs font-mono text-slate-500">v{verA.version}</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sliderPosition}
                  onChange={e => setSliderPosition(Number(e.target.value))}
                  className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-ew-resize accent-[#7c9082]"
                />
                <span className="text-xs font-mono text-slate-500">v{verB.version}</span>
              </div>
            </div>
          ) : (
            /* Side-by-side Mode */
            <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Version {verA.version} (Older)</span>
                  <span className="font-normal text-slate-400">{verA.uploadedAt}</span>
                </div>
                <div className="relative aspect-16/9 bg-slate-100 rounded-xl overflow-hidden border border-[#e8e6e1] shadow-xs flex items-center justify-center">
                  <img
                    src={verA.url}
                    alt={`v${verA.version}`}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Version {verB.version} (Newer)</span>
                  <span className="font-normal text-[#7c9082]">{verB.uploadedAt}</span>
                </div>
                <div className="relative aspect-16/9 bg-slate-100 rounded-xl overflow-hidden border border-[#e8e6e1] shadow-xs flex items-center justify-center">
                  <img
                    src={verB.url}
                    alt={`v${verB.version}`}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Metadata Comparison Table */}
          <div className="w-full max-w-3xl mt-6 border border-[#e8e6e1] rounded-xl overflow-hidden bg-white shadow-xs text-xs">
            <div className="grid grid-cols-3 bg-[#f8f7f4] border-b border-[#e8e6e1] py-2.5 px-4 font-semibold text-slate-700">
              <span>{isRtl ? 'ویژگی / متادیتا' : 'Specification'}</span>
              <span>Version {verA.version}</span>
              <span className="text-[#7c9082]">Version {verB.version}</span>
            </div>
            <div className="divide-y divide-[#e8e6e1]">
              <div className="grid grid-cols-3 py-2 px-4 text-slate-600">
                <span className="text-slate-400">{isRtl ? 'ابعاد' : 'Dimensions'}</span>
                <span>{verA.dimensions || asset.requiredDimensions || '1920x640px'}</span>
                <span className="font-medium text-slate-800">{verB.dimensions || asset.requiredDimensions || '1920x640px'}</span>
              </div>
              <div className="grid grid-cols-3 py-2 px-4 text-slate-600">
                <span className="text-slate-400">{isRtl ? 'حجم فایل' : 'File Size'}</span>
                <span>{verA.fileSize || '180 KB'}</span>
                <span className="font-medium text-slate-800">{verB.fileSize || asset.fileSize || '112 KB'}</span>
              </div>
              <div className="grid grid-cols-3 py-2 px-4 text-slate-600">
                <span className="text-slate-400">{isRtl ? 'آپلود شده توسط' : 'Uploader'}</span>
                <span>{verA.uploadedBy}</span>
                <span className="font-medium text-slate-800">{verB.uploadedBy}</span>
              </div>
              <div className="grid grid-cols-3 py-2 px-4 text-slate-600">
                <span className="text-slate-400">{isRtl ? 'یادداشت نسخه' : 'Version Notes'}</span>
                <span>{verA.notes || '-'}</span>
                <span className="font-medium text-slate-800">{verB.notes || '-'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3 border-t border-[#e8e6e1] bg-[#f8f7f4]">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium rounded-lg transition-colors"
          >
            {isRtl ? 'بستن پنجره مقایسه' : 'Close Comparison'}
          </button>
        </div>
      </div>
    </div>
  );
};
