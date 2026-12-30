import React, { useState } from 'react';
import { History, Users, Camera, ImagePlus, Plus, UserPlus, UserX, X, RefreshCw, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { ImageUrlModal } from '../components/ImageUrlModal';
import { positionLabel } from '../lib/translations';
import { formatCount } from '../lib/dateFormatter';
import { sanitizeImageUrl } from '../lib/urlSecurity';
import type { CommitteeRoster } from '../types/models';

export const CommitteeView: React.FC = () => {
  const {
    canManageAdmin,
    committeeTerms,
    directory,
    getCommitteeRoster,
    createCommitteeTerm,
    addCommitteeAssignment,
    importOfficialCommittee,
    showToast,
    t,
    language,
    navigate,
  } = useApp();
  const currentTerm = committeeTerms.find((term) => term.active);
  const pastTerms = committeeTerms.filter((term) => !term.active);
  const roster = currentTerm ? getCommitteeRoster(currentTerm.id) : null;

  const [termModalOpen, setTermModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [termName, setTermName] = useState('');
  const [startYear, setStartYear] = useState(String(new Date().getFullYear()));
  const [endYear, setEndYear] = useState(String(new Date().getFullYear() + 2));
  const [termActive, setTermActive] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [position, setPosition] = useState('');
  const [saving, setSaving] = useState(false);
  const [syncingOfficial, setSyncingOfficial] = useState(false);

  const activeMembers = directory.filter((m) => m.active);

  const handleCreateTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await createCommitteeTerm({
      name: termName,
      startYear: Number(startYear),
      endYear: Number(endYear),
      active: termActive,
    });
    setSaving(false);
    if (res.ok) {
      showToast(
        language === 'bn' ? 'নতুন কমিটি টার্ম তৈরি হয়েছে।' : 'Committee term created.',
        'success',
      );
      setTermModalOpen(false);
      setTermName('');
    } else {
      showToast(res.error ?? t('operation_failed'), 'error');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTerm || !selectedUserId || !position.trim()) return;
    setSaving(true);
    const res = await addCommitteeAssignment({
      userId: selectedUserId,
      termId: currentTerm.id,
      position,
    });
    setSaving(false);
    if (res.ok) {
      showToast(
        language === 'bn' ? 'কমিটিতে সদস্য যোগ করা হয়েছে।' : 'Member added to committee.',
        'success',
      );
      setAssignModalOpen(false);
      setSelectedUserId('');
      setPosition('');
    } else {
      showToast(res.error ?? t('operation_failed'), 'error');
    }
  };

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

        {canManageAdmin && (
          <div className="surface-card rounded-[18px] border border-[#C81E2B]/15 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <p className="font-bold text-[#181314]">
                {language === 'bn' ? 'কমিটি পরিচালনা' : 'Committee Management'}
              </p>
              <p className="text-xs text-[#635B5C] mt-0.5">
                {language === 'bn'
                  ? 'সরাসরি অ্যাপ থেকেই নতুন টার্ম ও সদস্যের পদবি যোগ বা বন্ধ করুন।'
                  : 'Create terms and assign or end committee positions directly in Firestore.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={syncingOfficial}
                onClick={async () => {
                  setSyncingOfficial(true);
                  const res = await importOfficialCommittee();
                  setSyncingOfficial(false);
                  if (res.ok) {
                    showToast(
                      language === 'bn'
                        ? `অফিসিয়াল ${formatCount(res.count ?? 51, language)} জন কমিটি সদস্য Firestore-এ সিঙ্ক হয়েছে।`
                        : `Synced ${res.count ?? 51} verified official committee members to Firestore.`,
                      'success',
                    );
                  } else {
                    showToast(res.error ?? t('operation_failed'), 'error');
                  }
                }}
                className="h-9 px-3.5 rounded-xl border border-[#15803D]/35 bg-[#F2FDF6] text-[#15803D] hover:bg-[#DCFCE7] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingOfficial ? 'animate-spin' : ''}`} />
                <span>
                  {syncingOfficial
                    ? t('loading')
                    : language === 'bn'
                      ? 'অফিসিয়াল ৫১ সিঙ্ক'
                      : 'Sync Official 51'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTermModalOpen(true)}
                className="h-9 px-3.5 rounded-xl border border-[#C81E2B]/35 text-[#C81E2B] hover:bg-[#FDE8EA] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'নতুন টার্ম' : 'New Term'}</span>
              </button>
              {currentTerm && (
                <button
                  type="button"
                  onClick={() => setAssignModalOpen(true)}
                  className="h-9 px-3.5 rounded-xl crimson-hero-bg text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'সদস্য যোগ করুন' : 'Add Member'}</span>
                </button>
              )}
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

      {termModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleCreateTerm} className="bg-white rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#181314]">
                {language === 'bn' ? 'নতুন কমিটি টার্ম' : 'New Committee Term'}
              </h3>
              <button type="button" onClick={() => setTermModalOpen(false)} className="p-1.5 text-[#635B5C] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">
                {language === 'bn' ? 'টার্মের নাম' : 'Term Name'} *
              </label>
              <input
                type="text"
                required
                placeholder="কার্যনির্বাহী কমিটি ২০২৫–২০২৭"
                value={termName}
                onChange={(e) => setTermName(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#181314] mb-1">
                  {language === 'bn' ? 'শুরু বছর' : 'Start Year'}
                </label>
                <input
                  type="number"
                  required
                  value={startYear}
                  onChange={(e) => setStartYear(e.target.value)}
                  className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#181314] mb-1">
                  {language === 'bn' ? 'শেষ বছর' : 'End Year'}
                </label>
                <input
                  type="number"
                  required
                  value={endYear}
                  onChange={(e) => setEndYear(e.target.value)}
                  className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-[#181314] cursor-pointer">
              <input type="checkbox" checked={termActive} onChange={(e) => setTermActive(e.target.checked)} className="w-4 h-4 accent-[#C81E2B]" />
              <span>{language === 'bn' ? 'বর্তমান সক্রিয় কমিটি' : 'Set as active current committee'}</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setTermModalOpen(false)} className="px-4 py-2 rounded-xl text-sm font-semibold text-[#635B5C] hover:bg-[#F7F4F3] cursor-pointer">
                {t('cancel')}
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl crimson-hero-bg text-white text-sm font-bold disabled:opacity-60 cursor-pointer">
                {saving ? t('loading') : t('save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {assignModalOpen && currentTerm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleAddMember} className="bg-white rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#181314]">
                {language === 'bn' ? 'কমিটিতে সদস্য যোগ করুন' : 'Assign Committee Member'}
              </h3>
              <button type="button" onClick={() => setAssignModalOpen(false)} className="p-1.5 text-[#635B5C] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">
                {language === 'bn' ? 'সদস্য নির্বাচন করুন' : 'Select Member'} *
              </label>
              <select
                required
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm bg-white focus:border-[#C81E2B] focus:outline-none"
              >
                <option value="">—</option>
                {activeMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.phone})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">
                {language === 'bn' ? 'পদবি' : 'Position'} *
              </label>
              <input
                type="text"
                required
                placeholder="President / সভাপতি / General Secretary"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAssignModalOpen(false)} className="px-4 py-2 rounded-xl text-sm font-semibold text-[#635B5C] hover:bg-[#F7F4F3] cursor-pointer">
                {t('cancel')}
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl crimson-hero-bg text-white text-sm font-bold disabled:opacity-60 cursor-pointer">
                {saving ? t('loading') : t('save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const CommitteeRosterSection: React.FC<{ roster: CommitteeRoster }> = ({ roster }) => {
  const {
    t,
    language,
    canManageMedia,
    canManageAdmin,
    updateCommitteeGroupPhoto,
    addCommitteeMedia,
    toggleCommitteeAssignment,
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
            {roster.members.map((member, index) => {
              const dir = member.directory;
              const safeAvatar = sanitizeImageUrl(dir?.photoUrl);
              const cleanedPhone = dir?.phone ? dir.phone.replace(/[^\d+]/g, '') : '';
              return (
                <article
                  key={member.assignment.id}
                  className="surface-card-interactive rounded-[18px] border border-[#181314]/5 p-4 flex items-center gap-3.5"
                >
                  <div className="relative shrink-0">
                    <div className="w-[52px] h-[52px] rounded-2xl bg-[#FDE8EA] overflow-hidden flex items-center justify-center">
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
                    <span className="absolute -top-1.5 -left-1.5 min-w-[20px] h-5 px-1 rounded-md crimson-hero-bg text-white text-[10px] font-extrabold leading-none flex items-center justify-center tabular-nums shadow">
                      {formatCount(index + 1, language)}
                    </span>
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
                  <div className="flex items-center gap-1 shrink-0">
                    {cleanedPhone.length >= 6 && (
                      <a
                        href={`tel:${cleanedPhone}`}
                        title={dir?.phone}
                        aria-label={t('call')}
                        className="w-9 h-9 rounded-xl bg-[#FDE8EA] hover:bg-[#C81E2B] text-[#C81E2B] hover:text-white flex items-center justify-center transition-colors"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    )}
                    {canManageAdmin && member.assignment.active && (
                      <button
                        type="button"
                        title={language === 'bn' ? 'দায়িত্ব শেষ করুন' : 'End assignment'}
                        aria-label={language === 'bn' ? 'দায়িত্ব শেষ করুন' : 'End assignment'}
                        onClick={async () => {
                          const res = await toggleCommitteeAssignment(
                            member.assignment.id,
                            member.assignment.position,
                            false,
                          );
                          if (res.ok) {
                            showToast(
                              language === 'bn' ? 'দায়িত্ব শেষ করা হয়েছে।' : 'Assignment ended.',
                              'info',
                            );
                          } else {
                            showToast(res.error ?? t('operation_failed'), 'error');
                          }
                        }}
                        className="w-9 h-9 rounded-xl text-[#635B5C] hover:text-[#C81E2B] hover:bg-[#FDE8EA] flex items-center justify-center cursor-pointer"
                      >
                        <UserX className="w-4 h-4" />
                      </button>
                    )}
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
