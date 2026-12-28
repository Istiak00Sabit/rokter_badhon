import React from 'react';
import { BellRing, ChevronRight, Clock, FileEdit, Megaphone } from 'lucide-react';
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
      className={`w-full text-left bg-white rounded-xl border p-4 flex items-start justify-between gap-3 hover:shadow-sm transition-all cursor-pointer ${
        notice.important
          ? 'border-[#E53935]/50 hover:border-[#E53935]'
          : 'border-[#E0E0E0] hover:border-[#E53935]/40'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div
          className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
            notice.important
              ? 'bg-[#FFEBEE] text-[#E53935]'
              : 'bg-[#F5F5F5] text-[#757575]'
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
              <span className="text-[11px] font-bold text-[#B71C1C]">
                {t('important')}
              </span>
            )}
            {notice.status !== 'published' && (
              <span className="text-[11px] font-semibold text-[#FB8C00]">
                {t(`status.${notice.status}`)}
              </span>
            )}
          </div>
          <h3 className="text-base font-bold text-[#212121] line-clamp-2">
            {notice.title}
          </h3>
          <p className="text-sm text-[#757575] line-clamp-2">{notice.body}</p>
          <p className="text-xs text-[#757575] inline-flex items-center gap-1 pt-0.5">
            <Clock className="h-3.5 w-3.5" />
            {formatLongDate(notice.createdAt, language)}
          </p>
        </div>
      </div>
      <ChevronRight className="h-5 w-5 text-[#BDBDBD] shrink-0 mt-2" />
    </button>
  );
};

export const NoticesView: React.FC = () => {
  const { currentUser, notices, navigate, t } = useApp();
  const canReviewHidden = canReviewHiddenContent(currentUser?.accessRole);

  const publishedNotices = [...notices]
    .filter((n) => n.status === 'published')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const unpublishedNotices = canReviewHidden
    ? [...notices]
        .filter((n) => n.status !== 'published')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  return (
    <div className="min-h-full bg-[#FAFAFA]">
      <PageHeader title={t('notice_board')} showBack />
      <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        {publishedNotices.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E0E0E0] p-10 text-center">
            <Megaphone className="h-10 w-10 text-[#BDBDBD] mx-auto mb-3" />
            <p className="text-sm text-[#757575]">{t('no_notices_available')}</p>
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
            <div className="flex items-center gap-2 text-sm font-bold text-[#212121]">
              <FileEdit className="h-4 w-4 text-[#FB8C00]" />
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
    </div>
  );
};

export const NoticeDetailView: React.FC<{ noticeId: string }> = ({ noticeId }) => {
  const { currentUser, notices, language, t } = useApp();
  const canReviewHidden = canReviewHiddenContent(currentUser?.accessRole);

  const notice = notices.find((n) => n.id === noticeId);
  const canView = notice && (notice.status === 'published' || canReviewHidden);

  return (
    <div className="min-h-full bg-[#FAFAFA]">
      <PageHeader title={t('notice')} showBack />
      <main className="max-w-3xl mx-auto p-4 md:p-6">
        {!canView || !notice ? (
          <div className="bg-white rounded-xl border border-[#E0E0E0] p-10 text-center">
            <Megaphone className="h-10 w-10 text-[#BDBDBD] mx-auto mb-3" />
            <p className="text-sm text-[#757575]">{t('no_data')}</p>
          </div>
        ) : (
          <article className="bg-white rounded-xl border border-[#E0E0E0] p-5 md:p-7 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              {notice.important && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E53935]">
                  <BellRing className="h-4 w-4" />
                  {t('important')}
                </span>
              )}
              {notice.status !== 'published' && (
                <span className="text-xs font-bold text-[#FB8C00]">
                  {t(`status.${notice.status}`)}
                </span>
              )}
            </div>

            <h2 className="text-xl md:text-2xl font-bold text-[#212121] leading-snug">
              {notice.title}
            </h2>

            <p className="text-sm text-[#757575] inline-flex items-center gap-1.5 pb-3 border-b border-[#EEEEEE] w-full">
              <Clock className="h-4 w-4" />
              {formatDateTime(notice.createdAt, language)}
            </p>

            <p className="text-[15px] leading-relaxed text-[#212121] whitespace-pre-line pt-1">
              {notice.body}
            </p>
          </article>
        )}
      </main>
    </div>
  );
};
