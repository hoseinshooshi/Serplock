/**
 * Workspace Settings View
 * Account status, Google Drive, Google Search Console, Image Worker capabilities, Firestore config & backup
 */
import React, { useEffect, useState } from 'react';
import {
  HardDrive,
  Database,
  Globe2,
  Download,
  RotateCcw,
  SearchCheck,
  Wand2,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import firebaseConfig from '../../firebase-applet-config.json';
import { fetchImageStudioCapabilities, ImageCapabilitiesResponse } from '../services/imageStudioClient.ts';

export const SettingsView: React.FC = () => {
  const {
    user,
    driveAccessToken,
    openAuthModal,
    logout,
    language,
    setLanguage,
    resetToDemoData,
    setActiveRoute,
  } = useWorkspace();

  const [confirmReset, setConfirmReset] = useState(false);
  const [imageCaps, setImageCaps] = useState<ImageCapabilitiesResponse | null>(null);

  useEffect(() => {
    fetchImageStudioCapabilities()
      .then(setImageCaps)
      .catch(() => setImageCaps(null));
  }, []);

  const handleDownloadFullBackup = () => {
    const backupJson = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        user: user?.email,
        workspaceData: localStorage.getItem(`seo_workspace_local_data_${user?.uid || 'demo-user'}`),
      },
      null,
      2
    );

    const blob = new Blob([backupJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seo_workspace_full_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="font-mono tracking-wide">
          {language === 'fa' ? 'سیستم · تنظیمات فضای کاری' : 'SYSTEM · SETTINGS & INTEGRATIONS'}
        </span>
        <span>Auth · Firestore · Search Console · Image Worker</span>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
          {language === 'fa' ? 'تنظیمات و وضعیت اتصالات' : 'Workspace Settings & Integrations'}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          {language === 'fa'
            ? 'مدیریت حساب کاربری، وضعیت اتصال به گوگل درایو، سرچ کنسول، فایربیس و استودیو تصویر'
            : 'Account preferences, Google Search Console, Google Drive scopes, Image Worker runtime, and Firestore status.'}
        </p>
      </div>

      {/* Account & Auth Status Card */}
      <div className="p-5 rounded-lg bg-card border border-border space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="w-10 h-10 rounded-full border border-border" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-primary/20 text-primary font-bold flex items-center justify-center text-sm">
                {user?.email?.slice(0, 1).toUpperCase() || 'U'}
              </div>
            )}
            <div>
              <h2 className="text-sm font-semibold text-foreground">{user?.displayName || 'User Session'}</h2>
              <p className="text-muted-foreground dir-ltr font-mono">
                {user?.email || 'Local Demo User (Not signed in)'}
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={logout}
              className="px-3 py-1.5 border border-destructive/30 text-destructive hover:bg-destructive/10 rounded-md font-medium self-start sm:self-auto"
            >
              {language === 'fa' ? 'خروج از حساب' : 'Sign Out'}
            </button>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded-md font-medium self-start sm:self-auto"
            >
              {language === 'fa' ? 'ورود با حساب گوگل' : 'Sign in with Google'}
            </button>
          )}
        </div>

        {/* Integration Status Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-border">
          <div className="p-3.5 rounded-md bg-background border border-border flex items-start gap-2.5">
            <Database className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="min-w-0">
              <strong className="text-foreground block">Firebase Firestore Database</strong>
              <span className="text-[11px] text-muted-foreground break-all dir-ltr block mt-0.5">
                Database ID: <code className="font-mono text-primary">{firebaseConfig.firestoreDatabaseId}</code>
              </span>
              <div className="text-[11px] text-primary font-medium mt-1">Cloud rules active</div>
            </div>
          </div>

          <div className="p-3.5 rounded-md bg-background border border-border flex items-start gap-2.5">
            <HardDrive className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <strong className="text-foreground block">Google Drive (Workspace OAuth)</strong>
              <span className="text-[11px] text-muted-foreground">
                Scope: <code className="font-mono text-primary">drive.file</code>
              </span>
              <div className="text-[11px] mt-1 font-medium text-muted-foreground">
                {driveAccessToken ? 'Token cached & ready to export' : 'Sign in with Google to enable Drive exports'}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-md bg-background border border-border flex items-start gap-2.5">
            <SearchCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="flex-1">
              <strong className="text-foreground block">Google Search Console</strong>
              <span className="text-[11px] text-muted-foreground">
                Scope: <code className="font-mono text-primary">webmasters.readonly</code>
              </span>
              <div className="mt-1.5">
                <button
                  type="button"
                  onClick={() => setActiveRoute('search-console')}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Open Search Console Settings →
                </button>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-md bg-background border border-border flex items-start gap-2.5">
            <Wand2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <strong className="text-foreground block">Image Processing Worker</strong>
              <span className="text-[11px] text-muted-foreground block mt-0.5">
                WebP Engine: {imageCaps?.tools?.webp?.engine || 'Checking...'}
              </span>
              <div className="text-[11px] mt-1 font-medium text-muted-foreground">
                {imageCaps?.workerConfigured
                  ? 'External Python ML Worker connected (rembg + Real-ESRGAN)'
                  : 'WebP ready · Set IMAGE_WORKER_URL for rembg & Real-ESRGAN'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Language & Direction Card */}
      <div className="p-5 rounded-lg bg-card border border-border space-y-3 text-xs">
        <h2 className="font-semibold text-foreground flex items-center gap-1.5">
          <Globe2 className="w-4 h-4 text-primary" />
          <span>{language === 'fa' ? 'زبان و جهت نمایش رابط کاربری' : 'Language & Localization'}</span>
        </h2>
        <p className="text-muted-foreground">
          {language === 'fa'
            ? 'پشتیبانی کامل از متن فارسی با فونت استاندارد وزیرمتن (راست‌چین) و اصطلاحات تخصصی انگلیسی سئو (چپ‌چین).'
            : 'Seamless support for Persian RTL alongside English LTR SEO terminology and metrics.'}
        </p>
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-3 py-1.5 rounded-md font-medium border ${
              language === 'en'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background border-border text-foreground'
            }`}
          >
            English (LTR)
          </button>
          <button
            type="button"
            onClick={() => setLanguage('fa')}
            className={`px-3 py-1.5 rounded-md font-medium border font-fa ${
              language === 'fa'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background border-border text-foreground'
            }`}
          >
            فارسی (RTL)
          </button>
        </div>
      </div>

      {/* Data Management & Backup */}
      <div className="p-5 rounded-lg bg-card border border-border space-y-3 text-xs">
        <h2 className="font-semibold text-foreground">
          {language === 'fa' ? 'پشتیبان‌گیری و بازنشانی داده‌ها' : 'Data Management & Demo Reset'}
        </h2>
        <p className="text-muted-foreground leading-relaxed">
          {language === 'fa'
            ? 'می‌توانید تمام داده‌های سئو و تجربه کاربری وب‌سایت را به صورت فایل JSON دانلود کنید، یا در صورت نیاز داده‌های دمو را دوباره بارگذاری کنید.'
            : 'Download a complete JSON snapshot of all your SEO projects, tasks, briefs and assets, or restore original seed data.'}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleDownloadFullBackup}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-background hover:bg-muted text-foreground border border-border rounded-md font-medium transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{language === 'fa' ? 'دانلود بک‌آپ کامل (JSON)' : 'Download Full Backup'}</span>
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-2 bg-destructive/10 border border-destructive/30 rounded-md px-3 py-1.5">
              <span className="text-destructive font-medium">Replace local edits with seed data?</span>
              <button
                type="button"
                onClick={() => {
                  void resetToDemoData();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded bg-destructive text-destructive-foreground font-semibold"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded bg-card border border-border text-foreground"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-border hover:bg-destructive/10 text-destructive rounded-md font-medium transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{language === 'fa' ? 'بازنشانی به داده‌های نمونه' : 'Reset to Demo Data'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
