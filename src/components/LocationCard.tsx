import { ExternalLink, MapPin, Phone } from 'lucide-react';
import { PROJECT_INFO } from '../lib/constants';

interface LocationCardProps {
  variant?: 'card' | 'footer';
}

export function LocationCard({ variant = 'card' }: LocationCardProps) {
  if (variant === 'footer') {
    return (
      <footer className="no-print border-t border-zinc-900 bg-[#0B0B0D] px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 text-center text-xs text-zinc-400 sm:flex-row sm:text-left">
          <a
            href={PROJECT_INFO.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-red-500" aria-hidden="true" />
            <span>{PROJECT_INFO.fullAddress}</span>
          </a>
          <a
            href={PROJECT_INFO.phoneHref}
            className="font-mono-tabular inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-zinc-300 transition-colors hover:text-white"
          >
            <Phone className="h-3.5 w-3.5 shrink-0 text-red-500" aria-hidden="true" />
            <span>Contato: {PROJECT_INFO.phoneDisplay}</span>
          </a>
        </div>
      </footer>
    );
  }

  return (
    <section
      aria-label="Local de treino e contato"
      className="rounded-xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold text-white">Local de treino</h3>
          <p className="text-sm leading-relaxed text-zinc-300">
            {PROJECT_INFO.fullAddress}
          </p>
          <p className="font-mono-tabular text-sm text-zinc-400">
            Contato: {PROJECT_INFO.phoneDisplay}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          <a
            href={PROJECT_INFO.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
          >
            <MapPin className="h-4 w-4 text-red-500" aria-hidden="true" />
            Abrir no mapa
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          </a>
          <a
            href={PROJECT_INFO.phoneHref}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            Ligar agora
          </a>
        </div>
      </div>
    </section>
  );
}
