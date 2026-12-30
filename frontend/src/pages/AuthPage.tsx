import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, Globe, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { JauviLogo } from '../components/JauviLogo';
import { apiFetch, setToken } from '../lib/api';
import { I18N, LANGUAGE_LABELS } from '../lib/i18n';
import type { Language, User } from '../types';

interface AuthPageProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onAuthenticated: (user: User) => void;
}

const DEMO_ACCOUNTS = [
  { label: 'Patient (Demo)', email: 'patient.demo@jauvi.health', pw: 'Demo@Jauvi2026!', role: 'Simple Mode' },
  { label: 'Parent / Caregiver (Demo)', email: 'caregiver.demo@jauvi.health', pw: 'Demo@Jauvi2026!', role: 'Newborn + Child' },
  { label: 'Doctor (Demo)', email: 'doctor.demo@jauvi.health', pw: 'Demo@Jauvi2026!', role: 'Clinical Review' },
  { label: 'Researcher (Demo)', email: 'researcher.demo@jauvi.health', pw: 'Demo@Jauvi2026!', role: 'XAI & Fairness' },
  { label: 'Admin (Demo)', email: 'admin.demo@jauvi.health', pw: 'Admin@Jauvi2026!', role: 'System & Audit' },
];

type AuthTab = 'email' | 'password' | 'register' | 'reset';

export const AuthPage: React.FC<AuthPageProps> = ({ language, onChangeLanguage, onAuthenticated }) => {
  const t = I18N[language];
  const isLocalDemo = import.meta.env.DEV;
  const [tab, setTab] = useState<AuthTab>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('patient');
  const [consent, setConsent] = useState(false);

  // OTP (production email-only flow)
  const [otpCode, setOtpCode] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [demoOtpPreview, setDemoOtpPreview] = useState<string | null>(null);

  // Password reset
  const [resetCode, setResetCode] = useState('');
  const [demoResetPreview, setDemoResetPreview] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resetMessages = () => {
    setError(null);
    setNotice(null);
  };

  // Easiest default login: just enter ANY email and click Continue!
  const handleQuickEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      if (isLocalDemo) {
        // Local dev: instant entry to the shared synthetic Patient demo account (never grants Admin/Doctor).
        const res = await apiFetch<{ access_token: string; user: User }>('/api/auth/demo-login', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setToken(res.access_token);
        onAuthenticated(res.user);
      } else if (!otpRequested) {
        // Production: require verified 6-digit email code (no silent unverified access).
        const res = await apiFetch<{ message: string; demo_code?: string }>('/api/auth/login-code/request', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setNotice(res.message);
        setDemoOtpPreview(res.demo_code ?? null);
        setOtpRequested(true);
      } else {
        const res = await apiFetch<{ access_token: string; user: User }>('/api/auth/login-code/verify', {
          method: 'POST',
          body: JSON.stringify({ email, code: otpCode }),
        });
        setToken(res.access_token);
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please check your email and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (loginEmail = email, loginPw = password) => {
    resetMessages();
    setLoading(true);
    try {
      const res = await apiFetch<{ access_token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPw, login_type: 'password' }),
      });
      setToken(res.access_token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!consent) {
      setError('Please accept the medical safety disclaimer and privacy notice to create an account.');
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
    resetMessages();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string; demo_recovery_code?: string }>('/api/auth/password-reset/request', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setNotice(res.message);
      setDemoResetPreview(res.demo_recovery_code ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not request recovery code.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/password-reset/confirm', {
        method: 'POST',
        body: JSON.stringify({ email, reset_token: resetCode, new_password: newPassword }),
      });
      setNotice(res.message);
      setDemoResetPreview(null);
      setResetCode('');
      setNewPassword('');
      setTab('password');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8FA] flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <aside className="lg:w-[44%] bg-[#142B45] text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-[#087F8C]/25 blur-2xl pointer-events-none" />
        <div className="absolute top-12 right-12 w-24 h-24 rounded-full bg-[#E9B949]/15 blur-xl pointer-events-none" />

        <div className="relative z-10">
          <JauviLogo size={46} darkBg subtitle="Vision of Care" />
          <div className="mt-8 lg:mt-12 max-w-lg">
            <span className="inline-block px-3 py-1 rounded-full bg-[#087F8C]/30 border border-[#087F8C] text-[#CFE6EA] text-xs font-semibold tracking-wide mb-4">
              Global Multimodal Jaundice Intelligence · 10 Modules
            </span>
            <h1 className="font-display text-3xl lg:text-4xl font-extrabold text-white leading-tight">
              See the Signs.
              <br />
              <span className="text-[#E9B949]">Understand the Risk.</span>
              <br />
              Take Action.
            </h1>
            <p className="mt-4 text-[#CFE6EA] text-sm lg:text-base leading-relaxed">
              An accessible, explainable, and uncertainty-aware jaundice health-support platform for adults, children,
              and newborns — with OpenCV image-quality gating, verified lab reports, global research, and English,
              Tamil, and Hindi guidance.
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-8 space-y-2.5 text-xs text-[#CFE6EA]">
          <div className="flex items-center gap-2.5">
            <Eye className="w-4 h-4 text-[#E9B949] shrink-0" />
            <span>Multi-region visual observations with strict image-quality gating</span>
          </div>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#E9B949] shrink-0" />
            <span>Separate adult ML benchmark & AAP 2022–aligned newborn workflow</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#E9B949] shrink-0" />
            <span>RBAC, scrypt hashing, session revocation & audit trails</span>
          </div>
          <p className="pt-4 border-t border-white/10 text-[11px] text-[#9FB3C8]">
            Medical Safety Boundary: JAUVI HEALTH is a research & healthcare-support prototype, NOT a diagnostic device.
            Camera observations cannot confirm or rule out jaundice or replace bilirubin measurement.
          </p>
        </div>
      </aside>

      {/* Right Login / Register Panel */}
      <main className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-5">
          <section className="jauvi-card p-6 sm:p-8 shadow-sm" aria-labelledby="auth-heading">
            <div className="flex items-start justify-between gap-2 mb-5">
              <div>
                <h2 id="auth-heading" className="text-xl font-bold text-[#142B45]">
                  {t.auth.welcome}
                </h2>
                <p className="text-xs text-[#52677C] mt-0.5">{t.auth.subtitle}</p>
              </div>
              <div className="flex items-center gap-1 border border-[#DDE6EC] rounded-lg px-2 py-1 bg-[#F5F8FA] shrink-0">
                <Globe className="w-3.5 h-3.5 text-[#52677C]" />
                <select
                  aria-label="Language"
                  value={language}
                  onChange={(e) => onChangeLanguage(e.target.value as Language)}
                  className="text-xs font-semibold text-[#142B45] bg-transparent outline-none cursor-pointer"
                >
                  {(['en', 'ta', 'hi'] as Language[]).map((l) => (
                    <option key={l} value={l}>{LANGUAGE_LABELS[l]}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F5F8FA] border border-[#DDE6EC] mb-5" role="tablist">
              {([
                { k: 'email', label: t.auth.tabEmail },
                { k: 'password', label: t.auth.tabPassword },
                { k: 'register', label: t.auth.tabRegister },
                { k: 'reset', label: t.auth.tabReset },
              ] as Array<{ k: AuthTab; label: string }>).map((item) => (
                <button
                  key={item.k}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.k}
                  onClick={() => {
                    setTab(item.k);
                    resetMessages();
                    setOtpCode('');
                    setOtpRequested(false);
                    setDemoOtpPreview(null);
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold transition ${
                    tab === item.k
                      ? 'bg-white text-[#142B45] shadow-sm border border-[#DDE6EC]'
                      : 'text-[#52677C] hover:text-[#142B45]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {error && (
              <div role="alert" className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
                {error}
              </div>
            )}
            {notice && (
              <div aria-live="polite" className="mb-4 p-3 rounded-xl bg-[#E6F4F5] border border-[#B4DDE1] text-[#06636E] text-xs font-medium">
                <p className="m-0">{notice}</p>
                {demoOtpPreview && (
                  <p className="mt-1.5 mb-0 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    Demo verification code: <strong className="tracking-widest">{demoOtpPreview}</strong>
                  </p>
                )}
              </div>
            )}

            {/* TAB 1: Quick Email Sign-In (default — simplest!) */}
            {tab === 'email' && (
              <form onSubmit={handleQuickEmailSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1.5" htmlFor="quick-email">
                    {t.auth.emailLabel}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#627D98] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="quick-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setOtpRequested(false);
                        setOtpCode('');
                        setDemoOtpPreview(null);
                        resetMessages();
                      }}
                      placeholder="you@example.com"
                      className="jauvi-input !pl-9"
                    />
                  </div>
                </div>

                {isLocalDemo ? (
                  <p className="text-[11px] text-[#52677C] leading-relaxed">{t.auth.demoHint}</p>
                ) : (
                  otpRequested && (
                    <div>
                      <label className="block text-xs font-semibold text-[#142B45] mb-1.5" htmlFor="quick-otp">
                        6-digit email verification code
                      </label>
                      <input
                        id="quick-otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        pattern="[0-9]{6}"
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="jauvi-input tracking-widest"
                      />
                    </div>
                  )
                )}

                <button type="submit" disabled={loading} className="w-full jauvi-btn-primary py-2.5 text-sm flex items-center justify-center gap-2">
                  {loading
                    ? t.common.loading
                    : isLocalDemo
                    ? t.auth.continueEmail
                    : otpRequested
                    ? t.auth.verifyContinue
                    : t.auth.sendCode}
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            )}

            {/* TAB 2: Password Login (Admin, Doctor, Researcher, Patient, Caregiver) */}
            {tab === 'password' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handlePasswordLogin();
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1.5" htmlFor="pw-email">
                    Email address
                  </label>
                  <input
                    id="pw-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="jauvi-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B45] mb-1.5" htmlFor="pw-password">
                    Password
                  </label>
                  <input
                    id="pw-password"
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
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            )}

            {/* TAB 3: Public Registration */}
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
                    Clinical, researcher & admin privileges require administrator approval.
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
                    I understand JAUVI HEALTH is a healthcare-support & research prototype (NOT a diagnostic device) and consent to minimal local storage for my profiles.
                  </span>
                </label>
                <button type="submit" disabled={loading} className="w-full jauvi-btn-primary py-2.5 text-sm">
                  {loading ? 'Creating account...' : 'Create Free Account'}
                </button>
              </form>
            )}

            {/* TAB 4: Password Recovery */}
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
          </section>

          {/* One-Click Demo Role Access */}
          <div className="jauvi-card p-4 bg-white">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-[#142B45] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#087F8C]" />
                {t.auth.roleDemos}
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FDF5DF] text-[#7A5904] border border-[#E9B949]">
                {t.common.demo}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => handlePasswordLogin(acc.email, acc.pw)}
                  className="text-left px-3 py-2 rounded-lg border border-[#DDE6EC] hover:border-[#087F8C] hover:bg-[#E6F4F5]/50 transition"
                >
                  <div className="text-xs font-semibold text-[#142B45]">{acc.label}</div>
                  <div className="text-[11px] text-[#627D98]">{acc.role}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
