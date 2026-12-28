import React, { useMemo, useState } from 'react';
import {
  Search,
  Phone,
  MapPin,
  User as UserIcon,
  Calendar,
  Pencil,
  UserPlus,
  Droplet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { BLOOD_GROUPS, canCreateDonor, canEditDonor } from '../lib/constants';
import { formatCount, formatShortDate } from '../lib/dateFormatter';
import { genderLabel } from '../lib/translations';
import { tryNormalizePhone } from '../lib/authIdentity';

const PAGE_SIZE = 12;

export const DonorListView: React.FC = () => {
  const { donors, currentUser, t, language, navigate, showToast } = useApp();
  const [searchInput, setSearchInput] = useState('');
  const [indexedQuery, setIndexedQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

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

  const handleCallClick = (phone: string) => {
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
          <span className="bg-white/20 text-white text-xs md:text-[13px] font-semibold px-2.5 py-1 rounded-xl tabular-nums whitespace-nowrap">
            {t('donors_loaded_count', { count: formatCount(displayed.length, language) })}
          </span>
        }
      />

      {/* Sticky Search & Filter bar */}
      <div className="bg-white border-b border-black/8 px-4 lg:px-8 py-3">
        <div className="max-w-5xl mx-auto space-y-2.5">
          <form onSubmit={handleIndexedSearch} className="relative">
            <Search className="w-5 h-5 text-[#E53935] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (!e.target.value.trim()) setIndexedQuery('');
              }}
              placeholder={t('search_donors')}
              className="w-full rounded-xl bg-[#FAFAFA] pl-11 pr-20 py-2.5 text-sm text-[#212121] placeholder:text-[#757575] focus:outline-none focus:ring-2 focus:ring-[#E53935]/30"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 text-xs font-semibold text-[#E53935] hover:bg-[#FFCDD2]/30 rounded-lg transition-colors cursor-pointer"
            >
              {t('donor_indexed_search').split(' ')[0]}
            </button>
          </form>

          <div className="flex items-center justify-between gap-2 text-xs text-[#757575]">
            <p className="truncate">
              {indexedQuery ? t('donor_indexed_search_active') : t('donor_indexed_search_hint')}
            </p>
            {(indexedQuery || searchInput) && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="text-[#E53935] font-semibold shrink-0 hover:underline cursor-pointer"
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
                  className={`px-3.5 py-1.5 rounded-full text-[13px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-[#E53935] text-white border-[#E53935] font-bold'
                      : 'bg-[#FAFAFA] text-[#757575] border-[#BDBDBD] hover:border-[#E53935]/50 font-normal'
                  }`}
                >
                  {filter === 'all' ? t('all_blood_groups') : filter}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <main className="w-full max-w-5xl mx-auto px-4 lg:px-8 py-4 pb-24">
        {displayed.length === 0 ? (
          <div className="py-20 text-center">
            <Droplet className="w-16 h-16 text-[#BDBDBD] mx-auto mb-3" />
            <p className="text-base text-[#757575]">
              {searchInput || indexedQuery ? t('donor_no_matches_loaded') : t('no_donors')}
            </p>
          </div>
        ) : (
          <>
            {(searchInput || hasMore) && (
              <p className="text-xs text-[#757575] mb-3">
                {hasMore ? t('donor_search_partial') : t('donor_search_complete')}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {displayed.map((donor) => (
                <article
                  key={donor.id}
                  className="bg-white rounded-[14px] p-3.5 shadow-[0_2px_8px_rgba(0,0,0,0.05)] border border-black/5 flex items-center gap-3.5"
                >
                  <div className="w-[52px] h-[52px] rounded-full bg-[#FFCDD2] border-[1.5px] border-[#E53935] flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-[#E53935]">{donor.bloodGroup}</span>
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <h3 className="text-[15px] font-bold text-[#212121] truncate">{donor.name}</h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-[#757575]">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Phone className="w-3.5 h-3.5" />
                        {donor.phone}
                      </span>
                      {donor.gender && (
                        <span className="inline-flex items-center gap-1">
                          <UserIcon className="w-3.5 h-3.5" />
                          {genderLabel(language, donor.gender)}
                        </span>
                      )}
                    </div>
                    {(donor.village || donor.union) && (
                      <p className="text-xs text-[#757575] flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {[donor.village, donor.union].filter(Boolean).join(', ')}
                        </span>
                      </p>
                    )}
                    {donor.lastDonatedAt && (
                      <p className="text-xs text-[#757575] flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {t('last_recorded_donation')}: {formatShortDate(donor.lastDonatedAt, language)}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {allowEdit && (
                      <button
                        type="button"
                        onClick={() => navigate({ name: 'add_donor', editingDonorId: donor.id })}
                        title={t('edit_donor')}
                        aria-label={t('edit_donor')}
                        className="p-2 rounded-full text-[#E53935] hover:bg-[#FFCDD2]/30 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCallClick(donor.phone)}
                      title={t('call')}
                      aria-label={t('call')}
                      className="w-9 h-9 rounded-full bg-[#FFCDD2] text-[#E53935] hover:bg-[#E53935] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {hasMore && (
              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="px-6 py-2.5 rounded-xl border border-[#E53935] text-[#E53935] text-sm font-semibold hover:bg-[#FFCDD2]/20 transition-colors cursor-pointer"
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
          className="fixed bottom-20 lg:bottom-6 right-5 lg:right-8 z-30 h-13 px-5 rounded-2xl bg-[#E53935] hover:bg-[#B71C1C] text-white font-bold text-sm shadow-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <UserPlus className="w-5 h-5" />
          <span>{t('add_donor')}</span>
        </button>
      )}
    </div>
  );
};
