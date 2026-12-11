/**
 * Image Processing Studio View
 * Independent section with dedicated sub-pages for:
 *  1. Background Remover (rembg)
 *  2. AI Image Upscaler (Real-ESRGAN)
 *  3. WebP Converter (Pillow / Sharp adapter)
 */
import React, { useEffect, useState } from 'react';
import { Eraser, Maximize2, FileImage, ArrowRight } from 'lucide-react';
import { useWorkspace, ImageStudioTool } from '../context/WorkspaceContext.tsx';
import {
  fetchImageStudioCapabilities,
  ImageCapabilitiesResponse,
} from '../services/imageStudioClient.ts';
import { ImageToolWorkspace } from '../components/studio/ImageToolWorkspace.tsx';

export const ImageStudioView: React.FC = () => {
  const { imageStudioTool, setImageStudioTool, language } = useWorkspace();
  const [capabilities, setCapabilities] = useState<ImageCapabilitiesResponse | null>(null);

  useEffect(() => {
    fetchImageStudioCapabilities()
      .then(setCapabilities)
      .catch(() => setCapabilities(null));
  }, []);

  const workerConfigured = Boolean(capabilities?.workerConfigured);

  const tools: Array<{
    id: Exclude<ImageStudioTool, 'overview'>;
    title: string;
    faTitle: string;
    summary: string;
    faSummary: string;
    engine: string;
    icon: React.ElementType;
    requiresWorker: boolean;
  }> = [
    {
      id: 'remove-bg',
      title: 'Background Remover',
      faTitle: 'حذف پس‌زمینه تصویر',
      summary: 'Remove image backgrounds cleanly and export transparent PNGs.',
      faSummary: 'حذف خودکار پس‌زمینه با مدل هوش مصنوعی rembg و خروجی PNG شفاف.',
      engine: 'rembg · danielgatis/rembg',
      icon: Eraser,
      requiresWorker: true,
    },
    {
      id: 'upscale',
      title: 'AI Image Upscaler',
      faTitle: 'افزایش رزولوشن هوش مصنوعی',
      summary: 'Restore crisp image details at 2x or 4x resolution using Real-ESRGAN.',
      faSummary: 'افزایش رزولوشن و بازسازی جزئیات تصویر با مقیاس 2x و 4x.',
      engine: 'Real-ESRGAN · xinntao/Real-ESRGAN',
      icon: Maximize2,
      requiresWorker: true,
    },
    {
      id: 'webp',
      title: 'WebP Converter',
      faTitle: 'تبدیل به فرمت WebP',
      summary: 'Convert JPG and PNG assets to compact WebP while preserving transparency.',
      faSummary: 'تبدیل تصاویر JPG و PNG به WebP با حفظ کانال شفافیت و کنترل کیفیت.',
      engine: workerConfigured ? 'Pillow · python-pillow/Pillow' : 'Pillow-compatible WebP Adapter',
      icon: FileImage,
      requiresWorker: false,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Eyebrow & Route Trail */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="font-mono tracking-wide">
          {language === 'fa' ? 'استودیو · پردازش تصویر' : 'CREATIVE STUDIO · IMAGE PROCESSING'}
        </span>
        <span>
          {language === 'fa' ? 'آپلود ← پردازش ← مقایسه و دانلود' : 'Upload → Process → Compare & Export'}
        </span>
      </div>

      {/* Main Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            {language === 'fa' ? 'استودیو پردازش تصویر' : 'Image Processing Studio'}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {language === 'fa'
              ? 'ابزارهای مستقل حذف پس‌زمینه، افزایش کیفیت و بهینه‌سازی فرمت WebP برای صفحات وب'
              : 'Prepare production website visuals with AI background removal, super-resolution upscaling, and WebP optimization.'}
          </p>
        </div>
      </div>

      {/* Tool Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setImageStudioTool('overview')}
          className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
            imageStudioTool === 'overview'
              ? 'bg-foreground text-background'
              : 'bg-card border border-border text-muted-foreground hover:text-foreground'
          }`}
        >
          {language === 'fa' ? 'همه ابزارها' : 'All Tools'}
        </button>

        {tools.map(tool => {
          const Icon = tool.icon;
          const active = imageStudioTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => setImageStudioTool(tool.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-foreground text-background'
                  : 'bg-card border border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{language === 'fa' ? tool.faTitle : tool.title}</span>
            </button>
          );
        })}
      </div>

      {/* Overview Hub or Specific Independent Tool Page */}
      {imageStudioTool === 'overview' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {tools.map(tool => {
              const Icon = tool.icon;
              const isReady = !tool.requiresWorker || workerConfigured;
              return (
                <div
                  key={tool.id}
                  className="bg-card border border-border rounded-lg p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-md bg-background border border-border flex items-center justify-center text-primary">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-mono text-muted-foreground">
                        {isReady
                          ? language === 'fa' ? 'آماده اجرا' : 'Ready'
                          : language === 'fa' ? 'نیازمند Worker' : 'Worker setup'}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-base font-semibold text-foreground">
                        {language === 'fa' ? tool.faTitle : tool.title}
                      </h2>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {language === 'fa' ? tool.faSummary : tool.summary}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-muted-foreground truncate">
                      {tool.engine}
                    </span>
                    <button
                      type="button"
                      onClick={() => setImageStudioTool(tool.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded-md text-xs font-medium transition-colors shrink-0"
                    >
                      <span>{language === 'fa' ? 'باز کردن' : 'Open Tool'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-card border border-border rounded-lg p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <div className="font-semibold text-foreground">
                {language === 'fa' ? 'معماری Adapter ماژولار' : 'Pluggable Adapter Architecture'}
              </div>
              <p className="text-muted-foreground mt-1 leading-relaxed">
                {language === 'fa'
                  ? 'عملیات سبک WebP روی سرور داخلی/Vercel اجرا می‌شود و مدل‌های سنگین rembg و Real-ESRGAN به Worker مستقل پایتون متصل می‌شوند.'
                  : 'Lightweight WebP encoding executes natively, while heavy ML inference (rembg, Real-ESRGAN) routes cleanly through the Python Worker adapter.'}
              </p>
            </div>
            <div>
              <div className="font-semibold text-foreground">
                {language === 'fa' ? 'پردازش مستقیم و امن' : 'Direct & Secure Processing'}
              </div>
              <p className="text-muted-foreground mt-1 leading-relaxed">
                {language === 'fa'
                  ? 'تصاویر پس از دریافت مجوز کوتاه‌عمر، مستقیماً بین مرورگر و Worker جابه‌جا می‌شوند؛ کلید محرمانه Worker در مرورگر قرار نمی‌گیرد.'
                  : 'After a short-lived operation ticket is issued, images move directly between the browser and Worker. The long-lived Worker secret never reaches the browser.'}
              </p>
            </div>
            <div>
              <div className="font-semibold text-foreground">
                {language === 'fa' ? 'اعتبارسنجی امن سرور' : 'Strict Server Validation'}
              </div>
              <p className="text-muted-foreground mt-1 leading-relaxed">
                {language === 'fa'
                  ? 'بررسی امضای واقعی فایل (Magic Bytes)، حداکثر حجم ۱۵ مگابایت و محدودیت ابعاد تصویر در Backend.'
                  : 'Magic-byte signature verification, 15 MB upload ceiling, and dimension guardrails enforced server-side.'}
              </p>
            </div>
          </div>
        </div>
      ) : imageStudioTool === 'remove-bg' ? (
        <ImageToolWorkspace
          key="remove-bg"
          operation="remove-bg"
          title={language === 'fa' ? 'حذف پس‌زمینه تصویر (rembg)' : 'Background Remover'}
          subtitle={
            language === 'fa'
              ? 'حذف خودکار پس‌زمینه و تولید فایل PNG با پس‌زمینه شفاف'
              : 'Remove image backgrounds with AI and export transparent PNG files.'
          }
          engineLabel="rembg (u2net)"
          repoUrl="https://github.com/danielgatis/rembg"
          acceptedExtensions="PNG, JPG, JPEG, WebP"
          acceptedMimeTypes={['image/png', 'image/jpeg', 'image/webp']}
          transparentOutput
          workerConfigured={workerConfigured}
          requiresWorker
          language={language}
        />
      ) : imageStudioTool === 'upscale' ? (
        <ImageToolWorkspace
          key="upscale"
          operation="upscale"
          title={language === 'fa' ? 'افزایش کیفیت و رزولوشن تصویر (Real-ESRGAN)' : 'AI Image Upscaler'}
          subtitle={
            language === 'fa'
              ? 'بزرگ‌نمایی 2x و 4x همراه با بازسازی جزئیات تصویر'
              : 'Upscale and restore sharp textures at 2x or 4x resolution using Real-ESRGAN.'
          }
          engineLabel="Real-ESRGAN (RRDBNet)"
          repoUrl="https://github.com/xinntao/Real-ESRGAN"
          acceptedExtensions="PNG, JPG, JPEG, WebP"
          acceptedMimeTypes={['image/png', 'image/jpeg', 'image/webp']}
          workerConfigured={workerConfigured}
          requiresWorker
          language={language}
        />
      ) : (
        <ImageToolWorkspace
          key="webp"
          operation="webp"
          title={language === 'fa' ? 'مبدل تصویر به WebP (Pillow)' : 'WebP Converter'}
          subtitle={
            language === 'fa'
              ? 'تبدیل تصاویر JPG، JPEG و PNG به WebP با تنظیم کیفیت و حفظ شفافیت'
              : 'Convert JPG, JPEG, and PNG images to WebP with quality control and alpha preservation.'
          }
          engineLabel={workerConfigured ? 'Pillow (WebP)' : 'Sharp / libwebp (Pillow-compatible)'}
          repoUrl="https://github.com/python-pillow/Pillow"
          acceptedExtensions="JPG, JPEG, PNG"
          acceptedMimeTypes={['image/jpeg', 'image/png']}
          workerConfigured={workerConfigured}
          requiresWorker={false}
          language={language}
        />
      )}
    </div>
  );
};
