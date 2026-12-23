import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Loader2,
  Maximize2,
  MessageCircle,
  Pencil,
  Phone,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { BJJ_BELTS, QUICK_CATEGORIES } from '../lib/constants';
import {
  buildTelUrl,
  buildWhatsAppUrl,
  digitsOnly,
  formatBrazilPhone,
  formatDatePtBr,
} from '../lib/format';
import { compressImageToJpegUnderLimit } from '../lib/imageUtils';
import type { StudentRecord } from '../types';

interface StudentDetailModalProps {
  student: StudentRecord;
  onClose: () => void;
  onUpdate: (
    id: string,
    updates: Partial<
      Pick<StudentRecord, 'fullName' | 'category' | 'belt' | 'phone' | 'photoDataUrl' | 'photoSizeKb'>
    >
  ) => void;
  onDelete: (id: string) => void;
}

export function StudentDetailModal({
  student,
  onClose,
  onUpdate,
  onDelete,
}: StudentDetailModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [zoomPhoto, setZoomPhoto] = useState(false);

  const [fullName, setFullName] = useState(student.fullName);
  const [category, setCategory] = useState(student.category);
  const [belt, setBelt] = useState(student.belt);
  const [phone, setPhone] = useState(student.phone);
  const [photoDataUrl, setPhotoDataUrl] = useState(student.photoDataUrl);
  const [photoSizeKb, setPhotoSizeKb] = useState(student.photoSizeKb);

  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      setError(err instanceof Error ? err.message : 'Erro ao processar a foto.');
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (fullName.trim().length < 3) {
      setError('Informe o nome completo do aluno (mínimo 3 caracteres).');
      return;
    }
    if (digitsOnly(phone).length < 10) {
      setError('Informe um número de telefone válido com DDD.');
      return;
    }

    onUpdate(student.id, {
      fullName: fullName.trim(),
      category: category.trim() || 'Não informada',
      belt,
      phone,
      photoDataUrl,
      photoSizeKb,
    });
    setIsEditing(false);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-detail-title"
      >
        <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100">
          <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-zinc-800 bg-zinc-950/95 px-5 py-4 backdrop-blur-xs">
            <div className="min-w-0">
              <p className="font-mono-tabular text-xs text-red-400">{student.protocol}</p>
              <h2 id="student-detail-title" className="truncate text-lg font-bold text-white">
                {isEditing ? 'Editar ficha do aluno' : 'Ficha técnica do aluno'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar ficha"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-zinc-600 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="p-5 sm:p-6">
            {isEditing ? (
              <form onSubmit={handleSave} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-red-500/50 bg-red-950/40 p-3 text-xs text-red-100"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <img
                    src={photoDataUrl}
                    alt={fullName}
                    className="h-24 w-24 shrink-0 rounded-lg object-cover ring-1 ring-zinc-700"
                  />
                  <div className="space-y-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="sr-only"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={compressing}
                      className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
                    >
                      {compressing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-red-500" aria-hidden="true" />
                      ) : (
                        <Camera className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
                      )}
                      {compressing ? 'Comprimindo...' : 'Alterar foto'}
                    </button>
                    <p className="font-mono-tabular text-[11px] text-zinc-400">
                      JPEG {photoSizeKb} KB (máx. 340 KB)
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="edit-fullname" className="block text-xs font-medium text-zinc-300">
                    Nome completo do aluno *
                  </label>
                  <input
                    id="edit-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="min-h-[42px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-sm text-white outline-none focus:border-red-500"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="edit-category" className="block text-xs font-medium text-zinc-300">
                    Categoria (ou idade e peso)
                  </label>
                  <input
                    id="edit-category"
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="min-h-[42px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-sm text-white outline-none focus:border-red-500"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_CATEGORIES.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setCategory(item)}
                        className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                          category.trim().toLowerCase() === item.toLowerCase()
                            ? 'border-red-500 bg-red-600 text-white'
                            : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="edit-belt" className="block text-xs font-medium text-zinc-300">
                      Faixa
                    </label>
                    <select
                      id="edit-belt"
                      value={belt}
                      onChange={(e) => setBelt(e.target.value)}
                      className="min-h-[42px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-sm text-white outline-none focus:border-red-500"
                    >
                      {BJJ_BELTS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="edit-phone" className="block text-xs font-medium text-zinc-300">
                      Número de telefone *
                    </label>
                    <input
                      id="edit-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(formatBrazilPhone(e.target.value))}
                      className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-sm text-white outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 border-t border-zinc-800 pt-4">
                  <button
                    type="submit"
                    disabled={compressing}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Salvar alterações
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setError(null);
                      setFullName(student.fullName);
                      setCategory(student.category);
                      setBelt(student.belt);
                      setPhone(student.phone);
                      setPhotoDataUrl(student.photoDataUrl);
                      setPhotoSizeKb(student.photoSizeKb);
                    }}
                    className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-800"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-col gap-5 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setZoomPhoto(true)}
                    className="group relative h-44 w-full shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-black sm:h-44 sm:w-44"
                    title="Clique para ampliar a foto"
                  >
                    <img
                      src={student.photoDataUrl}
                      alt={`Foto de ${student.fullName}`}
                      className="h-full w-full object-cover transition-transform duration-150 group-hover:scale-105"
                    />
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-[11px] font-medium text-white">
                      <Maximize2 className="h-3 w-3" aria-hidden="true" />
                      Ampliar
                    </span>
                  </button>

                  <div className="min-w-0 flex-1 space-y-4">
                    <div>
                      <h3 className="text-xl font-bold text-white">{student.fullName}</h3>
                      <p className="mt-1 text-sm text-zinc-400">
                        {student.category} · Faixa {student.belt}
                      </p>
                    </div>

                    <dl className="grid gap-3 border-t border-zinc-800 pt-4 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-zinc-400">Telefone</dt>
                        <dd className="font-mono-tabular mt-0.5 font-medium text-white">
                          {student.phone}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-zinc-400">Protocolo</dt>
                        <dd className="font-mono-tabular mt-0.5 font-medium text-white">
                          {student.protocol}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-zinc-400">Data de cadastro</dt>
                        <dd className="font-mono-tabular mt-0.5 text-xs text-zinc-200">
                          {formatDatePtBr(student.createdAt)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-zinc-400">Tamanho da foto</dt>
                        <dd className="font-mono-tabular mt-0.5 text-xs text-zinc-200">
                          {student.photoSizeKb} KB (JPEG)
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <a
                        href={buildTelUrl(student.phone)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
                      >
                        <Phone className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
                        Ligar
                      </a>
                      <a
                        href={buildWhatsAppUrl(student.phone, student.fullName)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        WhatsApp
                      </a>
                    </div>
                  </div>
                </div>

                {confirmDelete ? (
                  <div className="rounded-lg border border-red-600/50 bg-red-950/35 p-4">
                    <p className="text-sm font-semibold text-white">
                      Confirmar exclusão de {student.fullName}?
                    </p>
                    <p className="mt-1 text-xs text-red-100/90">
                      Esta ação remove permanentemente o cadastro e a foto deste aluno do
                      navegador.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onDelete(student.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Sim, excluir aluno
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="inline-flex min-h-[38px] items-center rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-4">
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-200"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      Editar aluno
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-red-900/70 bg-transparent px-4 py-2 text-sm font-medium text-red-300 transition-colors hover:bg-red-950/40"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Excluir
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {zoomPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Foto ampliada de ${student.fullName}`}
          onClick={() => setZoomPhoto(false)}
        >
          <button
            type="button"
            onClick={() => setZoomPhoto(false)}
            aria-label="Fechar foto ampliada"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <img
            src={student.photoDataUrl}
            alt={`Foto ampliada de ${student.fullName}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-lg object-contain ring-1 ring-zinc-800"
          />
        </div>
      )}
    </>
  );
}
