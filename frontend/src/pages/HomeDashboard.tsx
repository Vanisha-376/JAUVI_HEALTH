import React, { useEffect, useState } from 'react';
import {
  Camera,
  FileText,
  Brain,
  Users,
  Calendar,
  Activity,
  BookOpen,
  ArrowRight,
  Bell,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { I18N } from '../lib/i18n';
import type { Language, NavKey, User } from '../types';
import { ErrorState, LoadingState, StatusBadge } from '../components/StateViews';

interface DashboardSummary {
  counts: {
    patients: number;
    reports: number;
    camera_checks: number;
    assessments: number;
    upcoming_appointments: number;
  };
  unread_notifications: number;
  patient_summaries: Array<{
    id: number;
    display_name: string;
    patient_group: string;
    is_demo: boolean;
    age_years: number | null;
    age_hours: number | null;
  }>;
  recent_assessments: Array<{
    id: number;
    patient_id: number;
    patient_name: string;
    workflow_type: string;
    support_tier: string;
    reliability_score: number;
    reliability_status: string;
    uncertainty_level: string;
    created_at: string | null;
  }>;
  recent_monitoring: Array<{
    id: number;
    patient_name: string;
    title: string;
    severity: string;
    record_type: string;
    numeric_value: number | null;
    unit: string;
    recorded_at: string | null;
  }>;
  upcoming_appointments: Array<{
    id: number;
    patient_name: string;
    title: string;
    provider_name: string;
    scheduled_for: string | null;
  }>;
}

interface HomeDashboardProps {
  user: User;
  language: Language;
  onNavigate: (nav: NavKey) => void;
  onSelectPatient: (id: number) => void;
}

const tierTone = (tier: string): 'green' | 'gold' | 'red' | 'grey' | 'teal' => {
  if (tier === 'low_concern') return 'green';
  if (tier === 'moderate_followup') return 'gold';
  if (tier === 'urgent_clinical' || tier === 'high_priority') return 'red';
  return 'grey';
};

export const HomeDashboard: React.FC<HomeDashboardProps> = ({ user, language, onNavigate, onSelectPatient }) => {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const t = I18N[language];

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DashboardSummary>('/api/dashboard/summary');
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState message={t.common.loading} />;
  if (error || !data) return <ErrorState message={error || t.common.noData} onRetry={load} />;

  return (
    <div className="space-y-6">
      {/* Calm Hero Card */}
      <section className="rounded-2xl bg-[#142B45] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-xl">
          <div className="text-xs font-semibold tracking-wider text-[#E9B949] mb-2">
            JAUVI HEALTH
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            {t.home.welcome}, {user.full_name}
          </h2>
          <p className="text-[#CFE6EA] text-sm sm:text-base mt-2 leading-relaxed">{t.home.intro}</p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('assessment')}
            className="px-4 py-2.5 rounded-xl bg-[#087F8C] hover:bg-[#0991A0] text-white font-semibold text-sm flex items-center gap-2 transition"
          >
            <Brain className="w-4 h-4" /> {t.home.startAssessment}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('camera')}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-sm flex items-center gap-2 transition"
          >
            <Camera className="w-4 h-4" /> {t.home.cameraShortcut}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="px-4 py-2.5 rounded-xl bg-[#E9B949] hover:bg-[#F0C55E] text-[#142B45] font-semibold text-sm flex items-center gap-2 transition"
          >
            <FileText className="w-4 h-4" /> {t.home.uploadShortcut}
          </button>
        </div>
      </section>

      {/* Clean 3-Step Care Journey Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {[
          { step: '01', title: t.home.cameraShortcut, desc: t.camera.subtitle, nav: 'camera' as NavKey },
          { step: '02', title: t.reports.title, desc: t.reports.subtitle, nav: 'reports' as NavKey },
          { step: '03', title: t.assessment.titleAdult, desc: t.assessment.scorecardSubtitle, nav: 'assessment' as NavKey },
        ].map((item) => (
          <button
            key={item.step}
            type="button"
            onClick={() => onNavigate(item.nav)}
            className="jauvi-card p-4 text-left hover:border-[#087F8C] transition flex items-start gap-3.5 group"
          >
            <span className="w-8 h-8 rounded-lg bg-[#142B45] text-[#E9B949] font-display font-extrabold text-xs flex items-center justify-center shrink-0">
              {item.step}
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#142B45] group-hover:text-[#087F8C] transition">{item.title}</div>
              <p className="text-xs text-[#52677C] mt-0.5 line-clamp-2">{item.desc}</p>
            </div>
          </button>
        ))}
      </section>

      {/* Summary Counts */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {[
          { label: t.home.profiles, value: data.counts.patients, icon: Users, nav: 'patients' as NavKey },
          { label: t.home.reports, value: data.counts.reports, icon: FileText, nav: 'reports' as NavKey },
          { label: t.home.cameraChecks, value: data.counts.camera_checks, icon: Camera, nav: 'camera' as NavKey },
          { label: t.home.assessments, value: data.counts.assessments, icon: Brain, nav: 'assessment' as NavKey },
          { label: t.home.upcomingVisits, value: data.counts.upcoming_appointments, icon: Calendar, nav: 'monitoring' as NavKey },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onNavigate(item.nav)}
            className="jauvi-card p-4 text-left hover:border-[#087F8C] transition group"
          >
            <div className="flex items-center justify-between text-[#087F8C] mb-2">
              <item.icon className="w-5 h-5" />
              <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition" />
            </div>
            <div className="text-2xl font-extrabold text-[#142B45]">{item.value}</div>
            <div className="text-xs font-medium text-[#52677C] mt-0.5">{item.label}</div>
          </button>
        ))}
      </section>

      {/* Three-Column Clean Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="jauvi-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-[#142B45]">{t.home.profiles}</h3>
            <button type="button" onClick={() => onNavigate('patients')} className="text-xs font-semibold text-[#087F8C] hover:underline">
              {t.home.manage}
            </button>
          </div>
          {data.patient_summaries.length === 0 ? (
            <p className="text-sm text-[#52677C]">{t.home.noProfiles}</p>
          ) : (
            <div className="space-y-2.5">
              {data.patient_summaries.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onSelectPatient(p.id);
                    onNavigate('assessment');
                  }}
                  className="w-full p-3 rounded-xl border border-[#E5EDF2] hover:border-[#087F8C] hover:bg-[#F5FBFC] text-left flex items-center justify-between gap-2 transition"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#142B45] truncate">{p.display_name}</div>
                    <div className="text-xs text-[#52677C] mt-0.5 capitalize">
                      {p.patient_group}
                      {p.patient_group === 'newborn' && p.age_hours !== null
                        ? ` · ${p.age_hours} h`
                        : p.age_years !== null
                        ? ` · ${p.age_years} y`
                        : ''}
                    </div>
                  </div>
                  <StatusBadge label={p.patient_group.toUpperCase()} tone={p.patient_group === 'newborn' ? 'gold' : 'teal'} />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="jauvi-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-[#142B45]">{t.home.recentAssessments}</h3>
            <button type="button" onClick={() => onNavigate('assessment')} className="text-xs font-semibold text-[#087F8C] hover:underline">
              {t.home.open}
            </button>
          </div>
          {data.recent_assessments.length === 0 ? (
            <p className="text-sm text-[#52677C]">{t.home.noAssessments}</p>
          ) : (
            <div className="space-y-2.5">
              {data.recent_assessments.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-[#F5F8FA] border border-[#E5EDF2] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#142B45] truncate">{a.patient_name}</span>
                    <StatusBadge label={a.support_tier.replace(/_/g, ' ').toUpperCase()} tone={tierTone(a.support_tier)} />
                  </div>
                  <div className="text-xs text-[#52677C] flex flex-wrap gap-x-3 gap-y-1">
                    <span>{t.home.reliability}: <strong>{a.reliability_score}/100</strong></span>
                    <span>{t.home.uncertainty}: <strong className="capitalize">{a.uncertainty_level}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="jauvi-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-[#142B45] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#087F8C]" /> {t.home.remindersVisits}
            </h3>
            {data.unread_notifications > 0 && (
              <StatusBadge label={`${data.unread_notifications}`} tone="gold" />
            )}
          </div>
          {data.upcoming_appointments.length === 0 ? (
            <p className="text-sm text-[#52677C]">{t.home.noVisits}</p>
          ) : (
            <div className="space-y-2.5">
              {data.upcoming_appointments.map((ap) => (
                <div key={ap.id} className="p-3 rounded-xl border border-[#E5EDF2] bg-white">
                  <div className="text-sm font-semibold text-[#142B45]">{ap.title}</div>
                  <div className="text-xs text-[#52677C] mt-0.5">{ap.patient_name} · {ap.provider_name || 'Clinic'}</div>
                  <div className="text-xs font-semibold text-[#087F8C] mt-1">
                    {ap.scheduled_for ? new Date(ap.scheduled_for).toLocaleString() : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="pt-2 border-t border-[#EDF2F6] flex items-center justify-between text-xs">
            <button type="button" onClick={() => onNavigate('monitoring')} className="font-semibold text-[#087F8C] hover:underline flex items-center gap-1">
              <Activity className="w-3.5 h-3.5" /> {t.home.openMonitoring}
            </button>
            <button type="button" onClick={() => onNavigate('info')} className="font-semibold text-[#142B45] hover:underline flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" /> {t.home.jaundiceGuide}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
