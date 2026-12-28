import React from 'react';
import { History, ChevronRight, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { CommitteeRosterSection } from './CommitteeView';

export const PastCommitteesView: React.FC = () => {
  const { committeeTerms, t, navigate } = useApp();
  const pastTerms = committeeTerms
    .filter((term) => !term.active)
    .sort((a, b) => b.endYear - a.endYear || b.startYear - a.startYear);

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader title={t('past_committees')} showBack />

      <main className="w-full max-w-3xl mx-auto px-4 lg:px-8 py-5 space-y-3">
        {pastTerms.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#757575]">
            <Users className="w-14 h-14 text-[#BDBDBD] mx-auto mb-3" />
            {t('no_past_committees')}
          </div>
        ) : (
          pastTerms.map((term) => (
            <button
              key={term.id}
              type="button"
              onClick={() => navigate({ name: 'past_committee_detail', termId: term.id })}
              className="w-full bg-white rounded-[18px] border border-[#E53935]/10 shadow-sm p-4 flex items-center gap-3.5 text-left hover:bg-[#FAFAFA] transition-colors cursor-pointer"
            >
              <div className="w-11 h-11 rounded-full bg-[#FFCDD2] text-[#E53935] flex items-center justify-center shrink-0">
                <History className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-[#212121]">{term.name}</p>
                <p className="text-xs text-[#757575] tabular-nums">
                  {term.startYear}–{term.endYear}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-[#757575] shrink-0" />
            </button>
          ))
        )}
      </main>
    </div>
  );
};

export const PastCommitteeDetailView: React.FC<{ termId: string }> = ({ termId }) => {
  const { getCommitteeRoster, t } = useApp();
  const roster = getCommitteeRoster(termId);

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader title={roster?.term.name ?? t('past_committees')} showBack />
      <main className="w-full max-w-5xl mx-auto px-4 lg:px-8 py-5">
        {!roster ? (
          <p className="text-center text-sm text-[#757575] py-16">{t('no_data')}</p>
        ) : (
          <CommitteeRosterSection roster={roster} />
        )}
      </main>
    </div>
  );
};
