export interface StudentRecord {
  id: string;
  protocol: string;
  fullName: string;
  category: string;
  belt: string;
  phone: string;
  photoDataUrl: string;
  photoSizeKb: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAccount {
  email: string;
  name?: string;
  permanent: boolean;
  addedAt: string;
  keyProofHash?: string;
}

export interface AdminSession {
  email: string;
  name: string;
  loggedInAt: string;
}

export type AppScreen = 'home' | 'register' | 'admin-login' | 'admin-panel';

export type AdminSection =
  | 'inicio'
  | 'alunos'
  | 'cadastrar'
  | 'relatorios'
  | 'configuracoes'
  | 'novo-adm';
