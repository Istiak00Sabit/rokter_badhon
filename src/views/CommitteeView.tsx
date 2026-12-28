import React from 'react';
import { History, Users, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { positionLabel } from '../lib/translations';
import { formatCount } from '../lib/dateFormatter';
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
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => navigate({ name: 'past_committees' })}
            className="h-12 rounded-xl border border-[#BDBDBD] bg-white hover:bg-[#FAFAFA] text-[#212121] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <History className="w-4 h-4 text-[#E53935]" />
            <span className="truncate">
              {t('past_committees')} ({formatCount(pastTerms.length, language)})
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'member_directory' })}
            className="h-12 rounded-xl border border-[#BDBDBD] bg-white hover:bg-[#FAFAFA] text-[#212121] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4 text-[#E53935]" />
            <span className="truncate">{t('member_directory')}</span>
          </button>
        </div>

        {currentUser?.accessRole === 'developer_admin' && (
          <div className="bg-white rounded-[18px] border border-[#E53935]/15 shadow-sm p-4 flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#757575] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-[#212121]">
                {t('committee_operator_only_title')}
              </p>
              <p className="text-xs text-[#757575] mt-0.5 leading-relaxed">
                {t('committee_operator_only_detail')}
              </p>
            </div>
          </div>
        )}

        {!roster ? (
          <div className="py-16 text-center text-sm text-[#757575]">
            <Users className="w-14 h-14 text-[#BDBDBD] mx-auto mb-3" />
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
  const { t, language } = useApp();

  return (
    <div className="space-y-5">
      {/* Group Banner */}
      <div className="rounded-[14px] overflow-hidden bg-[#FFCDD2] h-[190px] lg:h-[260px] relative">
        {roster.term.groupPhotoUrl ? (
          <img
            src={roster.term.groupPhotoUrl}
            alt={roster.term.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Users className="w-16 h-16 text-[#E53935]" />
          </div>
        )}
      </div>

      {roster.isBundledPreview && (
        <p className="text-xs text-[#757575] text-center">{t('committee_bundled_preview')}</p>
      )}

      <div className="text-center">
        <h2 className="text-2xl font-bold text-[#212121]">{roster.term.name}</h2>
        <p className="text-sm text-[#757575] tabular-nums">
          {roster.term.startYear}–{roster.term.endYear}
        </p>
      </div>

      {/* Gallery */}
      <section>
        <h3 className="text-lg font-bold text-[#212121] mb-2.5">{t('committee_gallery')}</h3>
        {roster.gallery.length === 0 ? (
          <p className="text-sm text-[#757575]">{t('no_gallery_images')}</p>
        ) : (
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {roster.gallery.map((item) => (
              <figure
                key={item.id}
                className="w-60 shrink-0 bg-white rounded-[18px] border border-[#E53935]/10 overflow-hidden shadow-sm"
              >
                <img
                  src={item.imageUrl}
                  alt={item.caption ?? t('committee_gallery')}
                  referrerPolicy="no-referrer"
                  className="w-full h-36 object-cover bg-[#FFCDD2]"
                />
                {item.caption && (
                  <figcaption className="p-2.5 text-xs text-[#212121] line-clamp-2">
                    {item.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        )}
      </section>

      {/* Member roster */}
      <section className="space-y-3">
        {roster.members.length === 0 ? (
          <p className="text-sm text-[#757575] text-center py-8">{t('no_assignments')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {roster.members.map((member) => {
              const dir = member.directory;
              return (
                <article
                  key={member.assignment.id}
                  className="bg-white rounded-[18px] border border-[#E53935]/10 shadow-sm p-3.5 flex items-center gap-3.5"
                >
                  <div className="w-[52px] h-[52px] rounded-full bg-[#FFCDD2] flex items-center justify-center shrink-0">
                    <span className="text-lg font-bold text-[#E53935]">
                      {dir?.name ? dir.name.slice(0, 1) : '?'}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#E53935]">
                      {positionLabel(language, member.assignment.position)}
                    </p>
                    <p className="text-[15px] font-semibold text-[#212121] truncate">
                      {dir?.name ?? t('directory_unavailable')}
                    </p>
                    <p className="text-xs text-[#757575] truncate">
                      {[
                        dir?.profession,
                        dir?.bloodGroup ? `${t('blood_group')}: ${dir.bloodGroup}` : null,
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
    </div>
  );
};
