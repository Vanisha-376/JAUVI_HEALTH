import React, { useEffect, useState } from 'react';
import { Shield, Trash2, CheckCircle2, Key } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { LANGUAGE_LABELS } from '../lib/i18n';
import type { Language, UiMode, User } from '../types';

interface SessionRow {
  id: number;
  user_agent: string;
  is_revoked: boolean;
  created_at: string | null;
  expires_at: string | null;
}

interface ProfileSettingsPageProps {
  user: User;
  onUserUpdated: (user: User) => void;
  onAccountDeleted: () => void;
}

export const ProfileSettingsPage: React.FC<ProfileSettingsPageProps> = ({
  user,
  onUserUpdated,
  onAccountDeleted,
}) => {
  const [fullName, setFullName] = useState(user.full_name);
  const [uiMode, setUiMode] = useState<UiMode>(user.ui_mode);
  const [lang, setLang] = useState<Language>(user.preferred_language);
  const [notificationsEnabled, setNotificationsEnabled] = useState(user.notifications_enabled);
  const [emailAlerts, setEmailAlerts] = useState(user.email_alerts);
  const [reminderAlerts, setReminderAlerts] = useState(user.reminder_alerts);
  const [highContrast, setHighContrast] = useState(user.high_contrast);
  const [dataOptIn, setDataOptIn] = useState(user.data_processing_opt_in);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ sessions: SessionRow[] }>('/api/auth/sessions')
      .then((res) => setSessions(res.sessions))
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await apiFetch<{ user: User }>('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          full_name: fullName,
          ui_mode: uiMode,
          preferred_language: lang,
          notifications_enabled: notificationsEnabled,
          email_alerts: emailAlerts,
          reminder_alerts: reminderAlerts,
          high_contrast: highContrast,
          data_processing_opt_in: dataOptIn,
        }),
      });
      onUserUpdated(res.user);
      setMsg('Preferences saved securely.');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      'Permanently delete your account and all associated patient profiles, reports, and logs? This action cannot be undone.'
    );
    if (!confirmed) return;
    try {
      await apiFetch('/api/auth/me', { method: 'DELETE' });
      onAccountDeleted();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to delete account.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-[#142B45]">Account, Accessibility & Privacy Settings</h2>
        <p className="text-sm text-[#52677C] mt-1">
          Personalize your JAUVI HEALTH mode, language, notifications, and privacy/consent controls.
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}
      {err && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">{err}</div>}

      <form onSubmit={handleSave} className="jauvi-card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">Full Name</label>
            <input className="jauvi-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">Assigned Role (Read-only)</label>
            <input className="jauvi-input bg-[#F5F8FA]" value={user.role_display_name} readOnly />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">Experience Mode</label>
            <select className="jauvi-input" value={uiMode} onChange={(e) => setUiMode(e.target.value as UiMode)}>
              <option value="simple">Simple Mode (plain language, large targets)</option>
              <option value="professional">Professional Mode (lab details & research metrics)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#142B45] mb-1">Preferred Language</label>
            <select className="jauvi-input" value={lang} onChange={(e) => setLang(e.target.value as Language)}>
              {(['en', 'ta', 'hi'] as Language[]).map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_LABELS[l]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-[#EDF2F6] pt-4 space-y-3">
          <h3 className="text-sm font-bold text-[#142B45]">Notifications & Accessibility</h3>
          {[
            { label: 'Enable in-app notifications', checked: notificationsEnabled, set: setNotificationsEnabled },
            { label: 'Enable appointment & follow-up reminders', checked: reminderAlerts, set: setReminderAlerts },
            { label: 'Email alert preference (when SMTP is configured)', checked: emailAlerts, set: setEmailAlerts },
            { label: 'High-contrast accessibility mode', checked: highContrast, set: setHighContrast },
            { label: 'Consent to local data storage for assessment history (DPDP-aligned control)', checked: dataOptIn, set: setDataOptIn },
          ].map((item) => (
            <label key={item.label} className="flex items-center gap-3 text-sm text-[#334E68] cursor-pointer">
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(e) => item.set(e.target.checked)}
                className="w-4 h-4 accent-[#087F8C]"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>

        <button type="submit" disabled={saving} className="jauvi-btn-primary px-6 py-2.5 text-sm">
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </form>

      {/* Active Sessions */}
      <div className="jauvi-card p-6 space-y-3">
        <div className="flex items-center gap-2 font-bold text-sm text-[#142B45]">
          <Key className="w-4 h-4 text-[#087F8C]" /> Recent Authentication Sessions
        </div>
        <div className="divide-y divide-[#EDF2F6] text-xs">
          {sessions.map((s) => (
            <div key={s.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="text-[#334E68] truncate max-w-md">{s.user_agent || 'Web browser session'}</span>
              <span className={s.is_revoked ? 'text-[#627D98]' : 'text-[#087F8C] font-semibold'}>
                {s.is_revoked ? 'Signed out' : 'Active'} · {s.created_at ? new Date(s.created_at).toLocaleString() : ''}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Privacy & Data Deletion */}
      <div className="jauvi-card p-6 border-red-200 space-y-3">
        <div className="flex items-center gap-2 font-bold text-sm text-red-900">
          <Shield className="w-4 h-4" /> Privacy & Data Erasure
        </div>
        <p className="text-xs text-[#52677C]">
          Aligned in design with data minimization and user-controlled erasure inspired by India's Digital Personal Data Protection (DPDP) principles. Formal legal compliance certification is not claimed.
        </p>
        <button
          type="button"
          onClick={handleDeleteAccount}
          className="px-4 py-2 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-red-800 text-xs font-semibold flex items-center gap-2"
        >
          <Trash2 className="w-4 h-4" /> Permanently Delete My Account & Data
        </button>
      </div>
    </div>
  );
};
