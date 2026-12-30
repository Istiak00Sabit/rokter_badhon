import React, { useState } from 'react';
import { BellRing, ChevronRight, Clock, FileEdit, Megaphone, Pencil, Plus, X } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useApp } from '../context/AppContext';
import { canReviewHiddenContent } from '../lib/constants';
import { formatDateTime, formatLongDate } from '../lib/dateFormatter';
import type { NoticeModel } from '../types/models';

const NoticeCard: React.FC<{
  notice: NoticeModel;
  onClick: () => void;
}> = ({ notice, onClick }) => {
  const { language, t } = useApp();

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left surface-card-interactive rounded-[18px] border p-4 flex items-start justify-between gap-3 cursor-pointer ${
        notice.important
          ? 'border-[#C81E2B]/40 hover:border-[#C81E2B]'
          : 'border-[#181314]/8 hover:border-[#C81E2B]/40'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div
          className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
            notice.important
              ? 'bg-[#FDE8EA] text-[#C81E2B]'
              : 'bg-[#F7F4F3] text-[#635B5C]'
          }`}
        >
          {notice.important ? (
            <BellRing className="h-5 w-5" />
          ) : (
            <Megaphone className="h-5 w-5" />
          )}
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {notice.important && (
              <span className="text-[11px] font-bold text-[#C81E2B]">
                {t('important')}
              </span>
            )}
            {notice.status !== 'published' && (
              <span className="text-[11px] font-semibold text-[#C2410C]">
                {t(`status.${notice.status}`)}
              </span>
            )}
          </div>
          <h3 className="text-base font-bold text-[#181314] line-clamp-2">
            {notice.title}
          </h3>
          <p className="text-sm text-[#635B5C] line-clamp-2">{notice.body}</p>
          <p className="text-xs text-[#635B5C] inline-flex items-center gap-1 pt-0.5">
            <Clock className="h-3.5 w-3.5" />
            {formatLongDate(notice.createdAt, language)}
          </p>
        </div>
      </div>
      <ChevronRight className="h-5 w-5 text-[#635B5C]/50 shrink-0 mt-2" />
    </button>
  );
};

interface NoticeEditorModalProps {
  open: boolean;
  editing?: NoticeModel | null;
  onClose: () => void;
}

const NoticeEditorModal: React.FC<NoticeEditorModalProps> = ({ open, editing, onClose }) => {
  const { saveNotice, showToast, language, t } = useApp();
  const [title, setTitle] = useState(editing?.title ?? '');
  const [body, setBody] = useState(editing?.body ?? '');
  const [important, setImportant] = useState(editing?.important ?? false);
  const [status, setStatus] = useState<NoticeModel['status']>(editing?.status ?? 'published');
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? '');
      setBody(editing?.body ?? '');
      setImportant(editing?.important ?? false);
      setStatus(editing?.status ?? 'published');
    }
  }, [open, editing]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveNotice({
      id: editing?.id,
      title,
      body,
      important,
      status,
    });
    setSaving(false);
    if (res.ok) {
      showToast(
        language === 'bn'
          ? editing
            ? 'নোটিশ হালনাগাদ হয়েছে।'
            : 'নতুন নোটিশ প্রকাশিত হয়েছে।'
          : editing
            ? 'Notice updated.'
            : 'Notice saved to Firestore.',
        'success',
      );
      onClose();
    } else {
      showToast(res.error ?? t('operation_failed'), 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#181314]">
            {editing
              ? language === 'bn'
                ? 'নোটিশ সম্পাদনা'
                : 'Edit Notice'
              : language === 'bn'
                ? 'নতুন নোটিশ তৈরি করুন'
                : 'Create Notice'}
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 text-[#635B5C] hover:text-[#181314] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#181314] mb-1">
            {language === 'bn' ? 'শিরোনাম' : 'Title'} *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none focus:ring-2 focus:ring-[#C81E2B]/15"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#181314] mb-1">
            {language === 'bn' ? 'বিস্তারিত' : 'Body'} *
          </label>
          <textarea
            rows={5}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none focus:ring-2 focus:ring-[#C81E2B]/15"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#181314] mb-1">
              {language === 'bn' ? 'অবস্থা' : 'Status'}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as NoticeModel['status'])}
              className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm bg-white focus:border-[#C81E2B] focus:outline-none"
            >
              <option value="published">{language === 'bn' ? 'প্রকাশিত' : 'Published'}</option>
              <option value="draft">{language === 'bn' ? 'খসড়া' : 'Draft'}</option>
              <option value="archived">{language === 'bn' ? 'আর্কাইভড' : 'Archived'}</option>
            </select>
          </div>
          <label className="flex items-center gap-2.5 pt-5 text-sm font-medium text-[#181314] cursor-pointer">
            <input
              type="checkbox"
              checked={important}
              onChange={(e) => setImportant(e.target.checked)}
              className="w-4 h-4 accent-[#C81E2B]"
            />
            <span>{t('important')}</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-semibold text-[#635B5C] hover:bg-[#F7F4F3] cursor-pointer">
            {t('cancel')}
          </button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl crimson-hero-bg text-white text-sm font-bold disabled:opacity-60 cursor-pointer">
            {saving ? t('loading') : t('save')}
          </button>
        </div>
      </form>
    </div>
  );
};

export const NoticesView: React.FC = () => {
  const { currentUser, canManageAdmin, notices, navigate, language, t } = useApp();
  const canReviewHidden = canReviewHiddenContent(currentUser?.accessRole);
  const [createOpen, setCreateOpen] = useState(false);

  const publishedNotices = [...notices]
    .filter((n) => n.status === 'published')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const unpublishedNotices = canReviewHidden
    ? [...notices]
        .filter((n) => n.status !== 'published')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  return (
    <div className="min-h-full bg-[#F7F4F3]">
      <PageHeader
        title={t('notice_board')}
        showBack
        right={
          canManageAdmin ? (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="h-8 px-3 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'নতুন' : 'New'}</span>
            </button>
          ) : undefined
        }
      />
      <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        {publishedNotices.length === 0 ? (
          <div className="surface-card rounded-[20px] p-10 text-center">
            <Megaphone className="h-10 w-10 text-[#D8D1D0] mx-auto mb-3" />
            <p className="text-sm text-[#635B5C]">{t('no_notices_available')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {publishedNotices.map((notice) => (
              <NoticeCard
                key={notice.id}
                notice={notice}
                onClick={() => navigate({ name: 'notice_detail', noticeId: notice.id })}
              />
            ))}
          </div>
        )}

        {canReviewHidden && unpublishedNotices.length > 0 && (
          <section className="space-y-3 pt-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#181314]">
              <FileEdit className="h-4 w-4 text-[#C2410C]" />
              <h2>{t('unpublished_review')}</h2>
            </div>
            <div className="space-y-3">
              {unpublishedNotices.map((notice) => (
                <NoticeCard
                  key={notice.id}
                  notice={notice}
                  onClick={() => navigate({ name: 'notice_detail', noticeId: notice.id })}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <NoticeEditorModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
};

export const NoticeDetailView: React.FC<{ noticeId: string }> = ({ noticeId }) => {
  const { currentUser, canManageAdmin, notices, language, t } = useApp();
  const [editOpen, setEditOpen] = useState(false);
  const canReviewHidden = canReviewHiddenContent(currentUser?.accessRole);

  const notice = notices.find((n) => n.id === noticeId);
  const canView = notice && (notice.status === 'published' || canReviewHidden);

  return (
    <div className="min-h-full bg-[#F7F4F3]">
      <PageHeader
        title={t('notice')}
        showBack
        right={
          canManageAdmin && notice ? (
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="h-8 px-3 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'সম্পাদনা' : 'Edit'}</span>
            </button>
          ) : undefined
        }
      />
      <main className="max-w-3xl mx-auto p-4 md:p-6">
        {!canView || !notice ? (
          <div className="surface-card rounded-[20px] p-10 text-center">
            <Megaphone className="h-10 w-10 text-[#D8D1D0] mx-auto mb-3" />
            <p className="text-sm text-[#635B5C]">{t('no_data')}</p>
          </div>
        ) : (
          <article className="surface-card rounded-[22px] border border-[#181314]/6 p-5 md:p-7 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              {notice.important && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C81E2B]">
                  <BellRing className="h-4 w-4" />
                  {t('important')}
                </span>
              )}
              {notice.status !== 'published' && (
                <span className="text-xs font-bold text-[#C2410C]">
                  {t(`status.${notice.status}`)}
                </span>
              )}
            </div>

            <h2 className="text-xl md:text-2xl font-bold text-[#181314] leading-snug">
              {notice.title}
            </h2>

            <p className="text-sm text-[#635B5C] inline-flex items-center gap-1.5 pb-3 border-b border-[#181314]/8 w-full">
              <Clock className="h-4 w-4" />
              {formatDateTime(notice.createdAt, language)}
            </p>

            <p className="text-[15px] leading-relaxed text-[#181314] whitespace-pre-line pt-1">
              {notice.body}
            </p>
          </article>
        )}
      </main>

      {notice && (
        <NoticeEditorModal open={editOpen} editing={notice} onClose={() => setEditOpen(false)} />
      )}
    </div>
  );
};
