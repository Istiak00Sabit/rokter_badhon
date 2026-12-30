import React, { useMemo, useState } from 'react';
import {
  Search,
  Phone,
  MapPin,
  Calendar,
  Pencil,
  UserPlus,
  Copy,
  Camera,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { ImageUrlModal } from '../components/ImageUrlModal';
import { BLOOD_GROUPS, canCreateDonor, canEditDonor } from '../lib/constants';
import { formatCount, formatShortDate } from '../lib/dateFormatter';
import { genderLabel } from '../lib/translations';
import { tryNormalizePhone } from '../lib/authIdentity';
import { sanitizeImageUrl } from '../lib/urlSecurity';
import type { DonorModel } from '../types/models';
import icon3dBloodDrop from '../assets/images/icon_3d_blood_drop_1798488550208.jpg';

const PAGE_SIZE = 12;

function safeTelHref(phone: string): string | undefined {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return cleaned.length >= 6 ? `tel:${cleaned}` : undefined;
}

export const DonorListView: React.FC = () => {
  const { donors, currentUser, canManageAdmin, updateDonorPhoto, t, language, navigate, showToast } = useApp();
  const [searchInput, setSearchInput] = useState('');
  const [indexedQuery, setIndexedQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [photoDonor, setPhotoDonor] = useState<DonorModel | null>(null);

  const role = currentUser?.accessRole;
  const allowCreate = canCreateDonor(role);
  const allowEdit = canEditDonor(role);

  const activeDonors = useMemo(
    () =>
      donors
        .filter((d) => d.active)
        .filter((d) => selectedGroup === 'all' || d.bloodGroup === selectedGroup)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [donors, selectedGroup],
  );

  const filteredAll = useMemo(() => {
    const q = (indexedQuery || searchInput).trim();
    if (!q) return activeDonors;
    const normalizedPhone = tryNormalizePhone(q);
    const lower = q.toLowerCase();
    if (indexedQuery) {
      return activeDonors.filter((d) => {
        if (normalizedPhone && d.phone === normalizedPhone) return true;
        return d.name.toLowerCase().startsWith(lower) || d.phone.includes(q);
      });
    }
    return activeDonors.filter(
      (d) => d.name.toLowerCase().includes(lower) || d.phone.includes(q),
    );
  }, [activeDonors, searchInput, indexedQuery]);

  const displayed = filteredAll.slice(0, visibleCount);
  const hasMore = visibleCount < filteredAll.length;

  const filters = ['all', ...BLOOD_GROUPS];

  const handleIndexedSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    setIndexedQuery(searchInput.trim());
    setVisibleCount(PAGE_SIZE);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setIndexedQuery('');
    setVisibleCount(PAGE_SIZE);
  };

  const handleCopyPhone = (phone: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(phone).catch(() => {});
    }
    showToast(`${phone} · ${t('copy_phone')}`, 'info', t('call'));
  };

  return (
    <div className="flex flex-col min-h-full relative">
      <PageHeader
        title={t('donors')}
        right={
          <span className="bg-white/18 text-white text-xs md:text-[13px] font-semibold px-3 py-1 rounded-full tabular-nums whitespace-nowrap">
            {t('donors_loaded_count', { count: formatCount(displayed.length, language) })}
          </span>
        }
      />

      {/* Frosted Sticky Search & Blood Group Filter Bar */}
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top,0px))] z-20 bg-white/92 backdrop-blur-md border-b border-[#181314]/8 px-4 lg:px-8 py-3">
        <div className="max-w-5xl mx-auto space-y-2.5">
          <form onSubmit={handleIndexedSearch} className="relative">
            <Search className="w-4.5 h-4.5 text-[#C81E2B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (!e.target.value.trim()) setIndexedQuery('');
              }}
              placeholder={t('search_donors')}
              className="w-full rounded-xl bg-[#F7F4F3] border border-[#181314]/8 pl-10 pr-24 py-2.5 text-sm text-[#181314] placeholder:text-[#635B5C] focus:bg-white focus:border-[#C81E2B] focus:outline-none focus:ring-2 focus:ring-[#C81E2B]/15 transition-all"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 text-xs font-bold text-[#C81E2B] hover:bg-[#FDE8EA] rounded-lg transition-colors cursor-pointer"
            >
              {t('donor_indexed_search').split(' ')[0]}
            </button>
          </form>

          <div className="flex items-center justify-between gap-2 text-xs text-[#635B5C]">
            <p className="truncate">
              {indexedQuery ? t('donor_indexed_search_active') : t('donor_indexed_search_hint')}
            </p>
            {(indexedQuery || searchInput) && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="text-[#C81E2B] font-semibold shrink-0 hover:underline cursor-pointer"
              >
                {t('clear_search')}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {filters.map((filter) => {
              const selected = selectedGroup === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => {
                    setSelectedGroup(filter);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className={`h-9 px-3.5 rounded-xl text-[13px] border transition-all active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-[#C81E2B] text-white border-[#C81E2B] font-bold shadow-[0_4px_12px_-4px_rgba(200,30,43,0.55)]'
                      : 'bg-[#F7F4F3] text-[#635B5C] border-transparent hover:border-[#C81E2B]/30 hover:text-[#181314] font-medium'
                  }`}
                >
                  {filter === 'all' ? t('all_blood_groups') : filter}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <main className="w-full max-w-5xl mx-auto px-4 lg:px-8 py-5 pb-28">
        {displayed.length === 0 ? (
          <div className="surface-card rounded-[24px] py-16 px-6 text-center max-w-md mx-auto mt-6">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-white to-[#FDE8EA]/80 border border-white shadow-[0_12px_24px_-12px_rgba(200,30,43,0.28)] flex items-center justify-center mx-auto mb-4 p-2 animate-gentle-float">
              <img
                src={icon3dBloodDrop}
                alt=""
                aria-hidden="true"
                className="w-full h-full object-contain mix-blend-multiply icon-3d-float"
              />
            </div>
            <p className="text-base font-semibold text-[#181314]">
              {searchInput || indexedQuery ? t('donor_no_matches_loaded') : t('no_donors')}
            </p>
          </div>
        ) : (
          <>
            {(searchInput || hasMore) && (
              <p className="text-xs text-[#635B5C] mb-3.5">
                {hasMore ? t('donor_search_partial') : t('donor_search_complete')}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 animate-fade-up">
              {displayed.map((donor) => {
                const telHref = safeTelHref(donor.phone);
                const locationText = [donor.village, donor.union].filter(Boolean).join(', ');
                const safePhoto = sanitizeImageUrl(donor.photoUrl);
                return (
                  <article
                    key={donor.id}
                    className="group surface-card-interactive rounded-[20px] p-4 border border-[#181314]/5 hover:border-[#C81E2B]/25 flex items-center gap-3.5"
                  >
                    <div className="relative shrink-0">
                      {safePhoto ? (
                        <>
                          <img
                            src={safePhoto}
                            alt={donor.name}
                            referrerPolicy="no-referrer"
                            className="w-[54px] h-[54px] rounded-2xl object-cover shadow-[0_8px_18px_-8px_rgba(24,19,20,0.4)] transition-transform duration-200 group-hover:scale-105"
                          />
                          <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-md crimson-hero-bg text-white text-[10px] font-extrabold leading-none shadow">
                            {donor.bloodGroup}
                          </span>
                        </>
                      ) : (
                        <div className="drop-hover-icon w-[54px] h-[54px] rounded-2xl crimson-hero-bg text-white flex items-center justify-center shadow-[0_8px_18px_-8px_rgba(143,17,27,0.65)] transition-transform duration-200 group-hover:scale-105">
                          <span className="text-[15px] font-extrabold tracking-tight">
                            {donor.bloodGroup}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <h3 className="text-[15.5px] font-bold text-[#181314] truncate">
                          {donor.name}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[#635B5C]">
                        <span className="font-mono tabular-nums text-[#181314]/85 font-medium">
                          {donor.phone}
                        </span>
                        {donor.gender && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{genderLabel(language, donor.gender)}</span>
                          </>
                        )}
                      </div>

                      {locationText && (
                        <p className="text-xs text-[#635B5C] flex items-center gap-1.5 truncate">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-[#C81E2B]/70" />
                          <span className="truncate">{locationText}</span>
                        </p>
                      )}
                      {donor.lastDonatedAt && (
                        <p className="text-xs text-[#635B5C] flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 shrink-0 text-[#15803D]" />
                          <span className="truncate">
                            {t('last_recorded_donation')}:{' '}
                            {formatShortDate(donor.lastDonatedAt, language)}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {canManageAdmin && (
                        <button
                          type="button"
                          onClick={() => setPhotoDonor(donor)}
                          title={language === 'bn' ? 'রক্তদাতার ছবি' : 'Donor photo'}
                          aria-label={language === 'bn' ? 'রক্তদাতার ছবি' : 'Donor photo'}
                          className="w-10 h-10 rounded-xl text-[#635B5C] hover:text-[#C81E2B] hover:bg-[#FDE8EA] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Camera className="w-4 h-4" />
                        </button>
                      )}
                      {allowEdit && (
                        <button
                          type="button"
                          onClick={() => navigate({ name: 'add_donor', editingDonorId: donor.id })}
                          title={t('edit_donor')}
                          aria-label={t('edit_donor')}
                          className="w-10 h-10 rounded-xl text-[#635B5C] hover:text-[#C81E2B] hover:bg-[#FDE8EA] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(donor.phone)}
                        title={t('copy_phone')}
                        aria-label={t('copy_phone')}
                        className="w-10 h-10 rounded-xl bg-[#F7F4F3] text-[#635B5C] hover:text-[#181314] hover:bg-[#EFEAE9] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      {telHref ? (
                        <a
                          href={telHref}
                          title={t('call')}
                          aria-label={t('call')}
                          className="w-10 h-10 rounded-xl bg-[#FDE8EA] text-[#C81E2B] hover:bg-[#C81E2B] hover:text-white flex items-center justify-center transition-all active:scale-95"
                        >
                          <Phone className="w-4 h-4" />
                        </a>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>

            {hasMore && (
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="h-11 px-7 rounded-xl bg-white border border-[#C81E2B]/40 text-[#C81E2B] text-sm font-bold hover:bg-[#FDE8EA] transition-all active:scale-95 cursor-pointer shadow-sm"
                >
                  {t('load_more')}
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {allowCreate && (
        <button
          type="button"
          onClick={() => navigate({ name: 'add_donor' })}
          className="fixed bottom-[82px] lg:bottom-6 right-5 lg:right-8 z-30 h-12 px-5 rounded-2xl crimson-hero-bg text-white font-bold text-sm shadow-[0_12px_28px_-8px_rgba(143,17,27,0.75)] hover:brightness-105 active:scale-95 inline-flex items-center gap-2 transition-all cursor-pointer"
        >
          <UserPlus className="w-4.5 h-4.5" />
          <span>{t('add_donor')}</span>
        </button>
      )}

      <ImageUrlModal
        open={Boolean(photoDonor)}
        title={
          language === 'bn'
            ? `${photoDonor?.name ?? ''} — ছবি`
            : `${photoDonor?.name ?? ''} — Photo`
        }
        initialUrl={photoDonor?.photoUrl ?? ''}
        allowRemove={Boolean(photoDonor?.photoUrl)}
        onClose={() => setPhotoDonor(null)}
        onSave={async (url) => {
          if (!photoDonor) return { ok: false, error: t('operation_failed') };
          return updateDonorPhoto(photoDonor.id, url);
        }}
      />
    </div>
  );
};
