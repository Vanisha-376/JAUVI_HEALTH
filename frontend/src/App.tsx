import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch, getToken, setToken } from './lib/api';
import type { Language, NavKey, NotificationItem, PatientProfile, UiMode, User } from './types';
import { AppShell } from './components/AppShell';
import { LoadingState } from './components/StateViews';
import { AuthPage } from './pages/AuthPage';
import { HomeDashboard } from './pages/HomeDashboard';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { PatientsPage } from './pages/PatientsPage';
import { CameraPage } from './pages/CameraPage';
import { ReportsPage } from './pages/ReportsPage';
import { AssessmentPage } from './pages/AssessmentPage';
import { MonitoringPage } from './pages/MonitoringPage';
import { AssistantPage } from './pages/AssistantPage';
import { InfoPage } from './pages/InfoPage';
import { ResearchPage } from './pages/ResearchPage';
import { AdminReportsPage } from './pages/AdminReportsPage';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [activeNav, setActiveNav] = useState<NavKey>('home');
  const [language, setLanguage] = useState<Language>('en');
  const [uiMode, setUiMode] = useState<UiMode>('simple');
  const [patients, setPatients] = useState<PatientProfile[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadWorkspace = useCallback(async () => {
    try {
      const [pRes, nRes] = await Promise.all([
        apiFetch<{ patients: PatientProfile[] }>('/api/patients'),
        apiFetch<{ notifications: NotificationItem[]; unread_count: number }>('/api/monitoring/notifications'),
      ]);
      setPatients(pRes.patients);
      setSelectedPatientId((prev) =>
        prev && pRes.patients.some((p) => p.id === prev) ? prev : pRes.patients[0]?.id ?? null
      );
      setNotifications(nRes.notifications);
      setUnreadCount(nRes.unread_count);
    } catch {
      // handled per-page if needed
    }
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setBooting(false);
      return;
    }
    apiFetch<{ user: User }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        setLanguage(res.user.preferred_language || 'en');
        setUiMode(res.user.ui_mode || 'simple');
        return loadWorkspace();
      })
      .catch(() => {
        setToken(null);
      })
      .finally(() => setBooting(false));
  }, [loadWorkspace]);

  const handleAuthenticated = async (loggedInUser: User) => {
    setUser(loggedInUser);
    setLanguage(loggedInUser.preferred_language || 'en');
    setUiMode(loggedInUser.ui_mode || 'simple');
    setActiveNav('home');
    await loadWorkspace();
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // proceed with client sign-out regardless
    }
    setToken(null);
    setUser(null);
    setPatients([]);
    setSelectedPatientId(null);
    setNotifications([]);
    setUnreadCount(0);
  };

  const handleChangeLanguage = async (lang: Language) => {
    setLanguage(lang);
    if (user) {
      try {
        const res = await apiFetch<{ user: User }>('/api/auth/me', {
          method: 'PATCH',
          body: JSON.stringify({ preferred_language: lang }),
        });
        setUser(res.user);
      } catch {
        // keep optimistic selection
      }
    }
  };

  const handleChangeUiMode = async (mode: UiMode) => {
    setUiMode(mode);
    if (user) {
      try {
        const res = await apiFetch<{ user: User }>('/api/auth/me', {
          method: 'PATCH',
          body: JSON.stringify({ ui_mode: mode }),
        });
        setUser(res.user);
      } catch {
        // keep optimistic selection
      }
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      await apiFetch('/api/monitoring/notifications/mark-read', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F5F8FA]">
        <LoadingState message="Initializing JAUVI HEALTH..." />
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        language={language}
        onChangeLanguage={handleChangeLanguage}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const selectedPatient = patients.find((p) => p.id === selectedPatientId) ?? null;

  return (
    <AppShell
      user={user}
      activeNav={activeNav}
      onNavigate={setActiveNav}
      language={language}
      onChangeLanguage={handleChangeLanguage}
      uiMode={uiMode}
      onChangeUiMode={handleChangeUiMode}
      patients={patients}
      selectedPatientId={selectedPatientId}
      onSelectPatient={setSelectedPatientId}
      notifications={notifications}
      unreadCount={unreadCount}
      onMarkNotificationsRead={handleMarkNotificationsRead}
      onLogout={handleLogout}
    >
      {activeNav === 'home' && (
        <HomeDashboard
          user={user}
          language={language}
          activePatient={selectedPatient}
          onNavigate={setActiveNav}
          onSelectPatient={setSelectedPatientId}
        />
      )}
      {activeNav === 'patients' && (
        <PatientsPage
          language={language}
          patients={patients}
          onRefresh={loadWorkspace}
          onSelectPatient={setSelectedPatientId}
          onNavigate={setActiveNav}
        />
      )}
      {activeNav === 'camera' && <CameraPage language={language} patient={selectedPatient} />}
      {activeNav === 'reports' && <ReportsPage language={language} patient={selectedPatient} />}
      {activeNav === 'assessment' && (
        <AssessmentPage language={language} user={user} patient={selectedPatient} uiMode={uiMode} />
      )}
      {activeNav === 'monitoring' && <MonitoringPage language={language} user={user} patient={selectedPatient} />}
      {activeNav === 'assistant' && <AssistantPage language={language} />}
      {activeNav === 'info' && <InfoPage language={language} />}
      {activeNav === 'research' && <ResearchPage language={language} />}
      {activeNav === 'admin' && (
        <AdminReportsPage language={language} user={user} patients={patients} selectedPatient={selectedPatient} />
      )}
      {activeNav === 'settings' && (
        <ProfileSettingsPage
          language={language}
          user={user}
          onUserUpdated={(u) => {
            setUser(u);
            setLanguage(u.preferred_language);
            setUiMode(u.ui_mode);
          }}
          onAccountDeleted={() => {
            setToken(null);
            setUser(null);
          }}
        />
      )}
    </AppShell>
  );
}
