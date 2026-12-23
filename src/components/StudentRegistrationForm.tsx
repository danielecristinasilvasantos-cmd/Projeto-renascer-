import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { BJJ_BELTS, QUICK_CATEGORIES } from '../lib/constants';
import { createStudentInFirestore } from '../lib/firestoreService';
import { digitsOnly, formatBrazilPhone } from '../lib/format';
import { compressImageToJpegUnderLimit } from '../lib/imageUtils';
import type { StudentRecord } from '../types';
import { BrandLogo } from './BrandLogo';
import { LocationCard } from './LocationCard';
import { ProtectedBadge } from './ProtectedBadge';

interface StudentRegistrationFormProps {
  mode: 'public' | 'admin';
  onBack?: () => void;
  onRegistered?: (student: StudentRecord) => void;
}

export function StudentRegistrationForm({
  mode,
  onBack,
  onRegistered,
}: StudentRegistrationFormProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState('');
  const [category, setCategory] = useState('');
  const [belt, setBelt] = useState<string>(BJJ_BELTS[0]);
  const [phone, setPhone] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [photoSizeKb, setPhotoSizeKb] = useState<number>(0);

  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedStudent, setSubmittedStudent] = useState<StudentRecord | null>(null);

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setCompressing(true);
    try {
      const result = await compressImageToJpegUnderLimit(file);
      setPhotoDataUrl(result.dataUrl);
      setPhotoSizeKb(result.sizeKb);
    } catch (err) {
      setPhotoDataUrl('');
      setPhotoSizeKb(0);
      setError(err instanceof Error ? err.message : 'Erro ao processar a imagem.');
    } finally {
      setCompressing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleReset = () => {
    setFullName('');
    setCategory('');
    setBelt(BJJ_BELTS[0]);
    setPhone('');
    setPhotoDataUrl('');
    setPhotoSizeKb(0);
    setError(null);
    setSubmittedStudent(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (fullName.trim().length < 3) {
      setError('Informe o nome completo do aluno (mínimo 3 caracteres).');
      return;
    }

    const phoneDigits = digitsOnly(phone);
    if (phoneDigits.length < 10) {
      setError('Informe um número de telefone válido com DDD.');
      return;
    }

    if (!photoDataUrl) {
      setError('Adicione a foto do aluno antes de enviar o cadastro.');
      return;
    }

    setSubmitting(true);
    try {
      const student = await createStudentInFirestore({
        fullName,
        category: category.trim() || 'Não informada',
        belt,
        phone,
        photoDataUrl,
        photoSizeKb,
      });
      setSubmittedStudent(student);
      onRegistered?.(student);
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : '';
      if (rawMessage.toLowerCase().includes('quota')) {
        setError('Limite diário do banco de dados atingido. Tente novamente amanhã.');
      } else {
        setError(
          'Não foi possível enviar o cadastro agora. Verifique sua conexão com a internet e tente novamente.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formContent = submittedStudent ? (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-white">Cadastro enviado com sucesso</h2>
            <p className="mt-1 text-sm text-zinc-400">
              Guarde o número de protocolo abaixo para referência junto à coordenação.
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-red-600/30 bg-red-950/20 p-4 text-center">
          <span className="block text-xs font-medium text-red-300">
            Número de protocolo
          </span>
          <span className="font-mono-tabular mt-1 block text-2xl font-bold tracking-wider text-white">
            {submittedStudent.protocol}
          </span>
        </div>

        <div className="mt-6 flex flex-col gap-4 border-t border-zinc-800 pt-5 sm:flex-row sm:items-center">
          <img
            src={submittedStudent.photoDataUrl}
            alt={`Foto de ${submittedStudent.fullName}`}
            className="h-20 w-20 shrink-0 rounded-lg object-cover ring-1 ring-zinc-700"
          />
          <dl className="grid flex-1 gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-zinc-400">Aluno</dt>
              <dd className="font-medium text-white">{submittedStudent.fullName}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-400">Categoria</dt>
              <dd className="font-medium text-white">{submittedStudent.category}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-400">Faixa</dt>
              <dd className="font-medium text-white">{submittedStudent.belt}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-400">Telefone</dt>
              <dd className="font-mono-tabular font-medium text-white">
                {submittedStudent.phone}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-500"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Cadastrar outro aluno
          </button>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:border-zinc-500 hover:bg-zinc-800"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Voltar ao início
            </button>
          )}
        </div>
      </div>

      {mode === 'public' && <LocationCard variant="card" />}
    </div>
  ) : (
    <div className="mx-auto max-w-2xl space-y-6">
      {mode === 'public' && (
        <div
          role="note"
          className="rounded-xl border border-red-600/40 bg-red-950/25 p-4 text-sm leading-relaxed text-red-100 sm:p-5"
        >
          <p className="font-semibold text-white">Atenção: Pais e Responsáveis</p>
          <p className="mt-1 text-red-100/90">
            Se você for pai, mãe ou responsável, preencha os campos abaixo com os dados do
            aluno.
          </p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-6 rounded-xl border border-zinc-800 bg-zinc-950 p-5 sm:p-7"
      >
        <div>
          <h2 className="text-xl font-bold text-white">Ficha de cadastro do aluno</h2>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-500/50 bg-red-950/40 p-3.5 text-sm text-red-100"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="student-fullname" className="block text-sm font-medium text-white">
            Nome completo do aluno <span className="text-red-500">*</span>
          </label>
          <input
            id="student-fullname"
            type="text"
            required
            maxLength={140}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ex.: Lucas Gabriel da Silva"
            className="min-h-[44px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors focus:border-red-500 focus:ring-1 focus:ring-red-500"
          />
        </div>

        <div className="space-y-2.5">
          <div>
            <label htmlFor="student-category" className="block text-sm font-medium text-white">
              Categoria:
            </label>
            <p className="mt-0.5 text-xs text-zinc-400">
              Obs: se não souber coloca apenas idade e peso
            </p>
          </div>
          <input
            id="student-category"
            type="text"
            maxLength={100}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Ex.: Infantil B ou 10 anos, 34 kg"
            className="min-h-[44px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors focus:border-red-500 focus:ring-1 focus:ring-red-500"
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Atalhos rápidos de categoria">
            {QUICK_CATEGORIES.map((item) => {
              const active = category.trim().toLowerCase() === item.toLowerCase();
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={`min-h-[34px] whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-red-500 bg-red-600 text-white'
                      : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500 hover:text-white'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="student-belt" className="block text-sm font-medium text-white">
            Faixa:
          </label>
          <select
            id="student-belt"
            value={belt}
            onChange={(e) => setBelt(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white outline-none transition-colors focus:border-red-500 focus:ring-1 focus:ring-red-500"
          >
            {BJJ_BELTS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="student-phone" className="block text-sm font-medium text-white">
            Número de telefone <span className="text-red-500">*</span>
          </label>
          <input
            id="student-phone"
            type="tel"
            inputMode="tel"
            required
            maxLength={20}
            value={phone}
            onChange={(e) => setPhone(formatBrazilPhone(e.target.value))}
            placeholder="(11) 98765-4321"
            className="font-mono-tabular min-h-[44px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors focus:border-red-500 focus:ring-1 focus:ring-red-500"
          />
        </div>

        <div className="space-y-2.5">
          <span className="block text-sm font-medium text-white">
            Foto do aluno <span className="text-red-500">*</span>
          </span>
          <input
            ref={fileInputRef}
            id="student-photo"
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="sr-only"
          />

          {photoDataUrl ? (
            <div className="flex flex-col gap-4 rounded-lg border border-zinc-700 bg-zinc-900 p-4 sm:flex-row sm:items-center">
              <img
                src={photoDataUrl}
                alt="Prévia da foto do aluno"
                className="h-28 w-28 shrink-0 rounded-lg object-cover ring-1 ring-zinc-700"
              />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-sm font-medium text-white">Foto pronta para envio</p>
                <p className="font-mono-tabular text-xs text-zinc-400">
                  JPEG comprimido · {photoSizeKb} KB (limite: 340 KB)
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={compressing}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    Trocar foto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoDataUrl('');
                      setPhotoSizeKb(0);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-900/70 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remover
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={compressing}
              className="flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-700 bg-zinc-900/60 px-4 py-6 text-center transition-colors hover:border-red-500/70 hover:bg-zinc-900 disabled:opacity-60"
            >
              {compressing ? (
                <>
                  <Loader2 className="h-6 w-6 animate-spin text-red-500" aria-hidden="true" />
                  <span className="text-sm font-medium text-zinc-200">
                    Comprimindo imagem para JPEG até 340 KB...
                  </span>
                </>
              ) : (
                <>
                  <Camera className="h-6 w-6 text-red-500" aria-hidden="true" />
                  <span className="text-sm font-medium text-white">
                    Escolher foto da galeria ou arquivos
                  </span>
                  <span className="text-xs text-zinc-400">
                    A imagem é comprimida automaticamente em JPEG (máx. 340 KB)
                  </span>
                </>
              )}
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || compressing}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-6 py-3 text-sm font-bold tracking-wide text-white transition-colors hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          ENVIAR CADASTRO
        </button>
      </form>

      {mode === 'public' && <LocationCard variant="card" />}
    </div>
  );

  if (mode === 'admin') {
    return formContent;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0B0D] text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-900 bg-[#0B0B0D]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Voltar ao início"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-zinc-600 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <BrandLogo size="sm" />
            <span className="font-display truncate text-lg font-bold tracking-wide text-white whitespace-nowrap">
              Cadastro de Aluno
            </span>
          </div>
          <ProtectedBadge />
        </div>
      </header>

      <main className="flex-1 px-4 py-8 sm:px-6 sm:py-10">{formContent}</main>
    </div>
  );
}
