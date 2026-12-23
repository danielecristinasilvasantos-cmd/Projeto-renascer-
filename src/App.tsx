/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { AdminLoginScreen } from './components/AdminLoginScreen';
import { AdminPanel } from './components/AdminPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeScreen } from './components/HomeScreen';
import { StudentRegistrationForm } from './components/StudentRegistrationForm';
import { auth } from './firebase';
import { checkIsAuthorizedAdmin, signOutFirebase } from './lib/firestoreService';
import type { AdminSession, AppScreen } from './types';

function userToSession(user: User): AdminSession {
  return {
    email: (user.email ?? '').toLowerCase(),
    name: user.displayName?.trim() || (user.email ?? '').split('@')[0] || 'Administrador',
    loggedInAt: new Date().toISOString(),
  };
}

function AppContent() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [session, setSession] = useState<AdminSession | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [screen, setScreen] = useState<AppScreen>('home');

  const verifyUserAccess = useCallback(async (user: User | null) => {
    if (!user) {
      setCurrentUser(null);
      setSession(null);
      setAuthReady(true);
      return;
    }

    setCurrentUser(user);
    try {
      const allowed = await checkIsAuthorizedAdmin(user.email, user.emailVerified);
      if (allowed) {
        setSession(userToSession(user));
        setAuthError(null);
      } else {
        setSession(null);
      }
    } catch (err) {
      console.error('Erro ao validar permissão de ADM:', err);
      setSession(null);
      setAuthError('Não foi possível validar sua permissão no servidor do Firestore.');
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      void verifyUserAccess(user);
    });
    return unsubscribe;
  }, [verifyUserAccess]);

  const handleOpenAdminLogin = () => {
    if (session && currentUser) {
      setScreen('admin-panel');
    } else {
      setScreen('admin-login');
    }
  };

  const handleAuthorized = (user: User) => {
    setCurrentUser(user);
    setSession(userToSession(user));
    setAuthError(null);
    setScreen('admin-panel');
  };

  const handleLogout = async () => {
    try {
      await signOutFirebase();
    } finally {
      setCurrentUser(null);
      setSession(null);
      setScreen('home');
    }
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#0B0B0D] text-zinc-300">
        <Loader2 className="h-7 w-7 animate-spin text-red-500" aria-hidden="true" />
        <p className="text-sm">Verificando sessão salva neste dispositivo...</p>
      </div>
    );
  }

  if (screen === 'register') {
    return (
      <StudentRegistrationForm
        mode="public"
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'admin-panel' && session && currentUser) {
    return (
      <AdminPanel
        currentUser={currentUser}
        session={session}
        onLogout={() => void handleLogout()}
      />
    );
  }

  if (screen === 'admin-login') {
    return (
      <AdminLoginScreen
        currentUser={currentUser}
        authError={authError}
        onBack={() => setScreen('home')}
        onAuthorized={handleAuthorized}
        onClearError={() => setAuthError(null)}
      />
    );
  }

  return (
    <HomeScreen
      savedSession={session}
      onOpenRegister={() => setScreen('register')}
      onOpenAdminLogin={handleOpenAdminLogin}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
