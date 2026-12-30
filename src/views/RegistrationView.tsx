import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { BLOOD_GROUPS } from '../lib/constants';
import { areaLabel, getLocalitiesForArea, getLocationAreas, isMunicipality } from '../lib/ghatailLocations';
import { isValidEmail, tryNormalizePhone } from '../lib/authIdentity';
import type { RegistrationRequestModel } from '../types/models';

interface RegistrationViewProps {
  onBack: () => void;
}

export const RegistrationView: React.FC<RegistrationViewProps> = ({ onBack }) => {
  const {
    t,
    language,
    firebaseUser,
    unlinkedRegistration,
    refreshUnlinkedSession,
    logout,
    submitRegistration,
    findRegistrationByPhone,
    showToast,
  } = useApp();

  const [name, setName] = useState(firebaseUser?.displayName ?? '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(firebaseUser?.email ?? '');
  const [bloodGroup, setBloodGroup] = useState('');
  const [profession, setProfession] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [selectedLocality, setSelectedLocality] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [messageText, setMessageText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [localSubmitted, setLocalSubmitted] = useState<RegistrationRequestModel | null>(null);

  const isGooglePending = Boolean(firebaseUser);
  const submittedRequest = unlinkedRegistration ?? localSubmitted;

  const areas = useMemo(() => getLocationAreas(language), [language]);
  const localities = useMemo(
    () => (selectedArea ? getLocalitiesForArea(selectedArea) : []),
    [selectedArea],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessageText(null);

    const normalized = tryNormalizePhone(phone);
    if (!name.trim() || !normalized || !selectedArea || !selectedLocality) {
      setMessageText(t('registration_invalid'));
      return;
    }
    if (email.trim() && !isValidEmail(email.trim())) {
      setMessageText(t('registration_invalid'));
      return;
    }
    if (!isGooglePending && (password.length < 6 || password !== confirmPassword)) {
      setMessageText(t('registration_invalid'));
      return;
    }

    setSubmitting(true);
    const res = await submitRegistration({
      name,
      phone,
      email: email.trim() || null,
      bloodGroup: bloodGroup || null,
      profession: profession.trim() || null,
      address: address.trim() || null,
      union: selectedArea,
      village: selectedLocality,
    });
    setSubmitting(false);

    if (res.ok && res.request) {
      setLocalSubmitted(res.request);
      setMessageText(t('registration_submitted'));
    } else {
      setMessageText(res.error ?? t(res.errorKey ?? 'registration_invalid'));
    }
  };

  const handleRefreshStatus = async () => {
    setChecking(true);
    if (isGooglePending) {
      const admitted = await refreshUnlinkedSession();
      setChecking(false);
      if (admitted) {
        showToast(
          language === 'bn' ? 'আপনার অ্যাকাউন্ট অনুমোদিত হয়েছে!' : 'Your account has been approved!',
          'success',
        );
      } else {
        showToast(
          language === 'bn' ? 'এখনও অপেক্ষমাণ আছে।' : 'Still pending admin approval.',
          'info',
        );
      }
      return;
    }
    if (submittedRequest) {
      const latest = findRegistrationByPhone(submittedRequest.phone);
      if (latest) {
        setLocalSubmitted(latest);
      } else {
        setMessageText(t('status_unavailable'));
      }
    }
    setChecking(false);
  };

  return (
    <div className="min-h-screen bg-[#F7F4F3] flex flex-col">
      <PageHeader
        title={t('register')}
        showBack={!isGooglePending}
        onBack={onBack}
        right={
          <div className="flex items-center gap-2">
            <LanguageSwitch onPrimary />
            {isGooglePending && (
              <button
                type="button"
                onClick={logout}
                aria-label={t('logout')}
                className="h-8 px-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('logout')}</span>
              </button>
            )}
          </div>
        }
      />

      <main className="flex-1 w-full max-w-xl mx-auto px-5 py-6">
        {isGooglePending && !submittedRequest && (
          <div className="mb-4 rounded-2xl bg-white border border-[#C81E2B]/20 p-4 flex items-start gap-3 shadow-sm">
            <ShieldCheck className="w-5 h-5 text-[#C81E2B] shrink-0 mt-0.5" />
            <div className="text-xs text-[#635B5C] leading-relaxed min-w-0">
              <p className="font-bold text-[#181314] text-sm">
                {language === 'bn'
                  ? 'Google অ্যাকাউন্ট যুক্ত করতে নিচের তথ্য দিন'
                  : 'Complete your registration to request access'}
              </p>
              <p className="mt-1">
                {language === 'bn'
                  ? 'জমা দেওয়ার পর অ্যাডমিন অনুমোদন করলে আপনি সরাসরি অ্যাপে প্রবেশ করতে পারবেন।'
                  : 'Once approved by the admin, you can sign in directly with this Google account.'}
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-[#181314] break-all">
                UID: {firebaseUser?.uid}
              </p>
            </div>
          </div>
        )}

        {submittedRequest ? (
          <div className="surface-card rounded-[24px] border border-[#C81E2B]/15 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  submittedRequest.status === 'approved'
                    ? 'bg-[#F0FDF4] text-[#15803D]'
                    : 'bg-[#FFF7ED] text-[#C2410C]'
                }`}
              >
                {submittedRequest.status === 'approved' ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : (
                  <Clock className="w-6 h-6" />
                )}
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#181314]">
                  {t('request_status')}: {t(`status.${submittedRequest.status}`)}
                </h2>
                <p className="text-xs text-[#635B5C]">
                  {messageText ??
                    (submittedRequest.status === 'pending'
                      ? language === 'bn'
                        ? 'অ্যাডমিন অনুমোদনের জন্য অপেক্ষমাণ।'
                        : 'Waiting for admin approval.'
                      : '')}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#F7F4F3] border border-[#181314]/8 p-4 text-sm space-y-1.5">
              <p>
                <span className="text-[#635B5C]">{t('name')}: </span>
                <span className="font-semibold text-[#181314]">{submittedRequest.name}</span>
              </p>
              <p>
                <span className="text-[#635B5C]">{t('phone')}: </span>
                <span className="font-mono tabular-nums text-[#181314]">{submittedRequest.phone}</span>
              </p>
              {submittedRequest.union && (
                <p>
                  <span className="text-[#635B5C]">{t('union_or_municipality')}: </span>
                  <span className="text-[#181314]">
                    {areaLabel(submittedRequest.union, language)}
                  </span>
                </p>
              )}
              {submittedRequest.village && (
                <p>
                  <span className="text-[#635B5C]">{t('village')}: </span>
                  <span className="text-[#181314]">{submittedRequest.village}</span>
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={checking}
                onClick={handleRefreshStatus}
                className="flex-1 h-11 rounded-xl border border-[#C81E2B]/40 text-[#C81E2B] font-semibold hover:bg-[#FDE8EA]/50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                <span>{t('refresh_status')}</span>
              </button>
              <button
                type="button"
                onClick={isGooglePending ? logout : onBack}
                className="flex-1 h-11 rounded-xl crimson-hero-bg text-white font-semibold hover:brightness-105 transition-all cursor-pointer"
              >
                {isGooglePending ? t('logout') : t('login')}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="surface-card rounded-[24px] p-5 sm:p-6 border border-[#181314]/5 space-y-3.5">
            <InputField label={t('name')} value={name} onChange={setName} required />
            <InputField label={t('phone')} value={phone} onChange={setPhone} type="tel" placeholder="01XXXXXXXXX" required />
            <InputField label={t('email')} value={email} onChange={setEmail} type="email" />

            <div>
              <label className="block text-sm font-medium text-[#181314] mb-1">
                {t('blood_group')}
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#181314]/15 px-4 py-3 text-[#181314] focus:outline-none focus:border-[#C81E2B] focus:ring-2 focus:ring-[#C81E2B]/15"
              >
                <option value="">—</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <InputField label={t('profession')} value={profession} onChange={setProfession} />

            <div>
              <label className="block text-sm font-medium text-[#181314] mb-1">
                {t('union_or_municipality')} *
              </label>
              <select
                value={selectedArea}
                onChange={(e) => {
                  setSelectedArea(e.target.value);
                  setSelectedLocality('');
                }}
                className="w-full rounded-xl bg-white border border-[#181314]/15 px-4 py-3 text-[#181314] focus:outline-none focus:border-[#C81E2B] focus:ring-2 focus:ring-[#C81E2B]/15"
              >
                <option value="">—</option>
                {areas.map((area) => (
                  <option key={area} value={area}>
                    {areaLabel(area, language)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#181314] mb-1">
                {isMunicipality(selectedArea) ? t('mahalla') : t('village')} *
              </label>
              <select
                value={selectedLocality}
                disabled={!selectedArea}
                onChange={(e) => setSelectedLocality(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#181314]/15 px-4 py-3 text-[#181314] disabled:bg-gray-100 disabled:text-[#635B5C] focus:outline-none focus:border-[#C81E2B] focus:ring-2 focus:ring-[#C81E2B]/15"
              >
                <option value="">—</option>
                {localities.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <InputField label={t('address')} value={address} onChange={setAddress} />
            {!isGooglePending && (
              <>
                <InputField label={t('password')} value={password} onChange={setPassword} type="password" required />
                <InputField
                  label={t('confirm_password')}
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  type="password"
                  required
                />
              </>
            )}

            {messageText && (
              <div className="rounded-xl bg-[#FDE8EA] px-4 py-3 text-sm text-[#8F111B]">
                {messageText}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-[52px] rounded-xl crimson-hero-bg hover:brightness-105 text-white font-bold text-base transition-all cursor-pointer mt-2 disabled:opacity-60"
            >
              {submitting ? t('loading') : t('register')}
            </button>

            {!isGooglePending && (
              <div className="text-center text-sm pt-2">
                <span className="text-[#181314]">{t('already_registered')}</span>{' '}
                <button
                  type="button"
                  onClick={onBack}
                  className="font-semibold text-[#C81E2B] hover:underline cursor-pointer"
                >
                  {t('login')}
                </button>
              </div>
            )}
          </form>
        )}
      </main>
    </div>
  );
};

interface InputFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}

const InputField: React.FC<InputFieldProps> = ({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required,
}) => (
  <div>
    <label className="block text-sm font-medium text-[#181314] mb-1">
      {label}
      {required ? ' *' : ''}
    </label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl bg-white border border-[#181314]/15 px-4 py-3 text-[#181314] placeholder:text-[#635B5C]/50 focus:outline-none focus:border-[#C81E2B] focus:ring-2 focus:ring-[#C81E2B]/15"
    />
  </div>
);
