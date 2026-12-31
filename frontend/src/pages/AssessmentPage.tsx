import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from 'recharts';
import { Brain, Baby, Play, CheckCircle2, AlertTriangle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { I18N } from '../lib/i18n';
import { trTier } from '../lib/contentI18n';
import type { Assessment, Language, PatientProfile, UiMode, User } from '../types';
import { ReliabilityScorecard } from '../components/ReliabilityScorecard';
import { NeonatalNomogramChart } from '../components/NeonatalNomogramChart';
import { EmptyState, StatusBadge } from '../components/StateViews';

interface AssessmentPageProps {
  language: Language;
  user: User;
  patient: PatientProfile | null;
  uiMode: UiMode;
}

const tierInfo = (tier: string): { label: string; tone: 'green' | 'gold' | 'red' | 'grey' } => {
  switch (tier) {
    case 'urgent_clinical': return { label: 'URGENT CLINICAL EVALUATION', tone: 'red' };
    case 'high_priority': return { label: 'HIGH PRIORITY REVIEW', tone: 'red' };
    case 'moderate_followup': return { label: 'MODERATE FOLLOW-UP', tone: 'gold' };
    case 'low_concern': return { label: 'LOWER EXPERIMENTAL CONCERN', tone: 'green' };
    default: return { label: 'INCONCLUSIVE — MORE INFO NEEDED', tone: 'grey' };
  }
};

export const AssessmentPage: React.FC<AssessmentPageProps> = ({ language, user, patient, uiMode }) => {
  const t = I18N[language];
  const [history, setHistory] = useState<Assessment[]>([]);
  const [current, setCurrent] = useState<Assessment | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Optional direct inputs for quick reassessment
  const [totalBili, setTotalBili] = useState('');
  const [altVal, setAltVal] = useState('');
  const [ageHours, setAgeHours] = useState('');
  const [gaWeeks, setGaWeeks] = useState('');
  const [ackNote, setAckNote] = useState('');

  const loadHistory = async (pid: number) => {
    try {
      const res = await apiFetch<{ assessments: Assessment[] }>(`/api/assessments/patient/${pid}`);
      setHistory(res.assessments);
      setCurrent(res.assessments[0] ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load assessments.');
    }
  };

  useEffect(() => {
    if (patient) {
      setTotalBili('');
      setAltVal('');
      setAgeHours(patient.age_hours !== null ? String(patient.age_hours) : '');
      setGaWeeks(patient.gestational_age_weeks !== null ? String(patient.gestational_age_weeks) : '');
      loadHistory(patient.id);
    }
  }, [patient]);

  const handleRun = async () => {
    if (!patient) return;
    setRunning(true);
    setError(null);
    try {
      const body: Record<string, unknown> = { patient_id: patient.id };
      if (totalBili) body.total_bilirubin = Number(totalBili);
      if (altVal) body.alt = Number(altVal);
      if (patient.patient_group === 'newborn') {
        if (ageHours) body.age_hours = Number(ageHours);
        if (gaWeeks) body.gestational_age_weeks = Number(gaWeeks);
      }
      const res = await apiFetch<{ assessment: Assessment }>('/api/assessments/run', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setCurrent(res.assessment);
      await loadHistory(patient.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Assessment failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleAcknowledge = async () => {
    if (!current) return;
    try {
      const res = await apiFetch<{ assessment: Assessment }>(`/api/assessments/${current.id}/acknowledge`, {
        method: 'POST',
        body: JSON.stringify({ note: ackNote }),
      });
      setCurrent(res.assessment);
      setAckNote('');
      if (patient) await loadHistory(patient.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Clinician acknowledgement failed.');
    }
  };

  if (!patient) {
    return <EmptyState title={t.common.selectProfileTitle} description={t.common.selectProfileDesc} />;
  }

  const isNewborn = patient.patient_group === 'newborn';
  const chartData = (current?.feature_contributions || [])
    .filter((f) => f.direction !== 'missing')
    .slice(0, 8)
    .map((f) => ({ name: f.label.length > 26 ? f.label.slice(0, 26) + '…' : f.label, contribution: f.contribution }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#142B45] flex items-center gap-2">
            {isNewborn ? <Baby className="w-6 h-6 text-[#087F8C]" /> : <Brain className="w-6 h-6 text-[#087F8C]" />}
            {isNewborn ? t.assessment.titleNewborn : t.assessment.titleAdult}
          </h2>
          <p className="text-sm text-[#52677C] mt-0.5">
            {patient.display_name} · {isNewborn ? t.assessment.subtitleNewborn : t.assessment.subtitleAdult}
          </p>
        </div>
        <StatusBadge
          label={isNewborn ? 'AAP 2022 REF' : 'EXPERIMENTAL'}
          tone={isNewborn ? 'teal' : 'gold'}
        />
      </div>

      {isNewborn && (
        <div className="px-4 py-2.5 rounded-xl bg-[#FDF5DF] border border-[#E9B949] text-[#5C4A00] text-xs font-medium">
          {t.newbornNoteShort}
        </div>
      )}

      {/* Run Assessment Control Panel */}
      <div className="jauvi-card p-5 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-[#52677C]">
          {t.assessment.quickOverride}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">
              {isNewborn ? 'Measured TSB/TcB (mg/dL)' : 'Total Bilirubin (mg/dL)'}
            </label>
            <input type="number" step="0.1" min="0" className="jauvi-input" value={totalBili} onChange={(e) => setTotalBili(e.target.value)} placeholder="Use latest lab report" />
          </div>
          {isNewborn ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#142B45] mb-1">Age in Hours</label>
                <input type="number" step="0.5" min="0" className="jauvi-input" value={ageHours} onChange={(e) => setAgeHours(e.target.value)} placeholder="e.g. 56" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#142B45] mb-1">Gestational Age (weeks)</label>
                <input type="number" step="0.5" min="22" max="44" className="jauvi-input" value={gaWeeks} onChange={(e) => setGaWeeks(e.target.value)} placeholder="e.g. 38" />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-[#142B45] mb-1">ALT / SGPT (U/L)</label>
              <input type="number" step="1" min="0" className="jauvi-input" value={altVal} onChange={(e) => setAltVal(e.target.value)} placeholder="Use latest lab report" />
            </div>
          )}
          <div className="flex items-end">
            <button type="button" onClick={handleRun} disabled={running} className="w-full jauvi-btn-primary py-2.5 text-sm flex items-center justify-center gap-2">
              <Play className="w-4 h-4" /> {running ? t.assessment.running : t.assessment.run}
            </button>
          </div>
        </div>
        {error && <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>}
      </div>

      {/* Assessment Output */}
      {current ? (
        <div className="space-y-6">
          {/* Primary Result Banner */}
          <div className="jauvi-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#52677C]">{current.model_name}</div>
                <h3 className="text-xl font-extrabold text-[#142B45] mt-1">
                  {trTier(current.support_tier, language)}
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                <StatusBadge label={`UNCERTAINTY: ${current.uncertainty_level.toUpperCase()}`} tone={current.uncertainty_level === 'low' ? 'teal' : current.uncertainty_level === 'moderate' ? 'gold' : 'red'} />
                {current.risk_score !== null && uiMode === 'professional' && (
                  <StatusBadge label={`EXP. SCORE: ${(current.risk_score * 100).toFixed(1)}%`} tone="navy" />
                )}
              </div>
            </div>

            <p className="text-sm text-[#243B53] leading-relaxed">{current.explanation_summary}</p>

            <div className="p-4 rounded-xl bg-[#F5F8FA] border border-[#E5EDF2]">
              <div className="text-xs font-bold text-[#142B45] mb-2">{t.assessment.nextSteps}</div>
              <ul className="list-disc pl-5 text-sm text-[#334E68] space-y-1 m-0">
                {current.next_steps.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>

            {/* Clinician Acknowledgement (RBAC) */}
            {current.clinician_acknowledged ? (
              <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span><strong>Reviewed by clinician:</strong> {current.acknowledged_note || 'Acknowledged.'}</span>
              </div>
            ) : (
              ['doctor', 'nurse', 'admin'].includes(user.role) && (
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#EDF2F6]">
                  <input
                    className="jauvi-input flex-1 text-xs"
                    placeholder="Clinician review note (optional)"
                    value={ackNote}
                    onChange={(e) => setAckNote(e.target.value)}
                  />
                  <button type="button" onClick={handleAcknowledge} className="jauvi-btn-primary px-4 py-2 text-xs whitespace-nowrap">
                    Acknowledge as Clinician
                  </button>
                </div>
              )
            )}
          </div>

          {/* Interactive AAP 2022–Aligned Neonatal Nomogram (Newborns) */}
          {isNewborn && (
            <NeonatalNomogramChart
              ageHours={ageHours ? Number(ageHours) : patient.age_hours}
              bilirubinMgDl={
                totalBili
                  ? Number(totalBili)
                  : typeof current.inputs_snapshot?.bilirubin_mg_dl === 'number'
                  ? current.inputs_snapshot.bilirubin_mg_dl
                  : patient.previous_bilirubin_mg_dl
              }
              gestationalAgeWeeks={gaWeeks ? Number(gaWeeks) : patient.gestational_age_weeks}
              hasRiskFactors={(patient.newborn_risk_factors?.length ?? 0) > 0}
            />
          )}

          {/* Dedicated JAUVI Reliability Scorecard */}
          {current.reliability_breakdown?.components && (
            <ReliabilityScorecard scorecard={current.reliability_breakdown} />
          )}

          {/* Explainable AI Contributions */}
          {chartData.length > 0 && (
            <div className="jauvi-card p-6 space-y-4">
              <div>
                <h3 className="font-bold text-base text-[#142B45]">{t.assessment.explanationTitle}</h3>
              </div>
              <div className="w-full h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 16, right: 24, top: 8, bottom: 8 }}>
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#52677C' }} />
                    <YAxis type="category" dataKey="name" width={165} tick={{ fontSize: 11, fill: '#142B45' }} />
                    <Tooltip />
                    <ReferenceLine x={0} stroke="#142B45" />
                    <Bar dataKey="contribution" radius={[0, 6, 6, 0]}>
                      {chartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.contribution >= 0 ? '#E9B949' : '#087F8C'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {current.missing_fields.length > 0 && (
                <div className="text-xs text-[#52677C] bg-[#F5F8FA] rounded-xl p-3 border border-[#E5EDF2]">
                  <strong>Missing information factored into uncertainty:</strong> {current.missing_fields.join(', ')}
                </div>
              )}
            </div>
          )}

          {/* Prior History Count */}
          {history.length > 1 && (
            <div className="jauvi-card p-4 text-xs text-[#52677C]">
              Showing latest assessment ({history.length} total saved for {patient.display_name}). Full chronological records appear in <strong>Monitoring</strong> and PDF exports.
            </div>
          )}
        </div>
      ) : (
        <EmptyState
          title={t.assessment.emptyTitle}
          description={t.assessment.emptyDesc}
        />
      )}
    </div>
  );
};
