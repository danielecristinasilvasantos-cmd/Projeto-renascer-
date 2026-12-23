import { type FormEvent, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogIn,
  ShieldPlus,
} from 'lucide-react';
import {
  registerAdminWithKeyBatch,
  signInWithGooglePopup,
} from '../lib/firestoreService';
import { isValidEmail, normalizeEmail } from '../lib/format';
import type { AdminAccount } from '../types';

interface NewAdminFormProps {
  currentUser: User | null;
  allowDifferentEmail?: boolean;
  onAdminCreated: (admin: AdminAccount) => void;
  onCancel?: () => void;
}

export function NewAdminForm({
  currentUser,
  allowDifferentEmail = false,
  onAdminCreated,
  onCancel,
}: NewAdminFormProps) {
  const [targetEmail, setTargetEmail] = useState(
    allowDifferentEmail ? '' : currentUser?.email ?? ''
  );
  const [name, setName] = useState(
    allowDifferentEmail ? '' : currentUser?.displayName ?? ''
  );
  const [accessKey, setAccessKey] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!allowDifferentEmail && currentUser?.email) {
      setTargetEmail(currentUser.email);
      if (!name && currentUser.displayName) {
        setName(currentUser.displayName);
      }
    }
  }, [allowDifferentEmail, currentUser, name]);

  const handleGoogleConnect = async () => {
    setError(null);
    setSigningIn(true);
    try {
      const cred = await signInWithGooglePopup();
      if (!allowDifferentEmail) {
        setTargetEmail(cred.user.email ?? '');
        setName(cred.user.displayName ?? '');
      }
    } catch (err) {
      console.error('Erro no Google Sign-In:', err);
      setError('Não foi possível conectar sua conta Google. Tente novamente.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentUser) {
      setError('Conecte uma conta Google primeiro antes de enviar a chave de acesso.');
      return;
    }

    const emailToAuthorize = allowDifferentEmail
      ? normalizeEmail(targetEmail)
      : normalizeEmail(currentUser.email ?? '');

    if (!isValidEmail(emailToAuthorize)) {
      setError('Informe um e-mail Google válido.');
      return;
    }

    if (!accessKey.trim()) {
      setError('A chave de acesso obrigatória deve ser informada para cadastrar um novo ADM.');
      return;
    }

    setSubmitting(true);
    try {
      const account = await registerAdminWithKeyBatch({
        targetEmail: emailToAuthorize,
        name,
        rawAccessKey: accessKey,
      });
      setSuccess(
        `Administrador ${account.email} autorizado com sucesso! Seu login permanece salvo neste dispositivo.`
      );
      setAccessKey('');
      if (allowDifferentEmail) {
        setTargetEmail('');
        setName('');
      }
      onAdminCreated(account);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível validar a chave no servidor do Firestore.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-1">
        <h3 className="flex items-center gap-2 text-base font-bold text-white">
          <ShieldPlus className="h-4 w-4 text-red-500" aria-hidden="true" />
          Novo ADM
        </h3>
        <p className="text-xs leading-relaxed text-zinc-400">
          Faça login com o Google, informe seu nome (opcional) e digite a chave de acesso
          obrigatória. A validação é feita no servidor do Firestore (hash SHA-256 em
          gravação atômica) — sem a chave correta ninguém consegue cadastrar um novo
          administrador.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-500/50 bg-red-950/40 p-3 text-xs leading-relaxed text-red-100"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-600/40 bg-emerald-950/30 p-3 text-xs leading-relaxed text-emerald-100"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
            aria-hidden="true"
          />
          <span>{success}</span>
        </div>
      )}

      {!currentUser ? (
        <button
          type="button"
          onClick={handleGoogleConnect}
          disabled={signingIn}
          className="flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-lg border border-zinc-600 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-200 disabled:opacity-60"
        >
          {signingIn ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogIn className="h-4 w-4" aria-hidden="true" />
          )}
          Conectar conta Google
        </button>
      ) : allowDifferentEmail ? (
        <div className="space-y-1.5">
          <label htmlFor="new-adm-email" className="block text-xs font-medium text-zinc-200">
            E-mail Google do novo administrador <span className="text-red-500">*</span>
          </label>
          <input
            id="new-adm-email"
            type="email"
            required
            value={targetEmail}
            onChange={(e) => setTargetEmail(e.target.value)}
            placeholder="nome@gmail.com"
            className="min-h-[42px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
          />
        </div>
      ) : (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 px-3.5 py-2.5 text-xs">
          <span className="block text-zinc-400">Conta Google conectada</span>
          <span className="mt-0.5 block truncate font-medium text-white">
            {currentUser.email}
          </span>
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="new-adm-name" className="block text-xs font-medium text-zinc-200">
          Nome (opcional)
        </label>
        <input
          id="new-adm-name"
          type="text"
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Prof. Carlos"
          className="min-h-[42px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="new-adm-key" className="block text-xs font-medium text-zinc-200">
          Chave de acesso obrigatória <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <KeyRound
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
            aria-hidden="true"
          />
          <input
            id="new-adm-key"
            type="password"
            required
            autoComplete="off"
            value={accessKey}
            onChange={(e) => setAccessKey(e.target.value)}
            placeholder="Digite a chave de acesso"
            className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-zinc-700 bg-zinc-900 py-2 pl-9 pr-3.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5 pt-1">
        <button
          type="submit"
          disabled={submitting || !currentUser}
          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Cadastrar administrador
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
