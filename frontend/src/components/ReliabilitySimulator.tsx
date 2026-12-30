import React, { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { StatusBadge } from './StateViews';

/**
 * Interactive Missing-Data & Reliability Sensitivity Explorer.
 * Demonstrates JAUVI HEALTH's core research innovation: decoupling
 * information completeness/quality from disease risk.
 */
export const ReliabilitySimulator: React.FC = () => {
  const [profilePct, setProfilePct] = useState(85);
  const [labState, setLabState] = useState<'none' | 'unverified' | 'verified_full'>('verified_full');
  const [camQuality, setCamQuality] = useState(82);

  const labPts = labState === 'verified_full' ? 100 : labState === 'unverified' ? 45 : 0;
  const score = Math.round((0.3 * profilePct + 0.5 * labPts + 0.2 * camQuality) * 10) / 10;
  const status =
    score >= 70 && labState === 'verified_full'
      ? 'assessable'
      : score >= 40
      ? 'limited'
      : 'inconclusive';

  const tone = status === 'assessable' ? 'green' : status === 'limited' ? 'gold' : 'red';
  const barColor = status === 'assessable' ? 'bg-[#087F8C]' : status === 'limited' ? 'bg-[#E9B949]' : 'bg-red-500';

  return (
    <div className="jauvi-card p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#087F8C]">
            <SlidersHorizontal className="w-4 h-4" />
            Uncertainty-Awareness Explorer
          </div>
          <p className="text-xs text-[#52677C] mt-0.5">
            Adjust input completeness to see when JAUVI refuses to overclaim.
          </p>
        </div>
        <StatusBadge label={`${status.toUpperCase()} (${score}/100)`} tone={tone} />
      </div>

      <div className="w-full h-3 rounded-full bg-[#EDF2F6] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${Math.max(4, Math.min(100, score))}%` }}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <label className="space-y-1.5">
          <div className="flex justify-between font-semibold text-[#142B45]">
            <span>Profile Completeness</span>
            <span>{profilePct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={profilePct}
            onChange={(e) => setProfilePct(Number(e.target.value))}
            className="w-full accent-[#087F8C]"
          />
        </label>

        <div className="space-y-1.5">
          <div className="font-semibold text-[#142B45]">Lab Verification State</div>
          <div className="grid grid-cols-3 gap-1">
            {[
              { id: 'none' as const, label: 'None' },
              { id: 'unverified' as const, label: 'Unverified' },
              { id: 'verified_full' as const, label: 'Verified' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLabState(opt.id)}
                className={`py-1.5 rounded-lg font-semibold border transition ${
                  labState === opt.id
                    ? 'bg-[#087F8C] text-white border-[#087F8C]'
                    : 'bg-white text-[#334E68] border-[#DDE6EC] hover:border-[#087F8C]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label className="space-y-1.5">
          <div className="flex justify-between font-semibold text-[#142B45]">
            <span>Camera Quality (IQA)</span>
            <span>{camQuality}/100</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={camQuality}
            onChange={(e) => setCamQuality(Number(e.target.value))}
            className="w-full accent-[#087F8C]"
          />
        </label>
      </div>
    </div>
  );
};
