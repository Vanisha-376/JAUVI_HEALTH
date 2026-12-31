import React, { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import { Plus, Calendar, CheckCircle2, Activity } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { I18N } from '../lib/i18n';
import type { Language, PatientProfile, User } from '../types';
import { EmptyState, StatusBadge } from '../components/StateViews';
import { Modal } from '../components/Modal';

interface MonitoringData {
  records: Array<{
    id: number;
    record_type: string;
    title: string;
    severity: string;
    numeric_value: number | null;
    unit: string;
    details: string;
    acknowledged_by_clinician: boolean;
    clinician_note: string;
    recorded_at: string | null;
  }>;
  appointments: Array<{
    id: number;
    title: string;
    provider_name: string;
    location: string;
    scheduled_for: string | null;
    status: string;
    reminder_enabled: boolean;
    notes: string;
  }>;
  bilirubin_trend: Array<{
    date: string;
    bilirubin: number;
    unit: string;
    source: string;
  }>;
  assessment_history: Array<{
    id: number;
    support_tier: string;
    reliability_score: number;
    reliability_status: string;
    uncertainty_level: string;
    created_at: string | null;
  }>;
  trend_note: string;
}

interface MonitoringPageProps {
  language: Language;
  user: User;
  patient: PatientProfile | null;
}

export const MonitoringPage: React.FC<MonitoringPageProps> = ({ language, user, patient }) => {
  const t = I18N[language];
  const [data, setData] = useState<MonitoringData | null>(null);
  const [loading, setLoading] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [apptOpen, setApptOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // New monitoring log form
  const [recType, setRecType] = useState('bilirubin');
  const [recTitle, setRecTitle] = useState('');
  const [recSeverity, setRecSeverity] = useState('info');
  const [recVal, setRecVal] = useState('');
  const [recDetails, setRecDetails] = useState('');

  const suggestBilirubinSeverity = (valStr: string, group?: string): { level: string; hint: string } | null => {
    const num = Number(valStr);
    if (!valStr || Number.isNaN(num) || num < 0) return null;
    if (group === 'newborn') {
      if (num > 15) return { level: 'urgent', hint: 'High for newborn — urgent pediatric review (check AAP 2022 curve).' };
      if (num > 12) return { level: 'moderate', hint: 'Elevated — prompt pediatric review (check age in hours).' };
      if (num > 8) return { level: 'mild', hint: 'Check against exact age in hours on the AAP 2022 curve.' };
      return { level: 'info', hint: 'Always confirm against exact age in hours & gestational age.' };
    }
    if (num > 5) return { level: 'urgent', hint: 'Markedly above typical adult range (0.1–1.2 mg/dL) — see a doctor promptly.' };
    if (num > 2.5) return { level: 'moderate', hint: 'Elevated above typical adult range (0.1–1.2 mg/dL) — plan clinic review.' };
    if (num > 1.2) return { level: 'mild', hint: 'Mildly above typical adult range (0.1–1.2 mg/dL).' };
    return { level: 'info', hint: 'Within typical adult reference range (0.1–1.2 mg/dL).' };
  };

  const severityHint = recType === 'bilirubin' ? suggestBilirubinSeverity(recVal, patient?.patient_group) : null;

  // New appointment form
  const [apptTitle, setApptTitle] = useState('');
  const [apptProvider, setApptProvider] = useState('');
  const [apptLocation, setApptLocation] = useState('');
  const [apptDate, setApptDate] = useState('');
  const [apptNotes, setApptNotes] = useState('');

  const load = async (pid: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<MonitoringData>(`/api/monitoring/patient/${pid}`);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load monitoring records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (patient) load(patient.id);
  }, [patient]);

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    await apiFetch('/api/monitoring/records', {
      method: 'POST',
      body: JSON.stringify({
        patient_id: patient.id,
        record_type: recType,
        title: recTitle,
        severity: recSeverity,
        numeric_value: recVal ? Number(recVal) : null,
        unit: recType === 'bilirubin' ? 'mg/dL' : '',
        details: recDetails,
      }),
    });
    setLogOpen(false);
    setRecTitle(''); setRecVal(''); setRecDetails(''); setRecSeverity('info');
    await load(patient.id);
  };

  const handleAddAppt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    await apiFetch('/api/monitoring/appointments', {
      method: 'POST',
      body: JSON.stringify({
        patient_id: patient.id,
        title: apptTitle,
        provider_name: apptProvider,
        location: apptLocation,
        scheduled_for: new Date(apptDate).toISOString(),
        notes: apptNotes,
      }),
    });
    setApptOpen(false);
    setApptTitle(''); setApptProvider(''); setApptLocation(''); setApptDate(''); setApptNotes('');
    await load(patient.id);
  };

  const handleApptStatus = async (id: number, status: string) => {
    if (!patient) return;
    await apiFetch(`/api/monitoring/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await load(patient.id);
  };

  const handleAck = async (id: number) => {
    if (!patient) return;
    await apiFetch(`/api/monitoring/records/${id}/acknowledge`, {
      method: 'POST',
      body: JSON.stringify({ clinician_note: `Reviewed by ${user.full_name}` }),
    });
    await load(patient.id);
  };

  if (!patient) {
    return <EmptyState title={t.common.selectProfileTitle} description={t.common.selectProfileDesc} />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#142B45]">{t.monitoring.title}</h2>
          <p className="text-sm text-[#52677C] mt-0.5">{t.monitoring.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setLogOpen(true)} className="jauvi-btn-primary px-4 py-2 text-sm flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> {t.monitoring.logEntry}
          </button>
          <button type="button" onClick={() => setApptOpen(true)} className="jauvi-btn-secondary px-4 py-2 text-sm flex items-center gap-1.5">
            <Calendar className="w-4 h-4" /> {t.monitoring.scheduleVisit}
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>}

      {loading || !data ? (
        <div className="jauvi-card p-8 text-center text-sm text-[#52677C]">Loading monitoring workspace...</div>
      ) : (
        <>
          {/* Trend Chart */}
          <div className="jauvi-card p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#142B45] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#087F8C]" /> {t.monitoring.trendTitle}
              </h3>
            </div>
            {data.bilirubin_trend.length < 1 ? (
              <p className="text-sm text-[#627D98] py-8 text-center">{t.monitoring.noTrend}</p>
            ) : (
              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.bilirubin_trend} margin={{ top: 8, right: 24, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5EDF2" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#52677C' }} />
                    <YAxis unit=" mg/dL" tick={{ fontSize: 11, fill: '#52677C' }} width={70} />
                    <Tooltip />
                    <Line type="monotone" dataKey="bilirubin" stroke="#087F8C" strokeWidth={2.5} dot={{ r: 5, fill: '#E9B949', stroke: '#142B45', strokeWidth: 1.5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
            <p className="text-xs text-[#52677C] bg-[#F5F8FA] rounded-lg px-3 py-2 border border-[#E5EDF2]">{data.trend_note}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chronological Monitoring Log */}
            <div className="jauvi-card p-5 space-y-3">
              <h3 className="font-bold text-sm text-[#142B45]">{t.monitoring.timelineTitle}</h3>
              {data.records.length === 0 ? (
                <p className="text-xs text-[#627D98] py-4">{t.monitoring.noEntries}</p>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {data.records.map((r) => (
                    <div key={r.id} className="p-3 rounded-xl border border-[#E5EDF2] bg-[#F9FBFD] space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-semibold text-sm text-[#142B45]">{r.title}</div>
                        <StatusBadge
                          label={r.severity.toUpperCase()}
                          tone={r.severity === 'urgent' ? 'red' : r.severity === 'moderate' ? 'gold' : 'teal'}
                        />
                      </div>
                      <div className="text-xs text-[#52677C]">
                        {r.record_type.toUpperCase()}
                        {r.numeric_value !== null ? ` · ${r.numeric_value} ${r.unit}` : ''}
                        {' · '}
                        {r.recorded_at ? new Date(r.recorded_at).toLocaleString() : ''}
                      </div>
                      {r.details && <p className="text-xs text-[#334E68]">{r.details}</p>}
                      {r.acknowledged_by_clinician ? (
                        <div className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {r.clinician_note || 'Acknowledged by clinician'}
                        </div>
                      ) : (
                        ['doctor', 'nurse', 'admin'].includes(user.role) && (
                          <button type="button" onClick={() => handleAck(r.id)} className="text-[11px] font-semibold text-[#087F8C] hover:underline">
                            Acknowledge Entry
                          </button>
                        )
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Appointments & Follow-Up Reminders */}
            <div className="jauvi-card p-5 space-y-3">
              <h3 className="font-bold text-sm text-[#142B45]">{t.monitoring.visitsTitle}</h3>
              {data.appointments.length === 0 ? (
                <p className="text-xs text-[#627D98] py-4">{t.monitoring.noVisits}</p>
              ) : (
                <div className="space-y-2.5">
                  {data.appointments.map((a) => (
                    <div key={a.id} className="p-3.5 rounded-xl border border-[#E5EDF2] space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-semibold text-sm text-[#142B45]">{a.title}</div>
                        <StatusBadge
                          label={a.status.toUpperCase()}
                          tone={a.status === 'completed' ? 'green' : a.status === 'cancelled' ? 'grey' : 'gold'}
                        />
                      </div>
                      <div className="text-xs text-[#52677C]">{a.provider_name || 'Clinic'} · {a.location || 'Location TBD'}</div>
                      <div className="text-xs font-semibold text-[#087F8C]">
                        {a.scheduled_for ? new Date(a.scheduled_for).toLocaleString() : ''}
                      </div>
                      {a.notes && <p className="text-xs text-[#334E68]">{a.notes}</p>}
                      {a.status === 'scheduled' && (
                        <div className="flex gap-3 pt-1 text-xs">
                          <button type="button" onClick={() => handleApptStatus(a.id, 'completed')} className="font-semibold text-emerald-700 hover:underline">
                            Mark Completed
                          </button>
                          <button type="button" onClick={() => handleApptStatus(a.id, 'cancelled')} className="font-semibold text-[#627D98] hover:underline">
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Add Monitoring Log Modal */}
      <Modal open={logOpen} onClose={() => setLogOpen(false)} title="Add Monitoring Entry" maxWidth="max-w-md">
        <form onSubmit={handleAddRecord} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">Entry Type</label>
            <select
              className="jauvi-input"
              value={recType}
              onChange={(e) => {
                const nextType = e.target.value;
                setRecType(nextType);
                if (nextType === 'bilirubin') {
                  const s = suggestBilirubinSeverity(recVal, patient?.patient_group);
                  if (s) setRecSeverity(s.level);
                }
              }}
            >
              <option value="bilirubin">Bilirubin Reading (mg/dL)</option>
              <option value="symptom">Symptom</option>
              <option value="observation">Visual Observation Note</option>
              <option value="feeding">Feeding Note (Newborn)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">Title *</label>
            <input className="jauvi-input" required value={recTitle} onChange={(e) => setRecTitle(e.target.value)} placeholder="e.g. Repeat bilirubin lab test" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">
                {recType === 'bilirubin' ? 'Bilirubin Value (mg/dL)' : 'Numeric Value (optional)'}
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                className="jauvi-input"
                value={recVal}
                onChange={(e) => {
                  const v = e.target.value;
                  setRecVal(v);
                  if (recType === 'bilirubin') {
                    const s = suggestBilirubinSeverity(v, patient?.patient_group);
                    if (s) setRecSeverity(s.level);
                  }
                }}
                placeholder="mg/dL"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">Severity {recType === 'bilirubin' ? '(Auto-updated)' : ''}</label>
              <select className="jauvi-input" value={recSeverity} onChange={(e) => setRecSeverity(e.target.value)}>
                <option value="info">Info</option>
                <option value="mild">Mild</option>
                <option value="moderate">Moderate</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          {severityHint && (
            <p className={`text-[11px] rounded-lg px-3 py-2 border font-medium ${
              severityHint.level === 'urgent'
                ? 'bg-red-50 border-red-200 text-red-800'
                : severityHint.level === 'moderate'
                ? 'bg-[#FDF5DF] border-[#E9B949] text-[#5C4A00]'
                : 'bg-[#E6F4F5] border-[#B4DDE1] text-[#06636E]'
            }`}>
              {severityHint.hint}
            </p>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">Notes</label>
            <textarea rows={2} className="jauvi-input" value={recDetails} onChange={(e) => setRecDetails(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLogOpen(false)} className="jauvi-btn-secondary px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="jauvi-btn-primary px-5 py-2 text-sm">Save Entry</button>
          </div>
        </form>
      </Modal>

      {/* Schedule Appointment Modal */}
      <Modal open={apptOpen} onClose={() => setApptOpen(false)} title="Schedule Follow-up Visit" maxWidth="max-w-md">
        <form onSubmit={handleAddAppt} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">Visit Title *</label>
            <input className="jauvi-input" required value={apptTitle} onChange={(e) => setApptTitle(e.target.value)} placeholder="e.g. Pediatric bilirubin check" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">Doctor / Clinic</label>
              <input className="jauvi-input" value={apptProvider} onChange={(e) => setApptProvider(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">Location</label>
              <input className="jauvi-input" value={apptLocation} onChange={(e) => setApptLocation(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">Date & Time *</label>
            <input type="datetime-local" required className="jauvi-input" value={apptDate} onChange={(e) => setApptDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">Notes</label>
            <textarea rows={2} className="jauvi-input" value={apptNotes} onChange={(e) => setApptNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setApptOpen(false)} className="jauvi-btn-secondary px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="jauvi-btn-primary px-5 py-2 text-sm">Save Reminder</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
