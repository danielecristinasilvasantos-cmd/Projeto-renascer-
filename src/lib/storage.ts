import { PROJECT_INFO } from './constants';
import { formatShortDatePtBr, isStandardCategory } from './format';
import type { StudentRecord } from '../types';

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function exportStudentsToCsv(students: StudentRecord[]): void {
  const header = [
    'Protocolo',
    'Nome Completo',
    'Categoria / Idade e Peso',
    'Faixa',
    'Telefone',
    'Cadastro',
  ];
  const rows = students.map((s) => [
    s.protocol,
    s.fullName,
    s.category,
    s.belt,
    s.phone,
    formatShortDatePtBr(s.createdAt),
  ]);
  const csvContent =
    '\uFEFF' +
    [header, ...rows].map((row) => row.map(escapeCsvCell).join(';')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `projeto-renascer-alunos-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function buildTextReport(students: StudentRecord[]): string {
  const categoryMap = new Map<string, number>();
  let ageWeightCount = 0;

  for (const student of students) {
    const label = student.category.trim() || 'Não informada';
    categoryMap.set(label, (categoryMap.get(label) ?? 0) + 1);
    if (!isStandardCategory(label)) {
      ageWeightCount += 1;
    }
  }

  const lines: string[] = [
    `${PROJECT_INFO.fullName}`,
    `Relatório de Alunos — ${new Date().toLocaleDateString('pt-BR')}`,
    `Total de alunos cadastrados: ${students.length}`,
    `Informaram idade/peso personalizado: ${ageWeightCount}`,
    '',
    'Distribuição por categoria:',
  ];

  Array.from(categoryMap.entries())
    .sort((a, b) => b[1] - a[1])
    .forEach(([category, count]) => {
      lines.push(`- ${category}: ${count}`);
    });

  if (students.length > 0) {
    lines.push('', 'Lista de alunos:');
    students.forEach((student, index) => {
      lines.push(
        `${index + 1}. ${student.fullName} | ${student.category} | Faixa ${student.belt} | Tel: ${student.phone} | ${student.protocol}`
      );
    });
  }

  lines.push(
    '',
    `Local: ${PROJECT_INFO.fullAddress}`,
    `Contato: ${PROJECT_INFO.phoneDisplay}`
  );
  return lines.join('\n');
}
