import { QUICK_CATEGORIES } from './constants';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export function formatBrazilPhone(raw: string): string {
  const digits = digitsOnly(raw).slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export function buildWhatsAppUrl(phone: string, studentName?: string): string {
  const digits = digitsOnly(phone);
  const full = digits.startsWith('55') ? digits : `55${digits}`;
  const text = studentName
    ? `Olá! Contato do Projeto Social Renascer referente ao aluno(a) ${studentName}.`
    : 'Olá! Contato do Projeto Social Renascer.';
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export function buildTelUrl(phone: string): string {
  const digits = digitsOnly(phone);
  const full = digits.startsWith('55') ? `+${digits}` : `+55${digits}`;
  return `tel:${full}`;
}

export function formatDatePtBr(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Data indisponível';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDatePtBr(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function isStandardCategory(category: string): boolean {
  const cleaned = category.trim().toLowerCase();
  return QUICK_CATEGORIES.some((item) => item.toLowerCase() === cleaned);
}

export function getBeltSwatchColor(belt: string): string {
  const lower = belt.toLowerCase();
  if (lower.includes('branca') && !lower.includes('e')) return '#f4f4f5';
  if (lower.includes('cinza')) return '#71717a';
  if (lower.includes('amarela')) return '#eab308';
  if (lower.includes('laranja')) return '#f97316';
  if (lower.includes('verde')) return '#16a34a';
  if (lower.includes('azul')) return '#2563eb';
  if (lower.includes('roxa')) return '#7c3aed';
  if (lower.includes('marrom')) return '#78350f';
  if (lower.includes('preta')) return '#18181b';
  return '#a1a1aa';
}
