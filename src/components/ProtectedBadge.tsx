import { Lock } from 'lucide-react';

export function ProtectedBadge() {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded border border-zinc-800 bg-zinc-950/90 px-2 py-0.5 text-[11px] font-medium text-zinc-300 whitespace-nowrap"
      title="Área administrativa restrita a e-mails autorizados"
    >
      <Lock className="h-3 w-3 text-red-500" aria-hidden="true" />
      Protegido
    </span>
  );
}
