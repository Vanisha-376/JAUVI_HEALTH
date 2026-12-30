import React, { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet, ShieldCheck, Users, Server, ClipboardList } from 'lucide-react';
import { apiFetch, downloadAuthenticatedFile } from '../lib/api';
import type { PatientProfile, User } from '../types';
import { StatusBadge } from '../components/StateViews';

interface AdminReportsPageProps {
  user: User;
  patients: PatientProfile[];
  selectedPatient: PatientProfile | null;
}

interface SystemSummary {
  counts: Record<string, number>;
  environment: string;
  database_backend: string;
  ocr_capabilities: Record<string, boolean>;
  privacy_notice: string;
}

interface AdminUserRow {
  id: number;
  email: string;
  full_name: string;
  role: string;
  role_display_name: string;
  is_active: boolean;
  is_demo: boolean;
}

interface AuditLogRow {
  id: number;
  actor_email: string;
  action: string;
  resource: string;
  status: string;
  created_at: string | null;
}

export const AdminReportsPage: React.FC<AdminReportsPageProps> = ({ user, patients, selectedPatient }) => {
  const [exportPid, setExportPid] = useState<number | null>(selectedPatient?.id ?? patients[0]?.id ?? null);
  const [downloading, setDownloading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [sysSummary, setSysSummary] = useState<SystemSummary | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUserRow[]>([]);
  const [roles, setRoles] = useState<Array<{ name: string; display_name: string }>>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);

  const isAdmin = user.role === 'admin';
  const canSeeSummary = ['admin', 'doctor', 'nurse', 'researcher'].includes(user.role);

  useEffect(() => {
    if (selectedPatient) setExportPid(selectedPatient.id);
  }, [selectedPatient]);

  const loadAdmin = async () => {
    if (canSeeSummary) {
      apiFetch<SystemSummary>('/api/admin/system-summary').then(setSysSummary).catch(() => {});
    }
    if (isAdmin) {
      apiFetch<{ users: AdminUserRow[]; roles: Array<{ name: string; display_name: string }> }>('/api/admin/users')
        .then((res) => {
          setAdminUsers(res.users);
          setRoles(res.roles);
        })
        .catch(() => {});
      apiFetch<{ logs: AuditLogRow[] }>('/api/admin/audit-logs?limit=30')
        .then((res) => setAuditLogs(res.logs))
        .catch(() => {});
    }
  };

  useEffect(() => {
    loadAdmin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.role]);

  const handleExportPdf = async () => {
    if (!exportPid) return;
    setDownloading(true); setErr(null); setMsg(null);
    try {
      await downloadAuthenticatedFile(`/api/admin/reports/patient/${exportPid}/pdf`, `JAUVI_Summary_${exportPid}.pdf`);
      setMsg('PDF patient summary report generated and downloaded.');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'PDF export failed.');
    } finally {
      setDownloading(false);
    }
  };

  const handleExportCsv = async () => {
    if (!exportPid) return;
    setDownloading(true); setErr(null); setMsg(null);
    try {
      await downloadAuthenticatedFile(`/api/admin/reports/patient/${exportPid}/csv`, `JAUVI_Records_${exportPid}.csv`);
      setMsg('CSV export generated and downloaded.');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'CSV export failed.');
    } finally {
      setDownloading(false);
    }
  };

  const handleRoleChange = async (targetId: number, newRole: string) => {
    setErr(null); setMsg(null);
    try {
      const res = await apiFetch<{ message: string }>(`/api/admin/users/${targetId}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole }),
      });
      setMsg(res.message);
      await loadAdmin();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Role update failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-[#142B45]">Reports, Administration & Security</h2>
          <p className="text-sm text-[#52677C] mt-1">
            Export PDF/CSV clinical summaries and inspect role-gated system health, user roles, and audit logs.
          </p>
        </div>
        <StatusBadge label={`ROLE: ${user.role_display_name.toUpperCase()}`} tone="navy" />
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">{err}</div>}

      {/* Report Export Panel (available to all authenticated users for their authorized patients) */}
      <section className="jauvi-card p-6 space-y-4">
        <h3 className="font-bold text-base text-[#142B45]">Export Patient Summary Reports</h3>
        {patients.length === 0 ? (
          <p className="text-sm text-[#52677C]">Create a patient profile in My Health first to generate PDF or CSV reports.</p>
        ) : (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <select
              aria-label="Patient to export"
              value={exportPid ?? ''}
              onChange={(e) => setExportPid(Number(e.target.value))}
              className="jauvi-input sm:max-w-xs"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name} ({p.patient_group})
                </option>
              ))}
            </select>
            <button type="button" disabled={downloading} onClick={handleExportPdf} className="jauvi-btn-primary px-5 py-2.5 text-sm flex items-center justify-center gap-2">
              <FileDown className="w-4 h-4" /> Download PDF Summary
            </button>
            <button type="button" disabled={downloading} onClick={handleExportCsv} className="jauvi-btn-secondary px-5 py-2.5 text-sm flex items-center justify-center gap-2">
              <FileSpreadsheet className="w-4 h-4" /> Export CSV Data
            </button>
          </div>
        )}
        <p className="text-xs text-[#627D98]">
          Generated PDFs include the JAUVI HEALTH brand header, medical safety notice, lab verification status, latest assessment, Reliability Scorecard breakdown, and recent monitoring records.
        </p>
      </section>

      {/* System Summary (Professional / Research / Admin roles) */}
      {canSeeSummary && sysSummary && (
        <section className="jauvi-card p-6 space-y-4">
          <h3 className="font-bold text-base text-[#142B45] flex items-center gap-2">
            <Server className="w-4 h-4 text-[#087F8C]" /> System Status & Security Posture
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-center">
            {Object.entries(sysSummary.counts).map(([k, v]) => (
              <div key={k} className="p-3 rounded-xl bg-[#F5F8FA] border border-[#E5EDF2]">
                <div className="text-xl font-extrabold text-[#142B45]">{v}</div>
                <div className="text-[10px] uppercase font-semibold text-[#52677C] mt-0.5">{k.replace(/_/g, ' ')}</div>
              </div>
            ))}
          </div>
          <div className="text-xs text-[#334E68] space-y-1">
            <div><strong>Database:</strong> {sysSummary.database_backend} · <strong>Env:</strong> {sysSummary.environment}</div>
            <div><strong>Privacy & Regulatory Note:</strong> {sysSummary.privacy_notice}</div>
          </div>
        </section>
      )}

      {/* Admin-Only User Management */}
      {isAdmin ? (
        <>
          <section className="jauvi-card p-6 space-y-4">
            <h3 className="font-bold text-base text-[#142B45] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#087F8C]" /> User & Role Management (Admin Only)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F5F8FA] text-[#52677C]">
                  <tr>
                    <th className="p-2.5">Name</th>
                    <th className="p-2.5">Email</th>
                    <th className="p-2.5">Role Assignment</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F8]">
                  {adminUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="p-2.5 font-semibold text-[#142B45]">{u.full_name} {u.is_demo && <span className="text-[#9A7209]">(DEMO)</span>}</td>
                      <td className="p-2.5 text-[#52677C]">{u.email}</td>
                      <td className="p-2.5">
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="border border-[#DDE6EC] rounded-lg px-2 py-1 text-xs bg-white"
                        >
                          {roles.map((r) => (
                            <option key={r.name} value={r.name}>{r.display_name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2.5">
                        <StatusBadge label={u.is_active ? 'ACTIVE' : 'DISABLED'} tone={u.is_active ? 'green' : 'grey'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="jauvi-card p-6 space-y-4">
            <h3 className="font-bold text-base text-[#142B45] flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#087F8C]" /> Security Audit Trail (Recent 30 Events)
            </h3>
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F5F8FA] text-[#52677C] sticky top-0">
                  <tr>
                    <th className="p-2">Timestamp</th>
                    <th className="p-2">Actor</th>
                    <th className="p-2">Action</th>
                    <th className="p-2">Resource</th>
                    <th className="p-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F8]">
                  {auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="p-2 text-[#627D98] whitespace-nowrap">{l.created_at ? new Date(l.created_at).toLocaleString() : ''}</td>
                      <td className="p-2 font-medium text-[#142B45]">{l.actor_email}</td>
                      <td className="p-2 font-mono text-[11px]">{l.action}</td>
                      <td className="p-2 text-[#52677C]">{l.resource}</td>
                      <td className="p-2">
                        <StatusBadge label={l.status.toUpperCase()} tone={l.status === 'success' ? 'green' : 'red'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <div className="jauvi-card p-5 flex items-start gap-3 text-xs text-[#52677C]">
          <ShieldCheck className="w-5 h-5 text-[#087F8C] shrink-0" />
          <div>
            <strong className="text-[#142B45]">Role-Based Access Protected:</strong> User management and system security audit logs are restricted exclusively to Administrator accounts. Ordinary users can export reports for their own authorized profiles above.
          </div>
        </div>
      )}
    </div>
  );
};
