import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  LogOut,
  ShieldPlus,
} from 'lucide-react';
import {
  applyAuthPersistence,
  getKeepSignedInPreference,
} from '../firebase';
import { PROJECT_INFO } from '../lib/constants';
import {
  checkIsAuthorizedAdmin,
  signInWithGooglePopup,
  signOutFirebase,
} from '../lib/firestoreService';
import type { AdminAccount } from '../types';
import { BrandLogo } from './BrandLogo';
import { NewAdminForm } from './NewAdminForm';
import { ProtectedBadge } from './ProtectedBadge';

interface AdminLoginScreenProps {
  currentUser: User | null;
  authError: string | null;
  onBack: () => void;
  onAuthorized: (user: User) => void;
  onClearError: () => void;
}

export function AdminLoginScreen({
  currentUser,
  authError,
  onBack,
  onAuthorized,
  onClearError,
}: AdminLoginScreenProps) {
  const [keepSignedIn, setKeepSignedIn] = useState<boolean>(() =>
    getKeepSignedInPreference()
  );
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showNewAdmin, setShowNewAdmin] = useState(false);

  const error = localError ?? authError;

  const handleTogglePersistence = async (checked: boolean) => {
    setKeepSignedIn(checked);
    await applyAuthPersistence(checked);
  };

  const handleGoogleLogin = async () => {
    setLocalError(null);
    onClearError();
    setLoading(true);
    try {
      await applyAuthPersistence(keepSignedIn);
      const cred = await signInWithGooglePopup();
      const allowed = await checkIsAuthorizedAdmin(
        cred.user.email,
        cred.user.emailVerified
      );
      if (!allowed) {
        setLocalError(
          `A conta ${cred.user.email} ainda não está autorizada como administrador. Conclua o cadastro abaixo em "Novo ADM" usando a chave de acesso.`
        );
        setShowNewAdmin(true);
        return;
      }
      onAuthorized(cred.user);
    } catch (err) {
      console.error('Erro ao entrar com Google:', err);
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setLocalError('Janela de login do Google fechada antes de concluir.');
      } else if (code === 'auth/unauthorized-domain') {
        setLocalError(
          'Este domínio ainda não está liberado no Firebase Authentication. Adicione o endereço atual em Authorized Domains no console do Firebase.'
        );
      } else {
        setLocalError('Não foi possível entrar com sua conta Google. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    setLocalError(null);
    onClearError();
    await signOutFirebase();
  };

  const handleAdminCreated = (admin: AdminAccount) => {
    if (currentUser && currentUser.email?.toLowerCase() === admin.email.toLowerCase()) {
      setLocalError(null);
      onClearError();
      onAuthorized(currentUser);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0B0D] text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-900 bg-[#0B0B0D]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Voltar ao início"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-zinc-600 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <BrandLogo size="sm" />
            <span className="font-display truncate text-lg font-bold tracking-wide text-white whitespace-nowrap">
              Acesso Administrativo
            </span>
          </div>
          <ProtectedBadge />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md space-y-5">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-6 sm:p-7">
            <div className="flex flex-col items-center text-center">
              <BrandLogo size="lg" />
              <h1 className="font-display mt-4 text-2xl font-bold tracking-wide text-white">
                {PROJECT_INFO.title}
              </h1>
              <p className="mt-1 text-xs text-zinc-400">
                Entre com sua conta Google autorizada para gerenciar os alunos
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2 rounded-lg border border-red-500/50 bg-red-950/40 p-3 text-xs leading-relaxed text-red-100"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-400"
                  aria-hidden="true"
                />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-lg bg-white px-5 py-3 text-sm font-bold text-zinc-950 transition-colors hover:bg-zinc-200 disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09a6.9 6.9 0 0 1 0-4.18V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.84Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
                    />
                  </svg>
                )}
                Entrar com Google
              </button>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/60 px-3.5 py-2.5 text-xs text-zinc-300">
                <span>Manter meu login salvo neste dispositivo</span>
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(e) => void handleTogglePersistence(e.target.checked)}
                  className="h-4 w-4 rounded accent-red-600"
                />
              </label>

              {currentUser && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs">
                  <span className="truncate text-zinc-400">
                    Conectado: <strong className="text-zinc-200">{currentUser.email}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSwitchAccount()}
                    className="inline-flex shrink-0 items-center gap-1 font-medium text-red-400 hover:text-red-300"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Trocar
                  </button>
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-zinc-800 pt-5">
              {showNewAdmin ? (
                <NewAdminForm
                  currentUser={currentUser}
                  onAdminCreated={handleAdminCreated}
                  onCancel={() => setShowNewAdmin(false)}
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-center">
                  <p className="text-xs text-zinc-400">
                    Primeiro acesso como administrador?
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowNewAdmin(true)}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:border-red-500/70 hover:bg-zinc-800"
                  >
                    <ShieldPlus className="h-4 w-4 text-red-500" aria-hidden="true" />
                    Novo ADM
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
