import React, { useState } from 'react';
import { History, Users, Lock, Camera, ImagePlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { ImageUrlModal } from '../components/ImageUrlModal';
import { positionLabel } from '../lib/translations';
import { formatCount } from '../lib/dateFormatter';
import { sanitizeImageUrl } from '../lib/urlSecurity';
import type { CommitteeRoster } from '../types/models';

export const CommitteeView: React.FC = () => {
  const { currentUser, committeeTerms, getCommitteeRoster, t, language, navigate } = useApp();
  const currentTerm = committeeTerms.find((term) => term.active);
  const pastTerms = committeeTerms.filter((term) => !term.active);
  const roster = currentTerm ? getCommitteeRoster(currentTerm.id) : null;

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader title={t('current_committee')} />

      <main className="w-full max-w-5xl mx-auto px-4 lg:px-8 py-5 space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => navigate({ name: 'past_committees' })}
            className="h-12 rounded-xl surface-card-interactive border border-[#181314]/8 text-[#181314] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer px-3"
          >
            <History className="w-4 h-4 text-[#C81E2B] shrink-0" />
            <span className="truncate">
              {t('past_committees')} ({formatCount(pastTerms.length, language)})
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'member_directory' })}
            className="h-12 rounded-xl surface-card-interactive border border-[#181314]/8 text-[#181314] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer px-3"
          >
            <Users className="w-4 h-4 text-[#C81E2B] shrink-0" />
            <span className="truncate">{t('member_directory')}</span>
          </button>
        </div>

        {currentUser?.accessRole === 'developer_admin' && (
          <div className="surface-card rounded-[18px] border border-[#C81E2B]/15 p-4 flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#635B5C] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-[#181314]">
                {t('committee_operator_only_title')}
              </p>
              <p className="text-xs text-[#635B5C] mt-0.5 leading-relaxed">
                {t('committee_operator_only_detail')}
              </p>
            </div>
          </div>
        )}

        {!roster ? (
          <div className="surface-card rounded-[24px] py-16 text-center text-sm text-[#635B5C]">
            <Users className="w-14 h-14 text-[#D8D1D0] mx-auto mb-3" />
            {t('no_current_committee')}
          </div>
        ) : (
          <CommitteeRosterSection roster={roster} />
        )}
      </main>
    </div>
  );
};

export const CommitteeRosterSection: React.FC<{ roster: CommitteeRoster }> = ({ roster }) => {
  const {
    t,
    language,
    canManageMedia,
    updateCommitteeGroupPhoto,
    addCommitteeMedia,
    showToast,
  } = useApp();
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const safeGroupPhoto = sanitizeImageUrl(roster.term.groupPhotoUrl);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Group Banner */}
      <div className="rounded-[22px] overflow-hidden crimson-hero-bg h-[200px] lg:h-[280px] relative shadow-[0_14px_30px_-14px_rgba(117,14,23,0.45)]">
        {safeGroupPhoto ? (
          <>
            <img
              src={safeGroupPhoto}
              alt={roster.term.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#181314]/80 via-[#181314]/35 to-transparent"
            />
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Users className="w-16 h-16 text-white/35" />
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3">
          <div className="text-white min-w-0">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate">
              {roster.term.name}
            </h2>
            <p className="text-xs sm:text-sm text-white/85 tabular-nums">
              {roster.term.startYear}–{roster.term.endYear}
              {roster.isBundledPreview
                ? ` · ${language === 'bn' ? 'প্রিভিউ রোস্টার' : 'Preview Roster'}`
                : ''}
            </p>
          </div>
          {canManageMedia && (
            <button
              type="button"
              onClick={() => setGroupModalOpen(true)}
              className="h-9 px-3.5 rounded-xl bg-white/95 hover:bg-white text-[#181314] text-xs font-bold inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#C81E2B]" />
              <span>{language === 'bn' ? 'ব্যানার ছবি' : 'Banner URL'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Gallery */}
      <section>
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="text-lg font-bold text-[#181314] tracking-tight">
            {t('committee_gallery')}
          </h3>
          {canManageMedia && (
            <button
              type="button"
              onClick={() => setGalleryModalOpen(true)}
              className="h-9 px-3.5 rounded-xl bg-[#FDE8EA] hover:bg-[#C81E2B] text-[#C81E2B] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all active:scale-95 shrink-0 cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'ছবি যোগ করুন' : 'Add Photo URL'}</span>
            </button>
          )}
        </div>
        {roster.gallery.length === 0 ? (
          <div className="surface-card rounded-[18px] p-5 text-center text-sm text-[#635B5C]">
            {t('no_gallery_images')}
          </div>
        ) : (
          <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1">
            {roster.gallery.map((item) => {
              const safeUrl = sanitizeImageUrl(item.imageUrl);
              if (!safeUrl) return null;
              return (
                <figure
                  key={item.id}
                  className="w-64 shrink-0 surface-card rounded-[18px] border border-[#181314]/5 overflow-hidden"
                >
                  <img
                    src={safeUrl}
                    alt={item.caption ?? t('committee_gallery')}
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover bg-[#FDE8EA]"
                  />
                  {item.caption && (
                    <figcaption className="p-3 text-xs text-[#181314] line-clamp-2 font-medium">
                      {item.caption}
                    </figcaption>
                  )}
                </figure>
              );
            })}
          </div>
        )}
      </section>

      {/* Member roster */}
      <section className="space-y-3">
        {roster.members.length === 0 ? (
          <p className="text-sm text-[#635B5C] text-center py-8">{t('no_assignments')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {roster.members.map((member) => {
              const dir = member.directory;
              const safeAvatar = sanitizeImageUrl(dir?.photoUrl);
              return (
                <article
                  key={member.assignment.id}
                  className="surface-card-interactive rounded-[18px] border border-[#181314]/5 p-4 flex items-center gap-3.5"
                >
                  <div className="w-[52px] h-[52px] rounded-2xl bg-[#FDE8EA] overflow-hidden flex items-center justify-center shrink-0">
                    {safeAvatar ? (
                      <img
                        src={safeAvatar}
                        alt={dir?.name ?? ''}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-lg font-extrabold text-[#C81E2B]">
                        {dir?.name ? dir.name.slice(0, 1) : '?'}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#C81E2B]">
                      {positionLabel(language, member.assignment.position)}
                    </p>
                    <p className="text-[15px] font-bold text-[#181314] truncate">
                      {dir?.name ?? t('directory_unavailable')}
                    </p>
                    <p className="text-xs text-[#635B5C] truncate mt-0.5">
                      {[
                        dir?.profession,
                        dir?.bloodGroup ? `${dir.bloodGroup}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ImageUrlModal
        open={groupModalOpen}
        title={language === 'bn' ? 'কমিটির ব্যানার ছবির লিংক' : 'Committee Banner Photo URL'}
        initialUrl={roster.term.groupPhotoUrl}
        allowRemove
        onClose={() => setGroupModalOpen(false)}
        onSave={async (url) => {
          const res = await updateCommitteeGroupPhoto(roster.term.id, url);
          if (res.ok) {
            showToast(
              language === 'bn' ? 'ব্যানার ছবি হালনাগাদ হয়েছে।' : 'Committee banner updated.',
              'success',
            );
          }
          return res;
        }}
      />

      <ImageUrlModal
        open={galleryModalOpen}
        title={language === 'bn' ? 'গ্যালারিতে ছবি যোগ করুন' : 'Add Gallery Photo URL'}
        showCaption
        onClose={() => setGalleryModalOpen(false)}
        onSave={async (url, caption) => {
          if (!url) return { ok: false, error: t('invalid_input') };
          const res = await addCommitteeMedia(roster.term.id, url, caption);
          if (res.ok) {
            showToast(
              language === 'bn' ? 'গ্যালারিতে ছবি যোগ হয়েছে।' : 'Photo added to gallery.',
              'success',
            );
          }
          return res;
        }}
      />
    </div>
  );
};
