import React, { useMemo, useState } from 'react';
import {
  Info,
  User as UserIcon,
  Phone,
  Droplet,
  MapPin,
  Home,
  Briefcase,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import {
  BLOOD_GROUPS,
  GENDERS,
  getDistrictDisplay,
  getUpazilaDisplay,
} from '../lib/constants';
import {
  areaLabel,
  getLocalitiesForArea,
  getLocationAreas,
  isMunicipality,
} from '../lib/ghatailLocations';
import { genderLabel } from '../lib/translations';

interface AddDonorViewProps {
  editingDonorId?: string;
}

export const AddDonorView: React.FC<AddDonorViewProps> = ({ editingDonorId }) => {
  const { donors, t, language, submitDonor, updateDonor, goBack, showToast } = useApp();
  const existing = editingDonorId ? donors.find((d) => d.id === editingDonorId) : undefined;
  const isEditing = !!existing;

  const [name, setName] = useState(existing?.name ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [bloodGroup, setBloodGroup] = useState(existing?.bloodGroup ?? '');
  const [gender, setGender] = useState(existing?.gender ?? '');
  const [union, setUnion] = useState(existing?.union ?? '');
  const [village, setVillage] = useState(existing?.village ?? '');
  const [profession, setProfession] = useState(existing?.profession ?? '');
  const [saving, setSaving] = useState(false);

  const areas = useMemo(() => getLocationAreas(language), [language]);
  const localities = useMemo(() => (union ? getLocalitiesForArea(union) : []), [union]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const payload = { name, phone, bloodGroup, gender, village, union, profession };
    const result = isEditing && editingDonorId
      ? updateDonor(editingDonorId, payload)
      : submitDonor(payload);
    setSaving(false);

    if (result.ok) {
      showToast(t(result.messageKey), 'success');
      goBack();
    } else {
      showToast(t(result.messageKey), 'error');
    }
  };

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader title={isEditing ? t('edit_donor') : t('add_donor')} showBack />

      <main className="w-full max-w-2xl mx-auto px-4 lg:px-8 py-5 pb-12">
        <div className="rounded-xl bg-[#FFCDD2] border border-[#E53935]/30 p-3.5 flex items-start gap-2.5 mb-5">
          <Info className="w-5 h-5 text-[#E53935] shrink-0 mt-0.5" />
          <p className="text-[13px] text-[#B71C1C] leading-snug">{t('donor_form_note')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <SectionTitle title={t('personal_info')} />

          <FormField
            icon={<UserIcon className="w-5 h-5 text-[#E53935]" />}
            label={`${t('full_name')} *`}
            placeholder={t('enter_name')}
            value={name}
            onChange={setName}
          />

          <FormField
            icon={<Phone className="w-5 h-5 text-[#E53935]" />}
            label={`${t('phone_number')} *`}
            placeholder="01XXXXXXXXX"
            value={phone}
            onChange={setPhone}
            type="tel"
            readOnly={isEditing}
            note={isEditing ? t('donor_phone_change_locked') : undefined}
          />

          <div>
            <label className="block text-sm font-medium text-[#212121] mb-1">
              {t('blood_group')} *
            </label>
            <div className="relative">
              <Droplet className="w-5 h-5 text-[#E53935] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#BDBDBD] pl-11 pr-4 py-3 text-[#212121] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20"
              >
                <option value="">—</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#212121] mb-1">
              {t('gender')} *
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full rounded-xl bg-white border border-[#BDBDBD] px-4 py-3 text-[#212121] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20"
            >
              <option value="">—</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {genderLabel(language, g)}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2">
            <SectionTitle title={t('address')} />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#212121] mb-1">
              {t('union_or_municipality')}
            </label>
            <div className="relative">
              <MapPin className="w-5 h-5 text-[#E53935] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={union}
                onChange={(e) => {
                  setUnion(e.target.value);
                  setVillage('');
                }}
                className="w-full rounded-xl bg-white border border-[#BDBDBD] pl-11 pr-4 py-3 text-[#212121] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20"
              >
                <option value="">—</option>
                {areas.map((area) => (
                  <option key={area} value={area}>
                    {areaLabel(area, language)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#212121] mb-1">
              {isMunicipality(union) ? t('mahalla') : t('village')}
            </label>
            <div className="relative">
              <Home className="w-5 h-5 text-[#E53935] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={village}
                disabled={!union}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#BDBDBD] pl-11 pr-4 py-3 text-[#212121] disabled:bg-gray-100 disabled:text-[#757575] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20"
              >
                <option value="">—</option>
                {localities.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#FAFAFA] border border-[#BDBDBD] px-4 py-2.5">
              <p className="text-[11px] text-[#757575]">{t('upazila')}</p>
              <p className="text-sm font-medium text-[#212121]">{getUpazilaDisplay(language)}</p>
            </div>
            <div className="rounded-xl bg-[#FAFAFA] border border-[#BDBDBD] px-4 py-2.5">
              <p className="text-[11px] text-[#757575]">{t('district')}</p>
              <p className="text-sm font-medium text-[#212121]">{getDistrictDisplay(language)}</p>
            </div>
          </div>

          <FormField
            icon={<Briefcase className="w-5 h-5 text-[#E53935]" />}
            label={t('profession')}
            placeholder={t('enter_profession_optional')}
            value={profession}
            onChange={setProfession}
          />

          <button
            type="submit"
            disabled={saving}
            className="w-full h-[52px] mt-4 rounded-xl bg-[#E53935] hover:bg-[#B71C1C] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <UserPlus className="w-5 h-5" />
            <span>{isEditing ? t('save_information') : t('add_donor')}</span>
          </button>
        </form>
      </main>
    </div>
  );
};

const SectionTitle: React.FC<{ title: string }> = ({ title }) => (
  <div className="flex items-center gap-2">
    <span className="w-1 h-[18px] rounded-sm bg-[#E53935]" aria-hidden="true" />
    <h2 className="text-base font-bold text-[#212121]">{title}</h2>
  </div>
);

const FormField: React.FC<{
  icon: React.ReactNode;
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  readOnly?: boolean;
  note?: string;
}> = ({ icon, label, placeholder, value, onChange, type = 'text', readOnly, note }) => (
  <div>
    <label className="block text-sm font-medium text-[#212121] mb-1">{label}</label>
    <div className="relative">
      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">{icon}</div>
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-xl border border-[#BDBDBD] pl-11 pr-4 py-3 text-[#212121] placeholder:text-[#BDBDBD] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20 ${
          readOnly ? 'bg-gray-100 text-[#757575]' : 'bg-white'
        }`}
      />
    </div>
    {note && <p className="text-xs text-[#757575] mt-1">{note}</p>}
  </div>
);
