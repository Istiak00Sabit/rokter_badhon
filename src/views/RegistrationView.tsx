import React, { useMemo, useState } from 'react';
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
  const { t, language, submitRegistration, findRegistrationByPhone } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [profession, setProfession] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [selectedLocality, setSelectedLocality] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [messageKey, setMessageKey] = useState<string | null>(null);
  const [submittedRequest, setSubmittedRequest] = useState<RegistrationRequestModel | null>(null);

  const areas = useMemo(() => getLocationAreas(language), [language]);
  const localities = useMemo(
    () => (selectedArea ? getLocalitiesForArea(selectedArea) : []),
    [selectedArea],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessageKey(null);

    const normalized = tryNormalizePhone(phone);
    if (!name.trim() || !normalized || !selectedArea || !selectedLocality) {
      setMessageKey('registration_invalid');
      return;
    }
    if (email.trim() && !isValidEmail(email.trim())) {
      setMessageKey('registration_invalid');
      return;
    }
    if (password.length < 6 || password !== confirmPassword) {
      setMessageKey('registration_invalid');
      return;
    }

    const res = submitRegistration({
      name,
      phone,
      email: email.trim() || null,
      bloodGroup: bloodGroup || null,
      profession: profession.trim() || null,
      address: address.trim() || null,
      union: selectedArea,
      village: selectedLocality,
    });

    if (res.ok && res.request) {
      setSubmittedRequest(res.request);
      setMessageKey('registration_submitted');
    } else {
      setMessageKey(res.errorKey ?? 'registration_invalid');
    }
  };

  const handleRefreshStatus = () => {
    if (!submittedRequest) return;
    const latest = findRegistrationByPhone(submittedRequest.phone);
    if (latest) {
      setSubmittedRequest(latest);
    } else {
      setMessageKey('status_unavailable');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
      <PageHeader
        title={t('register')}
        showBack
        onBack={onBack}
        right={<LanguageSwitch onPrimary />}
      />

      <main className="flex-1 w-full max-w-xl mx-auto px-5 py-6">
        {submittedRequest ? (
          <div className="bg-white rounded-2xl border border-[#E53935]/15 p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-[#212121]">
              {t('request_status')}: {t(`status.${submittedRequest.status}`)}
            </h2>
            <p className="text-sm text-[#757575]">{messageKey ? t(messageKey) : ''}</p>
            <div className="rounded-xl bg-[#FAFAFA] border border-[#BDBDBD]/40 p-4 text-sm space-y-1.5">
              <p>
                <span className="text-[#757575]">{t('name')}: </span>
                <span className="font-medium text-[#212121]">{submittedRequest.name}</span>
              </p>
              <p>
                <span className="text-[#757575]">{t('phone')}: </span>
                <span className="font-mono tabular-nums text-[#212121]">{submittedRequest.phone}</span>
              </p>
              <p>
                <span className="text-[#757575]">{t('union_or_municipality')}: </span>
                <span className="text-[#212121]">
                  {submittedRequest.union ? areaLabel(submittedRequest.union, language) : ''}
                </span>
              </p>
              <p>
                <span className="text-[#757575]">{t('village')}: </span>
                <span className="text-[#212121]">{submittedRequest.village}</span>
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleRefreshStatus}
                className="flex-1 h-11 rounded-xl border border-[#E53935] text-[#E53935] font-semibold hover:bg-[#FFCDD2]/20 transition-colors cursor-pointer"
              >
                {t('refresh_status')}
              </button>
              <button
                type="button"
                onClick={onBack}
                className="flex-1 h-11 rounded-xl bg-[#E53935] text-white font-semibold hover:bg-[#B71C1C] transition-colors cursor-pointer"
              >
                {t('login')}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <InputField label={t('name')} value={name} onChange={setName} required />
            <InputField label={t('phone')} value={phone} onChange={setPhone} type="tel" placeholder="01XXXXXXXXX" required />
            <InputField label={t('email')} value={email} onChange={setEmail} type="email" />

            <div>
              <label className="block text-sm font-medium text-[#212121] mb-1">
                {t('blood_group')}
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#BDBDBD] px-4 py-3 text-[#212121] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20"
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
              <label className="block text-sm font-medium text-[#212121] mb-1">
                {t('union_or_municipality')} *
              </label>
              <select
                value={selectedArea}
                onChange={(e) => {
                  setSelectedArea(e.target.value);
                  setSelectedLocality('');
                }}
                className="w-full rounded-xl bg-white border border-[#BDBDBD] px-4 py-3 text-[#212121] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20"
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
              <label className="block text-sm font-medium text-[#212121] mb-1">
                {isMunicipality(selectedArea) ? t('mahalla') : t('village')} *
              </label>
              <select
                value={selectedLocality}
                disabled={!selectedArea}
                onChange={(e) => setSelectedLocality(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#BDBDBD] px-4 py-3 text-[#212121] disabled:bg-gray-100 disabled:text-[#757575] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20"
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
            <InputField label={t('password')} value={password} onChange={setPassword} type="password" required />
            <InputField
              label={t('confirm_password')}
              value={confirmPassword}
              onChange={setConfirmPassword}
              type="password"
              required
            />

            {messageKey && (
              <div className="rounded-xl bg-[#FFCDD2] px-4 py-3 text-sm text-[#B71C1C]">
                {t(messageKey)}
              </div>
            )}

            <button
              type="submit"
              className="w-full h-[52px] rounded-xl bg-[#E53935] hover:bg-[#B71C1C] text-white font-bold text-base transition-colors cursor-pointer mt-2"
            >
              {t('register')}
            </button>

            <div className="text-center text-sm pt-2">
              <span className="text-[#212121]">{t('already_registered')}</span>{' '}
              <button
                type="button"
                onClick={onBack}
                className="font-semibold text-[#E53935] hover:underline cursor-pointer"
              >
                {t('login')}
              </button>
            </div>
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
    <label className="block text-sm font-medium text-[#212121] mb-1">
      {label}
      {required ? ' *' : ''}
    </label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl bg-white border border-[#BDBDBD] px-4 py-3 text-[#212121] placeholder:text-[#BDBDBD] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20"
    />
  </div>
);
