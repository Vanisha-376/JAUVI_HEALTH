import React, { useState } from 'react';
import {
  Home,
  Users,
  Camera,
  FileText,
  Brain,
  Activity,
  MessageSquareHeart,
  BookOpen,
  FlaskConical,
  ShieldCheck,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  Globe,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import type { Language, NavKey, NotificationItem, PatientProfile, UiMode, User } from '../types';
import { I18N, LANGUAGE_LABELS } from '../lib/i18n';
import { JauviLogo } from './JauviLogo';
import { SafetyNoticeBanner } from './StateViews';

interface AppShellProps {
  user: User;
  activeNav: NavKey;
  onNavigate: (key: NavKey) => void;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  uiMode: UiMode;
  onChangeUiMode: (mode: UiMode) => void;
  patients: PatientProfile[];
  selectedPatientId: number | null;
  onSelectPatient: (id: number) => void;
  notifications: NotificationItem[];
  unreadCount: number;
  onMarkNotificationsRead: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ key: NavKey; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'home', icon: Home },
  { key: 'patients', icon: Users },
  { key: 'camera', icon: Camera },
  { key: 'reports', icon: FileText },
  { key: 'assessment', icon: Brain },
  { key: 'monitoring', icon: Activity },
  { key: 'assistant', icon: MessageSquareHeart },
  { key: 'info', icon: BookOpen },
  { key: 'research', icon: FlaskConical },
  { key: 'admin', icon: ShieldCheck },
];

export const AppShell: React.FC<AppShellProps> = ({
  user,
  activeNav,
  onNavigate,
  language,
  onChangeLanguage,
  uiMode,
  onChangeUiMode,
  patients,
  selectedPatientId,
  onSelectPatient,
  notifications,
  unreadCount,
  onMarkNotificationsRead,
  onLogout,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const t = I18N[language];

  const handleNavClick = (key: NavKey) => {
    onNavigate(key);
    setMobileMenuOpen(false);
  };

  return (
    <div className={`min-h-screen flex bg-[#F5F8FA] ${uiMode === 'simple' ? 'simple-mode' : ''} ${user.high_contrast ? 'high-contrast' : ''}`}>
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-[#DDE6EC] sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-[#EDF2F6]">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="text-left w-full"
            aria-label="Go to JAUVI HEALTH Home"
          >
            <JauviLogo size={38} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ key, icon: Icon }) => {
            const active = activeNav === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleNavClick(key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition text-left ${
                  active
                    ? 'bg-[#E6F4F5] text-[#06636E] font-semibold border border-[#BFE2E6]'
                    : 'text-[#334E68] hover:bg-[#F5F8FA] hover:text-[#142B45] border border-transparent'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#087F8C]' : 'text-[#627D98]'}`} />
                <span className="truncate">{t.nav[key]}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#EDF2F6] space-y-1">
          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition text-left ${
              activeNav === 'settings'
                ? 'bg-[#E6F4F5] text-[#06636E] font-semibold'
                : 'text-[#334E68] hover:bg-[#F5F8FA]'
            }`}
          >
            <Settings className="w-[18px] h-[18px] text-[#627D98]" />
            <span className="truncate">{t.nav.settings}</span>
          </button>
          <div className="px-3.5 py-2 text-[11px] text-[#627D98] leading-snug">
            Role: <strong className="text-[#142B45]">{user.role_display_name}</strong>
            {user.is_demo && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#FDF5DF] text-[#7A5904] border border-[#E9B949] font-bold">
                DEMO
              </span>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#142B45]/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[82vw] bg-white h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-[#EDF2F6] flex items-center justify-between">
              <JauviLogo size={34} />
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" className="p-1.5 rounded-lg hover:bg-[#F5F8FA]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {NAV_ITEMS.map(({ key, icon: Icon }) => {
                const active = activeNav === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleNavClick(key)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium ${
                      active ? 'bg-[#E6F4F5] text-[#06636E] font-semibold' : 'text-[#334E68] hover:bg-[#F5F8FA]'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{t.nav[key]}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleNavClick('settings')}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium ${
                  activeNav === 'settings' ? 'bg-[#E6F4F5] text-[#06636E] font-semibold' : 'text-[#334E68] hover:bg-[#F5F8FA]'
                }`}
              >
                <Settings className="w-5 h-5 shrink-0" />
                <span>{t.nav.settings}</span>
              </button>
            </nav>
            <div className="p-4 border-t border-[#EDF2F6]">
              <button type="button" onClick={onLogout} className="w-full jauvi-btn-secondary py-2.5 flex items-center justify-center gap-2 text-sm text-red-700">
                <LogOut className="w-4 h-4" /> {t.signOut}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#DDE6EC] px-4 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-[#142B45] hover:bg-[#F5F8FA]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-[#142B45] truncate">
              {t.nav[activeNav]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Active Patient Quick Switcher */}
            {patients.length > 0 && (
              <select
                aria-label="Active patient profile"
                value={selectedPatientId ?? ''}
                onChange={(e) => onSelectPatient(Number(e.target.value))}
                className="hidden md:block max-w-[190px] text-xs font-semibold border border-[#DDE6EC] rounded-lg px-2.5 py-1.5 bg-[#F5F8FA] text-[#142B45] outline-none focus:border-[#087F8C]"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name} ({p.patient_group})
                  </option>
                ))}
              </select>
            )}

            {/* Simple / Professional Mode Toggle */}
            <button
              type="button"
              onClick={() => onChangeUiMode(uiMode === 'simple' ? 'professional' : 'simple')}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[#DDE6EC] bg-[#F5F8FA] hover:bg-[#E6F4F5] text-[#142B45] transition"
              title="Switch between Simple Mode and Professional Mode"
            >
              {uiMode === 'simple' ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-[#087F8C]" />
                  <span>{t.simpleMode}</span>
                </>
              ) : (
                <>
                  <Stethoscope className="w-3.5 h-3.5 text-[#087F8C]" />
                  <span>{t.proMode}</span>
                </>
              )}
            </button>

            {/* Language Picker */}
            <div className="flex items-center gap-1 border border-[#DDE6EC] rounded-lg px-2 py-1 bg-white">
              <Globe className="w-3.5 h-3.5 text-[#52677C] hidden sm:block" />
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as Language)}
                className="text-xs font-semibold text-[#142B45] bg-transparent outline-none cursor-pointer"
              >
                {(['en', 'ta', 'hi'] as Language[]).map((l) => (
                  <option key={l} value={l}>
                    {LANGUAGE_LABELS[l]}
                  </option>
                ))}
              </select>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative p-2 rounded-lg text-[#334E68] hover:bg-[#F5F8FA]"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#E9B949] text-[#142B45] text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white border border-[#DDE6EC] rounded-2xl shadow-xl overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-[#EDF2F6] flex items-center justify-between">
                    <span className="font-bold text-sm text-[#142B45]">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onMarkNotificationsRead();
                        }}
                        className="text-xs font-semibold text-[#087F8C] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#F0F4F8]">
                    {notifications.length === 0 ? (
                      <div className="p-5 text-center text-xs text-[#627D98]">No notifications yet.</div>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div key={n.id} className={`px-4 py-3 text-xs ${n.is_read ? 'bg-white' : 'bg-[#F5FBFC]'}`}>
                          <div className="font-semibold text-[#142B45] flex items-center justify-between gap-2">
                            <span>{n.title}</span>
                            {n.level === 'urgent' && <span className="text-red-700 font-bold">URGENT</span>}
                          </div>
                          <p className="text-[#52677C] mt-0.5 leading-relaxed">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Account Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label="Account menu"
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-[#DDE6EC] hover:bg-[#F5F8FA]"
              >
                <span className="w-7 h-7 rounded-full bg-[#142B45] text-white text-xs font-bold flex items-center justify-center">
                  {user.full_name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:inline text-xs font-semibold text-[#142B45] max-w-[110px] truncate">
                  {user.full_name}
                </span>
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-[#DDE6EC] rounded-2xl shadow-xl overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-[#EDF2F6]">
                    <div className="font-semibold text-sm text-[#142B45] truncate">{user.full_name}</div>
                    <div className="text-xs text-[#52677C] truncate">{user.email}</div>
                    <div className="text-[11px] font-semibold text-[#087F8C] mt-1">{user.role_display_name}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('settings');
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-[#334E68] hover:bg-[#F5F8FA] flex items-center gap-2"
                  >
                    <Settings className="w-4 h-4" /> {t.nav.settings}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50 flex items-center gap-2 border-t border-[#EDF2F6]"
                  >
                    <LogOut className="w-4 h-4" /> {t.signOut}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto space-y-6">
          <SafetyNoticeBanner text={t.safetyBanner} compact />
          {children}
        </main>

        <footer className="px-6 py-4 border-t border-[#DDE6EC] bg-white text-xs text-[#627D98] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            <strong className="text-[#142B45]">JAUVI HEALTH</strong> · {t.tagline} · Provisional Brand (VISION OF CARE)
          </span>
          <span>Healthcare-support & research prototype — NOT a validated diagnostic medical device.</span>
        </footer>
      </div>
    </div>
  );
};
