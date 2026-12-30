import React, { useEffect, useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Link2,
  Trash2,
  X,
  AlertCircle,
  Upload,
  Loader2,
  ChevronDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sanitizeImageUrl } from '../lib/urlSecurity';
import { checkUploadServiceStatus, uploadImageFile } from '../lib/imageUpload';

interface ImageUrlModalProps {
  open: boolean;
  title: string;
  initialUrl?: string | null;
  showCaption?: boolean;
  allowRemove?: boolean;
  onClose: () => void;
  onSave: (url: string | null, caption: string | null) => Promise<{ ok: boolean; error?: string }>;
}

export const ImageUrlModal: React.FC<ImageUrlModalProps> = ({
  open,
  title,
  initialUrl = '',
  showCaption = false,
  allowRemove = false,
  onClose,
  onSave,
}) => {
  const { language, t } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState(initialUrl ?? '');
  const [captionInput, setCaptionInput] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [uploadConfigured, setUploadConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    if (open) {
      setUrlInput(initialUrl ?? '');
      setCaptionInput('');
      setPreviewFailed(false);
      setErrorMsg(null);
      setShowLinkInput(false);
      void checkUploadServiceStatus().then((status) => {
        setUploadConfigured(status.configured);
      });
    }
  }, [open, initialUrl]);

  if (!open) return null;

  const trimmed = urlInput.trim();
  const safePreview = trimmed ? sanitizeImageUrl(trimmed) : null;
  const isHttpsValid = !trimmed || (!!safePreview && safePreview.startsWith('https://'));

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setUploading(true);
    const result = await uploadImageFile(file);
    setUploading(false);

    if (result.ok && result.url) {
      setUrlInput(result.url);
      setPreviewFailed(false);
      setErrorMsg(null);
    } else {
      if (result.needsSetup) {
        setUploadConfigured(false);
        setShowLinkInput(true);
        setErrorMsg(
          language === 'bn'
            ? 'সার্ভারে এখনো IMGBB_API_KEY বা Cloudinary সেট করা হয়নি। সেট করলে ১ ক্লিকে অটো আপলোড হবে — আপাতত নিচে লিংক পেস্ট করতে পারেন।'
            : 'Set IMGBB_API_KEY (or Cloudinary keys) in server secrets to enable 1-click auto upload. You can paste a link below for now.',
        );
      } else {
        setErrorMsg(result.error || t('operation_failed'));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!trimmed) {
      setErrorMsg(
        language === 'bn'
          ? 'প্রথমে একটি ছবি আপলোড করুন অথবা ছবির লিংক দিন।'
          : 'Please upload a photo or provide an https:// image link.',
      );
      return;
    }

    if (!safePreview || !safePreview.startsWith('https://')) {
      setErrorMsg(
        language === 'bn'
          ? 'নিরাপত্তার জন্য শুধুমাত্র https:// লিংক গ্রহণযোগ্য।'
          : 'For security, only links starting with https:// are allowed.',
      );
      return;
    }

    setSaving(true);
    const res = await onSave(safePreview, showCaption ? captionInput.trim() || null : null);
    setSaving(false);
    if (res.ok) {
      onClose();
    } else {
      setErrorMsg(res.error ?? t('operation_failed'));
    }
  };

  const handleRemove = async () => {
    setErrorMsg(null);
    setSaving(true);
    const res = await onSave(null, null);
    setSaving(false);
    if (res.ok) {
      onClose();
    } else {
      setErrorMsg(res.error ?? t('operation_failed'));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181314]/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-url-modal-title"
    >
      <div className="bg-white rounded-[24px] w-full max-w-md shadow-[0_24px_60px_-15px_rgba(24,19,20,0.45)] overflow-hidden animate-soft-scale">
        <div className="px-5 py-4 border-b border-[#181314]/7 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FDE8EA] text-[#C81E2B] flex items-center justify-center shrink-0">
              <ImageIcon className="w-4.5 h-4.5" />
            </div>
            <h3 id="image-url-modal-title" className="text-base font-bold text-[#181314] truncate">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('cancel')}
            className="w-9 h-9 rounded-xl text-[#635B5C] hover:text-[#181314] hover:bg-[#F7F4F3] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Live Preview */}
          <div className="rounded-2xl bg-[#F7F4F3] border border-[#181314]/8 overflow-hidden aspect-[16/9] flex items-center justify-center relative">
            {uploading ? (
              <div className="flex flex-col items-center gap-2 text-[#C81E2B]">
                <Loader2 className="w-7 h-7 animate-spin" />
                <p className="text-xs font-semibold">
                  {language === 'bn'
                    ? 'ছবি ছোট করে আপলোড হচ্ছে...'
                    : 'Compressing & uploading photo...'}
                </p>
              </div>
            ) : safePreview && safePreview.startsWith('https://') && !previewFailed ? (
              <img
                src={safePreview}
                alt={title}
                referrerPolicy="no-referrer"
                onError={() => setPreviewFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center px-4">
                <ImageIcon className="w-8 h-8 text-[#635B5C]/45 mx-auto mb-1.5" />
                <p className="text-xs text-[#635B5C]">
                  {previewFailed
                    ? language === 'bn'
                      ? 'এই লিংক থেকে ছবি লোড করা যায়নি।'
                      : 'Could not preview this image.'
                    : language === 'bn'
                      ? 'এখানে ছবির প্রিভিউ দেখাবে'
                      : 'Image preview will appear here'}
                </p>
              </div>
            )}
          </div>

          {/* Primary 1-Click Upload Button */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading || saving}
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-11 rounded-xl border-2 border-dashed border-[#C81E2B]/40 bg-[#FDE8EA]/35 hover:bg-[#FDE8EA]/65 text-[#8F111B] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {uploading ? (
                <Loader2 className="w-4.5 h-4.5 animate-spin" />
              ) : (
                <Upload className="w-4.5 h-4.5" />
              )}
              <span>
                {language === 'bn'
                  ? 'ফোন / কম্পিউটার থেকে ছবি আপলোড করুন'
                  : 'Upload Photo from Device'}
              </span>
            </button>
            <p className="text-[11px] text-[#635B5C] mt-1.5 text-center">
              {language === 'bn'
                ? 'ছবি অটো কম্প্রেস হয়ে দ্রুত আপলোড হবে (JPG / PNG / WebP)'
                : 'Auto-compressed for speed and light storage (JPG / PNG / WebP)'}
            </p>
            {uploadConfigured === false && (
              <p className="text-[11px] text-[#C2410C] bg-[#FFF7ED] border border-[#FDBA74]/60 rounded-lg px-2.5 py-1.5 mt-2 text-center">
                {language === 'bn'
                  ? 'অটো আপলোড চালু করতে সার্ভারে IMGBB_API_KEY (বা Cloudinary key) যুক্ত করুন।'
                  : 'Add IMGBB_API_KEY (or Cloudinary keys) to enable server auto-upload.'}
              </p>
            )}
          </div>

          {/* Collapsible Optional HTTPS Link Fallback */}
          <div>
            <button
              type="button"
              onClick={() => setShowLinkInput((v) => !v)}
              className="w-full flex items-center justify-center gap-1 text-[11px] font-semibold text-[#635B5C] hover:text-[#181314] cursor-pointer"
            >
              <span>
                {language === 'bn'
                  ? 'অথবা সরাসরি ছবির লিংক পেস্ট করুন'
                  : 'Or paste a direct HTTPS link'}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showLinkInput ? 'rotate-180' : ''}`}
              />
            </button>

            {showLinkInput && (
              <div className="mt-2">
                <div className="relative">
                  <Link2 className="w-4 h-4 text-[#C81E2B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="image-url-input"
                    type="url"
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value);
                      setPreviewFailed(false);
                      setErrorMsg(null);
                    }}
                    placeholder="https://..."
                    className="w-full rounded-xl bg-[#F7F4F3]/70 border border-[#181314]/12 pl-10 pr-3.5 py-2.5 text-sm text-[#181314] placeholder:text-[#635B5C]/55 focus:bg-white focus:outline-none focus:border-[#C81E2B] focus:ring-2 focus:ring-[#C81E2B]/15"
                  />
                </div>
                {!isHttpsValid && (
                  <p className="text-xs text-[#C81E2B] mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {language === 'bn'
                        ? 'শুধুমাত্র https:// লিংক সমর্থিত।'
                        : 'Only https:// URLs are supported.'}
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>

          {showCaption && (
            <div>
              <label
                htmlFor="image-caption-input"
                className="block text-xs font-semibold text-[#181314] mb-1.5"
              >
                {language === 'bn' ? 'ক্যাপশন (ঐচ্ছিক)' : 'Caption (optional)'}
              </label>
              <input
                id="image-caption-input"
                type="text"
                maxLength={200}
                value={captionInput}
                onChange={(e) => setCaptionInput(e.target.value)}
                placeholder={
                  language === 'bn' ? 'যেমন: ঘাটাইল রক্তদান কর্মসূচি ২০২৬' : 'e.g. Ghatail Blood Drive 2026'
                }
                className="w-full rounded-xl bg-[#F7F4F3]/70 border border-[#181314]/12 px-3.5 py-2.5 text-sm text-[#181314] placeholder:text-[#635B5C]/55 focus:bg-white focus:outline-none focus:border-[#C81E2B] focus:ring-2 focus:ring-[#C81E2B]/15"
              />
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-[#FDE8EA] px-3.5 py-2.5 text-xs text-[#8F111B] leading-relaxed">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            {allowRemove && initialUrl ? (
              <button
                type="button"
                disabled={saving || uploading}
                onClick={() => void handleRemove()}
                className="h-10 px-3 rounded-xl text-xs font-semibold text-[#C81E2B] hover:bg-[#FDE8EA] inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'মুছে ফেলুন' : 'Remove'}</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-xl text-sm font-semibold text-[#635B5C] hover:bg-[#F7F4F3] cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={saving || uploading || !isHttpsValid}
                className="h-10 px-5 rounded-xl crimson-hero-bg text-white text-sm font-bold hover:brightness-105 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                {saving ? t('loading') : t('save')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
