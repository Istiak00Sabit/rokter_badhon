import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  Settings2,
  X,
  UserPlus,
  KeyRound,
  Upload,
  Loader2,
  Users,
  Copy,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { BLOOD_GROUPS } from '../lib/constants';
import { formatCount } from '../lib/dateFormatter';
import { roleLabel } from '../lib/translations';
import { sanitizeImageUrl } from '../lib/urlSecurity';
import { uploadImageFile } from '../lib/imageUpload';
import committeeRaw from '../data/committee_2025_2027.json';
import type { AccessRole, OfficialCommitteeRow, UserModel } from '../types/models';

const ASSIGNABLE_ROLES: AccessRole[] = [
  'member',
  'committee',
  'executive',
  'leader',
  'developer_admin',
];

const OFFICIAL_ROWS = committeeRaw as OfficialCommitteeRow[];

interface BulkResultRow {
  serial: number;
  name: string;
  position: string;
  phone: string;
  role: AccessRole;
  password: string;
  status: 'created' | 'exists' | 'failed';
  note?: string;
}

function generateTempPassword(length = 8): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const buf = new Uint32Array(length);
  crypto.getRandomValues(buf);
  return Array.from(buf, (n) => alphabet[n % alphabet.length]).join('');
}

export const MemberListView: React.FC = () => {
  const {
    directory,
    users,
    canManageAdmin,
    updateUserAccess,
    createMemberLogin,
    refreshFromFirestore,
    showToast,
    t,
    language,
  } = useApp();

  const [query, setQuery] = useState('');
  const [editingUser, setEditingUser] = useState<UserModel | null>(null);
  const [editRole, setEditRole] = useState<AccessRole>('member');
  const [editActive, setEditActive] = useState(true);
  const [editLoginEnabled, setEditLoginEnabled] = useState(true);
  const [editPhotoUrl, setEditPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Create / Set Phone + Password Login modal state
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [existingUserId, setExistingUserId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newBloodGroup, setNewBloodGroup] = useState('');
  const [newProfession, setNewProfession] = useState('');
  const [newRole, setNewRole] = useState<AccessRole>('member');
  const [creatingLogin, setCreatingLogin] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Bulk 51 Committee Login modal state
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkMode, setBulkMode] = useState<'random' | 'shared'>('random');
  const [sharedPassword, setSharedPassword] = useState('');
  const [bulkRunning, setBulkRunning] = useState(false);
  const [bulkProgress, setBulkProgress] = useState(0);
  const [bulkResults, setBulkResults] = useState<BulkResultRow[] | null>(null);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const active = useMemo(
    () => (canManageAdmin && users.length > 0 ? users : directory.filter((m) => m.active)),
    [canManageAdmin, users, directory],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return active;
    return active.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        (m.profession?.toLowerCase().includes(q) ?? false) ||
        (m.bloodGroup?.toLowerCase().includes(q) ?? false),
    );
  }, [active, query]);

  const openManage = (id: string) => {
    const full = users.find((u) => u.id === id);
    if (!full) return;
    setEditingUser(full);
    setEditRole(full.accessRole);
    setEditActive(full.active);
    setEditLoginEnabled(full.loginEnabled);
    setEditPhotoUrl(full.photoUrl ?? '');
  };

  const openCreateLoginModal = (member?: UserModel) => {
    setLoginError(null);
    if (member) {
      setExistingUserId(member.id);
      setNewName(member.name);
      setNewPhone(member.phone);
      setNewBloodGroup(member.bloodGroup ?? '');
      setNewProfession(member.profession ?? '');
      setNewRole(member.accessRole);
    } else {
      setExistingUserId(null);
      setNewName('');
      setNewPhone('');
      setNewBloodGroup('');
      setNewProfession('');
      setNewRole('member');
    }
    setNewPassword('');
    setLoginModalOpen(true);
  };

  const handleEditPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    const res = await uploadImageFile(file);
    setUploadingPhoto(false);
    if (res.ok && res.url) {
      setEditPhotoUrl(res.url);
      showToast(language === 'bn' ? 'ছবি আপলোড হয়েছে।' : 'Photo uploaded.', 'success');
    } else {
      showToast(res.error ?? t('operation_failed'), 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSaving(true);
    const res = await updateUserAccess(editingUser.id, {
      accessRole: editRole,
      active: editActive,
      loginEnabled: editLoginEnabled,
      photoUrl: editPhotoUrl.trim() || null,
    });
    setSaving(false);
    if (res.ok) {
      showToast(
        language === 'bn' ? 'সদস্যের রোল ও তথ্য হালনাগাদ হয়েছে।' : 'Member access updated.',
        'success',
      );
      setEditingUser(null);
    } else {
      showToast(res.error ?? t('operation_failed'), 'error');
    }
  };

  const handleCreateLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setCreatingLogin(true);
    const res = await createMemberLogin({
      existingUserId,
      name: newName,
      phone: newPhone,
      password: newPassword,
      bloodGroup: newBloodGroup || null,
      profession: newProfession.trim() || null,
      accessRole: newRole,
    });
    setCreatingLogin(false);
    if (res.ok) {
      showToast(
        language === 'bn'
          ? 'ফোন নম্বর ও পাসওয়ার্ড দিয়ে লগইন তৈরি হয়েছে।'
          : 'Phone & password login created.',
        'success',
      );
      setLoginModalOpen(false);
    } else {
      setLoginError(res.error ?? t('operation_failed'));
    }
  };

  const handleBulkProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkError(null);
    if (bulkMode === 'shared' && sharedPassword.trim().length < 6) {
      setBulkError(t('password_min_length'));
      return;
    }

    setBulkRunning(true);
    setBulkProgress(0);
    const rowsOut: BulkResultRow[] = [];

    for (let i = 0; i < OFFICIAL_ROWS.length; i += 1) {
      const row = OFFICIAL_ROWS[i];
      const serialStr = String(row.serial).padStart(3, '0');
      const targetUserId = `committee-2025-2027-${serialStr}`;
      const existingMatch = users.find((u) => u.id === targetUserId);
      const pass = bulkMode === 'random' ? generateTempPassword(8) : sharedPassword.trim();

      const res = await createMemberLogin(
        {
          existingUserId: existingMatch ? targetUserId : null,
          name: row.name,
          phone: row.phone,
          password: pass,
          bloodGroup: row.blood_group,
          profession: row.profession,
          accessRole: row.access_role,
        },
        { skipSync: true },
      );

      if (res.ok) {
        rowsOut.push({
          serial: row.serial,
          name: row.name,
          position: row.position,
          phone: row.phone,
          role: row.access_role,
          password: pass,
          status: 'created',
        });
      } else {
        const msg = res.error ?? '';
        const alreadyExists =
          msg.includes('already exists') || msg.includes('ইতোমধ্যেই');
        rowsOut.push({
          serial: row.serial,
          name: row.name,
          position: row.position,
          phone: row.phone,
          role: row.access_role,
          password: alreadyExists ? '—' : pass,
          status: alreadyExists ? 'exists' : 'failed',
          note: alreadyExists ? undefined : msg,
        });
      }
      setBulkProgress(i + 1);
    }

    await refreshFromFirestore();
    setBulkRunning(false);
    setBulkResults(rowsOut);
    const createdCount = rowsOut.filter((r) => r.status === 'created').length;
    showToast(
      language === 'bn'
        ? `${createdCount} জন সদস্যের নতুন লগইন তৈরি হয়েছে।`
        : `Created ${createdCount} new committee logins.`,
      'success',
    );
  };

  const formatBulkText = (rows: BulkResultRow[]) =>
    rows
      .map(
        (r) =>
          `${String(r.serial).padStart(2, '0')}. ${r.name} (${r.position}) | Phone: ${r.phone} | Pass: ${r.password} | Status: ${r.status}`,
      )
      .join('\n');

  const handleCopyBulk = () => {
    if (!bulkResults) return;
    navigator.clipboard?.writeText(formatBulkText(bulkResults)).catch(() => {});
    showToast(
      language === 'bn' ? 'সকল লগইন তথ্য কপি হয়েছে।' : 'Credentials copied to clipboard.',
      'success',
    );
  };

  const handleDownloadCsv = () => {
    if (!bulkResults) return;
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = 'Serial,Name,Position,Phone,Role,Password,Status';
    const lines = bulkResults.map((r) =>
      [r.serial, r.name, r.position, r.phone, r.role, r.password, r.status]
        .map((c) => esc(String(c)))
        .join(','),
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rokter_badhon_committee_logins.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col min-h-full bg-[#F7F4F3]">
      <PageHeader
        title={t('member_directory')}
        showBack
        right={
          <div className="flex items-center gap-2">
            {canManageAdmin && (
              <button
                type="button"
                onClick={() => openCreateLoginModal()}
                className="h-8 px-2.5 rounded-lg bg-white/18 hover:bg-white/28 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'নতুন লগইন' : 'New Login'}</span>
              </button>
            )}
            <span className="text-sm font-semibold tabular-nums">
              {formatCount(active.length, language)}
            </span>
          </div>
        }
      />

      <div className="bg-white border-b border-[#181314]/8 px-4 lg:px-8 py-3 space-y-2.5">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-[#C81E2B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('search_members')}
              className="w-full rounded-xl bg-[#F7F4F3] pl-11 pr-4 py-2.5 text-sm text-[#181314] placeholder:text-[#635B5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C81E2B]/20"
            />
          </div>
          {canManageAdmin && (
            <button
              type="button"
              onClick={() => {
                setBulkResults(null);
                setBulkError(null);
                setBulkProgress(0);
                setBulkOpen(true);
              }}
              className="h-10 px-4 rounded-xl bg-[#FDE8EA] hover:bg-[#C81E2B] text-[#8F111B] hover:text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>
                {language === 'bn' ? '৫১ কমিটির লগইন তৈরি করুন' : 'Bulk Create 51 Committee Logins'}
              </span>
            </button>
          )}
        </div>
      </div>

      <main className="w-full max-w-5xl mx-auto px-4 lg:px-8 py-5">
        {filtered.length === 0 ? (
          <div className="surface-card rounded-[20px] py-16 text-center text-sm text-[#635B5C]">
            {t('no_directory_entries')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((member) => {
              const fullUser = users.find((u) => u.id === member.id);
              const safePhoto = sanitizeImageUrl(member.photoUrl);
              return (
                <article
                  key={member.id}
                  className={`surface-card rounded-[18px] p-4 border flex items-center gap-3.5 ${
                    member.active ? 'border-[#181314]/6' : 'border-[#C81E2B]/25 opacity-75'
                  }`}
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#FDE8EA] text-[#C81E2B] font-bold flex items-center justify-center shrink-0 overflow-hidden">
                    {safePhoto ? (
                      <img
                        src={safePhoto}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : member.name ? (
                      member.name.slice(0, 1)
                    ) : (
                      '?'
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#181314] truncate">{member.name}</p>
                    {member.phone && (
                      <p className="text-xs font-mono tabular-nums text-[#635B5C]">{member.phone}</p>
                    )}
                    <p className="text-xs text-[#635B5C] truncate">
                      {[
                        fullUser ? roleLabel(language, fullUser.accessRole) : member.profession,
                        member.bloodGroup ? `${member.bloodGroup}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  {canManageAdmin && fullUser && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openCreateLoginModal(fullUser)}
                        aria-label={
                          language === 'bn' ? 'পাসওয়ার্ড লগইন তৈরি করুন' : 'Set phone login'
                        }
                        title={
                          language === 'bn' ? 'পাসওয়ার্ড লগইন তৈরি করুন' : 'Set phone login'
                        }
                        className="w-9 h-9 rounded-xl bg-[#F7F4F3] hover:bg-[#FDE8EA] text-[#635B5C] hover:text-[#C81E2B] flex items-center justify-center cursor-pointer"
                      >
                        <KeyRound className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openManage(member.id)}
                        aria-label={language === 'bn' ? 'রোল পরিবর্তন করুন' : 'Manage access'}
                        title={language === 'bn' ? 'রোল পরিবর্তন করুন' : 'Manage access'}
                        className="w-9 h-9 rounded-xl bg-[#F7F4F3] hover:bg-[#FDE8EA] text-[#635B5C] hover:text-[#C81E2B] flex items-center justify-center cursor-pointer"
                      >
                        <Settings2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Edit Role & Photo Modal */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#181314]">{editingUser.name}</h3>
                <p className="text-xs font-mono text-[#635B5C]">{editingUser.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-1.5 text-[#635B5C] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">{t('role')}</label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value as AccessRole)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm bg-white focus:border-[#C81E2B] focus:outline-none"
              >
                {ASSIGNABLE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {roleLabel(language, r)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-[#181314]">
                  {language === 'bn' ? 'প্রোফাইল ছবি' : 'Profile Photo'}
                </label>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleEditPhotoUpload(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => photoInputRef.current?.click()}
                  className="text-xs font-bold text-[#C81E2B] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  {uploadingPhoto ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{language === 'bn' ? 'আপলোড করুন' : 'Upload'}</span>
                </button>
              </div>
              <input
                type="url"
                placeholder="https://..."
                value={editPhotoUrl}
                onChange={(e) => setEditPhotoUrl(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2.5 text-sm text-[#181314] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editActive}
                  onChange={(e) => setEditActive(e.target.checked)}
                  className="w-4 h-4 accent-[#C81E2B]"
                />
                <span>{language === 'bn' ? 'অ্যাকাউন্ট সক্রিয় (Active)' : 'Account Active'}</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-[#181314] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editLoginEnabled}
                  onChange={(e) => setEditLoginEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#C81E2B]"
                />
                <span>
                  {language === 'bn' ? 'লগইন অনুমতি চালু (Login Enabled)' : 'Login Enabled'}
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-[#635B5C] hover:bg-[#F7F4F3] cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={saving || uploadingPhoto}
                className="px-5 py-2 rounded-xl crimson-hero-bg text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                {saving ? t('loading') : t('save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Single Phone + Password Login Modal */}
      {loginModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateLoginSubmit}
            className="bg-white rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#181314]">
                  {existingUserId
                    ? language === 'bn'
                      ? 'সদস্যের লগইন পাসওয়ার্ড সেট করুন'
                      : 'Set Member Login Credentials'
                    : language === 'bn'
                      ? 'নতুন ইউজার তৈরি করুন (ফোন + পাসওয়ার্ড)'
                      : 'Create User (Phone + Password)'}
                </h3>
                <p className="text-xs text-[#635B5C]">
                  {language === 'bn'
                    ? 'ব্যবহারকারী এই মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে সরাসরি লগইন করতে পারবেন।'
                    : 'The member can sign in directly using this phone number and password.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="p-1.5 text-[#635B5C] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">{t('name')}</label>
              <input
                type="text"
                required
                disabled={Boolean(existingUserId)}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm disabled:bg-[#F7F4F3] focus:border-[#C81E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">{t('phone')}</label>
              <input
                type="tel"
                required
                disabled={Boolean(existingUserId)}
                placeholder="01XXXXXXXXX"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm font-mono disabled:bg-[#F7F4F3] focus:border-[#C81E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181314] mb-1">
                {language === 'bn' ? 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)' : 'Password (min 6 chars)'}
              </label>
              <input
                type="text"
                required
                minLength={6}
                placeholder="••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm font-mono focus:border-[#C81E2B] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#181314] mb-1">{t('role')}</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as AccessRole)}
                  className="w-full rounded-xl border border-[#181314]/15 px-3 py-2.5 text-sm bg-white focus:border-[#C81E2B] focus:outline-none"
                >
                  {ASSIGNABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {roleLabel(language, r)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#181314] mb-1">
                  {t('blood_group')}
                </label>
                <select
                  disabled={Boolean(existingUserId)}
                  value={newBloodGroup}
                  onChange={(e) => setNewBloodGroup(e.target.value)}
                  className="w-full rounded-xl border border-[#181314]/15 px-3 py-2.5 text-sm bg-white disabled:bg-[#F7F4F3] focus:border-[#C81E2B] focus:outline-none"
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

            {!existingUserId && (
              <div>
                <label className="block text-xs font-semibold text-[#181314] mb-1">
                  {t('profession')}
                </label>
                <input
                  type="text"
                  value={newProfession}
                  onChange={(e) => setNewProfession(e.target.value)}
                  className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
                />
              </div>
            )}

            {loginError && (
              <div className="rounded-xl bg-[#FDE8EA] px-3.5 py-2.5 text-xs text-[#8F111B] leading-relaxed">
                {loginError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-[#635B5C] hover:bg-[#F7F4F3] cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={creatingLogin}
                className="px-5 py-2 rounded-xl crimson-hero-bg text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                {creatingLogin ? t('loading') : language === 'bn' ? 'তৈরি করুন' : 'Create Login'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Create All 51 Official Committee Logins Modal */}
      {bulkOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#181314]/8 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#181314]">
                  {language === 'bn'
                    ? '৫১ জন কমিটির লগইন একসাথে তৈরি করুন'
                    : 'Bulk Create 51 Committee Logins'}
                </h3>
                <p className="text-xs text-[#635B5C]">
                  {language === 'bn'
                    ? 'আগে থেকে তৈরি থাকা নম্বরগুলো অটো স্কিপ হবে। পরে সবাই প্রোফাইলে গিয়ে ছবি আপলোড করতে পারবেন।'
                    : 'Existing phone numbers are safely skipped. Members can upload photos from Profile afterward.'}
                </p>
              </div>
              <button
                type="button"
                disabled={bulkRunning}
                onClick={() => setBulkOpen(false)}
                className="p-1.5 text-[#635B5C] cursor-pointer shrink-0 disabled:opacity-40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {!bulkResults ? (
                <form onSubmit={handleBulkProvision} className="space-y-4">
                  <div className="space-y-2.5">
                    <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[#181314]/10 cursor-pointer has-[:checked]:border-[#C81E2B] has-[:checked]:bg-[#FFF5F6]">
                      <input
                        type="radio"
                        name="bulkMode"
                        checked={bulkMode === 'random'}
                        onChange={() => setBulkMode('random')}
                        className="mt-1 accent-[#C81E2B]"
                      />
                      <div>
                        <p className="text-sm font-bold text-[#181314]">
                          {language === 'bn'
                            ? 'সবার জন্য আলাদা র‍্যান্ডম পাসওয়ার্ড (নিরাপদ)'
                            : 'Unique random password per member (Recommended)'}
                        </p>
                        <p className="text-xs text-[#635B5C]">
                          {language === 'bn'
                            ? 'তৈরি শেষে তালিকা কপি বা CSV ডাউনলোড করতে পারবেন।'
                            : 'Copy or download the CSV credentials sheet right after.'}
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[#181314]/10 cursor-pointer has-[:checked]:border-[#C81E2B] has-[:checked]:bg-[#FFF5F6]">
                      <input
                        type="radio"
                        name="bulkMode"
                        checked={bulkMode === 'shared'}
                        onChange={() => setBulkMode('shared')}
                        className="mt-1 accent-[#C81E2B]"
                      />
                      <div className="flex-1">
                        <p className="text-sm font-bold text-[#181314]">
                          {language === 'bn'
                            ? 'সবার জন্য একটি অস্থায়ী পাসওয়ার্ড দিন'
                            : 'Set one temporary password for all'}
                        </p>
                        {bulkMode === 'shared' && (
                          <input
                            type="text"
                            minLength={6}
                            required
                            placeholder={
                              language === 'bn' ? 'কমপক্ষে ৬ অক্ষর...' : 'Min 6 characters...'
                            }
                            value={sharedPassword}
                            onChange={(e) => setSharedPassword(e.target.value)}
                            className="mt-2 w-full rounded-xl border border-[#181314]/15 bg-white px-3.5 py-2 text-sm font-mono focus:border-[#C81E2B] focus:outline-none"
                          />
                        )}
                      </div>
                    </label>
                  </div>

                  {bulkRunning && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold text-[#C81E2B]">
                        <span>
                          {language === 'bn' ? 'অ্যাকাউন্ট তৈরি হচ্ছে...' : 'Creating accounts...'}
                        </span>
                        <span className="tabular-nums">
                          {bulkProgress} / {OFFICIAL_ROWS.length}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#F7F4F3] overflow-hidden">
                        <div
                          className="h-full rounded-full crimson-hero-bg transition-all duration-200"
                          style={{ width: `${(bulkProgress / OFFICIAL_ROWS.length) * 100}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {bulkError && (
                    <div className="rounded-xl bg-[#FDE8EA] px-3.5 py-2.5 text-xs text-[#8F111B]">
                      {bulkError}
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={bulkRunning}
                      onClick={() => setBulkOpen(false)}
                      className="px-4 py-2 rounded-xl text-sm font-semibold text-[#635B5C] hover:bg-[#F7F4F3] cursor-pointer disabled:opacity-40"
                    >
                      {t('cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={bulkRunning}
                      className="px-5 py-2 rounded-xl crimson-hero-bg text-white text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      {bulkRunning && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>
                        {bulkRunning
                          ? `${bulkProgress}/${OFFICIAL_ROWS.length}`
                          : language === 'bn'
                            ? 'এখনই তৈরি শুরু করুন'
                            : 'Start Creating (51)'}
                      </span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#15803D] bg-[#F2FDF6] border border-[#15803D]/25 rounded-xl px-3.5 py-2.5">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>
                      {language === 'bn'
                        ? `তৈরি: ${bulkResults.filter((r) => r.status === 'created').length} · আগে ছিল: ${bulkResults.filter((r) => r.status === 'exists').length} · ব্যর্থ: ${bulkResults.filter((r) => r.status === 'failed').length}`
                        : `Created: ${bulkResults.filter((r) => r.status === 'created').length} · Existing: ${bulkResults.filter((r) => r.status === 'exists').length} · Failed: ${bulkResults.filter((r) => r.status === 'failed').length}`}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleCopyBulk}
                      className="h-9 px-3.5 rounded-xl bg-[#FDE8EA] hover:bg-[#C81E2B] text-[#8F111B] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{language === 'bn' ? 'তালিকা কপি করুন' : 'Copy List'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadCsv}
                      className="h-9 px-3.5 rounded-xl crimson-hero-bg text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{language === 'bn' ? 'CSV ডাউনলোড' : 'Download CSV'}</span>
                    </button>
                  </div>

                  <div className="border border-[#181314]/8 rounded-xl divide-y divide-[#181314]/6 max-h-64 overflow-y-auto text-xs">
                    {bulkResults.map((r) => (
                      <div key={r.serial} className="px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-[#181314] truncate">
                            {String(r.serial).padStart(2, '0')}. {r.name}
                          </p>
                          <p className="font-mono text-[#635B5C]">
                            {r.phone} · Pass: <span className="text-[#181314] font-semibold">{r.password}</span>
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            r.status === 'created'
                              ? 'bg-[#E8F5E9] text-[#15803D]'
                              : r.status === 'exists'
                                ? 'bg-[#FFF7ED] text-[#C2410C]'
                                : 'bg-[#FDE8EA] text-[#8F111B]'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setBulkOpen(false)}
                      className="px-5 py-2 rounded-xl crimson-hero-bg text-white text-sm font-bold cursor-pointer"
                    >
                      {language === 'bn' ? 'সম্পন্ন' : 'Done'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
