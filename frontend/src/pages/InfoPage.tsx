import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BookOpen, ExternalLink, Globe, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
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

export const InfoPage: React.FC = () => {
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

  if (loading) return <LoadingState message="Loading Global Jaundice Intelligence..." />;
  if (error || !data) return <ErrorState message={error || 'Information unavailable.'} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-[#142B45]">Global Jaundice Intelligence</h2>
          <p className="text-sm text-[#52677C] mt-1">
            Reliable, source-cited educational guidance covering adults, children, and newborns worldwide.
          </p>
        </div>
        <StatusBadge label="WHO · UNICEF · CDC · AAP" tone="teal" />
      </div>

      <div className="p-3.5 rounded-xl bg-[#E6F4F5] border border-[#B4DDE1] text-xs text-[#06636E] font-medium">
        {data.integrity_note}
      </div>

      {/* Education Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.education_sections.map((sec) => (
          <article key={sec.id} className="jauvi-card p-5 space-y-3">
            <h3 className="font-bold text-base text-[#142B45] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#087F8C] shrink-0" />
              {sec.title}
            </h3>
            <p className="text-sm text-[#334E68] leading-relaxed">{sec.summary}</p>
            <ul className="list-disc pl-5 text-xs text-[#334E68] space-y-1.5 m-0">
              {sec.points.map((pt, idx) => <li key={idx}>{pt}</li>)}
            </ul>
          </article>
        ))}
      </div>

      {/* 7-Region Global Explorer & Evidence Coverage Chart */}
      {data.regional_profiles && data.regional_profiles.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-[#142B45] flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#087F8C]" /> Seven-Region Global Research Explorer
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
                  {reg}
                </button>
              ))}
            </div>
          </div>

          <div className="jauvi-card p-5 space-y-2">
            <div className="text-xs font-bold text-[#142B45]">
              Curated Public-Health Reference Entries per Region (JAUVI Registry — NOT disease prevalence)
            </div>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.regional_profiles}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EDF2" />
                  <XAxis dataKey="region" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="reference_count" name="Reference entries in app" fill="#087F8C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.regional_profiles
              .filter((r) => selectedRegion === 'All' || r.region === selectedRegion)
              .map((r) => (
                <div key={r.region} className="jauvi-card p-5 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#142B45]">{r.region}</span>
                    <StatusBadge label={r.year} tone="teal" />
                  </div>
                  <div className="text-[#087F8C] font-semibold">{r.focus}</div>
                  <p className="text-[#334E68] leading-relaxed">{r.accessibility_note}</p>
                  <div className="text-[11px] text-[#52677C] space-y-1 pt-2 border-t border-[#EDF2F6]">
                    <div><strong>Population:</strong> {r.population}</div>
                    <div><strong>Sources:</strong> {r.sources}</div>
                    <div><strong>Limitations:</strong> {r.limitations}</div>
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Global Context & Statistics (No Invented Numbers) */}
      <section className="space-y-3">
        <h3 className="text-lg font-bold text-[#142B45] flex items-center gap-2">
          <Globe className="w-5 h-5 text-[#087F8C]" /> Global Epidemiology & Public Health Context
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {data.global_statistics.map((st) => (
            <div key={st.code} className="jauvi-card p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#087F8C]">{st.region}</span>
                <span className="text-[11px] font-medium text-[#627D98]">{st.year_or_date}</span>
              </div>
              <h4 className="font-bold text-sm text-[#142B45]">{st.title}</h4>
              <p className="text-xs text-[#243B53] leading-relaxed">{st.metric}</p>
              <div className="text-[11px] text-[#52677C] space-y-1 pt-2 border-t border-[#EDF2F6]">
                <div><strong>Population:</strong> {st.population}</div>
                <div><strong>Definition:</strong> {st.definition}</div>
                <div><strong>Source:</strong> {st.source_org}</div>
                <div><strong>Limitations:</strong> {st.limitations}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Authoritative Guidelines */}
      <section className="space-y-3">
        <h3 className="text-lg font-bold text-[#142B45] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#087F8C]" /> Referenced Clinical & Public-Health Guidelines
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.guidelines.map((g) => (
            <div key={g.code} className="jauvi-card p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-bold text-sm text-[#142B45]">{g.title}</h4>
                <StatusBadge label={g.year_or_date} tone="navy" />
              </div>
              <div className="text-xs text-[#087F8C] font-semibold">{g.source_org} · {g.population}</div>
              <ul className="list-disc pl-5 text-xs text-[#334E68] space-y-1 m-0">
                {g.key_points.map((kp, i) => <li key={i}>{kp}</li>)}
              </ul>
              <div className="text-[11px] text-[#52677C] pt-2 border-t border-[#EDF2F6] flex flex-col gap-1">
                <span><strong>Limitations:</strong> {g.limitations}</span>
                {g.url && (
                  <a href={g.url} target="_blank" rel="noreferrer" className="text-[#087F8C] font-semibold inline-flex items-center gap-1 hover:underline">
                    View official source <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
