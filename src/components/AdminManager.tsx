import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, ImagePlus, Loader2, Lock, LogOut, RotateCcw, ShieldCheck, Upload, X } from 'lucide-react';
import { TRANSLATIONS, type EditableImageKey, type Lang } from '../data/translations';
import { signInOwnerWithGoogle } from '../lib/firebaseAuth';
import { compressImageFile, isSafeImageUrl } from '../lib/imageStore';

interface AdminStatusBarProps {
  lang: Lang;
  onResetAll: () => void;
  onExit: () => void;
}

export const AdminStatusBar: React.FC<AdminStatusBarProps> = ({ lang, onResetAll, onExit }) => {
  const t = TRANSLATIONS[lang].admin;
  return (
    <div className="fixed top-0 inset-x-0 z-[55] bg-gradient-to-r from-[#6A1B9A] via-[#7B2CBF] to-[#3F51B5] text-white px-4 py-2 text-xs sm:text-sm shadow-lg">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="w-4 h-4 text-[#00F5D4] shrink-0" />
          <span>{t.barTitle}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.resetAllBtn}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-black/25 hover:bg-black/40 font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.exitBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

interface EditableImageFrameProps {
  imageKey: EditableImageKey;
  isAdmin: boolean;
  lang: Lang;
  onEdit: (key: EditableImageKey) => void;
  className?: string;
  children: React.ReactNode;
}

export const EditableImageFrame: React.FC<EditableImageFrameProps> = ({
  imageKey,
  isAdmin,
  lang,
  onEdit,
  className = '',
  children,
}) => {
  const t = TRANSLATIONS[lang].admin;
  return (
    <div
      onClick={
        isAdmin
          ? (e) => {
              e.stopPropagation();
              onEdit(imageKey);
            }
          : undefined
      }
      className={`relative ${
        isAdmin
          ? 'ring-2 ring-dashed ring-[#00F5D4] ring-offset-2 ring-offset-transparent rounded-2xl cursor-pointer'
          : ''
      } ${className}`}
    >
      {children}
      {isAdmin && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(imageKey);
          }}
          className="absolute top-3 start-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0A0814]/90 text-white border border-[#00F5D4]/70 text-xs font-semibold shadow-lg hover:bg-[#7B2CBF] transition-colors cursor-pointer"
        >
          <ImagePlus className="w-3.5 h-3.5 text-[#00F5D4]" />
          {t.changeImageBtn}
        </button>
      )}
    </div>
  );
};

interface AdminLoginModalProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  onAuthenticated: (token: string) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  open,
  lang,
  onClose,
  onAuthenticated,
}) => {
  const t = TRANSLATIONS[lang].admin;
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPassword('');
    setError(null);
    setShowPw(false);
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data) => setConfigured(Boolean(data?.configured)))
      .catch(() => setConfigured(true));
  }, [open]);

  if (!open) return null;

  const triggerShake = () => {
    setShake(true);
    window.setTimeout(() => setShake(false), 380);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError(t.wrongPassword);
      triggerShake();
      return;
    }

    setSubmitting(true);
    setError(null);
    const endpoint = configured === false ? '/api/admin/setup' : '/api/admin/login';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data?.token !== 'string') {
        setError(data?.error || t.wrongPassword);
        triggerShake();
        return;
      }
      onAuthenticated(data.token);
      onClose();
    } catch {
      setError(t.wrongPassword);
      triggerShake();
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleOwnerLogin = async () => {
    setGoogleLoading(true);
    setError(null);
    try {
      const { idToken } = await signInOwnerWithGoogle();
      const res = await fetch('/api/admin/google-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data?.token !== 'string') {
        setError(res.status === 403 ? t.notOwnerError : data?.error || t.notOwnerError);
        triggerShake();
        return;
      }
      onAuthenticated(data.token);
      onClose();
    } catch {
      setError(t.notOwnerError);
      triggerShake();
    } finally {
      setGoogleLoading(false);
    }
  };

  const isSetup = configured === false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`glass-card w-full max-w-sm rounded-2xl p-6 space-y-5 ${
          shake ? 'animate-shake' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#6A1B9A]/15 dark:bg-[#9D4EDD]/20 text-[#6A1B9A] dark:text-[#00F5D4] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#12121A] dark:text-white leading-snug">
              {isSetup ? t.setupTitle : t.loginTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#4B5563] dark:text-[#A8A2C5] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Primary One-Click Owner Sign-In with Google */}
        <button
          type="button"
          onClick={handleGoogleOwnerLogin}
          disabled={googleLoading || submitting}
          className="gsi-material-button w-full justify-center"
        >
          <div className="gsi-material-button-content-wrapper">
            <div className="gsi-material-button-icon">
              {googleLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-slate-600" />
              ) : (
                <svg viewBox="0 0 48 48" className="w-full h-full block" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
              )}
            </div>
            <span className="truncate">{t.googleSignInBtn}</span>
          </div>
        </button>

        <div className="flex items-center gap-3 text-xs text-[#4B5563] dark:text-[#A8A2C5]">
          <span className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
          <span>{t.orPassword}</span>
          <span className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
        </div>

        {isSetup && (
          <p className="text-xs text-[#4B5563] dark:text-[#A8A2C5] leading-relaxed">
            {t.setupSubtitle}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type={showPw ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.passwordPlaceholder}
              autoFocus
              className="w-full h-11 pe-11 ps-3.5 rounded-xl bg-slate-100 dark:bg-black/35 border border-slate-300 dark:border-white/15 text-sm text-[#12121A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7B2CBF]"
            />
            <button
              type="button"
              onClick={() => setShowPw((prev) => !prev)}
              aria-label={showPw ? t.hidePassword : t.showPassword}
              className="absolute inset-y-0 end-0 px-3 flex items-center text-[#4B5563] dark:text-[#A8A2C5] hover:text-[#12121A] dark:hover:text-white cursor-pointer"
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={submitting || configured === null}
            className="w-full h-11 rounded-xl bg-[#6A1B9A] dark:bg-gradient-to-r dark:from-[#7B2CBF] dark:to-[#9D4EDD] text-white text-sm font-semibold hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer"
          >
            {isSetup ? t.setupBtn : t.unlockBtn}
          </button>
        </form>
      </div>
    </div>
  );
};

interface ImageEditorModalProps {
  imageKey: EditableImageKey | null;
  currentUrl: string | null;
  lang: Lang;
  onClose: () => void;
  onSave: (key: EditableImageKey, newUrl: string) => void;
  onResetOne: (key: EditableImageKey) => void;
}

export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({
  imageKey,
  currentUrl,
  lang,
  onClose,
  onSave,
  onResetOne,
}) => {
  const t = TRANSLATIONS[lang].admin;
  const [urlInput, setUrlInput] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setUrlInput('');
    setPreviewUrl(currentUrl);
    setError(null);
  }, [imageKey, currentUrl]);

  if (!imageKey) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      setError(t.fileTooLarge);
      return;
    }
    setError(null);
    try {
      const compressed = await compressImageFile(file);
      setPreviewUrl(compressed);
    } catch {
      setError(t.fileTooLarge);
    }
  };

  const handleApplyUrl = () => {
    if (!isSafeImageUrl(urlInput)) {
      setError(t.invalidUrl);
      return;
    }
    setError(null);
    setPreviewUrl(urlInput.trim());
  };

  const handleSave = () => {
    if (!previewUrl || !isSafeImageUrl(previewUrl)) {
      setError(t.invalidUrl);
      return;
    }
    onSave(imageKey, previewUrl);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="glass-card w-full max-w-lg rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#12121A] dark:text-white">{t.modalTitle}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#4B5563] dark:text-[#A8A2C5] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live preview */}
        <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-200 dark:bg-black/40 border border-slate-300 dark:border-white/10 flex items-center justify-center">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Preview"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-xs text-[#4B5563] dark:text-[#A8A2C5]">{t.noCustomImage}</span>
          )}
        </div>

        {/* Upload from device */}
        <label className="flex items-center justify-center gap-2 w-full h-11 rounded-xl border border-dashed border-[#6A1B9A] dark:border-[#00F5D4]/60 text-sm font-semibold text-[#6A1B9A] dark:text-[#00F5D4] hover:bg-[#6A1B9A]/5 dark:hover:bg-[#00F5D4]/10 transition-colors cursor-pointer">
          <Upload className="w-4 h-4" />
          <span>{t.uploadLabel}</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>

        {/* Direct image URL */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-[#4B5563] dark:text-[#A8A2C5]">
            {t.urlLabel}
          </label>
          <div className="flex items-center gap-2">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={t.urlPlaceholder}
              dir="ltr"
              className="flex-1 h-10 px-3 rounded-xl bg-slate-100 dark:bg-black/35 border border-slate-300 dark:border-white/15 text-sm text-[#12121A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7B2CBF]"
            />
            <button
              type="button"
              onClick={handleApplyUrl}
              className="h-10 px-4 rounded-xl bg-slate-200 dark:bg-white/10 text-xs font-semibold text-[#12121A] dark:text-white hover:bg-slate-300 dark:hover:bg-white/20 cursor-pointer shrink-0"
            >
              {t.applyUrlBtn}
            </button>
          </div>
        </div>

        {error && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
          <button
            type="button"
            onClick={() => {
              onResetOne(imageKey);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#4B5563] dark:text-[#A8A2C5] hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.resetOneBtn}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-[#4B5563] dark:text-[#A8A2C5] hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
            >
              {t.cancelBtn}
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!previewUrl}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#6A1B9A] dark:bg-gradient-to-r dark:from-[#7B2CBF] dark:to-[#9D4EDD] text-white hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {t.saveBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
