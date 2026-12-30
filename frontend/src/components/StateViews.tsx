import React from 'react';
import { AlertTriangle, Loader2, ShieldAlert, Inbox, RefreshCw } from 'lucide-react';

export const SafetyNoticeBanner: React.FC<{ text: string; compact?: boolean }> = ({ text, compact }) => (
  <div
    role="note"
    aria-label="Medical safety notice"
    className={`flex items-start gap-2.5 rounded-xl border border-[#E9B949] bg-[#FDF5DF] text-[#5C4A00] ${
      compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-sm'
    }`}
  >
    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#9A7209]" aria-hidden="true" />
    <p className="m-0 leading-relaxed font-medium">{text}</p>
  </div>
);

export const LoadingState: React.FC<{ message?: string }> = ({ message = 'Loading...' }) => (
  <div className="jauvi-card p-10 flex flex-col items-center justify-center gap-3 text-[#52677C]" role="status">
    <Loader2 className="w-7 h-7 animate-spin text-[#087F8C]" />
    <p className="text-sm font-medium">{message}</p>
  </div>
);

export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="jauvi-card p-6 border-red-200 bg-red-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4" role="alert">
    <div className="flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
      <div>
        <h4 className="font-semibold text-red-900 text-sm">Something went wrong</h4>
        <p className="text-red-700 text-sm mt-0.5">{message}</p>
      </div>
    </div>
    {onRetry && (
      <button type="button" onClick={onRetry} className="jauvi-btn-secondary px-4 py-2 text-sm flex items-center gap-2 shrink-0">
        <RefreshCw className="w-4 h-4" /> Retry
      </button>
    )}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="jauvi-card p-10 text-center flex flex-col items-center justify-center gap-3">
    <div className="w-12 h-12 rounded-2xl bg-[#E6F4F5] flex items-center justify-center text-[#087F8C]">
      <Inbox className="w-6 h-6" />
    </div>
    <h3 className="font-semibold text-base text-[#142B45]">{title}</h3>
    <p className="text-sm text-[#52677C] max-w-md">{description}</p>
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export const StatusBadge: React.FC<{
  label: string;
  tone: 'teal' | 'gold' | 'navy' | 'red' | 'green' | 'grey';
}> = ({ label, tone }) => {
  const styles: Record<string, string> = {
    teal: 'bg-[#E6F4F5] text-[#06636E] border-[#B4DDE1]',
    gold: 'bg-[#FDF5DF] text-[#7A5904] border-[#E9B949]',
    navy: 'bg-[#EBF0F5] text-[#142B45] border-[#C6D4E1]',
    red: 'bg-red-50 text-red-800 border-red-200',
    green: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    grey: 'bg-[#F5F8FA] text-[#52677C] border-[#DDE6EC]',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${styles[tone]}`}>
      {label}
    </span>
  );
};
