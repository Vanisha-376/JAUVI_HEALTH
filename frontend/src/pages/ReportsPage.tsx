import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Upload, FileText, CheckCircle2, AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { I18N } from '../lib/i18n';
import type { LabValue, Language, MedicalReport, PatientProfile } from '../types';
import { EmptyState, StatusBadge } from '../components/StateViews';
import { Modal } from '../components/Modal';

interface ReportsPageProps {
  language: Language;
  patient: PatientProfile | null;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({ language, patient }) => {
  const t = I18N[language];
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [capabilities, setCapabilities] = useState<Record<string, boolean>>({});
  const [manualOpen, setManualOpen] = useState(false);
  const [editingLab, setEditingLab] = useState<LabValue | null>(null);
  const [editVal, setEditVal] = useState('');
  const [editUnit, setEditUnit] = useState('mg/dL');

  // Manual entry fields
  const [manualDate, setManualDate] = useState(new Date().toISOString().slice(0, 10));
  const [mTotal, setMTotal] = useState('');
  const [mDirect, setMDirect] = useState('');
  const [mAlt, setMAlt] = useState('');
  const [mAst, setMAst] = useState('');
  const [mAlp, setMAlp] = useState('');

  const loadReports = async (pid: number) => {
    setLoading(true);
    try {
      const res = await apiFetch<{ reports: MedicalReport[] }>(`/api/reports/patient/${pid}`);
      setReports(res.reports);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiFetch<{ engines: Record<string, boolean> }>('/api/reports/capabilities')
      .then((res) => setCapabilities(res.engines))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (patient) {
      loadReports(patient.id);
    }
  }, [patient]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !patient) return;
    setUploading(true);
    setError(null);
    setNotice(null);
    try {
      const fd = new FormData();
      fd.append('patient_id', String(patient.id));
      fd.append('file', file);
      const res = await apiFetch<{ report: MedicalReport }>('/api/reports/upload', { method: 'POST', body: fd });
      setNotice(`Uploaded '${res.report.original_filename}'. Review and verify all extracted markers below.`);
      await loadReports(patient.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Report upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleVerifyLab = async (lv: LabValue, overrideValue?: number, overrideUnit?: string) => {
    setError(null);
    try {
      await apiFetch(`/api/reports/lab-values/${lv.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          value: overrideValue ?? lv.value,
          unit: overrideUnit ?? lv.unit,
          verified_by_user: true,
          verification_note: overrideValue !== undefined ? 'Corrected and verified by user.' : 'Verified against original report.',
        }),
      });
      setEditingLab(null);
      if (patient) await loadReports(patient.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    const entries: Array<{ test_name: string; value: number; unit: string; reference_range: string }> = [];
    if (mTotal) entries.push({ test_name: 'Total Bilirubin', value: Number(mTotal), unit: 'mg/dL', reference_range: '0.1–1.2 mg/dL (adult typical)' });
    if (mDirect) entries.push({ test_name: 'Direct Bilirubin', value: Number(mDirect), unit: 'mg/dL', reference_range: '0.0–0.3 mg/dL (adult typical)' });
    if (mAlt) entries.push({ test_name: 'ALT (SGPT)', value: Number(mAlt), unit: 'U/L', reference_range: '7–56 U/L (adult typical)' });
    if (mAst) entries.push({ test_name: 'AST (SGOT)', value: Number(mAst), unit: 'U/L', reference_range: '10–40 U/L (adult typical)' });
    if (mAlp) entries.push({ test_name: 'ALP', value: Number(mAlp), unit: 'U/L', reference_range: '44–147 U/L (adult typical)' });
    if (entries.length === 0) {
      setError('Enter at least one numeric lab value.');
      return;
    }
    try {
      await apiFetch('/api/reports/manual-entry', {
        method: 'POST',
        body: JSON.stringify({ patient_id: patient.id, report_date: manualDate, entries }),
      });
      setManualOpen(false);
      setMTotal(''); setMDirect(''); setMAlt(''); setMAst(''); setMAlp('');
      setNotice('Manual laboratory entry saved and marked verified.');
      await loadReports(patient.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save manual entry.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this report and its extracted values?')) return;
    await apiFetch(`/api/reports/${id}`, { method: 'DELETE' });
    if (patient) await loadReports(patient.id);
  };

  if (!patient) {
    return <EmptyState title={t.common.selectProfileTitle} description={t.common.selectProfileDesc} />;
  }

  const chartLabs = reports
    .flatMap((r) => r.lab_values)
    .filter((lv) => lv.value !== null && lv.unit === 'mg/dL')
    .slice(0, 8)
    .map((lv) => ({ name: lv.test_name.replace(' (SGPT)', '').replace(' (SGOT)', ''), value: Number(lv.value) }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#142B45]">{t.reports.title}</h2>
          <p className="text-sm text-[#52677C] mt-0.5">{t.reports.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="jauvi-btn-primary px-4 py-2.5 text-sm flex items-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" /> {uploading ? t.reports.uploading : t.reports.upload}
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
          <button type="button" onClick={() => setManualOpen(true)} className="jauvi-btn-secondary px-4 py-2.5 text-sm flex items-center gap-2">
            <Plus className="w-4 h-4" /> {t.reports.manualEntry}
          </button>
        </div>
      </div>

      {chartLabs.length > 0 && (
        <div className="jauvi-card p-5 space-y-2">
          <h3 className="font-bold text-sm text-[#142B45]">{t.reports.chartTitle} (mg/dL)</h3>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartLabs}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EDF2" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#087F8C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {error && <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">{error}</div>}
      {notice && <div className="p-3 rounded-xl bg-[#E6F4F5] border border-[#B4DDE1] text-[#06636E] text-sm">{notice}</div>}

      {loading ? (
        <div className="jauvi-card p-8 text-center text-sm text-[#52677C]">{t.common.loading}</div>
      ) : reports.length === 0 ? (
        <EmptyState
          title={t.reports.emptyTitle}
          description={t.reports.emptyDesc}
        />
      ) : (
        <div className="space-y-4">
          {reports.map((rpt) => (
            <div key={rpt.id} className="jauvi-card p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E6F4F5] text-[#087F8C] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-[#142B45]">
                      {rpt.original_filename} {rpt.is_demo && <span className="text-[#9A7209] font-semibold">(DEMO)</span>}
                    </h3>
                    <div className="text-xs text-[#52677C] mt-0.5">
                      Date: {rpt.report_date || 'Unspecified'} · Engine: {rpt.extraction_engine}
                    </div>
                    {rpt.extraction_message && (
                      <p className="text-xs text-[#334E68] mt-1">{rpt.extraction_message}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge
                    label={rpt.extraction_status.replace(/_/g, ' ').toUpperCase()}
                    tone={rpt.extraction_status === 'verified' ? 'green' : rpt.extraction_status === 'needs_verification' ? 'gold' : 'grey'}
                  />
                  <button type="button" onClick={() => handleDelete(rpt.id)} aria-label="Delete report" className="p-1.5 rounded-lg text-[#627D98] hover:text-red-700 hover:bg-red-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {rpt.lab_values.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#F5F8FA] text-[#52677C]">
                      <tr>
                        <th className="p-2.5 rounded-l-lg">{t.reports.testName}</th>
                        <th className="p-2.5">{t.reports.value}</th>
                        <th className="p-2.5">{t.reports.reference}</th>
                        <th className="p-2.5">{t.reports.confidence}</th>
                        <th className="p-2.5">{t.reports.verification}</th>
                        <th className="p-2.5 rounded-r-lg text-right">{t.reports.actions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F4F8]">
                      {rpt.lab_values.map((lv) => (
                        <tr key={lv.id}>
                          <td className="p-2.5 font-semibold text-[#142B45]">{lv.test_name}</td>
                          <td className="p-2.5 font-bold">{lv.value} {lv.unit}</td>
                          <td className="p-2.5 text-[#52677C]">{lv.reference_range || '—'}</td>
                          <td className="p-2.5">{Math.round(lv.confidence * 100)}%</td>
                          <td className="p-2.5">
                            {lv.verified_by_user ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> {t.reports.verified}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                                <AlertTriangle className="w-3.5 h-3.5" /> {t.reports.needsReview}
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 text-right whitespace-nowrap space-x-2">
                            {!lv.verified_by_user && (
                              <button type="button" onClick={() => handleVerifyLab(lv)} className="text-[#087F8C] font-semibold hover:underline">
                                {t.common.confirm}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLab(lv);
                                setEditVal(String(lv.value ?? ''));
                                setEditUnit(lv.unit);
                              }}
                              className="text-[#142B45] font-semibold hover:underline"
                            >
                              {t.common.edit}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Manual Lab Entry Modal */}
      <Modal open={manualOpen} onClose={() => setManualOpen(false)} title="Manual Laboratory Entry" maxWidth="max-w-lg">
        <form onSubmit={handleManualSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">Report Date</label>
            <input type="date" className="jauvi-input" value={manualDate} onChange={(e) => setManualDate(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">Total Bilirubin (mg/dL)</label>
              <input type="number" step="0.01" min="0" className="jauvi-input" value={mTotal} onChange={(e) => setMTotal(e.target.value)} placeholder="e.g. 2.4" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">Direct Bilirubin (mg/dL)</label>
              <input type="number" step="0.01" min="0" className="jauvi-input" value={mDirect} onChange={(e) => setMDirect(e.target.value)} placeholder="e.g. 0.8" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">ALT / SGPT (U/L)</label>
              <input type="number" step="0.1" min="0" className="jauvi-input" value={mAlt} onChange={(e) => setMAlt(e.target.value)} placeholder="e.g. 52" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">AST / SGOT (U/L)</label>
              <input type="number" step="0.1" min="0" className="jauvi-input" value={mAst} onChange={(e) => setMAst(e.target.value)} placeholder="e.g. 44" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">ALP (U/L)</label>
              <input type="number" step="0.1" min="0" className="jauvi-input" value={mAlp} onChange={(e) => setMAlp(e.target.value)} placeholder="e.g. 120" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setManualOpen(false)} className="jauvi-btn-secondary px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="jauvi-btn-primary px-5 py-2 text-sm">Save Verified Values</button>
          </div>
        </form>
      </Modal>

      {/* Correct Extracted Lab Value Modal */}
      <Modal open={Boolean(editingLab)} onClose={() => setEditingLab(null)} title={`Correct ${editingLab?.test_name ?? 'Value'}`} maxWidth="max-w-sm">
        {editingLab && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">Corrected Value</label>
              <input type="number" step="0.01" min="0" className="jauvi-input" value={editVal} onChange={(e) => setEditVal(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">Unit</label>
              <select className="jauvi-input" value={editUnit} onChange={(e) => setEditUnit(e.target.value)}>
                <option value="mg/dL">mg/dL</option>
                <option value="µmol/L">µmol/L</option>
                <option value="U/L">U/L</option>
                <option value="g/dL">g/dL</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingLab(null)} className="jauvi-btn-secondary px-4 py-2 text-sm">Cancel</button>
              <button type="button" onClick={() => handleVerifyLab(editingLab, Number(editVal), editUnit)} className="jauvi-btn-primary px-4 py-2 text-sm">Save & Verify</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
