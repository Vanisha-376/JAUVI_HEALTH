import React, { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { FlaskConical, Database, AlertTriangle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { I18N } from '../lib/i18n';
import { PILLAR_I18N, UI_LABELS_I18N } from '../lib/contentI18n';
import type { Language } from '../types';
import { ErrorState, LoadingState, StatusBadge } from '../components/StateViews';
import { ReliabilitySimulator } from '../components/ReliabilitySimulator';

interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall_sensitivity: number;
  specificity: number;
  f1_score: number;
  roc_auc: number;
  brier_score: number;
  confusion_matrix: { tn: number; fp: number; fn: number; tp: number };
}

interface ResearchResponse {
  research_theme: string;
  pillars: Array<{ code: string; title: string; existing: string; proposed: string; status: string }>;
  evaluation: {
    dataset_id: string;
    is_clinical_validation: boolean;
    disclaimer: string;
    trained_at: string;
    split_summary: {
      total_patients: number;
      train_patients: number;
      validation_patients: number;
      test_patients: number;
      positive_prevalence_test: number;
      patient_level_leakage_free: boolean;
    };
    selected_model: string;
    model_comparison: Array<{
      model_name: string;
      cv_roc_auc_mean: number;
      cv_roc_auc_std: number;
      val_metrics: ModelMetrics;
      test_metrics: ModelMetrics;
    }>;
    roc_curve: Array<{ fpr: number; tpr: number }>;
    calibration_curve: Array<{ mean_predicted: number; observed_positive: number }>;
    global_feature_importance: Array<{ feature: string; importance: number }>;
    experiments: {
      multimodal_ablation: Array<{ modality: string } & ModelMetrics>;
      lighting_robustness: Array<{ condition: string; n: number } & ModelMetrics>;
      skin_pigmentation_fairness: Array<{ group: string; n: number } & ModelMetrics>;
      cross_device_consistency: Array<{ device: string; mean_score_shift: number } & ModelMetrics>;
      missing_data_stress_test: Array<{ scenario: string } & ModelMetrics>;
    };
  } | null;
  datasets: Array<{
    code: string;
    title: string;
    source_org: string;
    year_or_date: string;
    population: string;
    license_or_access: string;
    limitations: string;
  }>;
}

export const ResearchPage: React.FC<{ language: Language }> = ({ language }) => {
  const t = I18N[language];
  const lbl = UI_LABELS_I18N[language];
  const [data, setData] = useState<ResearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setData(await apiFetch<ResearchResponse>('/api/research/overview'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load research analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState message={t.common.loading} />;
  if (error || !data) return <ErrorState message={error || t.common.noData} onRetry={load} />;

  const ev = data.evaluation;
  const selectedEntry = ev?.model_comparison.find((m) => m.model_name === ev.selected_model);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-[#142B45] flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-[#087F8C]" /> {t.research.title}
          </h2>
          <p className="text-sm text-[#52677C] mt-0.5">{t.research.subtitle}</p>
        </div>
        <StatusBadge label={lbl.syntheticTag} tone="gold" />
      </div>

      {/* Interactive Uncertainty-Awareness Simulator */}
      <ReliabilitySimulator />

      {/* 8 Research Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {data.pillars.map((p) => {
          const lp = PILLAR_I18N[language][p.code];
          return (
            <div key={p.code} className="jauvi-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="w-7 h-7 rounded-lg bg-[#087F8C] text-white text-xs font-bold flex items-center justify-center">{p.code}</span>
                <span className="text-[10px] font-bold uppercase text-[#087F8C]">{lbl.pillar}</span>
              </div>
              <h3 className="font-bold text-sm text-[#142B45]">{lp?.title ?? p.title}</h3>
              <p className="text-[11px] text-[#52677C]"><strong>{lbl.existing}:</strong> {lp?.existing ?? p.existing}</p>
              <p className="text-[11px] text-[#142B45]"><strong>{lbl.contribution}:</strong> {lp?.proposed ?? p.proposed}</p>
              <div className="text-[10px] font-semibold text-[#06636E] pt-1 border-t border-[#EDF2F6]">{lp?.status ?? p.status}</div>
            </div>
          );
        })}
      </div>

      {ev && (
        <>
          {/* Model Comparison Table */}
          <div className="jauvi-card p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="font-bold text-base text-[#142B45]">{t.research.comparisonTitle} (n={ev.split_summary.test_patients})</h3>
              <span className="text-xs text-[#52677C]">
                Selected via Validation ROC-AUC: <strong className="text-[#087F8C]">{ev.selected_model}</strong>
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F5F8FA] text-[#52677C]">
                  <tr>
                    <th className="p-2.5 rounded-l-lg">Model</th>
                    <th className="p-2.5">5-Fold CV AUC</th>
                    <th className="p-2.5">Acc</th>
                    <th className="p-2.5">Prec</th>
                    <th className="p-2.5">Sens</th>
                    <th className="p-2.5">Spec</th>
                    <th className="p-2.5">F1</th>
                    <th className="p-2.5">ROC-AUC</th>
                    <th className="p-2.5 rounded-r-lg">Brier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F8]">
                  {ev.model_comparison.map((m) => (
                    <tr key={m.model_name} className={m.model_name === ev.selected_model ? 'bg-[#E6F4F5]/50 font-semibold' : ''}>
                      <td className="p-2.5 text-[#142B45]">{m.model_name}</td>
                      <td className="p-2.5">{m.cv_roc_auc_mean.toFixed(3)} ± {m.cv_roc_auc_std.toFixed(3)}</td>
                      <td className="p-2.5">{m.test_metrics.accuracy.toFixed(3)}</td>
                      <td className="p-2.5">{m.test_metrics.precision.toFixed(3)}</td>
                      <td className="p-2.5">{m.test_metrics.recall_sensitivity.toFixed(3)}</td>
                      <td className="p-2.5">{m.test_metrics.specificity.toFixed(3)}</td>
                      <td className="p-2.5">{m.test_metrics.f1_score.toFixed(3)}</td>
                      <td className="p-2.5">{m.test_metrics.roc_auc.toFixed(3)}</td>
                      <td className="p-2.5">{m.test_metrics.brier_score.toFixed(3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ROC, Calibration & Confusion Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="jauvi-card p-5 space-y-2">
              <h3 className="font-bold text-sm text-[#142B45]">{t.research.rocTitle}</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={ev.roc_curve}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5EDF2" />
                    <XAxis dataKey="fpr" type="number" domain={[0, 1]} tick={{ fontSize: 10 }} label={{ value: 'FPR', position: 'insideBottom', offset: -2, fontSize: 10 }} />
                    <YAxis type="number" domain={[0, 1]} tick={{ fontSize: 10 }} label={{ value: 'TPR', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                    <Tooltip />
                    <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke="#9FB3C8" strokeDasharray="4 4" />
                    <Line type="monotone" dataKey="tpr" stroke="#087F8C" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="jauvi-card p-5 space-y-2">
              <h3 className="font-bold text-sm text-[#142B45]">{t.research.calibrationTitle}</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={ev.calibration_curve}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5EDF2" />
                    <XAxis dataKey="mean_predicted" type="number" domain={[0, 1]} tick={{ fontSize: 10 }} />
                    <YAxis type="number" domain={[0, 1]} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke="#9FB3C8" strokeDasharray="4 4" />
                    <Line type="monotone" dataKey="observed_positive" stroke="#E9B949" strokeWidth={2.5} dot={{ r: 4, fill: '#142B45' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {selectedEntry && (
              <div className="jauvi-card p-5 space-y-3">
                <h3 className="font-bold text-sm text-[#142B45]">{t.research.confusionTitle}</h3>
                <div className="grid grid-cols-2 gap-3 text-center pt-3">
                  <div className="p-4 rounded-xl bg-[#E6F4F5] border border-[#B4DDE1]">
                    <div className="text-[11px] font-semibold text-[#06636E]">True Negatives</div>
                    <div className="text-2xl font-extrabold text-[#142B45] mt-1">{selectedEntry.test_metrics.confusion_matrix.tn}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-[#FDF5DF] border border-[#E9B949]">
                    <div className="text-[11px] font-semibold text-[#7A5904]">False Positives</div>
                    <div className="text-2xl font-extrabold text-[#142B45] mt-1">{selectedEntry.test_metrics.confusion_matrix.fp}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200">
                    <div className="text-[11px] font-semibold text-red-800">False Negatives</div>
                    <div className="text-2xl font-extrabold text-[#142B45] mt-1">{selectedEntry.test_metrics.confusion_matrix.fn}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="text-[11px] font-semibold text-emerald-800">True Positives</div>
                    <div className="text-2xl font-extrabold text-[#142B45] mt-1">{selectedEntry.test_metrics.confusion_matrix.tp}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Fairness, Lighting & Missing-Data Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="jauvi-card p-5 space-y-3">
              <h3 className="font-bold text-sm text-[#142B45]">{t.research.fairnessTitle}</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ev.experiments.skin_pigmentation_fairness}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5EDF2" />
                    <XAxis dataKey="group" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 1]} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="roc_auc" name="ROC-AUC" fill="#087F8C" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="recall_sensitivity" name="Sensitivity" fill="#E9B949" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="jauvi-card p-5 space-y-3">
              <h3 className="font-bold text-sm text-[#142B45]">{t.research.missingTitle}</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ev.experiments.missing_data_stress_test} layout="vertical" margin={{ left: 12, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5EDF2" />
                    <XAxis type="number" domain={[0, 1]} tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="scenario" width={175} tick={{ fontSize: 9.5 }} />
                    <Tooltip />
                    <Bar dataKey="roc_auc" name="ROC-AUC" fill="#142B45" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="jauvi-card p-5 space-y-3">
              <h3 className="font-bold text-sm text-[#142B45]">Lighting Robustness Across Ambient Conditions</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F5F8FA] text-[#52677C]">
                    <tr><th className="p-2">Lighting</th><th className="p-2">n</th><th className="p-2">Sens</th><th className="p-2">Spec</th><th className="p-2">ROC-AUC</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F4F8]">
                    {ev.experiments.lighting_robustness.map((l) => (
                      <tr key={l.condition}>
                        <td className="p-2 font-medium">{l.condition}</td>
                        <td className="p-2">{l.n}</td>
                        <td className="p-2">{l.recall_sensitivity.toFixed(3)}</td>
                        <td className="p-2">{l.specificity.toFixed(3)}</td>
                        <td className="p-2 font-bold">{l.roc_auc.toFixed(3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="jauvi-card p-5 space-y-3">
              <h3 className="font-bold text-sm text-[#142B45]">Cross-Device Camera Shift & Multimodal Ablation</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F5F8FA] text-[#52677C]">
                    <tr><th className="p-2">Modality / Device</th><th className="p-2">ROC-AUC</th><th className="p-2">F1</th><th className="p-2">Brier</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F4F8]">
                    {ev.experiments.multimodal_ablation.map((a) => (
                      <tr key={a.modality}>
                        <td className="p-2 font-medium">{a.modality}</td>
                        <td className="p-2 font-bold">{a.roc_auc.toFixed(3)}</td>
                        <td className="p-2">{a.f1_score.toFixed(3)}</td>
                        <td className="p-2">{a.brier_score.toFixed(3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Dataset Registry */}
      <section className="space-y-3">
        <h3 className="text-lg font-bold text-[#142B45] flex items-center gap-2">
          <Database className="w-5 h-5 text-[#087F8C]" /> {t.research.datasetsTitle}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.datasets.map((d) => (
            <div key={d.code} className="jauvi-card p-5 space-y-2 text-xs">
              <div className="font-bold text-sm text-[#142B45]">{d.title}</div>
              <div className="text-[#087F8C] font-semibold">{d.source_org} ({d.year_or_date})</div>
              <div><strong>Population:</strong> {d.population}</div>
              <div><strong>License:</strong> {d.license_or_access}</div>
              <div className="text-[#52677C] pt-1 border-t border-[#EDF2F6]"><strong>Limitations:</strong> {d.limitations}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
