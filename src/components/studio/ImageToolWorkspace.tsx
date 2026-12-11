/**
 * Shared Image Tool Workspace Component
 * Powers Background Remover, AI Image Upscaler, and WebP Converter with unified
 * Drag & Drop, Batch Queue, Progress Indicator, Before/After Compare, Download, and Reprocess.
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  Download,
  RefreshCw,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileImage,
  Info,
} from 'lucide-react';
import {
  ImageProcessResponse,
  ImageStudioOperation,
  ImageClientError,
  processImageWithStudio,
} from '../../services/imageStudioClient.ts';
import { BeforeAfterCompare } from './BeforeAfterCompare.tsx';

export interface BatchQueueItem {
  id: string;
  file: File;
  previewUrl: string;
  origWidth: number;
  origHeight: number;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
  setupHint?: string;
  result?: ImageProcessResponse;
  outputUrl?: string;
}

interface ImageToolWorkspaceProps {
  operation: ImageStudioOperation;
  title: string;
  subtitle: string;
  engineLabel: string;
  repoUrl: string;
  acceptedExtensions: string;
  acceptedMimeTypes: string[];
  transparentOutput?: boolean;
  workerConfigured: boolean;
  requiresWorker?: boolean;
  language: 'en' | 'fa';
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function measureImageFile(file: File): Promise<{ width: number; height: number }> {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ width: 0, height: 0 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

export const ImageToolWorkspace: React.FC<ImageToolWorkspaceProps> = ({
  operation,
  title,
  subtitle,
  engineLabel,
  repoUrl,
  acceptedExtensions,
  acceptedMimeTypes,
  transparentOutput = false,
  workerConfigured,
  requiresWorker = false,
  language,
}) => {
  const [items, setItems] = useState<BatchQueueItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [webpQuality, setWebpQuality] = useState(82);
  const [upscaleFactor, setUpscaleFactor] = useState<2 | 4>(2);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clean up object URLs when unmounting
  useEffect(() => {
    return () => {
      items.forEach(it => {
        URL.revokeObjectURL(it.previewUrl);
        if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
      });
    };
  }, []);

  const selectedItem = items.find(i => i.id === selectedId) || items[0] || null;

  const addFilesToQueue = async (fileList: FileList | File[]) => {
    setUploadError(null);
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const validItems: BatchQueueItem[] = [];
    for (const file of incoming) {
      if (!acceptedMimeTypes.includes(file.type)) {
        setUploadError(
          `Unsupported file "${file.name}" (${file.type || 'unknown'}). Allowed: ${acceptedExtensions}`
        );
        continue;
      }
      if (file.size > 15 * 1024 * 1024) {
        setUploadError(`File "${file.name}" exceeds the 15 MB size limit.`);
        continue;
      }

      const dims = await measureImageFile(file);
      const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      validItems.push({
        id,
        file,
        previewUrl: URL.createObjectURL(file),
        origWidth: dims.width,
        origHeight: dims.height,
        status: 'pending',
        progress: 0,
      });
    }

    if (validItems.length > 0) {
      setItems(prev => [...validItems, ...prev]);
      setSelectedId(validItems[0].id);
    }
  };

  const processSingleItem = async (item: BatchQueueItem) => {
    setItems(prev =>
      prev.map(it =>
        it.id === item.id ? { ...it, status: 'processing', progress: 35, error: undefined, setupHint: undefined } : it
      )
    );

    try {
      const result = await processImageWithStudio({
        operation,
        file: item.file,
        quality: operation === 'webp' ? webpQuality : undefined,
        scale: operation === 'upscale' ? upscaleFactor : undefined,
      });

      const blob = result.outputBlob || (() => {
        if (!result.outputBase64) {
          throw new Error('The image processor returned no downloadable output.');
        }
        const byteChars = atob(result.outputBase64);
        const byteNums = new Uint8Array(byteChars.length);
        for (let i = 0; i < byteChars.length; i++) byteNums[i] = byteChars.charCodeAt(i);
        return new Blob([byteNums], { type: result.outputMime });
      })();
      const outputUrl = URL.createObjectURL(blob);

      setItems(prev =>
        prev.map(it => {
          if (it.id !== item.id) return it;
          if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
          return {
            ...it,
            status: 'completed',
            progress: 100,
            result,
            outputUrl,
          };
        })
      );
    } catch (err) {
      const clientErr = err as ImageClientError;
      setItems(prev =>
        prev.map(it =>
          it.id === item.id
            ? {
                ...it,
                status: 'error',
                progress: 100,
                error: clientErr.message || 'Processing failed',
                setupHint: clientErr.setupHint,
              }
            : it
        )
      );
    }
  };

  const processAllPending = async () => {
    const queue = items.filter(i => i.status === 'pending' || i.status === 'error');
    if (queue.length === 0) return;
    setIsBatchRunning(true);
    for (const item of queue) {
      await processSingleItem(item);
    }
    setIsBatchRunning(false);
  };

  const handleDownload = (item: BatchQueueItem) => {
    if (!item.outputUrl || !item.result) return;
    const baseName = item.file.name.replace(/\.[^.]+$/, '');
    const suffix = operation === 'remove-bg' ? '_nobg' : operation === 'upscale' ? `_${upscaleFactor}x` : '';
    const a = document.createElement('a');
    a.href = item.outputUrl;
    a.download = `${baseName}${suffix}.${item.result.outputExt}`;
    a.click();
  };

  const removeItem = (id: string) => {
    setItems(prev => {
      const target = prev.find(i => i.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        if (target.outputUrl) URL.revokeObjectURL(target.outputUrl);
      }
      const next = prev.filter(i => i.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id || null);
      }
      return next;
    });
  };

  return (
    <div className="space-y-5">
      {/* Tool Header */}
      <div className="bg-card border border-border rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground mb-1">
            <span className="font-mono">{engineLabel}</span>
            <span aria-hidden="true">·</span>
            <a
              href={repoUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground underline underline-offset-2 dir-ltr"
            >
              {repoUrl.replace('https://github.com/', 'github.com/')}
            </a>
          </div>
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        </div>

        {/* Tool-specific controls */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {operation === 'webp' && (
            <div className="flex items-center gap-2.5 px-3 py-2 rounded-md bg-background border border-border text-xs">
              <label htmlFor="webp-quality" className="text-muted-foreground whitespace-nowrap">
                {language === 'fa' ? 'کیفیت:' : 'Quality:'}
              </label>
              <input
                id="webp-quality"
                type="range"
                min={10}
                max={100}
                value={webpQuality}
                onChange={e => setWebpQuality(Number(e.target.value))}
                className="w-24 accent-primary"
              />
              <span className="font-mono tabular-nums font-semibold text-foreground w-8 text-end">
                {webpQuality}%
              </span>
            </div>
          )}

          {operation === 'upscale' && (
            <div className="flex items-center gap-1 p-1 rounded-md bg-muted/70 text-xs">
              <button
                type="button"
                onClick={() => setUpscaleFactor(2)}
                className={`px-3 py-1.5 rounded font-medium transition-colors ${
                  upscaleFactor === 2 ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                2x Scale
              </button>
              <button
                type="button"
                onClick={() => setUpscaleFactor(4)}
                className={`px-3 py-1.5 rounded font-medium transition-colors ${
                  upscaleFactor === 4 ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                4x Scale
              </button>
            </div>
          )}

          {items.length > 0 && (
            <button
              type="button"
              disabled={isBatchRunning || items.every(i => i.status === 'completed')}
              onClick={processAllPending}
              className="px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 rounded-md text-xs font-medium transition-colors whitespace-nowrap"
            >
              {isBatchRunning
                ? language === 'fa' ? 'در حال پردازش...' : 'Processing queue...'
                : language === 'fa' ? `پردازش (${items.length})` : `Process Queue (${items.length})`}
            </button>
          )}
        </div>
      </div>

      {/* Python Worker Notice for ML tools if worker not connected */}
      {requiresWorker && !workerConfigured && (
        <div className="p-4 rounded-lg bg-card border border-border flex items-start gap-3 text-xs">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-foreground">
              {language === 'fa'
                ? 'سرویس پردازشگر Python Worker متصل نیست'
                : 'Dedicated Python Image Worker Required'}
            </div>
            <p className="text-muted-foreground leading-relaxed">
              {language === 'fa'
                ? 'مدل‌های هوش مصنوعی rembg و Real-ESRGAN به دلیل حجم مدل و پردازش سنگین روی سرور مستقل FastAPI در پوشه /worker اجرا می‌شوند. برای فعال‌سازی، متغیر محیطی IMAGE_WORKER_URL را تنظیم کنید.'
                : 'Because rembg and Real-ESRGAN exceed serverless bundle/memory limits, this adapter routes jobs to the included FastAPI service in /worker. Deploy /worker and set IMAGE_WORKER_URL to execute real AI inference.'}
            </p>
          </div>
        </div>
      )}

      {/* Drag & Drop Zone (compact when items are already queued so preview & download stay above fold) */}
      <div
        onDragOver={e => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={e => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files) {
            void addFilesToQueue(e.dataTransfer.files);
          }
        }}
        className={`rounded-lg border-2 border-dashed transition-colors ${
          items.length > 0 ? 'p-3.5' : 'p-6 sm:p-8 text-center'
        } ${
          isDragging ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedMimeTypes.join(',')}
          onChange={e => {
            if (e.target.files) {
              void addFilesToQueue(e.target.files);
              e.target.value = '';
            }
          }}
          className="hidden"
          aria-label={`Upload images for ${title}`}
        />

        {items.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <div className="w-8 h-8 rounded-full bg-background border border-border flex items-center justify-center text-primary shrink-0">
                <UploadCloud className="w-4 h-4" />
              </div>
              <div>
                <div className="font-medium text-foreground">
                  {language === 'fa' ? 'افزودن فایل بیشتر به صف' : 'Drop more images here or add from device'}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {acceptedExtensions} · Max 15 MB per file
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-1.5 bg-foreground text-background hover:bg-foreground/90 rounded-md text-xs font-medium transition-colors"
            >
              {language === 'fa' ? 'افزودن تصویر' : 'Add Images'}
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-background border border-border flex items-center justify-center text-primary">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div className="text-sm font-medium text-foreground">
              {language === 'fa'
                ? 'تصاویر را اینجا بکشید و رها کنید یا از دستگاه انتخاب کنید'
                : 'Drag and drop images here, or browse from device'}
            </div>
            <p className="text-xs text-muted-foreground">
              {acceptedExtensions} · Max 15 MB per file · Batch upload supported
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-1 px-4 py-2 bg-foreground text-background hover:bg-foreground/90 rounded-md text-xs font-medium transition-colors"
            >
              {language === 'fa' ? 'انتخاب تصویر' : 'Select Image Files'}
            </button>
          </div>
        )}

        {uploadError && (
          <div className="mt-3 p-2.5 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs inline-flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}
      </div>

      {/* Active Workspace: Batch Queue + Selected Preview & Metrics */}
      {selectedItem && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Left 2/3: Before / After Preview & Action Controls */}
          <div className="lg:col-span-2 space-y-4">
            <BeforeAfterCompare
              beforeUrl={selectedItem.previewUrl}
              afterUrl={selectedItem.outputUrl || null}
              beforeLabel={language === 'fa' ? 'اصلی' : 'Original'}
              afterLabel={language === 'fa' ? 'خروجی پردازش‌شده' : 'Processed'}
              transparentBackdrop={transparentOutput || Boolean(selectedItem.result?.hasAlpha)}
            />

            {/* Status & Error / Progress Banner */}
            {selectedItem.status === 'processing' && (
              <div className="p-4 rounded-lg bg-card border border-border space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                    <span>{language === 'fa' ? 'در حال پردازش تصویر...' : 'Processing image via adapter...'}</span>
                  </span>
                  <span className="font-mono tabular-nums text-muted-foreground">{selectedItem.progress}%</span>
                </div>
                <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary transition-all duration-300" style={{ width: `${selectedItem.progress}%` }} />
                </div>
              </div>
            )}

            {selectedItem.status === 'error' && (
              <div className="p-4 rounded-lg bg-destructive/5 border border-destructive/20 text-xs space-y-1.5">
                <div className="font-semibold text-destructive flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{selectedItem.error}</span>
                </div>
                {selectedItem.setupHint && (
                  <p className="text-muted-foreground">{selectedItem.setupHint}</p>
                )}
              </div>
            )}

            {/* Metrics & Actions Bar */}
            <div className="p-4 rounded-lg bg-card border border-border flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6 text-xs">
                <div>
                  <div className="text-muted-foreground">
                    {language === 'fa' ? 'ابعاد اولیه' : 'Original dimensions'}
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-foreground mt-0.5">
                    {selectedItem.origWidth > 0 ? `${selectedItem.origWidth} × ${selectedItem.origHeight}` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {language === 'fa' ? 'حجم اولیه' : 'Original size'}
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-foreground mt-0.5">
                    {formatFileSize(selectedItem.file.size)}
                  </div>
                </div>

                {selectedItem.result && (
                  <>
                    <div>
                      <div className="text-muted-foreground">
                        {language === 'fa' ? 'ابعاد خروجی' : 'Output dimensions'}
                      </div>
                      <div className="font-mono tabular-nums font-semibold text-foreground mt-0.5">
                        {selectedItem.result.outputWidth} × {selectedItem.result.outputHeight}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">
                        {language === 'fa' ? 'حجم خروجی' : 'Output size'}
                      </div>
                      <div className="font-mono tabular-nums font-semibold text-foreground mt-0.5">
                        {formatFileSize(selectedItem.result.outputBytes)}
                        {selectedItem.result.savingsPercent > 0 && (
                          <span className="text-primary ms-1.5">(-{selectedItem.result.savingsPercent}%)</span>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={selectedItem.status === 'processing'}
                  onClick={() => processSingleItem(selectedItem)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-border bg-background hover:bg-muted rounded-md text-xs font-medium text-foreground transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {selectedItem.status === 'completed'
                      ? language === 'fa' ? 'پردازش مجدد' : 'Re-process'
                      : language === 'fa' ? 'اجرای پردازش' : 'Run Process'}
                  </span>
                </button>

                {selectedItem.status === 'completed' && selectedItem.outputUrl && (
                  <button
                    type="button"
                    onClick={() => handleDownload(selectedItem)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-md text-xs font-medium transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{language === 'fa' ? 'دانلود خروجی' : 'Download'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right 1/3: Batch Queue & Job Details */}
          <div className="bg-card border border-border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h3 className="text-sm font-semibold text-foreground">
                {language === 'fa' ? 'صف فایل‌ها' : 'Batch Queue'}
              </h3>
              <span className="text-xs font-mono tabular-nums text-muted-foreground">
                {items.length} file{items.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {items.map(item => (
                <div
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`p-2.5 rounded-md border cursor-pointer transition-colors flex items-center justify-between gap-2.5 text-xs ${
                    selectedItem.id === item.id
                      ? 'border-primary bg-background'
                      : 'border-border bg-background/50 hover:bg-background'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded border border-border bg-card overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        src={item.outputUrl || item.previewUrl}
                        alt={item.file.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">{item.file.name}</div>
                      <div className="text-[11px] text-muted-foreground font-mono tabular-nums">
                        {formatFileSize(item.file.size)}
                        {item.result && ` → ${formatFileSize(item.result.outputBytes)}`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0" onClick={e => e.stopPropagation()}>
                    {item.status === 'processing' && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
                    {item.status === 'completed' && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                    {item.status === 'error' && <AlertCircle className="w-3.5 h-3.5 text-destructive" />}
                    {item.status === 'pending' && <FileImage className="w-3.5 h-3.5 text-muted-foreground" />}
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1 text-muted-foreground hover:text-destructive rounded"
                      aria-label={`Remove ${item.file.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
