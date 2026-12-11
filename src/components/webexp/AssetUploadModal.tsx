/**
 * AssetUploadModal - Real File Upload & Visual Asset Configuration
 * Supports drag-and-drop, dimension auto-detection, responsive variants, and metadata
 */
import React, { useState, useRef } from 'react';
import { X, Upload, Image as ImageIcon, Check, AlertCircle } from 'lucide-react';
import { VisualAsset, VisualAssetType, VisualAssetStatus, AssetCategory } from '../../types/seo.ts';
import { processLocalAssetFile, formatBytes } from '../../services/assetService.ts';

interface AssetUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (assetData: Partial<VisualAsset>) => Promise<void>;
  existingAsset?: VisualAsset | null;
  changeRequestOptions?: { id: string; title: string }[];
  projectId: string;
  isRtl: boolean;
}

const ASSET_TYPES: VisualAssetType[] = [
  'Banner',
  'Product Image',
  'Product Texture',
  'Product Thumbnail',
  'Category Image',
  'Icon',
  'Illustration',
  'Screenshot',
  'Other',
];

const ASSET_CATEGORIES: AssetCategory[] = [
  'Homepage banners',
  'Promotional campaign graphics',
  'Product images',
  'Product texture close-ups',
  'Category thumbnails',
  'Icons and illustrations',
  'Backgrounds and decorative graphics',
  'Other',
];

const ASSET_STATUSES: VisualAssetStatus[] = [
  'Draft',
  'In Review',
  'Approved',
  'Ready to Publish',
  'Published',
  'Archived',
];

export const AssetUploadModal: React.FC<AssetUploadModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingAsset,
  changeRequestOptions = [],
  projectId,
  isRtl,
}) => {
  const [name, setName] = useState(existingAsset?.name || '');
  const [description, setDescription] = useState(existingAsset?.description || '');
  const [assetType, setAssetType] = useState<VisualAssetType>(existingAsset?.assetType || 'Banner');
  const [category, setCategory] = useState<AssetCategory>(existingAsset?.category || 'Homepage banners');
  const [status, setStatus] = useState<VisualAssetStatus>(existingAsset?.status || 'Draft');
  const [desktopUrl, setDesktopUrl] = useState(existingAsset?.desktopUrl || '');
  const [tabletUrl, setTabletUrl] = useState(existingAsset?.tabletUrl || '');
  const [mobileUrl, setMobileUrl] = useState(existingAsset?.mobileUrl || '');
  const [requiredDimensions, setRequiredDimensions] = useState(existingAsset?.requiredDimensions || '');
  const [fileFormat, setFileFormat] = useState(existingAsset?.fileFormat || 'WebP');
  const [fileSize, setFileSize] = useState(existingAsset?.fileSize || '');
  const [altText, setAltText] = useState(existingAsset?.altText || '');
  const [usageLocation, setUsageLocation] = useState(existingAsset?.usageLocation || '');
  const [associatedRequestId, setAssociatedRequestId] = useState(existingAsset?.associatedRequestId || '');
  const [versionNotes, setVersionNotes] = useState('');
  
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeVariantTab, setActiveVariantTab] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    setUploadError(null);

    try {
      const processed = await processLocalAssetFile(file);
      
      // Auto-populate based on the selected variant tab or default to desktop
      if (activeVariantTab === 'desktop' || !desktopUrl) {
        setDesktopUrl(processed.dataUrl);
      } else if (activeVariantTab === 'tablet') {
        setTabletUrl(processed.dataUrl);
      } else if (activeVariantTab === 'mobile') {
        setMobileUrl(processed.dataUrl);
      }
      setRequiredDimensions(processed.width > 0 ? `${processed.width}x${processed.height}px` : processed.dimensions);
      setFileFormat(processed.format.toUpperCase());
      setFileSize(processed.fileSize);
      
      if (!name) {
        setName(file.name.replace(/\.[^/.]+$/, ''));
      }
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Error processing image file');
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const fallbackUrl = desktopUrl || 'https://images.unsplash.com/photo-1581858726788-75bc0f6a952d?auto=format&fit=crop&w=1200&q=80';

    const assetData: Partial<VisualAsset> = {
      id: existingAsset?.id,
      projectId,
      name,
      description,
      assetType,
      category,
      status,
      desktopUrl: fallbackUrl,
      tabletUrl: tabletUrl || undefined,
      mobileUrl: mobileUrl || undefined,
      originalFileUrl: fallbackUrl,
      requiredDimensions: requiredDimensions || '1920x640px',
      fileFormat: fileFormat || 'WebP',
      fileSize: fileSize || '120 KB',
      altText,
      usageLocation,
      associatedRequestId: associatedRequestId || undefined,
      version: existingAsset ? existingAsset.version + 1 : 1,
      versions: existingAsset
        ? [
            ...existingAsset.versions,
            {
              version: existingAsset.version + 1,
              url: fallbackUrl,
              tabletUrl: tabletUrl || undefined,
              mobileUrl: mobileUrl || undefined,
              dimensions: requiredDimensions,
              fileSize: fileSize,
              uploadedAt: new Date().toISOString().slice(0, 10),
              uploadedBy: 'Sara Mohammadi',
              notes: versionNotes || 'Updated asset variant',
            },
          ]
        : [
            {
              version: 1,
              url: fallbackUrl,
              tabletUrl: tabletUrl || undefined,
              mobileUrl: mobileUrl || undefined,
              dimensions: requiredDimensions,
              fileSize: fileSize,
              uploadedAt: new Date().toISOString().slice(0, 10),
              uploadedBy: 'Sara Mohammadi',
              notes: versionNotes || 'Initial upload',
            },
          ],
    };

    await onSave(assetData);
    onClose();
  };

  const previewImage = activeVariantTab === 'mobile' ? (mobileUrl || desktopUrl) : activeVariantTab === 'tablet' ? (tabletUrl || desktopUrl) : desktopUrl;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="bg-[#ffffff] rounded-xl shadow-2xl border border-[#e8e6e1] w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden"
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8e6e1] bg-[#f8f7f4]/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#7c9082]/15 text-[#7c9082] flex items-center justify-center">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-base">
                {existingAsset ? (isRtl ? 'ویرایش و افزودن نسخه رسانه' : 'Edit & Version Visual Asset') : (isRtl ? 'افزودن مدیا به Asset Library' : 'Add to Asset Library')}
              </h3>
              <p className="text-xs text-slate-500">
                {isRtl ? 'مدیریت فایل واقعی، نسخه‌ها و ابعاد واکنش‌گرا (Desktop, Tablet, Mobile)' : 'Manage real files, versions, and responsive variants'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {uploadError && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* File Upload Zone & Responsive Variant Switcher */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700">
                {isRtl ? 'انتخاب و آپلود تصویر برای نسخه:' : 'Select & Upload Variant:'}
              </label>
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setActiveVariantTab('desktop')}
                  className={`px-3 py-1 rounded-md font-medium transition-all ${
                    activeVariantTab === 'desktop' ? 'bg-white shadow-xs text-slate-800' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setActiveVariantTab('tablet')}
                  className={`px-3 py-1 rounded-md font-medium transition-all ${
                    activeVariantTab === 'tablet' ? 'bg-white shadow-xs text-slate-800' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Tablet
                </button>
                <button
                  type="button"
                  onClick={() => setActiveVariantTab('mobile')}
                  className={`px-3 py-1 rounded-md font-medium transition-all ${
                    activeVariantTab === 'mobile' ? 'bg-white shadow-xs text-slate-800' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Mobile
                </button>
              </div>
            </div>

            {/* Dropzone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#e8e6e1] hover:border-[#7c9082] rounded-xl p-6 text-center cursor-pointer transition-colors bg-[#f8f7f4]/40 hover:bg-[#7c9082]/5 group relative"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              {previewImage ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="relative rounded-lg overflow-hidden border border-[#e8e6e1] max-h-48 bg-slate-50 flex items-center justify-center">
                    <img
                      src={previewImage}
                      alt="Preview"
                      className="max-h-48 w-auto object-contain"
                    />
                    <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-xs text-white text-[10px] px-2 py-0.5 rounded-md uppercase font-mono">
                      {activeVariantTab}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 group-hover:text-[#7c9082] flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    {isRtl ? 'برای تعویض فایل کلیک کنید یا فایل جدید را بکشید' : 'Click to replace or drag new image'}
                  </p>
                </div>
              ) : (
                <div className="py-4 flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-[#7c9082] group-hover:bg-[#7c9082]/10 transition-colors">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-medium text-slate-700">
                    {isRtl ? `انتخاب فایل واقعی برای ${activeVariantTab}` : `Select real image file for ${activeVariantTab}`}
                  </p>
                  <p className="text-xs text-slate-400">
                    {isRtl ? 'پشتیبانی از فرمت‌های WebP, PNG, JPG, AVIF با استخراج ابعاد خودکار' : 'Supports WebP, PNG, JPG, AVIF with auto-detected dimensions'}
                  </p>
                </div>
              )}

              {isProcessingFile && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex items-center justify-center rounded-xl">
                  <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                    <div className="w-4 h-4 border-2 border-[#7c9082] border-t-transparent rounded-full animate-spin" />
                    <span>{isRtl ? 'در حال خواندن مشخصات تصویر...' : 'Reading image metadata...'}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Manual URL fallbacks */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
              <div>
                <label className="text-[11px] text-slate-500 font-medium block mb-1">Desktop URL</label>
                <input
                  type="text"
                  value={desktopUrl}
                  onChange={e => setDesktopUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full text-xs px-2.5 py-1.5 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 font-medium block mb-1">Tablet URL (Optional)</label>
                <input
                  type="text"
                  value={tabletUrl}
                  onChange={e => setTabletUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full text-xs px-2.5 py-1.5 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 font-medium block mb-1">Mobile URL (Optional)</label>
                <input
                  type="text"
                  value={mobileUrl}
                  onChange={e => setMobileUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full text-xs px-2.5 py-1.5 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
                />
              </div>
            </div>
          </div>

          {/* Core Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'نام رسانه / عنوان' : 'Asset Title'} *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder={isRtl ? 'مثال: بنر زمستانه صفحه اصلی' : 'e.g. Winter Parquet Campaign Hero'}
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'نوع رسانه (Asset Type)' : 'Asset Type'}
              </label>
              <select
                value={assetType}
                onChange={e => setAssetType(e.target.value as VisualAssetType)}
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white"
              >
                {ASSET_TYPES.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'دسته‌بندی' : 'Category'}
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as AssetCategory)}
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white"
              >
                {ASSET_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'وضعیت تأیید' : 'Workflow Status'}
              </label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as VisualAssetStatus)}
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white"
              >
                {ASSET_STATUSES.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'درخواست تغییر مرتبط' : 'Related Change Request'}
              </label>
              <select
                value={associatedRequestId}
                onChange={e => setAssociatedRequestId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082] bg-white"
              >
                <option value="">{isRtl ? '-- بدون وابستگی --' : '-- Standalone Asset --'}</option>
                {changeRequestOptions.map(cr => (
                  <option key={cr.id} value={cr.id}>{cr.title}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Technical Specs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'ابعاد (Dimensions)' : 'Dimensions'}
              </label>
              <input
                type="text"
                value={requiredDimensions}
                onChange={e => setRequiredDimensions(e.target.value)}
                placeholder="1920x640px"
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'فرمت فایل' : 'Format'}
              </label>
              <input
                type="text"
                value={fileFormat}
                onChange={e => setFileFormat(e.target.value)}
                placeholder="WebP"
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'حجم فایل' : 'File Size'}
              </label>
              <input
                type="text"
                value={fileSize}
                onChange={e => setFileSize(e.target.value)}
                placeholder="112 KB"
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              />
            </div>
          </div>

          {/* SEO & Accessibility */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'متن جایگزین سئو (Alt Text)' : 'Alt Text (SEO & A11y)'}
              </label>
              <input
                type="text"
                value={altText}
                onChange={e => setAltText(e.target.value)}
                placeholder={isRtl ? 'توضیح فارسی تصویر حاوی کلمات کلیدی هدف' : 'Descriptive alt text for search engine & screen reader'}
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {isRtl ? 'محل استفاده در سایت (Usage Location)' : 'Usage Location'}
              </label>
              <input
                type="text"
                value={usageLocation}
                onChange={e => setUsageLocation(e.target.value)}
                placeholder="e.g. Homepage Hero Section (/)"
                className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-700 block mb-1">
              {isRtl ? 'یادداشت این نسخه (Version Notes)' : 'Version Changelog Notes'}
            </label>
            <input
              type="text"
              value={versionNotes}
              onChange={e => setVersionNotes(e.target.value)}
              placeholder={isRtl ? 'مثال: بهینه‌سازی کنتراست و افزایش رزولوشن برای رتینا' : 'e.g. Contrast improved and compressed to WebP'}
              className="w-full text-xs px-3 py-2 border border-[#e8e6e1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#7c9082]"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 border-t border-[#e8e6e1] bg-[#f8f7f4]/60">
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
            <span>{isRtl ? 'ذخیره در کتابخانه رسانه' : 'Save to Asset Library'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
