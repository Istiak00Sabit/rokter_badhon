import React, { useState } from 'react';
import { ChevronDown, ChevronUp, History, Plus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { formatShortDate } from '../lib/dateFormatter';
import { canViewDonationHistory } from '../lib/constants';

export const DonationHistoryView: React.FC = () => {
  const { donations, donors, currentUser, canManageAdmin, recordDonation, showToast, t, language } = useApp();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [donorId, setDonorId] = useState('');
  const [donationDate, setDonationDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hospital, setHospital] = useState('');
  const [location, setLocation] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientContact, setRecipientContact] = useState('');
  const [saving, setSaving] = useState(false);

  if (!canViewDonationHistory(currentUser?.accessRole)) {
    return (
      <div className="flex flex-col min-h-full">
        <PageHeader title={t('donation_history')} showBack />
        <div className="p-10 text-center text-sm text-[#635B5C]">{t('permission_denied')}</div>
      </div>
    );
  }

  const ordered = [...donations].sort(
    (a, b) => new Date(b.donationDate).getTime() - new Date(a.donationDate).getTime(),
  );
  const activeDonors = donors.filter((d) => d.active).sort((a, b) => a.name.localeCompare(b.name));

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donorId || !donationDate) {
      showToast(t('invalid_input'), 'error');
      return;
    }
    setSaving(true);
    const res = await recordDonation({
      donorId,
      donationDate: new Date(`${donationDate}T12:00:00Z`).toISOString(),
      hospital: hospital.trim() || null,
      location: location.trim() || null,
      recipientName: recipientName.trim() || null,
      recipientContact: recipientContact.trim() || null,
    });
    setSaving(false);
    if (res.ok) {
      showToast(
        language === 'bn' ? 'রক্তদান রেকর্ড সংরক্ষিত হয়েছে।' : 'Donation recorded to Firestore.',
        'success',
      );
      setAddOpen(false);
      setDonorId('');
      setHospital('');
      setLocation('');
      setRecipientName('');
      setRecipientContact('');
    } else {
      showToast(res.error ?? t('operation_failed'), 'error');
    }
  };

  return (
    <div className="flex flex-col min-h-full bg-[#F7F4F3]">
      <PageHeader
        title={t('donation_history')}
        showBack
        right={
          canManageAdmin ? (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="h-8 px-3 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'নতুন রেকর্ড' : 'Record'}</span>
            </button>
          ) : undefined
        }
      />

      <main className="w-full max-w-3xl mx-auto px-4 lg:px-8 py-5 space-y-2.5">
        {ordered.length === 0 ? (
          <div className="surface-card rounded-[20px] py-16 text-center">
            <History className="w-12 h-12 text-[#D8D1D0] mx-auto mb-2" />
            <p className="text-sm text-[#635B5C]">{t('no_donation_history')}</p>
          </div>
        ) : (
          ordered.map((item) => {
            const expanded = expandedId === item.id;
            return (
              <article
                key={item.id}
                className="surface-card rounded-[18px] border border-[#181314]/6 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : item.id)}
                  className="w-full p-4 flex items-center gap-3.5 text-left hover:bg-[#F7F4F3]/60 transition-colors cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-2xl crimson-hero-bg text-white text-sm font-bold flex items-center justify-center shrink-0">
                    {item.bloodGroupSnapshot}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#181314] truncate">
                      {item.donorNameSnapshot}
                    </p>
                    <p className="text-xs text-[#635B5C] mt-0.5">
                      {formatShortDate(item.donationDate, language)}
                    </p>
                  </div>
                  {expanded ? (
                    <ChevronUp className="w-5 h-5 text-[#635B5C] shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-[#635B5C] shrink-0" />
                  )}
                </button>

                {expanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-[#181314]/6 text-sm text-[#181314] space-y-1">
                    {item.hospital && (
                      <p>
                        <span className="text-[#635B5C]">{t('hospital')}: </span>
                        {item.hospital}
                      </p>
                    )}
                    {item.location && (
                      <p>
                        <span className="text-[#635B5C]">{t('location')}: </span>
                        {item.location}
                      </p>
                    )}
                    {item.recipientName && (
                      <p>
                        <span className="text-[#635B5C]">{t('recipient')}: </span>
                        {item.recipientName}
                      </p>
                    )}
                    {item.recipientContact && (
                      <p>
                        <span className="text-[#635B5C]">{t('contact')}: </span>
                        <span className="font-mono tabular-nums">{item.recipientContact}</span>
                      </p>
                    )}
                    {item.updatedAt && (
                      <p className="text-xs text-[#635B5C] pt-1">{t('corrected_record')}</p>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </main>

      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleRecord} className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#181314]">
                {language === 'bn' ? 'নতুন রক্তদান রেকর্ড করুন' : 'Record Donation'}
              </h3>
              <button type="button" onClick={() => setAddOpen(false)} className="p-1.5 text-[#635B5C] hover:text-[#181314] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">
                {language === 'bn' ? 'রক্তদাতা নির্বাচন করুন' : 'Select Donor'} *
              </label>
              <select
                required
                value={donorId}
                onChange={(e) => setDonorId(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm bg-white focus:border-[#C81E2B] focus:outline-none"
              >
                <option value="">—</option>
                {activeDonors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.bloodGroup}) — {d.phone}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">
                {language === 'bn' ? 'তারিখ' : 'Donation Date'} *
              </label>
              <input
                type="date"
                required
                value={donationDate}
                onChange={(e) => setDonationDate(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">{t('hospital')}</label>
              <input
                type="text"
                value={hospital}
                onChange={(e) => setHospital(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">{t('location')}</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">{t('recipient')}</label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">{t('contact')}</label>
              <input
                type="text"
                value={recipientContact}
                onChange={(e) => setRecipientContact(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 rounded-xl text-sm font-semibold text-[#635B5C] hover:bg-[#F7F4F3] cursor-pointer">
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
