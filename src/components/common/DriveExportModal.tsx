/**
 * Google Drive Export Confirmation Modal
 * Strict user confirmation before writing or saving files to user Google Drive
 */
import React, { useState } from 'react';
import { X, HardDrive, AlertCircle, CheckCircle, ExternalLink, Loader2 } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { uploadFileToDrive } from '../../services/drive.ts';

export const DriveExportModal: React.FC = () => {
  const {
    isDriveExportOpen,
    closeDriveExport,
    driveExportData,
    driveAccessToken,
    openAuthModal,
    language,
  } = useWorkspace();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<{ id: string; webViewLink?: string } | null>(null);

  if (!isDriveExportOpen || !driveExportData) return null;

  const handleConfirmExport = async () => {
    if (!driveAccessToken) {
      openAuthModal();
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await uploadFileToDrive(
        driveExportData.title,
        driveExportData.content,
        driveExportData.mimeType
      );
      setSuccessResult({
        id: result.id,
        webViewLink: result.webViewLink || `https://drive.google.com/file/d/${result.id}/view`,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google Drive export failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-card border border-border rounded-lg shadow-xl overflow-hidden p-6 text-foreground">
        <button
          onClick={closeDriveExport}
          className="absolute top-4 end-4 p-1 text-muted-foreground hover:text-foreground rounded"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-9 h-9 rounded bg-primary/15 text-primary flex items-center justify-center">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold leading-none">
              {language === 'fa' ? 'تأیید ذخیره در گوگل درایو' : 'Confirm Google Drive Export'}
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              {language === 'fa'
                ? 'ارسال مستقیم سند به حساب گوگل شما'
                : 'Save file directly to your Google Drive'}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-2.5 rounded bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successResult ? (
          <div className="my-4 p-4 rounded bg-emerald-500/10 border border-emerald-500/20 text-foreground">
            <div className="flex items-center gap-2 text-emerald-600 font-medium text-xs mb-2">
              <CheckCircle className="w-4 h-4" />
              <span>
                {language === 'fa' ? 'فایل با موفقیت در گوگل درایو ذخیره شد!' : 'File exported successfully to Google Drive!'}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mb-3 font-mono dir-ltr">
              {driveExportData.title}
            </p>
            {successResult.webViewLink && (
              <a
                href={successResult.webViewLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-medium rounded hover:bg-primary/90 transition-colors"
              >
                <span>{language === 'fa' ? 'مشاهده در گوگل درایو' : 'Open in Google Drive'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        ) : (
          <>
            <div className="my-4 space-y-3 bg-muted/40 p-3.5 rounded border border-border text-xs">
              <div>
                <span className="text-muted-foreground">{language === 'fa' ? 'نام فایل:' : 'File Name:'}</span>
                <span className="font-semibold ml-2 dir-ltr font-mono">{driveExportData.title}</span>
              </div>
              <div>
                <span className="text-muted-foreground">{language === 'fa' ? 'نوع سند:' : 'MIME Type:'}</span>
                <span className="ml-2 font-mono">{driveExportData.mimeType}</span>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">
                  {language === 'fa' ? 'پیش‌نمایش محتوا:' : 'Content Preview:'}
                </div>
                <pre className="p-2 bg-background border border-border rounded max-h-36 overflow-y-auto text-[11px] font-mono text-foreground whitespace-pre-wrap dir-ltr">
                  {driveExportData.content.slice(0, 500)}
                  {driveExportData.content.length > 500 && '... [truncated]'}
                </pre>
              </div>
            </div>

            {!driveAccessToken && (
              <div className="mb-4 p-2.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-200 text-xs flex items-center justify-between">
                <span>
                  {language === 'fa'
                    ? 'برای ذخیره باید با حساب گوگل خود وارد شوید.'
                    : 'Sign in with Google required to export to Drive.'}
                </span>
                <button
                  onClick={openAuthModal}
                  className="px-2 py-1 bg-amber-600 text-white rounded text-xs font-medium"
                >
                  {language === 'fa' ? 'ورود' : 'Sign In'}
                </button>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={closeDriveExport}
                className="px-3 py-1.5 border border-border hover:bg-muted text-xs font-medium rounded transition-colors"
              >
                {language === 'fa' ? 'انصراف' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmExport}
                disabled={loading || !driveAccessToken}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium rounded shadow-xs transition-colors disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <HardDrive className="w-3.5 h-3.5" />}
                <span>
                  {language === 'fa' ? 'تأیید و ذخیره در درایو' : 'Confirm & Save to Drive'}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
