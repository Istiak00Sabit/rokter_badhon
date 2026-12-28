import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { formatCount } from '../lib/dateFormatter';

export const MemberListView: React.FC = () => {
  const { directory, t, language } = useApp();
  const [query, setQuery] = useState('');

  const active = useMemo(() => directory.filter((m) => m.active), [directory]);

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

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title={t('member_directory')}
        showBack
        right={
          <span className="text-sm font-semibold tabular-nums">
            {formatCount(active.length, language)}
          </span>
        }
      />

      <div className="bg-white border-b border-black/8 px-4 lg:px-8 py-3">
        <div className="max-w-5xl mx-auto relative">
          <Search className="w-5 h-5 text-[#E53935] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search_members')}
            className="w-full rounded-xl bg-[#FAFAFA] pl-11 pr-4 py-2.5 text-sm text-[#212121] placeholder:text-[#757575] focus:outline-none focus:ring-2 focus:ring-[#E53935]/30"
          />
        </div>
      </div>

      <main className="w-full max-w-5xl mx-auto px-4 lg:px-8 py-4">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#757575]">
            {t('no_directory_entries')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((member) => (
              <article
                key={member.id}
                className="bg-white rounded-[14px] p-3.5 shadow-[0_2px_8px_rgba(0,0,0,0.05)] border border-black/5 flex items-center gap-3.5"
              >
                <div className="w-11 h-11 rounded-full bg-[#FFCDD2] text-[#E53935] font-bold flex items-center justify-center shrink-0">
                  {member.name ? member.name.slice(0, 1) : '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#212121] truncate">{member.name}</p>
                  {member.phone && (
                    <p className="text-xs font-mono tabular-nums text-[#757575]">{member.phone}</p>
                  )}
                  <p className="text-xs text-[#757575] truncate">
                    {[
                      member.profession,
                      member.bloodGroup ? `${t('blood_group')}: ${member.bloodGroup}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
