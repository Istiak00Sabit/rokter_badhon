import React from 'react';
import { ClipboardList, Clock, ShieldAlert, User } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useApp } from '../context/AppContext';
import { canViewAuditLogs } from '../lib/constants';
import { formatDateTime } from '../lib/dateFormatter';

export const AuditLogView: React.FC = () => {
  const { currentUser, auditLogs, directory, users, language, t } = useApp();
  const allowed = canViewAuditLogs(currentUser?.accessRole);

  const resolveActorName = (actorId: string) => {
    const fromUsers = users.find((u) => u.id === actorId)?.name;
    if (fromUsers) return fromUsers;
    const fromDir = directory.find((m) => m.id === actorId)?.name;
    if (fromDir) return fromDir;
    if (actorId === 'admin-001') return language === 'bn' ? 'অ্যাডমিন' : 'Admin';
    return language === 'bn' ? 'সিস্টেম ব্যবহারকারী' : 'System User';
  };

  const sorted = [...auditLogs].sort(
    (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
  );

  return (
    <div className="min-h-full bg-[#FAFAFA]">
      <PageHeader title={t('audit_history')} showBack />
      <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-3">
        {!allowed ? (
          <div className="bg-white rounded-xl border border-[#FFCDD2] p-8 text-center space-y-2">
            <ShieldAlert className="h-10 w-10 text-[#E53935] mx-auto" />
            <p className="text-sm font-medium text-[#212121]">{t('permission_denied')}</p>
          </div>
        ) : sorted.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E0E0E0] p-10 text-center space-y-2">
            <ClipboardList className="h-10 w-10 text-[#BDBDBD] mx-auto" />
            <p className="text-sm text-[#757575]">{t('no_audit_records')}</p>
          </div>
        ) : (
          sorted.map((log) => (
            <div
              key={log.id}
              className="bg-white rounded-xl border border-[#E0E0E0] p-4 md:p-5 space-y-2 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold font-mono text-[#E53935]">
                  {log.action}
                </span>
                <span className="text-xs font-semibold text-[#43A047]">
                  {log.outcome}
                </span>
              </div>
              <p className="text-sm font-mono text-[#212121] break-all">
                {log.targetPath}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#757575]">
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  {t('actor')}: <span className="font-medium text-[#212121]">{resolveActorName(log.actorUserId)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDateTime(log.occurredAt, language)}
                </span>
              </div>
              {log.reason && (
                <p className="text-sm text-[#757575] pt-1 border-t border-[#EEEEEE]">
                  {t('reason')}: <span className="text-[#212121]">{log.reason}</span>
                </p>
              )}
            </div>
          ))
        )}
      </main>
    </div>
  );
};
