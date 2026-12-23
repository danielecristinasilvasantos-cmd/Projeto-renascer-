import { ArrowRight, Lock, UserPlus } from 'lucide-react';
import { PROJECT_INFO } from '../lib/constants';
import type { AdminSession } from '../types';
import { BrandLogo } from './BrandLogo';
import { LocationCard } from './LocationCard';
import { ProtectedBadge } from './ProtectedBadge';

interface HomeScreenProps {
  savedSession: AdminSession | null;
  onOpenRegister: () => void;
  onOpenAdminLogin: () => void;
}

export function HomeScreen({
  savedSession,
  onOpenRegister,
  onOpenAdminLogin,
}: HomeScreenProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#0B0B0D] text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-900 bg-[#0B0B0D]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo size="sm" />
            <span className="font-display truncate text-lg font-bold tracking-wide text-white whitespace-nowrap sm:text-xl">
              {PROJECT_INFO.title}
            </span>
          </div>
          <ProtectedBadge />
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-16">
        <div className="mx-auto w-full max-w-4xl">
          <div className="grid items-center gap-10 lg:grid-cols-[auto_1fr] lg:gap-14">
            <div className="flex flex-col items-center lg:items-start">
              <div className="rounded-full p-1 ring-1 ring-red-600/40">
                <BrandLogo size="xl" />
              </div>
            </div>

            <div className="text-center lg:text-left">
              <p className="text-xs font-medium tracking-wide text-red-400">
                Sistema de Gestão
              </p>
              <h1 className="font-display mt-2 text-[clamp(2.25rem,4.5vw,3.5rem)] font-bold leading-[1.05] tracking-tight text-white">
                {PROJECT_INFO.title}
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base lg:mx-0">
                Cadastro de novos alunos e painel administrativo para acompanhamento de
                categorias, faixas, fotos e relatórios no Capão Redondo.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="group flex min-h-[76px] w-full items-center justify-between gap-4 rounded-xl bg-red-600 px-6 py-4 text-left text-white transition-colors hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-black/25">
                      <UserPlus className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-base font-bold tracking-wide">
                        CADASTRAR ALUNO
                      </span>
                      <span className="block text-xs text-red-100">
                        Formulário rápido de inscrição
                      </span>
                    </div>
                  </div>
                  <ArrowRight
                    className="h-5 w-5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={onOpenAdminLogin}
                  className="group flex min-h-[76px] w-full items-center justify-between gap-4 rounded-xl border border-zinc-700 bg-zinc-950 px-6 py-4 text-left text-white transition-colors hover:border-zinc-500 hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-red-500 ring-1 ring-zinc-800">
                      <Lock className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-base font-bold tracking-wide">
                        ACESSO ADM
                      </span>
                      <span className="block truncate text-xs text-zinc-400">
                        {savedSession
                          ? `Continuar como ${savedSession.name}`
                          : 'Entrar com Google'}
                      </span>
                    </div>
                  </div>
                  <ArrowRight
                    className="h-5 w-5 shrink-0 text-zinc-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-white"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-12 grid gap-4 border-t border-zinc-900 pt-8 sm:grid-cols-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Cadastro organizado</h2>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Envio de dados com foto comprimida em JPEG até 340 KB e número de protocolo.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Privacidade garantida</h2>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                A ficha pública não exibe dados de nenhum outro aluno cadastrado.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Gestão do projeto</h2>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Relatórios por categoria e faixa, busca rápida e edição exclusiva para ADMs.
              </p>
            </div>
          </div>
        </div>
      </main>

      <LocationCard variant="footer" />
    </div>
  );
}
