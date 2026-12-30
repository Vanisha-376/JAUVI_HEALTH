import React, { useState } from 'react';
import { ShieldCheck, Lock, Eye, ArrowRight, CheckCircle2, KeyRound } from 'lucide-react';
import { JauviLogo } from '../components/JauviLogo';
import { apiFetch, setToken } from '../lib/api';
import type { User } from '../types';

interface AuthPageProps {
  onAuthenticated: (user: User) => void;
}

const DEMO_ACCOUNTS = [
  { label: 'Patient (Demo)', email: 'patient.demo@jauvi.health', pw: 'Demo@Jauvi2026!', role: 'Simple Mode' },
  { label: 'Parent / Caregiver (Demo)', email: 'caregiver.demo@jauvi.health', pw: 'Demo@Jauvi2026!', role: 'Newborn + Child' },
  { label: 'Doctor (Demo)', email: 'doctor.demo@jauvi.health', pw: 'Demo@Jauvi2026!', role: 'Clinical Review' },
  { label: 'Researcher (Demo)', email: 'researcher.demo@jauvi.health', pw: 'Demo@Jauvi2026!', role: 'XAI & Fairness' },
  { label: 'Admin (Demo)', email: 'admin.demo@jauvi.health', pw: 'Admin@Jauvi2026!', role: 'System & Audit' },
];

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthenticated }) => {
  const [tab, setTab] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('patient');
  const [consent, setConsent] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [demoResetPreview, setDemoResetPreview] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleLogin = async (loginEmail = email, loginPw = password) => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ access_token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPw }),
      });
      setToken(res.access_token);
      onAuthenticated(res.user);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!consent) {
      setError('Please accept the medical safety disclaimer and privacy notice to continue.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ access_token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          role,
          consent_accepted: consent,
        }),
      });
      setToken(res.access_token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string; demo_recovery_code?: string }>('/api/auth/password-reset/request', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setNotice(res.message);
      if (res.demo_recovery_code) setDemoResetPreview(res.demo_recovery_code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not request recovery code.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/password-reset/confirm', {
        method: 'POST',
        body: JSON.stringify({ email, reset_token: resetCode, new_password: newPassword }),
      });
      setNotice(res.message);
      setTab('login');
      setDemoResetPreview(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8FA] flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="lg:w-[46%] bg-[#142B45] text-white p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-[#087F8C]/25 blur-2xl pointer-events-none" />
        <div className="absolute top-12 right-12 w-24 h-24 rounded-full bg-[#E9B949]/15 blur-xl pointer-events-none" />

        <div className="relative z-10">
          <JauviLogo size={46} darkBg subtitle="Vision of Care" />
          <div className="mt-10 lg:mt-14 max-w-lg">
            <span className="inline-block px-3 py-1 rounded-full bg-[#087F8C]/30 border border-[#087F8C] text-[#CFE6EA] text-xs font-semibold tracking-wide mb-5">
              Ten Integrated Modules · Research Prototype
            </span>
            <h1 className="font-display text-3xl lg:text-4xl font-extrabold text-white leading-tight">
              See the Signs.
              <br />
              <span className="text-[#E9B949]">Understand the Risk.</span>
              <br />
              Take Action.
            </h1>
            <p className="mt-5 text-[#CFE6EA] text-sm lg:text-base leading-relaxed">
              An accessible, explainable and uncertainty-aware multimodal jaundice health-support platform designed for
              adults, children, and newborns — with real OpenCV image-quality checks, medical report verification, and
              multilingual guidance in English, Tamil, and Hindi.
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-10 space-y-3 text-xs text-[#CFE6EA]">
          <div className="flex items-center gap-2.5">
            <Eye className="w-4 h-4 text-[#E9B949] shrink-0" />
            <span>Multi-region visual observation with strict image-quality gating</span>
          </div>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#E9B949] shrink-0" />
            <span>Separate adult ML & AAP 2022–aligned neonatal guideline workflows</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#E9B949] shrink-0" />
            <span>Role-based access, scrypt hashing, session revocation & audit trails</span>
          </div>
          <p className="pt-4 border-t border-white/10 text-[11px] text-[#9FB3C8]">
            Medical Safety Boundary: JAUVI HEALTH is NOT a diagnostic medical device. A camera cannot confirm or rule out
            jaundice or replace bilirubin blood testing and clinical evaluation.
          </p>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="jauvi-card p-6 sm:p-8 shadow-sm">
            {/* Tabs */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F5F8FA] border border-[#DDE6EC] mb-6" role="tablist">
              {[
                { k: 'login', label: 'Sign In' },
                { k: 'register', label: 'Register' },
                { k: 'reset', label: 'Recovery' },
              ].map((t) => (
                <button
                  key={t.k}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.k}
                  onClick={() => {
                    setTab(t.k as 'login' | 'register' | 'reset');
                    setError(null);
                    setNotice(null);
                  }}
                  className={`py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                    tab === t.k ? 'bg-white text-[#142B45] shadow-sm border border-[#DDE6EC]' : 'text-[#52677C] hover:text-[#142B45]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {error && (
              <div role="alert" className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
                {error}
              </div>
            )}
            {notice && (
              <div className="mb-4 p-3 rounded-xl bg-[#E6F4F5] border border-[#B4DDE1] text-[#06636E] text-xs font-medium">
                {notice}
              </div>
            )}

            {tab === 'login' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleLogin();
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1.5" htmlFor="login-email">
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="jauvi-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1.5" htmlFor="login-password">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="jauvi-input"
                  />
                </div>
                <button type="submit" disabled={loading} className="w-full jauvi-btn-primary py-2.5 text-sm flex items-center justify-center gap-2">
                  {loading ? 'Signing in...' : 'Sign In Securely'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {tab === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1" htmlFor="reg-name">
                    Full Name
                  </label>
                  <input id="reg-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Priya Sundaram" className="jauvi-input" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1" htmlFor="reg-email">
                    Email Address
                  </label>
                  <input id="reg-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="priya@example.com" className="jauvi-input" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1" htmlFor="reg-role">
                    Account Role
                  </label>
                  <select id="reg-role" value={role} onChange={(e) => setRole(e.target.value)} className="jauvi-input">
                    <option value="patient">Patient</option>
                    <option value="caregiver">Parent / Caregiver</option>
                    <option value="general_user">General User (Awareness)</option>
                  </select>
                  <p className="text-[11px] text-[#627D98] mt-1">
                    Clinical, researcher & admin privileges require administrator verification and cannot be self-assigned.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1" htmlFor="reg-password">
                    Password (min 8 characters)
                  </label>
                  <input id="reg-password" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create a strong password" className="jauvi-input" />
                </div>
                <label className="flex items-start gap-2.5 text-xs text-[#334E68] cursor-pointer pt-1">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#087F8C]" />
                  <span>
                    I understand JAUVI HEALTH is a healthcare-support & research prototype (NOT a diagnostic device) and consent to minimal local data storage for my profiles.
                  </span>
                </label>
                <button type="submit" disabled={loading} className="w-full jauvi-btn-primary py-2.5 text-sm">
                  {loading ? 'Creating account...' : 'Create Free Account'}
                </button>
              </form>
            )}

            {tab === 'reset' && (
              <form onSubmit={handleConfirmReset} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1" htmlFor="rst-email">
                    Registered Email
                  </label>
                  <div className="flex gap-2">
                    <input id="rst-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="jauvi-input" />
                    <button type="button" onClick={handleRequestReset} disabled={!email || loading} className="jauvi-btn-secondary px-3 text-xs whitespace-nowrap">
                      Get Code
                    </button>
                  </div>
                </div>
                {demoResetPreview && (
                  <div className="p-2.5 rounded-lg bg-[#FDF5DF] border border-[#E9B949] text-xs text-[#5C4A00] flex items-center gap-2">
                    <KeyRound className="w-4 h-4 shrink-0" />
                    <span>Local demo recovery code: <strong className="tracking-widest">{demoResetPreview}</strong></span>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1" htmlFor="rst-code">
                    Recovery Code
                  </label>
                  <input id="rst-code" required value={resetCode} onChange={(e) => setResetCode(e.target.value)} placeholder="8-character code" className="jauvi-input" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1" htmlFor="rst-pw">
                    New Password
                  </label>
                  <input id="rst-pw" type="password" minLength={8} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimum 8 characters" className="jauvi-input" />
                </div>
                <button type="submit" disabled={loading} className="w-full jauvi-btn-primary py-2.5 text-sm">
                  {loading ? 'Updating...' : 'Reset Password'}
                </button>
              </form>
            )}
          </div>

          {/* Clearly Labelled Demo Quick-Access */}
          <div className="jauvi-card p-4 bg-[#FFFFFF]">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-[#142B45] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#087F8C]" />
                Evaluation Demo Accounts (Synthetic Data)
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FDF5DF] text-[#7A5904] border border-[#E9B949]">
                DEMO ONLY
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => handleLogin(acc.email, acc.pw)}
                  className="text-left px-3 py-2 rounded-lg border border-[#DDE6EC] hover:border-[#087F8C] hover:bg-[#E6F4F5]/50 transition"
                >
                  <div className="text-xs font-semibold text-[#142B45]">{acc.label}</div>
                  <div className="text-[11px] text-[#627D98]">{acc.role}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
