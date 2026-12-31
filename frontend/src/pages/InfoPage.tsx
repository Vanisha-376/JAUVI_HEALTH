import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BookOpen, ExternalLink, Globe, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { I18N } from '../lib/i18n';
import { EDUCATION_I18N, GLOBAL_STAT_I18N, GUIDELINE_I18N, REGION_DETAIL_I18N, REGION_NAME_I18N, UI_LABELS_I18N } from '../lib/contentI18n';
import type { Language } from '../types';
import { ErrorState, LoadingState, StatusBadge } from '../components/StateViews';

interface RegionalProfile {
  region: string;
  focus: string;
  sources: string;
  year: string;
  population: string;
  definition: string;
  accessibility_note: string;
  limitations: string;
  reference_count: number;
}

interface InfoOverview {
  education_sections: Array<{
    id: string;
    title: string;
    summary: string;
    points: string[];
  }>;
  regional_profiles?: RegionalProfile[];
  guidelines: Array<{
    code: string;
    title: string;
    source_org: string;
    year_or_date: string;
    population: string;
    region: string;
    license_or_access: string;
    key_points: string[];
    url: string;
    limitations: string;
  }>;
  global_statistics: Array<{
    code: string;
    title: string;
    source_org: string;
    year_or_date: string;
    population: string;
    region: string;
    metric: string;
    definition: string;
    note: string;
    limitations: string;
  }>;
  integrity_note: string;
}

export const InfoPage: React.FC<{ language: Language }> = ({ language }) => {
  const t = I18N[language];
  const lbl = UI_LABELS_I18N[language];
  const [data, setData] = useState<InfoOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string>('All');

  const load = async () => {
    setLoading(true);
    try {
      setData(await apiFetch<InfoOverview>('/api/info/overview'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load health information.');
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-[#142B45]">{t.info.title}</h2>
          <p className="text-sm text-[#52677C] mt-0.5">{t.info.subtitle}</p>
        </div>
        <StatusBadge label="WHO · UNICEF · CDC · AAP" tone="teal" />
      </div>

      {/* Education Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.education_sections.map((sec) => {
          const loc = EDUCATION_I18N[language][sec.id];
          const title = loc?.title ?? sec.title;
          const summary = loc?.summary ?? sec.summary;
          const points = loc?.points ?? sec.points;
          return (
            <article key={sec.id} className="jauvi-card p-5 space-y-3">
              <h3 className="font-bold text-base text-[#142B45] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#087F8C] shrink-0" />
                {title}
              </h3>
              <p className="text-sm text-[#334E68] leading-relaxed">{summary}</p>
              <ul className="list-disc pl-5 text-xs text-[#334E68] space-y-1.5 m-0">
                {points.map((pt, idx) => <li key={idx}>{pt}</li>)}
              </ul>
            </article>
          );
        })}
      </div>

      {/* 7-Region Global Explorer & Evidence Coverage Chart */}
      {data.regional_profiles && data.regional_profiles.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-[#142B45] flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#087F8C]" /> {t.info.regionTitle}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {['All', ...data.regional_profiles.map((r) => r.region)].map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setSelectedRegion(reg)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                    selectedRegion === reg
                      ? 'bg-[#087F8C] text-white border-[#087F8C]'
                      : 'bg-white text-[#334E68] border-[#DDE6EC] hover:border-[#087F8C]'
                  }`}
                >
                  {REGION_NAME_I18N[language][reg] ?? reg}
                </button>
              ))}
            </div>
          </div>

          <div className="jauvi-card p-5 space-y-2">
            <div className="text-xs font-bold text-[#142B45]">{lbl.chartCaption}</div>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.regional_profiles.map((r) => ({ ...r, displayRegion: REGION_NAME_I18N[language][r.region] ?? r.region }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EDF2" />
                  <XAxis dataKey="displayRegion" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="reference_count" name={t.info.chartTitle} fill="#087F8C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.regional_profiles
              .filter((r) => selectedRegion === 'All' || r.region === selectedRegion)
              .map((r) => {
                const rd = REGION_DETAIL_I18N[language][r.region];
                return (
                  <div key={r.region} className="jauvi-card p-5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#142B45]">{REGION_NAME_I18N[language][r.region] ?? r.region}</span>
                      <StatusBadge label={r.year} tone="teal" />
                    </div>
                    <div className="text-[#087F8C] font-semibold">{rd?.focus ?? r.focus}</div>
                    <p className="text-[#334E68] leading-relaxed">{rd?.accessibility_note ?? r.accessibility_note}</p>
                    <div className="text-[11px] text-[#52677C] space-y-1 pt-2 border-t border-[#EDF2F6]">
                      <div><strong>{lbl.population}:</strong> {rd?.population ?? r.population}</div>
                      <div><strong>{lbl.sources}:</strong> {r.sources}</div>
                      <div><strong>{lbl.limitations}:</strong> {rd?.limitations ?? r.limitations}</div>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* Global Context & Statistics (No Invented Numbers) */}
      <section className="space-y-3">
        <h3 className="text-lg font-bold text-[#142B45] flex items-center gap-2">
          <Globe className="w-5 h-5 text-[#087F8C]" /> {t.info.globalContext}
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {data.global_statistics.map((st) => {
            const ls = GLOBAL_STAT_I18N[language][st.code];
            return (
              <div key={st.code} className="jauvi-card p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#087F8C]">{REGION_NAME_I18N[language][st.region] ?? st.region}</span>
                  <span className="text-[11px] font-medium text-[#627D98]">{st.year_or_date}</span>
                </div>
                <h4 className="font-bold text-sm text-[#142B45]">{ls?.title ?? st.title}</h4>
                <p className="text-xs text-[#243B53] leading-relaxed">{ls?.metric ?? st.metric}</p>
                <div className="text-[11px] text-[#52677C] space-y-1 pt-2 border-t border-[#EDF2F6]">
                  <div><strong>{lbl.population}:</strong> {ls?.population ?? st.population}</div>
                  <div><strong>{lbl.definition}:</strong> {ls?.definition ?? st.definition}</div>
                  <div><strong>{lbl.sources}:</strong> {st.source_org}</div>
                  <div><strong>{lbl.limitations}:</strong> {ls?.limitations ?? st.limitations}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Authoritative Guidelines */}
      <section className="space-y-3">
        <h3 className="text-lg font-bold text-[#142B45] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#087F8C]" /> {t.info.guidelinesTitle}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.guidelines.map((g) => {
            const lg = GUIDELINE_I18N[language][g.code];
            return (
              <div key={g.code} className="jauvi-card p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-bold text-sm text-[#142B45]">{lg?.title ?? g.title}</h4>
                  <StatusBadge label={g.year_or_date} tone="navy" />
                </div>
                <div className="text-xs text-[#087F8C] font-semibold">{g.source_org} · {lg?.population ?? g.population}</div>
                <ul className="list-disc pl-5 text-xs text-[#334E68] space-y-1 m-0">
                  {(lg?.key_points ?? g.key_points).map((kp, i) => <li key={i}>{kp}</li>)}
                </ul>
                <div className="text-[11px] text-[#52677C] pt-2 border-t border-[#EDF2F6] flex flex-col gap-1">
                  <span><strong>{lbl.limitations}:</strong> {lg?.limitations ?? g.limitations}</span>
                  {g.url && (
                    <a href={g.url} target="_blank" rel="noreferrer" className="text-[#087F8C] font-semibold inline-flex items-center gap-1 hover:underline">
                      {lbl.viewSource} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
