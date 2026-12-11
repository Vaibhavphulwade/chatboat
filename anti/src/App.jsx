import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import StudentWorkspaceView from './components/StudentWorkspaceView';
import AdminLoginView from './components/AdminLoginView';
import AdminWorkspaceView from './components/AdminWorkspaceView';
import AuthView from './components/AuthView';
import {
  clearAuthSession,
  getAuthToken,
  getStoredSession,
} from './services/apiClient';

export default function App() {
  const [activeView, setActiveView] = useState('overview');
  const [authMode, setAuthMode] = useState('signin');

  // Shared API-hydrated state across Student & Admin Workspaces
  const [notices, setNotices] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [session, setSession] = useState(() => {
    const token = getAuthToken();
    return token ? getStoredSession() : null;
  });

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setSession(null);
    }
  }, [activeView]);

  const handleNavigate = (view) => {
    if (view === 'sign-in') {
      setAuthMode('signin');
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCreateAccount = () => {
    setAuthMode('create');
    setActiveView('sign-in');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openSignIn = () => {
    setAuthMode('signin');
    setActiveView('sign-in');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = () => {
    clearAuthSession();
    setSession(null);
  };

  const handleCreateTicket = (newTicket) => {
    setTickets((prev) => [newTicket, ...prev]);
  };

  const isStaffSession = Boolean(session && session.role === 'admin' && getAuthToken());

  return (
    <div className="app-shell">
      <div className="bg-grid-layer" aria-hidden="true" />
      <Navbar activeView={activeView} onNavigate={handleNavigate} />

      <main className="main-content">
        {activeView === 'overview' && (
          <HeroSection
            onCreateAccount={openCreateAccount}
            onSignIn={openSignIn}
            onOpenPortal={() => handleNavigate('student-portal')}
          />
        )}

        {activeView === 'student-portal' && (
          <StudentWorkspaceView
            session={session}
            notices={notices}
            onUpdateNotices={setNotices}
            tickets={tickets}
            onUpdateTickets={setTickets}
            onCreateTicket={handleCreateTicket}
            onOpenSignIn={openSignIn}
            onSignOut={handleSignOut}
          />
        )}

        {activeView === 'admin-login' && !isStaffSession && (
          <AdminLoginView
            onLoginSuccess={(adminSession) => {
              setSession(adminSession);
            }}
          />
        )}

        {activeView === 'admin-login' && isStaffSession && (
          <AdminWorkspaceView
            staffEmail={session.email}
            notices={notices}
            onUpdateNotices={setNotices}
            tickets={tickets}
            onUpdateTickets={setTickets}
            onSignOut={() => {
              handleSignOut();
              setActiveView('admin-login');
            }}
          />
        )}

        {activeView === 'sign-in' && (
          <AuthView
            initialMode={authMode}
            onAuthSuccess={(studentSession) => setSession(studentSession)}
            onSuccessNavigate={() => handleNavigate('student-portal')}
          />
        )}
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>CampusMate &mdash; Smart Student Helpdesk Chatbot</span>
          <span>FastAPI + JWT Authenticated &bull; Dark Mode UI</span>
        </div>
      </footer>
    </div>
  );
}
