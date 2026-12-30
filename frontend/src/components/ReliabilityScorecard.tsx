import React from 'react';
import { CheckCircle2, AlertCircle, HelpCircle, Info } from 'lucide-react';
import type { ReliabilityBreakdown } from '../types';
import { StatusBadge } from './StateViews';

export const ReliabilityScorecard: React.FC<{ scorecard: ReliabilityBreakdown }> = ({ scorecard }) => {
  const statusTone =
    scorecard.status === 'assessable' ? 'green' : scorecard.status === 'limited' ? 'gold' : 'red';
  const StatusIcon =
    scorecard.status === 'assessable'
      ? CheckCircle2
      : scorecard.status === 'limited'
      ? AlertCircle
      : HelpCircle;

  const comp = scorecard.components;
  const barColor =
    scorecard.reliability_score >= 70
      ? 'bg-[#087F8C]'
      : scorecard.reliability_score >= 40
      ? 'bg-[#E9B949]'
      : 'bg-red-500';

  return (
    <div className="jauvi-card p-5 border-l-4 border-l-[#087F8C]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#087F8C]">
            <Info className="w-3.5 h-3.5" />
            JAUVI Reliability Scorecard
          </div>
          <p className="text-xs text-[#52677C] mt-0.5 font-medium">
            Measures <strong>information completeness & quality ONLY</strong> — NOT a medical risk score or probability of jaundice.
          </p>
        </div>
        <StatusBadge
          label={`${scorecard.status.toUpperCase()} (${scorecard.reliability_score}/100)`}
          tone={statusTone}
        />
      </div>

      {/* Overall bar */}
      <div className="w-full h-3 rounded-full bg-[#EDF2F6] overflow-hidden mb-5">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${Math.max(4, Math.min(100, scorecard.reliability_score))}%` }}
        />
      </div>

      {/* Component metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
        <div className="p-3 rounded-xl bg-[#F5F8FA] border border-[#E5EDF2]">
          <div className="text-xs text-[#52677C] font-medium">Image Quality & Clarity</div>
          <div className="font-bold text-[#142B45] mt-1">
            {comp.image_quality_score !== null ? `${comp.image_quality_score}/100` : 'Not provided'}
          </div>
          <div className="text-xs text-[#52677C] mt-0.5">
            {comp.lighting_suitability} · {comp.image_clarity}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#F5F8FA] border border-[#E5EDF2]">
          <div className="text-xs text-[#52677C] font-medium">Laboratory Information</div>
          <div className="font-bold text-[#142B45] mt-1">{comp.lab_availability_score}/100</div>
          <div className="text-xs text-[#52677C] mt-0.5">{comp.lab_availability_status}</div>
        </div>

        <div className="p-3 rounded-xl bg-[#F5F8FA] border border-[#E5EDF2]">
          <div className="text-xs text-[#52677C] font-medium">Profile Completeness</div>
          <div className="font-bold text-[#142B45] mt-1">{comp.profile_completeness_score}/100</div>
          <div className="text-xs text-[#52677C] mt-0.5">
            {comp.missing_count === 0 ? 'No key fields missing' : `${comp.missing_count} field(s) missing`}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#F5F8FA] border border-[#E5EDF2]">
          <div className="text-xs text-[#52677C] font-medium">Validation Status</div>
          <div className="text-xs font-semibold text-[#142B45] mt-1 leading-snug">
            {comp.model_validation_status}
          </div>
        </div>
      </div>

      {scorecard.insufficiency_reasons.length > 0 && (
        <div className="mt-4 p-3 rounded-xl bg-[#FDF5DF]/70 border border-[#E9B949]/60">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#7A5904] mb-1">
            <StatusIcon className="w-3.5 h-3.5" />
            Why information quality is reduced / what is missing
          </div>
          <ul className="list-disc pl-5 text-xs text-[#5C4A00] space-y-1 m-0">
            {scorecard.insufficiency_reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
