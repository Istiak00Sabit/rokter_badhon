import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Link2, Trash2, X, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sanitizeImageUrl } from '../lib/urlSecurity';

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
  const [urlInput, setUrlInput] = useState(initialUrl ?? '');
  const [captionInput, setCaptionInput] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setUrlInput(initialUrl ?? '');
      setCaptionInput('');
      setPreviewFailed(false);
      setErrorMsg(null);
    }
  }, [open, initialUrl]);

  if (!open) return null;

  const trimmed = urlInput.trim();
  const safePreview = trimmed ? sanitizeImageUrl(trimmed) : null;
  const isHttpsValid = !trimmed || (!!safePreview && safePreview.startsWith('https://'));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!trimmed) {
      setErrorMsg(
        language === 'bn'
          ? 'অনুগ্রহ করে একটি বৈধ https:// ছবির লিংক দিন।'
          : 'Please enter a valid https:// image link.',
      );
      return;
    }

    if (!safePreview || !safePreview.startsWith('https://')) {
      setErrorMsg(
        language === 'bn'
          ? 'নিরাপত্তার জন্য শুধুমাত্র https:// দিয়ে শুরু হওয়া লিংক গ্রহণযোগ্য।'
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
            {safePreview && safePreview.startsWith('https://') && !previewFailed ? (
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
                      ? 'এই লিংক থেকে ছবি লোড করা যায়নি। সরাসরি ছবির URL যাচাই করুন।'
                      : 'Could not preview this image. Verify it is a direct image URL.'
                    : language === 'bn'
                      ? 'এখানে ছবির প্রিভিউ দেখাবে'
                      : 'Image preview will appear here'}
                </p>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="image-url-input"
              className="block text-xs font-semibold text-[#181314] mb-1.5"
            >
              {language === 'bn' ? 'ছবির HTTPS লিংক' : 'Direct HTTPS image link'}
            </label>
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
                placeholder="https://example.com/photo.jpg"
                className="w-full rounded-xl bg-[#F7F4F3]/70 border border-[#181314]/12 pl-10 pr-3.5 py-2.5 text-sm text-[#181314] placeholder:text-[#635B5C]/55 focus:bg-white focus:outline-none focus:border-[#C81E2B] focus:ring-2 focus:ring-[#C81E2B]/15"
              />
            </div>
            <p className="text-[11px] text-[#635B5C] mt-1.5 leading-relaxed">
              {language === 'bn'
                ? 'ফ্রি হোস্টিং (Cloudinary, ImgBB ইত্যাদি) থেকে সরাসরি https:// লিংক পেস্ট করুন।'
                : 'Paste a direct https:// link from a free host such as Cloudinary or ImgBB.'}
            </p>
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
            <div className="rounded-xl bg-[#FDE8EA] px-3.5 py-2.5 text-xs text-[#8F111B]">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            {allowRemove && initialUrl ? (
              <button
                type="button"
                disabled={saving}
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
                disabled={saving || !isHttpsValid}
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
