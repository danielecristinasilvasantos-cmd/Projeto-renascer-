import { signInWithPopup, signOut } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import { PERMANENT_ADMINS } from './constants';
import { normalizeEmail } from './format';
import type { AdminAccount, StudentRecord } from '../types';

const STUDENTS_COLLECTION = 'students';
const ADMIN_EMAILS_COLLECTION = 'admin_emails';
const ADMIN_KEY_PROOFS_COLLECTION = 'admin_key_proofs';

export function generateProtocol(): string {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `RN-${year}-${suffix}`;
}

export function generateDocId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const random =
    typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  return `${cleanPrefix}_${random}`.slice(0, 120);
}

export async function sha256Hex(rawKey: string): Promise<string> {
  const encoded = new TextEncoder().encode(rawKey.trim());
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export function isPermanentAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = normalizeEmail(email);
  return PERMANENT_ADMINS.some((item) => normalizeEmail(item) === normalized);
}

export async function signInWithGooglePopup() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutFirebase() {
  await signOut(auth);
}

export async function checkIsAuthorizedAdmin(
  email: string | null | undefined,
  emailVerified: boolean
): Promise<boolean> {
  if (!email || !emailVerified) return false;
  const normalized = normalizeEmail(email);
  if (isPermanentAdminEmail(normalized)) return true;

  const docPath = `${ADMIN_EMAILS_COLLECTION}/${normalized}`;
  try {
    const snap = await getDoc(doc(db, ADMIN_EMAILS_COLLECTION, normalized));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function createStudentInFirestore(
  input: Omit<StudentRecord, 'id' | 'protocol' | 'createdAt' | 'updatedAt'>
): Promise<StudentRecord> {
  const studentId = generateDocId('stu');
  const protocol = generateProtocol();
  const safeName = input.fullName.trim().slice(0, 140);
  const safeCategory = (input.category.trim() || 'Não informada').slice(0, 100);
  const safeBelt = input.belt.trim().slice(0, 40);
  const safePhone = input.phone.trim().slice(0, 25);

  const payload = {
    protocol,
    fullName: safeName,
    category: safeCategory,
    belt: safeBelt,
    phone: safePhone,
    photoDataUrl: input.photoDataUrl,
    photoSizeKb: Number(Math.min(345, Math.max(0.1, input.photoSizeKb)).toFixed(1)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docPath = `${STUDENTS_COLLECTION}/${studentId}`;
  try {
    await setDoc(doc(db, STUDENTS_COLLECTION, studentId), payload);
    const nowIso = new Date().toISOString();
    return {
      id: studentId,
      protocol,
      fullName: safeName,
      category: safeCategory,
      belt: safeBelt,
      phone: safePhone,
      photoDataUrl: input.photoDataUrl,
      photoSizeKb: payload.photoSizeKb,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function listStudentsFromFirestore(
  maxRows = 100
): Promise<StudentRecord[]> {
  try {
    const q = query(
      collection(db, STUDENTS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(maxRows)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((item) => {
      const data = item.data();
      return {
        id: item.id,
        protocol: String(data.protocol ?? ''),
        fullName: String(data.fullName ?? ''),
        category: String(data.category ?? 'Não informada'),
        belt: String(data.belt ?? 'Branca'),
        phone: String(data.phone ?? ''),
        photoDataUrl: String(data.photoDataUrl ?? ''),
        photoSizeKb: Number(data.photoSizeKb ?? 0),
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, STUDENTS_COLLECTION);
  }
}

export async function updateStudentInFirestore(
  id: string,
  updates: Pick<
    StudentRecord,
    'fullName' | 'category' | 'belt' | 'phone' | 'photoDataUrl' | 'photoSizeKb'
  >
): Promise<void> {
  const docPath = `${STUDENTS_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, STUDENTS_COLLECTION, id), {
      fullName: updates.fullName.trim().slice(0, 140),
      category: (updates.category.trim() || 'Não informada').slice(0, 100),
      belt: updates.belt.trim().slice(0, 40),
      phone: updates.phone.trim().slice(0, 25),
      photoDataUrl: updates.photoDataUrl,
      photoSizeKb: Number(Math.min(345, Math.max(0.1, updates.photoSizeKb)).toFixed(1)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteStudentFromFirestore(id: string): Promise<void> {
  const docPath = `${STUDENTS_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, STUDENTS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function listAdminsFromFirestore(): Promise<AdminAccount[]> {
  const permanentList: AdminAccount[] = PERMANENT_ADMINS.map((email) => ({
    email: normalizeEmail(email),
    permanent: true,
    addedAt: 'Administrador permanente',
  }));
  const permanentSet = new Set(permanentList.map((a) => a.email));

  try {
    const snapshot = await getDocs(
      query(collection(db, ADMIN_EMAILS_COLLECTION), limit(50))
    );
    const extras: AdminAccount[] = snapshot.docs
      .map((item) => {
        const data = item.data();
        return {
          email: normalizeEmail(String(data.email ?? item.id)),
          name: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : undefined,
          permanent: false,
          addedAt: timestampToIso(data.createdAt),
        };
      })
      .filter((item) => item.email && !permanentSet.has(item.email));

    return [...permanentList, ...extras];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADMIN_EMAILS_COLLECTION);
  }
}

export async function registerAdminWithKeyBatch(params: {
  targetEmail: string;
  name?: string;
  rawAccessKey: string;
}): Promise<AdminAccount> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error('Faça login com uma conta Google verificada antes de cadastrar um ADM.');
  }

  const normalizedEmail = normalizeEmail(params.targetEmail);
  if (isPermanentAdminEmail(normalizedEmail)) {
    throw new Error('Este e-mail já é um administrador permanente.');
  }
  if (!params.rawAccessKey.trim()) {
    throw new Error('Informe a chave de acesso obrigatória.');
  }

  const keyHash = await sha256Hex(params.rawAccessKey);
  const proofId = generateDocId('prf');

  const batch = writeBatch(db);

  const proofRef = doc(db, ADMIN_KEY_PROOFS_COLLECTION, proofId);
  batch.set(proofRef, {
    keyHash,
    email: normalizedEmail,
    uid: currentUser.uid,
    createdAt: serverTimestamp(),
  });

  const adminRef = doc(db, ADMIN_EMAILS_COLLECTION, normalizedEmail);
  const adminPayload: Record<string, unknown> = {
    email: normalizedEmail,
    addedByUid: currentUser.uid,
    proofId,
    createdAt: serverTimestamp(),
  };
  const trimmedName = params.name?.trim().slice(0, 100);
  if (trimmedName) {
    adminPayload.name = trimmedName;
  }
  batch.set(adminRef, adminPayload);

  try {
    await batch.commit();
    return {
      email: normalizedEmail,
      name: trimmedName || undefined,
      permanent: false,
      addedAt: new Date().toISOString(),
    };
  } catch (error) {
    // Throw clean message for wrong access key / rules rejection while still logging context
    console.error('Admin batch rejected:', error);
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    if (msg.includes('permission') || msg.includes('insufficient')) {
      throw new Error(
        'Chave de acesso inválida ou permissão negada pelo servidor do Firestore.'
      );
    }
    handleFirestoreError(error, OperationType.WRITE, ADMIN_EMAILS_COLLECTION);
  }
}

export async function removeAdminFromFirestore(email: string): Promise<void> {
  const normalized = normalizeEmail(email);
  if (isPermanentAdminEmail(normalized)) {
    throw new Error('Administradores permanentes não podem ser removidos.');
  }
  const docPath = `${ADMIN_EMAILS_COLLECTION}/${normalized}`;
  try {
    await deleteDoc(doc(db, ADMIN_EMAILS_COLLECTION, normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
