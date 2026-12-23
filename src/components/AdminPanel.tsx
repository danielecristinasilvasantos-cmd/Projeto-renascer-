import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  BarChart3,
  Check,
  Copy,
  Download,
  Home,
  Loader2,
  LogOut,
  Menu,
  Printer,
  RefreshCw,
  Search,
  Settings,
  Share2,
  ShieldPlus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getKeepSignedInPreference } from '../firebase';
import { PROJECT_INFO } from '../lib/constants';
import {
  deleteStudentFromFirestore,
  listAdminsFromFirestore,
  listStudentsFromFirestore,
  removeAdminFromFirestore,
  updateStudentInFirestore,
} from '../lib/firestoreService';
import {
  formatShortDatePtBr,
  getBeltSwatchColor,
  isStandardCategory,
} from '../lib/format';
import { buildTextReport, exportStudentsToCsv } from '../lib/storage';
import type { AdminAccount, AdminSection, AdminSession, StudentRecord } from '../types';
import { BrandLogo } from './BrandLogo';
import { NewAdminForm } from './NewAdminForm';
import { ProtectedBadge } from './ProtectedBadge';
import { StudentDetailModal } from './StudentDetailModal';
import { StudentRegistrationForm } from './StudentRegistrationForm';

interface AdminPanelProps {
  currentUser: User;
  session: AdminSession;
  onLogout: () => void;
}

const NAV_ITEMS: { id: AdminSection; label: string; icon: typeof Home }[] = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'alunos', label: 'Alunos', icon: Users },
  { id: 'cadastrar', label: 'Cadastrar aluno', icon: UserPlus },
  { id: 'relatorios', label: 'Relatórios', icon: BarChart3 },
  { id: 'configuracoes', label: 'Configurações (ADMs)', icon: Settings },
  { id: 'novo-adm', label: 'Novo ADM', icon: ShieldPlus },
];

const SECTION_TITLES: Record<AdminSection, string> = {
  inicio: 'Visão geral',
  alunos: 'Alunos cadastrados',
  cadastrar: 'Cadastrar aluno',
  relatorios: 'Relatórios e exportação',
  configuracoes: 'Configurações (ADMs)',
  'novo-adm': 'Novo ADM',
};

export function AdminPanel({ currentUser, session, onLogout }: AdminPanelProps) {
  const [section, setSection] = useState<AdminSection>('inicio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('todas');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);
  const [adminToRemove, setAdminToRemove] = useState<string | null>(null);

  const keepSignedIn = getKeepSignedInPreference();

  const refreshData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [loadedStudents, loadedAdmins] = await Promise.all([
        listStudentsFromFirestore(),
        listAdminsFromFirestore(),
      ]);
      setStudents(loadedStudents);
      setAdmins(loadedAdmins);
    } catch (err) {
      console.error('Erro ao carregar dados do Firestore:', err);
      setDataError(
        'Não foi possível carregar os dados do Firestore. Verifique sua conexão e tente atualizar.'
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  const stats = useMemo(() => {
    const categoryCounts = new Map<string, number>();
    const beltCounts = new Map<string, number>();
    let ageWeightCount = 0;

    for (const student of students) {
      const cat = student.category.trim() || 'Não informada';
      categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);
      beltCounts.set(student.belt, (beltCounts.get(student.belt) ?? 0) + 1);
      if (!isStandardCategory(cat)) {
        ageWeightCount += 1;
      }
    }

    const sortedCategories = Array.from(categoryCounts.entries()).sort(
      (a, b) => b[1] - a[1]
    );
    const sortedBelts = Array.from(beltCounts.entries()).sort((a, b) => b[1] - a[1]);

    return {
      total: students.length,
      categoryCount: categoryCounts.size,
      ageWeightCount,
      sortedCategories,
      sortedBelts,
    };
  }, [students]);

  const availableCategories = useMemo(
    () => stats.sortedCategories.map(([cat]) => cat),
    [stats.sortedCategories]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((student) => {
      const matchesCategory =
        categoryFilter === 'todas' ||
        (categoryFilter === '__idade_peso__'
          ? !isStandardCategory(student.category)
          : student.category === categoryFilter);
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        student.fullName.toLowerCase().includes(q) ||
        student.protocol.toLowerCase().includes(q) ||
        student.phone.toLowerCase().includes(q) ||
        student.category.toLowerCase().includes(q)
      );
    });
  }, [students, searchQuery, categoryFilter]);

  const handleNavigate = (target: AdminSection) => {
    setSection(target);
    setMobileMenuOpen(false);
  };

  const handleStudentRegistered = (student: StudentRecord) => {
    setStudents((prev) => [student, ...prev]);
  };

  const handleStudentUpdated = async (
    id: string,
    updates: Partial<
      Pick<
        StudentRecord,
        'fullName' | 'category' | 'belt' | 'phone' | 'photoDataUrl' | 'photoSizeKb'
      >
    >
  ) => {
    const existing = students.find((s) => s.id === id);
    if (!existing) return;
    const merged = {
      fullName: updates.fullName ?? existing.fullName,
      category: updates.category ?? existing.category,
      belt: updates.belt ?? existing.belt,
      phone: updates.phone ?? existing.phone,
      photoDataUrl: updates.photoDataUrl ?? existing.photoDataUrl,
      photoSizeKb: updates.photoSizeKb ?? existing.photoSizeKb,
    };
    try {
      await updateStudentInFirestore(id, merged);
      setStudents((prev) =>
        prev.map((student) =>
          student.id === id
            ? { ...student, ...merged, updatedAt: new Date().toISOString() }
            : student
        )
      );
    } catch (err) {
      console.error('Erro ao atualizar aluno:', err);
      setDataError('Não foi possível salvar as alterações deste aluno no Firestore.');
    }
  };

  const handleStudentDeleted = async (id: string) => {
    try {
      await deleteStudentFromFirestore(id);
      setStudents((prev) => prev.filter((student) => student.id !== id));
      setSelectedStudentId(null);
    } catch (err) {
      console.error('Erro ao excluir aluno:', err);
      setDataError('Não foi possível excluir este aluno do Firestore.');
    }
  };

  const handleCopyReport = async () => {
    const report = buildTextReport(students);
    try {
      await navigator.clipboard.writeText(report);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = report;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2500);
    }
  };

  const handleShareReport = async () => {
    const report = buildTextReport(students);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${PROJECT_INFO.fullName} — Relatório`,
          text: report,
        });
        return;
      } catch {
        // User canceled share; fallback to copy
      }
    }
    await handleCopyReport();
  };

  const handleRemoveExtraAdmin = async (email: string) => {
    try {
      await removeAdminFromFirestore(email);
      setAdmins((prev) => prev.filter((admin) => admin.email !== email));
      setAdminToRemove(null);
    } catch (err) {
      console.error('Erro ao remover administrador:', err);
      setDataError('Não foi possível remover o administrador no Firestore.');
    }
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#08080A]">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-900 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <BrandLogo size="sm" />
          <div className="min-w-0">
            <span className="font-display block truncate text-lg font-bold leading-tight tracking-wide text-white">
              {PROJECT_INFO.title}
            </span>
            <span className="block truncate text-[11px] text-zinc-400">
              Painel ADM
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Fechar menu"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-900 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Menu administrativo" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNavigate(id)}
              className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                active
                  ? 'bg-red-600 text-white'
                  : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-zinc-900 p-4">
        <div className="mb-3 px-1">
          <p className="truncate text-xs font-medium text-white">{session.name}</p>
          <p className="truncate text-[11px] text-zinc-400">{session.email}</p>
          {keepSignedIn && (
            <p className="mt-1 text-[11px] text-zinc-500">
              Login salvo neste dispositivo
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm font-medium text-zinc-200 transition-colors hover:border-red-900/70 hover:bg-red-950/30 hover:text-red-200"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sair
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#0B0B0D] text-zinc-100">
      <aside className="no-print hidden w-[256px] shrink-0 border-r border-zinc-900 lg:block">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-[264px] max-w-[82vw] border-r border-zinc-800">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 border-b border-zinc-900 bg-[#0B0B0D]/95 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Abrir menu"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 hover:text-white lg:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>
              <h1 className="truncate text-base font-bold text-white sm:text-lg">
                {SECTION_TITLES[section]}
              </h1>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void refreshData()}
                disabled={loadingData}
                aria-label="Atualizar dados"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-zinc-600 hover:text-white disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
              <ProtectedBadge />
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            {dataError && (
              <div
                role="alert"
                className="no-print flex items-start gap-2.5 rounded-lg border border-red-500/50 bg-red-950/40 p-3.5 text-sm text-red-100"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                <span className="flex-1">{dataError}</span>
                <button
                  type="button"
                  onClick={() => setDataError(null)}
                  className="text-xs font-medium text-red-300 hover:text-white"
                >
                  Fechar
                </button>
              </div>
            )}

            {loadingData && students.length === 0 ? (
              <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950">
                <Loader2 className="h-7 w-7 animate-spin text-red-500" aria-hidden="true" />
                <p className="text-sm text-zinc-400">Carregando dados do Firestore...</p>
              </div>
            ) : (
              <>
                {section === 'inicio' && (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
                        <p className="text-xs font-medium text-zinc-400">Total de alunos</p>
                        <p className="font-mono-tabular mt-2 text-3xl font-bold text-white">
                          {stats.total}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">Salvos no Firestore</p>
                      </div>
                      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
                        <p className="text-xs font-medium text-zinc-400">Categorias registradas</p>
                        <p className="font-mono-tabular mt-2 text-3xl font-bold text-white">
                          {stats.categoryCount}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">Agrupamentos distintos</p>
                      </div>
                      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
                        <p className="text-xs font-medium text-zinc-400">Idade e peso informados</p>
                        <p className="font-mono-tabular mt-2 text-3xl font-bold text-white">
                          {stats.ageWeightCount}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">Fora dos atalhos padrão</p>
                      </div>
                      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
                        <p className="text-xs font-medium text-zinc-400">Administradores</p>
                        <p className="font-mono-tabular mt-2 text-3xl font-bold text-white">
                          {admins.length}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">E-mails autorizados</p>
                      </div>
                    </div>

                    {students.length === 0 ? (
                      <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-6 py-12 text-center">
                        <Users className="mx-auto h-10 w-10 text-zinc-600" aria-hidden="true" />
                        <h2 className="mt-4 text-lg font-bold text-white">
                          Nenhum aluno cadastrado ainda
                        </h2>
                        <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-400">
                          Quando os pais, responsáveis ou administradores realizarem
                          cadastros, as estatísticas e fichas técnicas aparecerão aqui.
                        </p>
                        <button
                          type="button"
                          onClick={() => handleNavigate('cadastrar')}
                          className="mt-6 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-500"
                        >
                          <UserPlus className="h-4 w-4" aria-hidden="true" />
                          Cadastrar primeiro aluno
                        </button>
                      </div>
                    ) : (
                      <div className="grid gap-6 lg:grid-cols-2">
                        <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6">
                          <div className="flex items-center justify-between gap-2">
                            <h2 className="text-sm font-bold text-white">
                              Contagem por categoria e idade/peso
                            </h2>
                            <button
                              type="button"
                              onClick={() => handleNavigate('relatorios')}
                              className="text-xs font-medium text-red-400 hover:text-red-300"
                            >
                              Ver relatório
                            </button>
                          </div>
                          <ul className="mt-4 divide-y divide-zinc-900">
                            {stats.sortedCategories.map(([cat, count]) => {
                              const percent = stats.total
                                ? Math.round((count / stats.total) * 100)
                                : 0;
                              return (
                                <li key={cat} className="space-y-1.5 py-2.5">
                                  <div className="flex items-center justify-between gap-3 text-sm">
                                    <span className="truncate text-zinc-200">{cat}</span>
                                    <span className="font-mono-tabular shrink-0 text-xs text-zinc-400">
                                      {count} ({percent}%)
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
                                    <div
                                      className="h-full rounded-full bg-red-600"
                                      style={{ width: `${percent}%` }}
                                    />
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </section>

                        <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6">
                          <div className="flex items-center justify-between gap-2">
                            <h2 className="text-sm font-bold text-white">
                              Últimos alunos cadastrados
                            </h2>
                            <button
                              type="button"
                              onClick={() => handleNavigate('alunos')}
                              className="text-xs font-medium text-red-400 hover:text-red-300"
                            >
                              Ver todos
                            </button>
                          </div>
                          <ul className="mt-4 divide-y divide-zinc-900">
                            {students.slice(0, 6).map((student) => (
                              <li key={student.id}>
                                <button
                                  type="button"
                                  onClick={() => setSelectedStudentId(student.id)}
                                  className="flex w-full items-center gap-3 py-2.5 text-left transition-colors hover:bg-zinc-900/60"
                                >
                                  <img
                                    src={student.photoDataUrl}
                                    alt={student.fullName}
                                    className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-zinc-800"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-white">
                                      {student.fullName}
                                    </p>
                                    <p className="truncate text-xs text-zinc-400">
                                      {student.category} · Faixa {student.belt}
                                    </p>
                                  </div>
                                  <span className="font-mono-tabular shrink-0 text-[11px] text-zinc-500">
                                    {formatShortDatePtBr(student.createdAt)}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </section>
                      </div>
                    )}
                  </>
                )}

                {section === 'alunos' && (
                  <div className="space-y-4">
                    <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 sm:flex-row sm:items-center">
                      <div className="relative flex-1">
                        <Search
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Pesquisar por nome, protocolo ou telefone..."
                          className="min-h-[42px] w-full rounded-lg border border-zinc-700 bg-zinc-900 py-2 pl-9 pr-3.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500"
                        />
                      </div>
                      <select
                        aria-label="Filtrar por categoria"
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="min-h-[42px] rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-sm text-white outline-none focus:border-red-500 sm:w-56"
                      >
                        <option value="todas">
                          Todas as categorias ({students.length})
                        </option>
                        {stats.ageWeightCount > 0 && (
                          <option value="__idade_peso__">
                            Idade / peso personalizado ({stats.ageWeightCount})
                          </option>
                        )}
                        {availableCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleNavigate('cadastrar')}
                        className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500"
                      >
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                        Novo aluno
                      </button>
                    </div>

                    {filteredStudents.length === 0 ? (
                      <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-6 py-12 text-center">
                        <p className="text-sm font-medium text-zinc-200">
                          {students.length === 0
                            ? 'Ainda não há alunos cadastrados.'
                            : 'Nenhum aluno encontrado com os filtros aplicados.'}
                        </p>
                        {students.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              setCategoryFilter('todas');
                            }}
                            className="mt-3 text-xs font-medium text-red-400 hover:text-red-300"
                          >
                            Limpar pesquisa e filtros
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
                        <div className="hidden overflow-x-auto md:block">
                          <table className="w-full text-left text-sm">
                            <thead className="border-b border-zinc-800 bg-zinc-900/60 text-xs font-medium text-zinc-400">
                              <tr>
                                <th className="px-4 py-3">Aluno</th>
                                <th className="px-4 py-3">Categoria / Idade e peso</th>
                                <th className="px-4 py-3">Faixa</th>
                                <th className="px-4 py-3">Telefone</th>
                                <th className="px-4 py-3">Protocolo</th>
                                <th className="px-4 py-3 text-right">Cadastro</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-900">
                              {filteredStudents.map((student) => (
                                <tr
                                  key={student.id}
                                  onClick={() => setSelectedStudentId(student.id)}
                                  className="cursor-pointer transition-colors hover:bg-zinc-900/70"
                                >
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                      <img
                                        src={student.photoDataUrl}
                                        alt={student.fullName}
                                        className="h-9 w-9 shrink-0 rounded-md object-cover ring-1 ring-zinc-800"
                                      />
                                      <span className="font-medium text-white">
                                        {student.fullName}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-zinc-300">
                                    {student.category}
                                  </td>
                                  <td className="px-4 py-3">
                                    <span className="inline-flex items-center gap-2 text-zinc-200">
                                      <span
                                        className="h-2.5 w-5 rounded-[2px] border border-zinc-600"
                                        style={{
                                          backgroundColor: getBeltSwatchColor(student.belt),
                                        }}
                                        aria-hidden="true"
                                      />
                                      {student.belt}
                                    </span>
                                  </td>
                                  <td className="font-mono-tabular px-4 py-3 text-xs text-zinc-300">
                                    {student.phone}
                                  </td>
                                  <td className="font-mono-tabular px-4 py-3 text-xs text-zinc-400">
                                    {student.protocol}
                                  </td>
                                  <td className="font-mono-tabular px-4 py-3 text-right text-xs text-zinc-400">
                                    {formatShortDatePtBr(student.createdAt)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <ul className="divide-y divide-zinc-900 md:hidden">
                          {filteredStudents.map((student) => (
                            <li key={student.id}>
                              <button
                                type="button"
                                onClick={() => setSelectedStudentId(student.id)}
                                className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-zinc-900"
                              >
                                <img
                                  src={student.photoDataUrl}
                                  alt={student.fullName}
                                  className="h-12 w-12 shrink-0 rounded-lg object-cover ring-1 ring-zinc-800"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-white">
                                    {student.fullName}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs text-zinc-400">
                                    {student.category} · Faixa {student.belt}
                                  </p>
                                  <p className="font-mono-tabular mt-0.5 text-[11px] text-zinc-500">
                                    {student.phone} · {student.protocol}
                                  </p>
                                </div>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {section === 'cadastrar' && (
                  <StudentRegistrationForm
                    mode="admin"
                    onRegistered={handleStudentRegistered}
                  />
                )}

                {section === 'relatorios' && (
                  <div className="space-y-6">
                    <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-5">
                      <div>
                        <h2 className="text-base font-bold text-white">
                          Exportar e compartilhar relatório
                        </h2>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          Exporte em planilha CSV, imprima em PDF ou compartilhe o resumo por
                          WhatsApp.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => exportStudentsToCsv(students)}
                          disabled={students.length === 0}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
                        >
                          <Download className="h-4 w-4" aria-hidden="true" />
                          Baixar CSV
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopyReport()}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
                        >
                          {copiedReport ? (
                            <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                          ) : (
                            <Copy className="h-4 w-4" aria-hidden="true" />
                          )}
                          {copiedReport ? 'Copiado' : 'Copiar texto'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleShareReport()}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
                        >
                          <Share2 className="h-4 w-4" aria-hidden="true" />
                          Compartilhar
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
                        >
                          <Printer className="h-4 w-4" aria-hidden="true" />
                          Imprimir
                        </button>
                      </div>
                    </div>

                    <div className="print-card grid gap-6 md:grid-cols-2">
                      <section className="print-card rounded-xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6">
                        <h3 className="text-sm font-bold text-white">Alunos por categoria</h3>
                        {stats.sortedCategories.length === 0 ? (
                          <p className="mt-3 text-xs text-zinc-400">
                            Sem dados para exibir no momento.
                          </p>
                        ) : (
                          <ul className="mt-4 divide-y divide-zinc-900 text-sm">
                            {stats.sortedCategories.map(([cat, count]) => (
                              <li key={cat} className="flex items-center justify-between py-2">
                                <span className="text-zinc-200">{cat}</span>
                                <span className="font-mono-tabular font-semibold text-white">
                                  {count}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </section>

                      <section className="print-card rounded-xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6">
                        <h3 className="text-sm font-bold text-white">Alunos por faixa</h3>
                        {stats.sortedBelts.length === 0 ? (
                          <p className="mt-3 text-xs text-zinc-400">
                            Sem dados para exibir no momento.
                          </p>
                        ) : (
                          <ul className="mt-4 divide-y divide-zinc-900 text-sm">
                            {stats.sortedBelts.map(([belt, count]) => (
                              <li key={belt} className="flex items-center justify-between py-2">
                                <span className="inline-flex items-center gap-2 text-zinc-200">
                                  <span
                                    className="h-2.5 w-5 rounded-[2px] border border-zinc-600"
                                    style={{ backgroundColor: getBeltSwatchColor(belt) }}
                                    aria-hidden="true"
                                  />
                                  {belt}
                                </span>
                                <span className="font-mono-tabular font-semibold text-white">
                                  {count}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </section>
                    </div>

                    <section className="print-card rounded-xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-bold text-white">
                          Resumo textual pronto para envio
                        </h3>
                        <span className="font-mono-tabular text-xs text-zinc-400">
                          {students.length} aluno(s)
                        </span>
                      </div>
                      <pre className="font-mono-tabular mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border border-zinc-800 bg-zinc-900/70 p-4 text-xs leading-relaxed text-zinc-200">
                        {buildTextReport(students)}
                      </pre>
                    </section>
                  </div>
                )}

                {section === 'configuracoes' && (
                  <div className="space-y-6">
                    <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="text-base font-bold text-white">
                            Administradores autorizados
                          </h2>
                          <p className="mt-0.5 text-xs text-zinc-400">
                            Administradores permanentes não podem ser removidos. Para adicionar
                            alguém novo, é obrigatório informar a chave de acesso.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleNavigate('novo-adm')}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500"
                        >
                          <ShieldPlus className="h-4 w-4" aria-hidden="true" />
                          Novo ADM
                        </button>
                      </div>

                      <ul className="mt-5 divide-y divide-zinc-900">
                        {admins.map((admin) => (
                          <li
                            key={admin.email}
                            className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-white">
                                {admin.email}
                              </p>
                              <p className="mt-0.5 text-xs text-zinc-400">
                                {admin.permanent
                                  ? 'Administrador permanente'
                                  : `${admin.name ? `${admin.name} · ` : ''}Adicionado em ${formatShortDatePtBr(admin.addedAt)}`}
                              </p>
                            </div>

                            {admin.permanent ? (
                              <span className="text-xs font-medium text-red-400">Permanente</span>
                            ) : adminToRemove === admin.email ? (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleRemoveExtraAdmin(admin.email)}
                                  className="inline-flex min-h-[34px] items-center rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-500"
                                >
                                  Confirmar remoção
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAdminToRemove(null)}
                                  className="inline-flex min-h-[34px] items-center rounded-lg border border-zinc-700 px-3 py-1 text-xs text-zinc-300 hover:bg-zinc-900"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setAdminToRemove(admin.email)}
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-1 text-xs font-medium text-zinc-300 hover:border-red-900/70 hover:text-red-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Remover
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  </div>
                )}

                {section === 'novo-adm' && (
                  <div className="max-w-xl rounded-xl border border-zinc-800 bg-zinc-950 p-5 sm:p-7">
                    <NewAdminForm
                      currentUser={currentUser}
                      allowDifferentEmail
                      onAdminCreated={(admin) => {
                        setAdmins((prev) => [
                          ...prev.filter((item) => item.email !== admin.email),
                          admin,
                        ]);
                      }}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {selectedStudent && (
        <StudentDetailModal
          student={selectedStudent}
          onClose={() => setSelectedStudentId(null)}
          onUpdate={(id, updates) => void handleStudentUpdated(id, updates)}
          onDelete={(id) => void handleStudentDeleted(id)}
        />
      )}
    </div>
  );
}
