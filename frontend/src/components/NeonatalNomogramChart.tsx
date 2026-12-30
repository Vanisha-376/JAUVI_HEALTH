import React, { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ShieldCheck } from 'lucide-react';

interface NeonatalNomogramChartProps {
  ageHours?: number | null;
  bilirubinMgDl?: number | null;
  gestationalAgeWeeks?: number | null;
  hasRiskFactors?: boolean;
}

function aapBandThreshold(ga: number, h: number, risk: boolean): number {
  const hrs = Math.max(0, Math.min(h, 168));
  let base: number;
  if (hrs < 12) base = 6.5 + (hrs / 12) * 2.5;
  else if (hrs < 24) base = 9.0 + ((hrs - 12) / 12) * 2.5;
  else if (hrs < 48) base = 11.5 + ((hrs - 24) / 24) * 3.0;
  else if (hrs < 72) base = 14.5 + ((hrs - 48) / 24) * 2.5;
  else if (hrs < 96) base = 17.0 + ((hrs - 72) / 24) * 1.8;
  else base = 18.8 + Math.min((hrs - 96) / 72, 1) * 1.7;

  let gaAdj = 0;
  if (ga < 35) gaAdj = -4.0;
  else if (ga < 36) gaAdj = -3.0;
  else if (ga < 37) gaAdj = -2.2;
  else if (ga < 38) gaAdj = -1.2;

  return Math.max(4, Number((base + gaAdj + (risk ? -2.0 : 0)).toFixed(1)));
}

export const NeonatalNomogramChart: React.FC<NeonatalNomogramChartProps> = ({
  ageHours,
  bilirubinMgDl,
  gestationalAgeWeeks,
  hasRiskFactors = false,
}) => {
  const [ga, setGa] = useState<number>(gestationalAgeWeeks ?? 38);
  const [risk, setRisk] = useState<boolean>(hasRiskFactors);

  const curveData = useMemo(() => {
    const hours = [0, 12, 24, 36, 48, 60, 72, 84, 96, 120, 144, 168];
    return hours.map((h) => {
      const thresh = aapBandThreshold(ga, h, risk);
      return {
        hours: h,
        threshold: thresh,
        watchBand: Number(Math.max(2, thresh - 2).toFixed(1)),
      };
    });
  }, [ga, risk]);

  const pointHours = ageHours !== null && ageHours !== undefined ? Math.max(0, Math.min(168, ageHours)) : null;
  const pointBili = bilirubinMgDl !== null && bilirubinMgDl !== undefined ? bilirubinMgDl : null;
  const currentThreshold = pointHours !== null ? aapBandThreshold(ga, pointHours, risk) : null;
  const status =
    pointBili !== null && currentThreshold !== null
      ? pointBili >= currentThreshold
        ? 'Above reference band — urgent pediatric review'
        : pointBili >= currentThreshold - 2
        ? 'Within 2 mg/dL of band — close follow-up'
        : 'Below reference band — continue scheduled checks'
      : null;

  return (
    <div className="jauvi-card p-6 space-y-4 border-t-4 border-t-[#087F8C]">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#087F8C]">
            <ShieldCheck className="w-4 h-4" />
            Interactive AAP 2022–Aligned Neonatal Nomogram
          </div>
          <p className="text-xs text-[#52677C] mt-0.5">
            Hour-specific bilirubin curve (0–168 h) adjusted by gestational age &amp; neurotoxicity risk factors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#DDE6EC] overflow-hidden bg-[#F5F8FA]">
            {[35, 36, 37, 38].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setGa(w)}
                className={`px-2.5 py-1.5 text-xs font-semibold transition ${
                  Math.floor(ga) === w || (w === 38 && ga >= 38)
                    ? 'bg-[#087F8C] text-white'
                    : 'text-[#334E68] hover:bg-white'
                }`}
              >
                {w === 38 ? '≥38w' : `${w}w`}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setRisk((r) => !r)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              risk
                ? 'bg-[#FDF5DF] border-[#E9B949] text-[#7A5904]'
                : 'bg-white border-[#DDE6EC] text-[#52677C] hover:border-[#087F8C]'
            }`}
          >
            {risk ? 'Risk Factors: ON' : 'Risk Factors: OFF'}
          </button>
        </div>
      </div>

      <div className="w-full h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={curveData} margin={{ top: 12, right: 24, left: 4, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5EDF2" />
            <XAxis
              dataKey="hours"
              type="number"
              domain={[0, 168]}
              ticks={[0, 24, 48, 72, 96, 120, 144, 168]}
              tick={{ fontSize: 11, fill: '#52677C' }}
              label={{ value: 'Postnatal Age (hours)', position: 'insideBottom', offset: -4, fontSize: 11, fill: '#52677C' }}
            />
            <YAxis
              domain={[0, 24]}
              tick={{ fontSize: 11, fill: '#52677C' }}
              label={{ value: 'TSB (mg/dL)', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#52677C' }}
            />
            <Tooltip formatter={(val: number, name: string) => [`${val} mg/dL`, name]} />
            <Area
              type="monotone"
              dataKey="watchBand"
              name="Lower Watch Margin"
              fill="#E6F4F5"
              stroke="#7ABFC7"
              strokeDasharray="4 4"
            />
            <Line
              type="monotone"
              dataKey="threshold"
              name="Reference Phototherapy Band"
              stroke="#142B45"
              strokeWidth={2.6}
              dot={{ r: 3, fill: '#142B45' }}
            />
            {pointHours !== null && pointBili !== null && (
              <ReferenceDot
                x={pointHours}
                y={pointBili}
                r={7}
                fill={pointBili >= (currentThreshold ?? 99) ? '#DC2626' : '#E9B949'}
                stroke="#142B45"
                strokeWidth={2}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {status && pointHours !== null && pointBili !== null && currentThreshold !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#F5F8FA] border border-[#E5EDF2] text-xs">
          <span className="font-semibold text-[#142B45]">
            Reading: {pointBili} mg/dL at {pointHours} h &nbsp;·&nbsp; Curve: ~{currentThreshold} mg/dL
          </span>
          <span className="font-semibold text-[#087F8C]">{status}</span>
        </div>
      )}
    </div>
  );
};
