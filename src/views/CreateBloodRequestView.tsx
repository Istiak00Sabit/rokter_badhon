import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { BLOOD_GROUPS } from '../lib/constants';

export const CreateBloodRequestView: React.FC = () => {
  const { t, createBloodRequest, goBack, showToast } = useApp();
  const [bloodGroup, setBloodGroup] = useState<string>(BLOOD_GROUPS[0]);
  const [patientName, setPatientName] = useState('');
  const [hospital, setHospital] = useState('');
  const [location, setLocation] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [requiredDate, setRequiredDate] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createBloodRequest({
      bloodGroup,
      patientName: patientName.trim() || null,
      hospital,
      location,
      contactName,
      contactPhone,
      requiredAt: requiredDate ? new Date(requiredDate).toISOString() : null,
    });
    if (res.ok) {
      showToast(t(res.messageKey), 'success');
      goBack();
    } else {
      showToast(t(res.messageKey), 'error');
    }
  };

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader title={t('new_blood_request')} showBack />

      <main className="w-full max-w-xl mx-auto px-4 lg:px-8 py-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#212121] mb-1">
              {t('blood_group')} *
            </label>
            <select
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="w-full rounded-2xl bg-white border border-[#BDBDBD] px-4 py-3.5 text-[#212121] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20"
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>

          <TextField label={t('patient_name_optional')} value={patientName} onChange={setPatientName} />
          <TextField label={`${t('hospital')} *`} value={hospital} onChange={setHospital} required />
          <TextField label={`${t('location')} *`} value={location} onChange={setLocation} required />
          <TextField label={`${t('contact_name')} *`} value={contactName} onChange={setContactName} required />
          <TextField
            label={`${t('contact_phone')} *`}
            value={contactPhone}
            onChange={setContactPhone}
            type="tel"
            placeholder="01XXXXXXXXX"
            required
          />

          <div>
            <label className="block text-sm font-medium text-[#212121] mb-1">
              {t('choose_date')}
            </label>
            <input
              type="date"
              value={requiredDate}
              onChange={(e) => setRequiredDate(e.target.value)}
              className="w-full rounded-2xl bg-white border border-[#BDBDBD] px-4 py-3.5 text-[#212121] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20"
            />
            {!requiredDate && (
              <p className="text-xs text-[#757575] mt-1">{t('time_not_specified')}</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full h-[52px] mt-2 rounded-2xl bg-[#E53935] hover:bg-[#B71C1C] text-white font-bold text-base transition-colors cursor-pointer"
          >
            {t('submit_request')}
          </button>
        </form>
      </main>
    </div>
  );
};

const TextField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}> = ({ label, value, onChange, type = 'text', placeholder, required }) => (
  <div>
    <label className="block text-sm font-medium text-[#212121] mb-1">{label}</label>
    <input
      type={type}
      value={value}
      required={required}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-2xl bg-white border border-[#BDBDBD] px-4 py-3.5 text-[#212121] placeholder:text-[#BDBDBD] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20"
    />
  </div>
);
