import React, { useState } from 'react';
import {
  Mail,
  Phone,
  Droplet,
  MapPin,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Pencil,
  LogOut,
  X,
  Database,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { formatShortDate } from '../lib/dateFormatter';
import { roleLabel } from '../lib/translations';
import { sanitizeImageUrl } from '../lib/urlSecurity';

export const ProfileView: React.FC = () => {
  const {
    currentUser,
    t,
    language,
    setLanguage,
    updateOwnProfile,
    logout,
    showToast,
    isFirebaseMode,
    isBootstrappedAdmin,
    isSyncingFirestore,
    seedFirestore,
    refreshFromFirestore,
  } = useApp();
  const [editOpen, setEditOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [profession, setProfession] = useState('');
  const [address, setAddress] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('');

  if (!currentUser) return null;

  const safeAvatar = sanitizeImageUrl(currentUser.photoUrl);

  const openEdit = () => {
    setName(currentUser.name);
    setEmail(currentUser.email ?? '');
    setBloodGroup(currentUser.bloodGroup ?? '');
    setProfession(currentUser.profession ?? '');
    setAddress(currentUser.address ?? '');
    setPreferredLanguage(currentUser.preferredLanguage ?? language);
    setEditOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateOwnProfile({
      name,
      email: email.trim() || null,
      bloodGroup: bloodGroup.trim() || null,
      profession: profession.trim() || null,
      address: address.trim() || null,
      preferredLanguage: preferredLanguage.trim() || null,
    });
    if (res.ok) {
      setEditOpen(false);
      showToast(t(res.messageKey), 'success');
    } else {
      showToast(t(res.messageKey), 'error');
    }
  };

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader title={t('profile')} />

      {/* Signature Crimson Profile Hero */}
      <div className="crimson-hero-bg text-white rounded-b-[32px] px-5 pt-5 pb-8 text-center relative overflow-hidden shadow-[0_12px_28px_-14px_rgba(117,14,23,0.6)]">
        <div className="w-[92px] h-[92px] rounded-[26px] bg-white/18 ring-2 ring-white/30 overflow-hidden flex items-center justify-center mx-auto mb-3.5 text-4xl font-extrabold shadow-[0_12px_24px_-8px_rgba(32,0,4,0.45)] animate-soft-scale">
          {safeAvatar && !avatarFailed ? (
            <img
              src={safeAvatar}
              alt={currentUser.name}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            currentUser.name.slice(0, 1)
          )}
        </div>
        <h2 className="text-[22px] sm:text-2xl font-extrabold tracking-tight">{currentUser.name}</h2>
        <p className="mt-1 text-sm text-white/85 font-medium">
          {roleLabel(language, currentUser.accessRole)}
          {currentUser.bloodGroup ? ` · ${currentUser.bloodGroup}` : ''}
        </p>
      </div>

      <main className="w-full max-w-2xl mx-auto px-4 lg:px-8 py-6 space-y-5 animate-fade-up">
        <section>
          <SectionTitle title={t('personal_info')} />
          <div className="surface-card rounded-[20px] border border-[#181314]/5 divide-y divide-[#181314]/6 mt-3">
            {currentUser.email && (
              <InfoRow icon={<Mail className="w-5 h-5 text-[#C81E2B]" />} label={t('email')} value={currentUser.email} />
            )}
            <InfoRow
              icon={<Phone className="w-5 h-5 text-[#C81E2B]" />}
              label={t('phone')}
              value={currentUser.phone}
              mono
            />
            {currentUser.bloodGroup && (
              <InfoRow
                icon={<Droplet className="w-5 h-5 text-[#C81E2B]" />}
                label={t('blood_group')}
                value={currentUser.bloodGroup}
              />
            )}
            {currentUser.address && (
              <InfoRow
                icon={<MapPin className="w-5 h-5 text-[#C81E2B]" />}
                label={t('address')}
                value={currentUser.address}
              />
            )}
          </div>
        </section>

        <section>
          <SectionTitle title={t('account_info')} />
          <div className="surface-card rounded-[20px] border border-[#181314]/5 divide-y divide-[#181314]/6 mt-3">
            <InfoRow
              icon={<BadgeCheck className="w-5 h-5 text-[#C81E2B]" />}
              label={t('role')}
              value={roleLabel(language, currentUser.accessRole)}
            />
            <InfoRow
              icon={<Calendar className="w-5 h-5 text-[#C81E2B]" />}
              label={t('joined')}
              value={formatShortDate(currentUser.createdAt, language)}
            />
            <InfoRow
              icon={<CheckCircle2 className="w-5 h-5 text-[#C81E2B]" />}
              label={t('account_status')}
              value={currentUser.active ? t('active') : t('inactive')}
              valueClass={currentUser.active ? 'text-[#15803D] font-semibold' : 'text-[#C81E2B] font-semibold'}
            />
          </div>
        </section>

        <div className="space-y-3 pt-1">
          <PWAInstallButton />

          {isFirebaseMode && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isSyncingFirestore}
                onClick={async () => {
                  await refreshFromFirestore();
                  showToast(
                    language === 'bn' ? 'তথ্য হালনাগাদ হয়েছে।' : 'Data refreshed from Firestore.',
                    'success',
                  );
                }}
                className="h-11 rounded-xl border border-[#BDBDBD] bg-white hover:bg-[#FAFAFA] text-[#212121] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncingFirestore ? 'animate-spin' : ''}`} />
                <span>{language === 'bn' ? 'রিফ্রেশ' : 'Refresh Data'}</span>
              </button>
              {isBootstrappedAdmin && (
                <button
                  type="button"
                  disabled={seeding || isSyncingFirestore}
                  onClick={async () => {
                    setSeeding(true);
                    const res = await seedFirestore();
                    setSeeding(false);
                    if (res.ok) {
                      showToast(
                        language === 'bn'
                          ? 'প্রাথমিক তথ্য Firestore-এ সংরক্ষিত হয়েছে।'
                          : 'Starter data seeded to Firestore.',
                        'success',
                      );
                    } else {
                      showToast(res.error ?? t('operation_failed'), 'error');
                    }
                  }}
                  className="h-11 rounded-xl border border-[#43A047] bg-white hover:bg-[#E8F5E9] text-[#2E7D32] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <Database className="w-4 h-4" />
                  <span>
                    {seeding
                      ? t('loading')
                      : language === 'bn'
                        ? 'প্রাথমিক তথ্য যোগ করুন'
                        : 'Seed Starter Data'}
                  </span>
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={openEdit}
            className="w-full h-[52px] rounded-xl crimson-hero-bg hover:brightness-105 text-white font-bold text-base inline-flex items-center justify-center gap-2 transition-all active:scale-[0.985] shadow-[0_10px_24px_-10px_rgba(143,17,27,0.65)] cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
            <span>{t('edit_profile')}</span>
          </button>

          {/* Segmented Language Selector */}
          <div className="grid grid-cols-2 p-1 rounded-xl border border-[#181314]/10 bg-white">
            <button
              type="button"
              onClick={() => setLanguage('bn')}
              className={`h-10 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                language === 'bn'
                  ? 'bg-[#FDE8EA] text-[#8F111B]'
                  : 'text-[#635B5C] hover:text-[#181314]'
              }`}
            >
              {t('bangla')}
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`h-10 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                language === 'en'
                  ? 'bg-[#FDE8EA] text-[#8F111B]'
                  : 'text-[#635B5C] hover:text-[#181314]'
              }`}
            >
              {t('english')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="w-full h-[52px] rounded-xl border border-[#C81E2B]/40 bg-white text-[#C81E2B] hover:bg-[#FDE8EA]/50 font-bold text-base inline-flex items-center justify-center gap-2 transition-all active:scale-[0.985] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('logout')}</span>
          </button>
        </div>
      </main>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#212121]">{t('edit_profile')}</h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="p-1.5 text-[#757575] hover:text-[#212121] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <ModalInput label={t('name')} value={name} onChange={setName} />
              <div className="rounded-xl bg-[#FAFAFA] border border-[#BDBDBD]/60 px-3.5 py-2.5">
                <p className="text-xs text-[#757575]">{t('phone')}</p>
                <p className="text-sm font-mono tabular-nums text-[#212121]">{currentUser.phone}</p>
              </div>
              <ModalInput label={t('email')} value={email} onChange={setEmail} />
              <ModalInput label={t('blood_group')} value={bloodGroup} onChange={setBloodGroup} />
              <ModalInput label={t('profession')} value={profession} onChange={setProfession} />
              <ModalInput label={t('address')} value={address} onChange={setAddress} />
              <ModalInput
                label={t('preferred_language')}
                value={preferredLanguage}
                onChange={setPreferredLanguage}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-[#757575] hover:bg-[#FAFAFA] cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#E53935] text-white text-sm font-bold hover:bg-[#B71C1C] cursor-pointer"
                >
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Logout Confirm Modal */}
      {logoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-5 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-[#212121]">{t('logout')}</h3>
            <p className="text-sm text-[#757575]">{t('logout_confirm')}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLogoutOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-[#757575] hover:bg-[#FAFAFA] cursor-pointer"
              >
                {t('no')}
              </button>
              <button
                type="button"
                onClick={logout}
                className="px-4 py-2 rounded-xl text-sm font-bold text-[#E53935] hover:bg-[#FFCDD2]/30 cursor-pointer"
              >
                {t('yes')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const SectionTitle: React.FC<{ title: string }> = ({ title }) => (
  <h3 className="text-base font-bold text-[#181314] tracking-tight px-1">{title}</h3>
);

const InfoRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
  valueClass?: string;
}> = ({ icon, label, value, mono, valueClass }) => (
  <div className="px-4 py-3.5 flex items-center gap-3.5">
    <div className="shrink-0">{icon}</div>
    <div className="min-w-0">
      <p className="text-xs text-[#757575]">{label}</p>
      <p
        className={`text-sm font-medium ${mono ? 'font-mono tabular-nums' : ''} ${
          valueClass ?? 'text-[#212121]'
        } break-words`}
      >
        {value}
      </p>
    </div>
  </div>
);

const ModalInput: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
}> = ({ label, value, onChange }) => (
  <div>
    <label className="block text-xs font-medium text-[#757575] mb-1">{label}</label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-[#BDBDBD] px-3.5 py-2.5 text-sm text-[#212121] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20"
    />
  </div>
);
