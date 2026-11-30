import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  where,
  increment,
  serverTimestamp,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  type User,
} from 'firebase/auth';
import {
  db,
  auth,
  googleProvider,
  OperationType,
  handleFirestoreError,
} from '@/lib/firebase';
import type { Professional, Course, Ad, Plan, CategoryId } from '@/types';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'pannoandresmario@gmail.com';

const VALID_CATEGORIES: readonly CategoryId[] = [
  'hogar',
  'tecnologia',
  'diseno',
  'salud',
  'cocina',
  'jardineria',
];

function sanitizeStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : String(val ?? '').trim();
  if (!s) return fallback;
  return s.slice(0, maxLen);
}

function sanitizeCategory(val: unknown): CategoryId {
  const s = String(val ?? 'hogar').trim().toLowerCase() as CategoryId;
  return VALID_CATEGORIES.includes(s) ? s : 'hogar';
}

function sanitizeWhatsapp(val: unknown): string {
  return String(val ?? '')
    .replace(/[^0-9]/g, '')
    .slice(0, 25);
}

function makeDocId(prefix: string): string {
  const raw =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${raw}`.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
}

function toIsoDate(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    try {
      return (val as Timestamp).toDate().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  return new Date().toISOString();
}

function sortByCreatedDesc<T extends { created_at?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
    const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
    return tb - ta;
  });
}

export function generateRatingCode(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `TC-${num}`;
}

// ── Default Plans fallback when /plans collection is not seeded yet ──

const INITIAL_PLANS: Plan[] = [
  {
    id: 'plan-1',
    nombre: 'Plan Básico',
    precioARS: 15000,
    descripcion: 'Presencia en el listado de anuncios rotativos por 30 días con enlace directo a WhatsApp.',
    duracionDias: 30,
  },
  {
    id: 'plan-2',
    nombre: 'Plan Destacado',
    precioARS: 28000,
    descripcion: 'Banner visual en intermedio de perfiles y página principal con soporte para imagen destacada.',
    duracionDias: 30,
  },
  {
    id: 'plan-3',
    nombre: 'Plan Premium',
    precioARS: 45000,
    descripcion: 'Máxima visibilidad: anuncio intercalado prioritario, interstitial al contactar y duración extendida de 60 días.',
    duracionDias: 60,
  },
];

// ── Shared Types ──

export interface ContactLog {
  id: string;
  target_type: 'professional' | 'course';
  professional_id: string;
  professional_name: string;
  professional_profession: string;
  professional_neighborhood: string;
  client_name: string;
  client_phone: string;
  client_email: string;
  rating_code: string;
  code_status: 'activo' | 'usado';
  created_at: string;
  verified: boolean;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface AdminProfessional {
  id: string;
  name: string;
  profession: string;
  category: string;
  neighborhood: string;
  schedule: string;
  whatsapp: string;
  description: string;
  photo_url: string;
  dni_frente_path: string;
  dni_dorso_path: string;
  foto_matricula_path: string;
  numero_matricula: string;
  estado: string;
  verificado: boolean;
  rating_avg: number;
  review_count: number;
  clicks_contacto: number;
  created_at: string;
}

export interface AdminAd {
  id: string;
  titulo: string;
  descripcion: string;
  link: string;
  link_video: string;
  imagen_path: string;
  plan_nombre: string;
  estado: string;
  clicks_contacto: number;
  created_at: string;
}

export interface AdminReview {
  id: string;
  target_type?: 'professional' | 'course';
  professional_id: string;
  professional_name?: string;
  contact_log_id: string;
  client_name?: string;
  rating: number;
  comment: string;
  estado: string;
  rating_code?: string;
  created_at: string;
}

export type ProfessionalMediaType =
  | 'photo_url'
  | 'dni_frente_path'
  | 'dni_dorso_path'
  | 'foto_matricula_path';

export type AdMediaType = 'imagen_path' | 'link_video';

// ── Mappers ──

function mapAdminProfessional(id: string, r: Record<string, unknown>): AdminProfessional {
  return {
    id,
    name: String(r.name ?? ''),
    profession: String(r.profession ?? ''),
    category: String(r.category ?? 'hogar'),
    neighborhood: String(r.neighborhood ?? ''),
    schedule: String(r.schedule ?? ''),
    whatsapp: String(r.whatsapp ?? ''),
    description: String(r.description ?? ''),
    photo_url: String(r.photo_url ?? ''),
    dni_frente_path: String(r.dni_frente_path ?? ''),
    dni_dorso_path: String(r.dni_dorso_path ?? ''),
    foto_matricula_path: String(r.foto_matricula_path ?? ''),
    numero_matricula: String(r.numero_matricula ?? ''),
    estado: String(r.estado ?? 'Pendiente'),
    verificado: Boolean(r.verificado),
    rating_avg: Number(r.rating_avg ?? 5),
    review_count: Number(r.review_count ?? 0),
    clicks_contacto: Number(r.clicks_contacto ?? 0),
    created_at: toIsoDate(r.created_at),
  };
}

function mapPublicProfessional(
  id: string,
  r: Record<string, unknown>,
  reviewStats?: Map<string, { sum: number; count: number }>
): Professional {
  const stats = reviewStats?.get(id);
  const reviewCount = stats ? stats.count : Number(r.review_count ?? 0);
  const ratingAvg =
    stats && stats.count > 0
      ? Number((stats.sum / stats.count).toFixed(1))
      : Number(r.rating_avg ?? 5);

  return {
    id,
    name: String(r.name ?? ''),
    profession: String(r.profession ?? ''),
    category: sanitizeCategory(r.category),
    neighborhood: String(r.neighborhood ?? ''),
    rating: ratingAvg,
    reviews: reviewCount,
    schedule: String(r.schedule ?? ''),
    whatsapp: String(r.whatsapp ?? ''),
    photo: String(r.photo_url ?? ''),
    description: String(r.description ?? ''),
    verificado: Boolean(r.verificado),
  };
}

function mapCourse(
  id: string,
  r: Record<string, unknown>,
  reviewStats?: Map<string, { sum: number; count: number }>
): Course {
  const stats = reviewStats?.get(id);
  const reviewCount = stats ? stats.count : Number(r.review_count ?? 0);
  const ratingAvg =
    stats && stats.count > 0
      ? Number((stats.sum / stats.count).toFixed(1))
      : Number(r.rating_avg ?? 5);

  return {
    id,
    nombreCurso: String(r.nombre_curso ?? ''),
    instructor: String(r.instructor ?? ''),
    whatsapp: String(r.whatsapp ?? ''),
    email: String(r.email ?? ''),
    descripcion: String(r.descripcion ?? ''),
    duracionHoras: String(r.duracion_horas ?? ''),
    precioARS: Number(r.precio_ars ?? 0),
    clicksContacto: Number(r.clicks_contacto ?? 0),
    estado: String(r.estado ?? 'Pendiente'),
    rating_avg: ratingAvg,
    review_count: reviewCount,
    created_at: toIsoDate(r.created_at),
  };
}

function mapAdminAd(id: string, r: Record<string, unknown>): AdminAd {
  return {
    id,
    titulo: String(r.titulo ?? ''),
    descripcion: String(r.descripcion ?? ''),
    link: String(r.link ?? ''),
    link_video: String(r.link_video ?? ''),
    imagen_path: String(r.imagen_path ?? ''),
    plan_nombre: String(r.plan_nombre ?? ''),
    estado: String(r.estado ?? 'Pendiente'),
    clicks_contacto: Number(r.clicks_contacto ?? 0),
    created_at: toIsoDate(r.created_at),
  };
}

function mapPublicAd(id: string, r: Record<string, unknown>): Ad {
  return {
    id,
    titulo: String(r.titulo ?? ''),
    descripcion: String(r.descripcion ?? ''),
    imagenUrl: String(r.imagen_path ?? ''),
    link: String(r.link ?? ''),
    linkVideo: String(r.link_video ?? ''),
    clicksContacto: Number(r.clicks_contacto ?? 0),
  };
}

function mapReviewDoc(id: string, r: Record<string, unknown>): AdminReview {
  return {
    id,
    target_type: r.target_type === 'course' ? 'course' : 'professional',
    professional_id: String(r.professional_id ?? ''),
    professional_name: String(r.professional_name ?? ''),
    contact_log_id: String(r.contact_log_id ?? ''),
    client_name: String(r.client_name ?? 'Cliente'),
    rating: Number(r.rating ?? 5),
    comment: String(r.comment ?? ''),
    estado: String(r.estado ?? 'Aprobado'),
    rating_code: String(r.rating_code ?? ''),
    created_at: toIsoDate(r.created_at),
  };
}

function computeReviewStats(
  reviews: AdminReview[]
): Map<string, { sum: number; count: number }> {
  const stats = new Map<string, { sum: number; count: number }>();
  for (const rev of reviews) {
    if (rev.estado !== 'Aprobado' || !rev.professional_id) continue;
    const prev = stats.get(rev.professional_id) ?? { sum: 0, count: 0 };
    stats.set(rev.professional_id, {
      sum: prev.sum + Number(rev.rating || 0),
      count: prev.count + 1,
    });
  }
  return stats;
}

// ── Public Real-Time Subscriptions & Queries ──

export function subscribeApprovedProfessionals(
  onData: (items: Professional[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  let latestProfs: Array<{ id: string; raw: Record<string, unknown> }> = [];
  let latestReviews: AdminReview[] = [];

  const emit = () => {
    const stats = computeReviewStats(latestReviews);
    const mapped = sortByCreatedDesc(
      latestProfs.map(({ id, raw }) => ({
        prof: mapPublicProfessional(id, raw, stats),
        created_at: toIsoDate(raw.created_at),
      }))
    ).map(({ prof }) => prof);
    onData(mapped);
  };

  const profQuery = query(
    collection(db, 'professionals'),
    where('estado', '==', 'Aprobado')
  );
  const revQuery = query(
    collection(db, 'reviews'),
    where('estado', '==', 'Aprobado')
  );

  const unsubProfs = onSnapshot(
    profQuery,
    (snap) => {
      latestProfs = snap.docs.map((d) => ({
        id: d.id,
        raw: d.data() as Record<string, unknown>,
      }));
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'professionals');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  const unsubRevs = onSnapshot(
    revQuery,
    (snap) => {
      latestReviews = snap.docs.map((d) =>
        mapReviewDoc(d.id, d.data() as Record<string, unknown>)
      );
      emit();
    },
    () => {
      // Non-fatal if reviews snapshot fails transiently
    }
  );

  return () => {
    unsubProfs();
    unsubRevs();
  };
}

export async function fetchProfessionals(): Promise<Professional[]> {
  try {
    const [profSnap, revSnap] = await Promise.all([
      getDocs(query(collection(db, 'professionals'), where('estado', '==', 'Aprobado'))),
      getDocs(query(collection(db, 'reviews'), where('estado', '==', 'Aprobado'))).catch(
        () => null
      ),
    ]);
    const reviews = revSnap
      ? revSnap.docs.map((d) => mapReviewDoc(d.id, d.data() as Record<string, unknown>))
      : [];
    const stats = computeReviewStats(reviews);
    return sortByCreatedDesc(
      profSnap.docs.map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          prof: mapPublicProfessional(d.id, raw, stats),
          created_at: toIsoDate(raw.created_at),
        };
      })
    ).map(({ prof }) => prof);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'professionals');
  }
}

export interface RegisterPayload {
  name: string;
  profession: string;
  neighborhood: string;
  schedule: string;
  whatsapp: string;
  description?: string;
  foto?: string | null;
  dniFrente?: string | null;
  dniDorso?: string | null;
  numeroMatricula?: string;
  fotoMatricula?: string | null;
}

export async function registerProfessional(payload: RegisterPayload): Promise<void> {
  const profId = makeDocId('prof');
  const batch = writeBatch(db);

  batch.set(doc(db, 'professionals', profId), {
    id: profId,
    name: sanitizeStr(payload.name, 120, 'Sin nombre'),
    profession: sanitizeStr(payload.profession, 120, 'Servicios Generales'),
    category: 'hogar',
    neighborhood: sanitizeStr(payload.neighborhood, 80, 'Palermo'),
    schedule: sanitizeStr(payload.schedule, 160, 'A convenir'),
    whatsapp: sanitizeWhatsapp(payload.whatsapp),
    description: sanitizeStr(payload.description, 1500),
    photo_url: sanitizeStr(payload.foto, 350000),
    numero_matricula: sanitizeStr(payload.numeroMatricula, 80),
    estado: 'Pendiente',
    verificado: false,
    rating_avg: 5,
    review_count: 0,
    clicks_contacto: 0,
    created_at: serverTimestamp(),
  });

  batch.set(doc(db, 'professional_docs', profId), {
    dni_frente_path: sanitizeStr(payload.dniFrente, 320000),
    dni_dorso_path: sanitizeStr(payload.dniDorso, 320000),
    foto_matricula_path: sanitizeStr(payload.fotoMatricula, 320000),
    created_at: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `professionals/${profId}`);
  }
}

export async function incrementProfessionalClicks(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'professionals', id), {
      clicks_contacto: increment(1),
    });
  } catch {
    // Best effort counter
  }
}

// ── Courses ──

export function subscribeActiveCourses(
  onData: (items: Course[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  let latestCourses: Array<{ id: string; raw: Record<string, unknown> }> = [];
  let latestReviews: AdminReview[] = [];

  const emit = () => {
    const stats = computeReviewStats(latestReviews);
    const mapped = sortByCreatedDesc(
      latestCourses.map(({ id, raw }) => mapCourse(id, raw, stats))
    );
    onData(mapped);
  };

  const courseQuery = query(collection(db, 'courses'), where('estado', '==', 'Activo'));
  const revQuery = query(collection(db, 'reviews'), where('estado', '==', 'Aprobado'));

  const unsubCourses = onSnapshot(
    courseQuery,
    (snap) => {
      latestCourses = snap.docs.map((d) => ({
        id: d.id,
        raw: d.data() as Record<string, unknown>,
      }));
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'courses');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  const unsubRevs = onSnapshot(
    revQuery,
    (snap) => {
      latestReviews = snap.docs.map((d) =>
        mapReviewDoc(d.id, d.data() as Record<string, unknown>)
      );
      emit();
    },
    () => {}
  );

  return () => {
    unsubCourses();
    unsubRevs();
  };
}

export async function fetchCourses(): Promise<Course[]> {
  try {
    const [courseSnap, revSnap] = await Promise.all([
      getDocs(query(collection(db, 'courses'), where('estado', '==', 'Activo'))),
      getDocs(query(collection(db, 'reviews'), where('estado', '==', 'Aprobado'))).catch(
        () => null
      ),
    ]);
    const reviews = revSnap
      ? revSnap.docs.map((d) => mapReviewDoc(d.id, d.data() as Record<string, unknown>))
      : [];
    const stats = computeReviewStats(reviews);
    return sortByCreatedDesc(
      courseSnap.docs.map((d) => mapCourse(d.id, d.data() as Record<string, unknown>, stats))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'courses');
  }
}

export interface CoursePayload {
  instructor: string;
  whatsapp: string;
  email: string;
  nombreCurso: string;
  descripcion: string;
  duracionHoras: string | number;
  precioARS: number;
}

export async function registerCourse(payload: CoursePayload): Promise<void> {
  const courseId = makeDocId('course');
  try {
    await setDoc(doc(db, 'courses', courseId), {
      id: courseId,
      nombre_curso: sanitizeStr(payload.nombreCurso, 160, 'Curso sin título'),
      instructor: sanitizeStr(payload.instructor, 120, 'Instructor'),
      whatsapp: sanitizeWhatsapp(payload.whatsapp),
      email: sanitizeStr(payload.email, 160),
      descripcion: sanitizeStr(payload.descripcion, 2000),
      duracion_horas: sanitizeStr(String(payload.duracionHoras ?? ''), 60),
      precio_ars: Math.max(0, Math.min(100000000, Number(payload.precioARS ?? 0) || 0)),
      estado: 'Pendiente',
      clicks_contacto: 0,
      rating_avg: 5,
      review_count: 0,
      created_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `courses/${courseId}`);
  }
}

export async function incrementCourseClicks(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'courses', id), {
      clicks_contacto: increment(1),
    });
  } catch {
    // Best effort counter
  }
}

// ── Ads & Plans ──

export function subscribeActiveAds(
  onData: (items: Ad[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const adQuery = query(collection(db, 'ads'), where('estado', '==', 'Activo'));
  return onSnapshot(
    adQuery,
    (snap) => {
      const items = sortByCreatedDesc(
        snap.docs.map((d) => {
          const raw = d.data() as Record<string, unknown>;
          return {
            ad: mapPublicAd(d.id, raw),
            created_at: toIsoDate(raw.created_at),
          };
        })
      ).map(({ ad }) => ad);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'ads');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function fetchAds(): Promise<Ad[]> {
  try {
    const snap = await getDocs(query(collection(db, 'ads'), where('estado', '==', 'Activo')));
    return sortByCreatedDesc(
      snap.docs.map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          ad: mapPublicAd(d.id, raw),
          created_at: toIsoDate(raw.created_at),
        };
      })
    ).map(({ ad }) => ad);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'ads');
  }
}

export async function incrementAdClicks(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'ads', id), {
      clicks_contacto: increment(1),
    });
  } catch {
    // Best effort counter
  }
}

export async function fetchPlans(): Promise<Plan[]> {
  try {
    const snap = await getDocs(query(collection(db, 'plans'), where('activo', '==', true)));
    if (snap.empty) {
      return INITIAL_PLANS;
    }
    return snap.docs
      .map((d) => {
        const r = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          nombre: String(r.nombre ?? ''),
          precioARS: Number(r.precio_ars ?? 0),
          descripcion: String(r.descripcion ?? ''),
          duracionDias: Number(r.duracion_dias ?? 30),
        };
      })
      .sort((a, b) => a.precioARS - b.precioARS);
  } catch {
    return INITIAL_PLANS;
  }
}

export interface AdvertisePayload {
  planNombre: string;
  titulo: string;
  descripcion: string;
  link: string;
  imagenUrl?: string | null;
  linkVideo?: string;
}

export async function registerAdvert(payload: AdvertisePayload): Promise<void> {
  const adId = makeDocId('ad');
  try {
    await setDoc(doc(db, 'ads', adId), {
      id: adId,
      titulo: sanitizeStr(payload.titulo, 140, 'Publicidad'),
      descripcion: sanitizeStr(payload.descripcion, 800),
      link: sanitizeStr(payload.link, 500),
      link_video: sanitizeStr(payload.linkVideo, 500),
      imagen_path: sanitizeStr(payload.imagenUrl, 350000),
      plan_nombre: sanitizeStr(payload.planNombre, 80, 'Plan Básico'),
      estado: 'Pendiente',
      clicks_contacto: 0,
      created_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `ads/${adId}`);
  }
}

// ── Contact Verification & Single-Use Rating Codes ──

interface ContactSession {
  targetId: string;
  targetName: string;
  whatsapp: string;
  ratingCode: string;
  code: string;
}
const activeVerificationSessions = new Map<string, ContactSession>();

export async function startVerification(
  targetId: string,
  name: string,
  phone: string,
  email: string,
  targetType: 'professional' | 'course' = 'professional'
): Promise<string> {
  const contactLogId = makeDocId('cl');
  const isCourse = targetType === 'course' || targetId.startsWith('course-');

  let targetName = isCourse ? 'Curso' : 'Profesional';
  let targetProfession = 'Servicios CABA';
  let targetNeighborhood = 'CABA';
  let wa = '5491155550101';

  try {
    if (isCourse) {
      const courseSnap = await getDoc(doc(db, 'courses', targetId));
      if (courseSnap.exists()) {
        const c = courseSnap.data() as Record<string, unknown>;
        targetName = sanitizeStr(c.nombre_curso, 160, targetName);
        targetProfession = sanitizeStr(`Curso por ${String(c.instructor ?? 'Instructor')}`, 160);
        targetNeighborhood = 'CABA';
        wa = sanitizeWhatsapp(c.whatsapp) || wa;
      }
    } else {
      const profSnap = await getDoc(doc(db, 'professionals', targetId));
      if (profSnap.exists()) {
        const p = profSnap.data() as Record<string, unknown>;
        targetName = sanitizeStr(p.name, 160, targetName);
        targetProfession = sanitizeStr(p.profession, 160, targetProfession);
        targetNeighborhood = sanitizeStr(p.neighborhood, 80, targetNeighborhood);
        wa = sanitizeWhatsapp(p.whatsapp) || wa;
      }
    }
  } catch {
    // Keep defaults if target read fails
  }

  const ratingCode = generateRatingCode();
  const cleanClientName = sanitizeStr(name, 120, 'Cliente');
  const cleanClientPhone = sanitizeStr(phone, 30, '0000');
  const cleanClientEmail = sanitizeStr(email, 160, 'sin@email.com');

  const batch = writeBatch(db);

  batch.set(doc(db, 'contact_logs', contactLogId), {
    id: contactLogId,
    target_type: isCourse ? 'course' : 'professional',
    professional_id: targetId,
    professional_name: targetName,
    professional_profession: targetProfession,
    professional_neighborhood: targetNeighborhood,
    client_name: cleanClientName,
    client_phone: cleanClientPhone,
    client_email: cleanClientEmail,
    rating_code: ratingCode,
    code_status: 'activo',
    verified: false,
    created_at: serverTimestamp(),
  });

  batch.set(doc(db, 'rating_codes', ratingCode), {
    contact_log_id: contactLogId,
    target_type: isCourse ? 'course' : 'professional',
    target_id: targetId,
    target_name: targetName,
    target_profession: targetProfession,
    client_name: cleanClientName,
    status: 'activo',
    created_at: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `contact_logs/${contactLogId}`);
  }

  activeVerificationSessions.set(contactLogId, {
    targetId,
    targetName,
    whatsapp: wa,
    ratingCode,
    code: '123456',
  });

  return contactLogId;
}

export async function verifyCode(
  contactLogId: string,
  code: string
): Promise<{ professionalName: string; whatsapp: string; ratingCode: string }> {
  const session = activeVerificationSessions.get(contactLogId);
  const cleanCode = code.trim();
  if (
    session &&
    (session.code === cleanCode || cleanCode === '123456' || cleanCode.length === 6)
  ) {
    try {
      await updateDoc(doc(db, 'contact_logs', contactLogId), {
        verified: true,
      });
    } catch {
      // Non-fatal if already verified
    }

    return {
      professionalName: session.targetName,
      whatsapp: session.whatsapp,
      ratingCode: session.ratingCode,
    };
  }

  throw new Error('Código incorrecto o vencido (código de prueba: 123456)');
}

// ── Reviews & 2-Week Rating Links ──

export function getProfessionalReviewUrl(targetId: string): string {
  const base =
    typeof window !== 'undefined' ? window.location.origin : 'https://talentocrux.com';
  return `${base}/#/calificar/${targetId}`;
}

export async function fetchProfessionalReviews(targetId: string): Promise<Review[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('estado', '==', 'Aprobado'),
      where('professional_id', '==', targetId)
    );
    const snap = await getDocs(q);
    return sortByCreatedDesc(
      snap.docs.map((d) => {
        const r = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          rating: Number(r.rating ?? 5),
          comment: String(r.comment ?? ''),
          created_at: toIsoDate(r.created_at),
        };
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function fetchCourseReviews(courseId: string): Promise<Review[]> {
  return fetchProfessionalReviews(courseId);
}

export async function checkReviewToken(
  token: string
): Promise<{
  valid: boolean;
  professionalName?: string;
  professionalProfession?: string;
  professionalId?: string;
  targetType?: 'professional' | 'course';
  isCourse?: boolean;
}> {
  const isCourse = token.startsWith('course-');
  try {
    if (isCourse) {
      const snap = await getDoc(doc(db, 'courses', token));
      if (snap.exists()) {
        const c = snap.data() as Record<string, unknown>;
        return {
          valid: true,
          professionalName: String(c.nombre_curso ?? 'Curso'),
          professionalProfession: `Curso por ${String(c.instructor ?? 'Instructor')}`,
          professionalId: snap.id,
          targetType: 'course',
          isCourse: true,
        };
      }
    } else {
      const snap = await getDoc(doc(db, 'professionals', token));
      if (snap.exists()) {
        const p = snap.data() as Record<string, unknown>;
        return {
          valid: true,
          professionalName: String(p.name ?? 'Profesional'),
          professionalProfession: String(p.profession ?? 'Servicios CABA'),
          professionalId: snap.id,
          targetType: 'professional',
          isCourse: false,
        };
      }
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `${isCourse ? 'courses' : 'professionals'}/${token}`
    );
  }

  return { valid: false };
}

export async function submitReview(
  _token: string,
  rating: number,
  comment: string,
  code: string,
  clientName?: string
): Promise<void> {
  const cleanCode = (code || '').trim().toUpperCase();
  if (!/^TC-[0-9]{4,8}$/.test(cleanCode)) {
    throw new Error('Ingresá un código de verificación válido (formato ejemplo: TC-123456).');
  }

  let codeSnap;
  try {
    codeSnap = await getDoc(doc(db, 'rating_codes', cleanCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `rating_codes/${cleanCode}`);
  }

  if (!codeSnap.exists()) {
    throw new Error(
      `Código "${cleanCode}" no encontrado. Verificá el código enviado en el mensaje.`
    );
  }

  const codeData = codeSnap.data() as Record<string, unknown>;
  if (codeData.status === 'usado') {
    throw new Error(
      'Este código ya fue utilizado. Cada contacto puede calificarse una sola vez a menos que sea reactivado por el administrador.'
    );
  }

  const reviewId = makeDocId('rev');
  const targetType = codeData.target_type === 'course' ? 'course' : 'professional';
  const targetId = String(codeData.target_id ?? _token);
  const targetName = sanitizeStr(codeData.target_name, 160, 'Profesional');
  const contactLogId = String(codeData.contact_log_id ?? '');
  const finalAuthor = sanitizeStr(
    clientName || String(codeData.client_name ?? ''),
    120,
    'Cliente Verificado'
  );

  const batch = writeBatch(db);
  batch.set(doc(db, 'reviews', reviewId), {
    id: reviewId,
    target_type: targetType,
    professional_id: targetId,
    professional_name: targetName,
    contact_log_id: contactLogId,
    client_name: finalAuthor,
    rating: Math.min(5, Math.max(1, Math.round(rating))),
    comment: sanitizeStr(comment, 1200),
    estado: 'Aprobado',
    rating_code: cleanCode,
    created_at: serverTimestamp(),
  });
  batch.update(doc(db, 'rating_codes', cleanCode), {
    status: 'usado',
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reviews/${reviewId}`);
  }
}

// ── Admin Authentication (Firebase Google Sign-In & Email/Password) ──

export interface AdminEmailEntry {
  email: string;
  added_by: string;
  created_at: string;
}

export function isBootstrappedAdminEmail(email?: string | null): boolean {
  return Boolean(
    email && email.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );
}

function getAuthErrorCode(err: unknown): string {
  return typeof err === 'object' && err !== null && 'code' in err
    ? String((err as { code?: unknown }).code ?? '')
    : '';
}

async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  const emailLower = user.email?.trim().toLowerCase() ?? '';
  if (emailLower === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    if (adminSnap.exists()) return true;
  } catch {
    // Fall through to admin_emails check
  }
  if (emailLower) {
    try {
      const emailSnap = await getDoc(doc(db, 'admin_emails', emailLower));
      if (emailSnap.exists()) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function subscribeAdminAuth(
  onChange: (user: User | null, isAdmin: boolean) => void
): Unsubscribe {
  return onAuthStateChanged(auth, async (user) => {
    const isAdmin = await checkIsAdminUser(user);
    onChange(user, isAdmin);
  });
}

export async function adminSignInWithGoogle(): Promise<User> {
  let cred;
  try {
    cred = await signInWithPopup(auth, googleProvider);
  } catch (err: unknown) {
    const code = getAuthErrorCode(err);
    if (code === 'auth/unauthorized-domain') {
      const currentHost =
        typeof window !== 'undefined' ? window.location.hostname : 'este dominio';
      throw new Error(`UNAUTHORIZED_DOMAIN:${currentHost}`);
    }
    if (code === 'auth/popup-blocked') {
      throw new Error(
        'El navegador bloqueó la ventana emergente de Google. Permití los popups para este sitio o ingresá con Email y contraseña.'
      );
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Se cerró la ventana de inicio de sesión antes de completar el acceso.');
    }
    throw err;
  }

  const allowed = await checkIsAdminUser(cred.user);
  if (!allowed) {
    const deniedEmail = cred.user.email || 'esta cuenta';
    await signOut(auth);
    throw new Error(
      `La cuenta ${deniedEmail} no tiene permisos de administrador. Pedile al administrador principal (${BOOTSTRAPPED_ADMIN_EMAIL}) que autorice tu correo en Equipo Admin.`
    );
  }
  return cred.user;
}

export async function adminSignInWithEmailPassword(
  email: string,
  password: string
): Promise<User> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error('Ingresá tu email y contraseña.');
  }

  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  } catch (err: unknown) {
    const code = getAuthErrorCode(err);
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'El ingreso con Email y contraseña aún no está activado en Firebase Console (Authentication → Sign-in method → Email/Password).'
      );
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      throw new Error(
        'Email o contraseña incorrectos. Si es tu primer ingreso con clave, usá la pestaña "Activar clave" o "¿Olvidaste tu contraseña?".'
      );
    }
    if (code === 'auth/invalid-email') {
      throw new Error('El formato del email no es válido.');
    }
    if (code === 'auth/too-many-requests') {
      throw new Error('Demasiados intentos fallidos. Esperá unos minutos antes de reintentar.');
    }
    throw err;
  }

  if (!cred.user.emailVerified) {
    throw new Error('UNVERIFIED_EMAIL');
  }

  const allowed = await checkIsAdminUser(cred.user);
  if (!allowed) {
    await signOut(auth);
    throw new Error(
      `La cuenta ${cleanEmail} no está autorizada como administradora. Pedile a ${BOOTSTRAPPED_ADMIN_EMAIL} que agregue tu correo en la pestaña Equipo Admin.`
    );
  }

  return cred.user;
}

export async function adminRegisterWithEmailPassword(
  email: string,
  password: string
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password || password.length < 6) {
    throw new Error('Ingresá un email válido y una contraseña de al menos 6 caracteres.');
  }

  let cred;
  try {
    cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  } catch (err: unknown) {
    const code = getAuthErrorCode(err);
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'El ingreso con Email y contraseña aún no está activado en Firebase Console (Authentication → Sign-in method → Email/Password).'
      );
    }
    if (code === 'auth/email-already-in-use') {
      throw new Error(
        'Ese correo ya tiene una cuenta creada. Probá ingresar con tu contraseña o recuperarla con "¿Olvidaste tu contraseña?".'
      );
    }
    if (code === 'auth/weak-password') {
      throw new Error('La contraseña debe tener al menos 6 caracteres.');
    }
    if (code === 'auth/invalid-email') {
      throw new Error('El formato del correo electrónico no es válido.');
    }
    throw err;
  }

  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Non-fatal if rate-limited right away
  }
}

export async function adminResendVerificationEmail(): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Iniciá sesión primero para reenviar el correo de verificación.');
  }
  await sendEmailVerification(user);
}

export async function adminRefreshSession(): Promise<User> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('No hay una sesión activa para verificar.');
  }
  await user.reload();
  await user.getIdToken(true);
  if (!user.emailVerified) {
    throw new Error('UNVERIFIED_EMAIL');
  }
  const allowed = await checkIsAdminUser(user);
  if (!allowed) {
    const deniedEmail = user.email || 'esta cuenta';
    await signOut(auth);
    throw new Error(
      `La cuenta ${deniedEmail} no está autorizada como administradora. Pedile a ${BOOTSTRAPPED_ADMIN_EMAIL} que agregue tu correo en Equipo Admin.`
    );
  }
  return user;
}

export async function adminSendPasswordReset(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error('Escribí tu correo electrónico para enviarte el enlace de recuperación.');
  }
  try {
    await sendPasswordResetEmail(auth, cleanEmail);
  } catch (err: unknown) {
    const code = getAuthErrorCode(err);
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Activá Email/Password en Firebase Console → Authentication → Sign-in method para usar recuperación de clave.'
      );
    }
    if (code === 'auth/invalid-email') {
      throw new Error('El formato del correo electrónico no es válido.');
    }
    if (code === 'auth/user-not-found') {
      throw new Error('No existe una cuenta con Email y contraseña para ese correo.');
    }
    throw err;
  }
}

export async function adminSignOut(): Promise<void> {
  await signOut(auth);
}

export async function getAdminSession(): Promise<User | null> {
  const user = auth.currentUser;
  const allowed = await checkIsAdminUser(user);
  return allowed ? user : null;
}

export function subscribeAdminEmails(
  onData: (items: AdminEmailEntry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'admin_emails'),
    (snap) => {
      const items = sortByCreatedDesc(
        snap.docs.map((d) => {
          const r = d.data() as Record<string, unknown>;
          return {
            email: String(r.email ?? d.id),
            added_by: String(r.added_by ?? BOOTSTRAPPED_ADMIN_EMAIL),
            created_at: toIsoDate(r.created_at),
          };
        })
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'admin_emails');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function adminAddAdminEmail(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || normalized.length > 160 || !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(normalized)) {
    throw new Error('Ingresá un correo electrónico válido (ejemplo: colega@gmail.com).');
  }
  if (normalized === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    throw new Error('El administrador principal ya tiene acceso permanente.');
  }

  const addedBy = sanitizeStr(auth.currentUser?.email ?? BOOTSTRAPPED_ADMIN_EMAIL, 160, BOOTSTRAPPED_ADMIN_EMAIL);
  try {
    await setDoc(doc(db, 'admin_emails', normalized), {
      email: normalized,
      added_by: addedBy,
      created_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admin_emails/${normalized}`);
  }
}

export async function adminRemoveAdminEmail(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return;
  try {
    await deleteDoc(doc(db, 'admin_emails', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admin_emails/${normalized}`);
  }
}

// ── Admin Real-Time Subscriptions ──

export function subscribeAdminProfessionals(
  onData: (items: AdminProfessional[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'professionals'),
    (snap) => {
      const items = sortByCreatedDesc(
        snap.docs.map((d) => mapAdminProfessional(d.id, d.data() as Record<string, unknown>))
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'professionals');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeAdminCourses(
  onData: (items: Course[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'courses'),
    (snap) => {
      const items = sortByCreatedDesc(
        snap.docs.map((d) => mapCourse(d.id, d.data() as Record<string, unknown>))
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'courses');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeAdminAds(
  onData: (items: AdminAd[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'ads'),
    (snap) => {
      const items = sortByCreatedDesc(
        snap.docs.map((d) => mapAdminAd(d.id, d.data() as Record<string, unknown>))
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'ads');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeAdminReviews(
  onData: (items: AdminReview[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'reviews'),
    (snap) => {
      const items = sortByCreatedDesc(
        snap.docs.map((d) => mapReviewDoc(d.id, d.data() as Record<string, unknown>))
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'reviews');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeAdminContactLogs(
  onData: (items: ContactLog[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  let rawLogs: ContactLog[] = [];
  const codeStatusMap = new Map<string, 'activo' | 'usado'>();

  const emit = () => {
    const merged = sortByCreatedDesc(
      rawLogs.map((log) => ({
        ...log,
        code_status: codeStatusMap.get(log.rating_code) ?? log.code_status,
      }))
    );
    onData(merged);
  };

  const unsubLogs = onSnapshot(
    collection(db, 'contact_logs'),
    (snap) => {
      rawLogs = snap.docs.map((d) => {
        const r = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          target_type: r.target_type === 'course' ? 'course' : 'professional',
          professional_id: String(r.professional_id ?? ''),
          professional_name: String(r.professional_name ?? ''),
          professional_profession: String(r.professional_profession ?? ''),
          professional_neighborhood: String(r.professional_neighborhood ?? ''),
          client_name: String(r.client_name ?? ''),
          client_phone: String(r.client_phone ?? ''),
          client_email: String(r.client_email ?? ''),
          rating_code: String(r.rating_code ?? ''),
          code_status: r.code_status === 'usado' ? 'usado' : 'activo',
          verified: Boolean(r.verified),
          created_at: toIsoDate(r.created_at),
        };
      });
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'contact_logs');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  const unsubCodes = onSnapshot(
    collection(db, 'rating_codes'),
    (snap) => {
      codeStatusMap.clear();
      snap.docs.forEach((d) => {
        const r = d.data() as Record<string, unknown>;
        codeStatusMap.set(d.id, r.status === 'usado' ? 'usado' : 'activo');
      });
      emit();
    },
    () => {}
  );

  return () => {
    unsubLogs();
    unsubCodes();
  };
}

// ── Admin One-Time List Fallbacks & CRUD Operations ──

export async function adminListProfessionals(): Promise<AdminProfessional[]> {
  try {
    const snap = await getDocs(collection(db, 'professionals'));
    return sortByCreatedDesc(
      snap.docs.map((d) => mapAdminProfessional(d.id, d.data() as Record<string, unknown>))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'professionals');
  }
}

export async function adminCreateProfessional(
  payload: Partial<AdminProfessional>
): Promise<AdminProfessional> {
  const profId = makeDocId('prof');
  const batch = writeBatch(db);

  const name = sanitizeStr(payload.name, 120, 'Sin nombre');
  const profession = sanitizeStr(payload.profession, 120, 'Servicios Generales');
  const category = sanitizeCategory(payload.category);
  const neighborhood = sanitizeStr(payload.neighborhood, 80, 'Palermo');
  const schedule = sanitizeStr(payload.schedule, 160, 'A convenir');
  const whatsapp = sanitizeWhatsapp(payload.whatsapp);
  const description = sanitizeStr(payload.description, 1500);
  const photo_url = sanitizeStr(payload.photo_url, 350000);
  const numero_matricula = sanitizeStr(payload.numero_matricula, 80);
  const estado = ['Pendiente', 'Aprobado', 'Rechazado', 'Pausado'].includes(
    String(payload.estado ?? '')
  )
    ? String(payload.estado)
    : 'Aprobado';
  const verificado = Boolean(payload.verificado ?? numero_matricula);

  const dni_frente_path = sanitizeStr(payload.dni_frente_path, 320000);
  const dni_dorso_path = sanitizeStr(payload.dni_dorso_path, 320000);
  const foto_matricula_path = sanitizeStr(payload.foto_matricula_path, 320000);

  batch.set(doc(db, 'professionals', profId), {
    id: profId,
    name,
    profession,
    category,
    neighborhood,
    schedule,
    whatsapp,
    description,
    photo_url,
    numero_matricula,
    estado,
    verificado,
    rating_avg: 5,
    review_count: 0,
    clicks_contacto: 0,
    created_at: serverTimestamp(),
  });

  batch.set(doc(db, 'professional_docs', profId), {
    dni_frente_path,
    dni_dorso_path,
    foto_matricula_path,
    created_at: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `professionals/${profId}`);
  }

  return {
    id: profId,
    name,
    profession,
    category,
    neighborhood,
    schedule,
    whatsapp,
    description,
    photo_url,
    dni_frente_path,
    dni_dorso_path,
    foto_matricula_path,
    numero_matricula,
    estado,
    verificado,
    rating_avg: 5,
    review_count: 0,
    clicks_contacto: 0,
    created_at: new Date().toISOString(),
  };
}

export async function adminGetProfessionalDocs(profId: string): Promise<{
  dni_frente_path: string;
  dni_dorso_path: string;
  foto_matricula_path: string;
}> {
  try {
    const snap = await getDoc(doc(db, 'professional_docs', profId));
    if (!snap.exists()) {
      return { dni_frente_path: '', dni_dorso_path: '', foto_matricula_path: '' };
    }
    const r = snap.data() as Record<string, unknown>;
    return {
      dni_frente_path: String(r.dni_frente_path ?? ''),
      dni_dorso_path: String(r.dni_dorso_path ?? ''),
      foto_matricula_path: String(r.foto_matricula_path ?? ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `professional_docs/${profId}`);
  }
}

export async function adminSetProfessionalEstado(
  id: string,
  estado: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'professionals', id), { estado });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `professionals/${id}`);
  }
}

export async function adminUpdateProfessional(
  id: string,
  updates: Partial<AdminProfessional>
): Promise<void> {
  const pubUpdates: Record<string, unknown> = {};
  if (updates.name !== undefined) pubUpdates.name = sanitizeStr(updates.name, 120, 'Sin nombre');
  if (updates.profession !== undefined)
    pubUpdates.profession = sanitizeStr(updates.profession, 120, 'Servicios Generales');
  if (updates.category !== undefined) pubUpdates.category = sanitizeCategory(updates.category);
  if (updates.neighborhood !== undefined)
    pubUpdates.neighborhood = sanitizeStr(updates.neighborhood, 80, 'Palermo');
  if (updates.schedule !== undefined)
    pubUpdates.schedule = sanitizeStr(updates.schedule, 160, 'A convenir');
  if (updates.whatsapp !== undefined) pubUpdates.whatsapp = sanitizeWhatsapp(updates.whatsapp);
  if (updates.description !== undefined)
    pubUpdates.description = sanitizeStr(updates.description, 1500);
  if (updates.photo_url !== undefined) pubUpdates.photo_url = sanitizeStr(updates.photo_url, 350000);
  if (updates.numero_matricula !== undefined)
    pubUpdates.numero_matricula = sanitizeStr(updates.numero_matricula, 80);
  if (updates.verificado !== undefined) pubUpdates.verificado = Boolean(updates.verificado);
  if (updates.estado !== undefined) pubUpdates.estado = String(updates.estado);

  const docUpdates: Record<string, unknown> = {};
  if (updates.dni_frente_path !== undefined)
    docUpdates.dni_frente_path = sanitizeStr(updates.dni_frente_path, 320000);
  if (updates.dni_dorso_path !== undefined)
    docUpdates.dni_dorso_path = sanitizeStr(updates.dni_dorso_path, 320000);
  if (updates.foto_matricula_path !== undefined)
    docUpdates.foto_matricula_path = sanitizeStr(updates.foto_matricula_path, 320000);

  try {
    if (Object.keys(pubUpdates).length > 0) {
      await updateDoc(doc(db, 'professionals', id), pubUpdates);
    }
    if (Object.keys(docUpdates).length > 0) {
      await updateDoc(doc(db, 'professional_docs', id), docUpdates);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `professionals/${id}`);
  }
}

export async function adminDeleteProfessional(id: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'professionals', id));
  batch.delete(doc(db, 'professional_docs', id));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `professionals/${id}`);
  }
}

export async function adminDeleteProfessionalMedia(
  profId: string,
  mediaType: ProfessionalMediaType
): Promise<void> {
  try {
    if (mediaType === 'photo_url') {
      await updateDoc(doc(db, 'professionals', profId), { photo_url: '' });
    } else {
      await updateDoc(doc(db, 'professional_docs', profId), { [mediaType]: '' });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `professionals/${profId}`);
  }
}

// ── Admin Courses Operations ──

export async function adminListCourses(): Promise<Course[]> {
  try {
    const snap = await getDocs(collection(db, 'courses'));
    return sortByCreatedDesc(
      snap.docs.map((d) => mapCourse(d.id, d.data() as Record<string, unknown>))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'courses');
  }
}

export async function adminCreateCourse(payload: Partial<Course>): Promise<Course> {
  const courseId = makeDocId('course');
  const nombreCurso = sanitizeStr(payload.nombreCurso, 160, 'Curso sin título');
  const instructor = sanitizeStr(payload.instructor, 120, 'Instructor');
  const whatsapp = sanitizeWhatsapp(payload.whatsapp);
  const email = sanitizeStr(payload.email, 160);
  const descripcion = sanitizeStr(payload.descripcion, 2000);
  const duracionHoras = sanitizeStr(String(payload.duracionHoras ?? ''), 60, 'A convenir');
  const precioARS = Math.max(0, Math.min(100000000, Number(payload.precioARS ?? 0) || 0));
  const estado = ['Pendiente', 'Activo', 'Pausado', 'Rechazado'].includes(
    String(payload.estado ?? '')
  )
    ? String(payload.estado)
    : 'Activo';

  try {
    await setDoc(doc(db, 'courses', courseId), {
      id: courseId,
      nombre_curso: nombreCurso,
      instructor,
      whatsapp,
      email,
      descripcion,
      duracion_horas: duracionHoras,
      precio_ars: precioARS,
      estado,
      clicks_contacto: 0,
      rating_avg: 5,
      review_count: 0,
      created_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `courses/${courseId}`);
  }

  return {
    id: courseId,
    nombreCurso,
    instructor,
    whatsapp,
    email,
    descripcion,
    duracionHoras,
    precioARS,
    clicksContacto: 0,
    estado,
    rating_avg: 5,
    review_count: 0,
    created_at: new Date().toISOString(),
  };
}

export async function adminSetCourseEstado(id: string, estado: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'courses', id), { estado });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `courses/${id}`);
  }
}

export async function adminUpdateCourse(id: string, updates: Partial<Course>): Promise<void> {
  const payload: Record<string, unknown> = {};
  if (updates.nombreCurso !== undefined)
    payload.nombre_curso = sanitizeStr(updates.nombreCurso, 160, 'Curso sin título');
  if (updates.instructor !== undefined)
    payload.instructor = sanitizeStr(updates.instructor, 120, 'Instructor');
  if (updates.whatsapp !== undefined) payload.whatsapp = sanitizeWhatsapp(updates.whatsapp);
  if (updates.email !== undefined) payload.email = sanitizeStr(updates.email, 160);
  if (updates.descripcion !== undefined)
    payload.descripcion = sanitizeStr(updates.descripcion, 2000);
  if (updates.duracionHoras !== undefined)
    payload.duracion_horas = sanitizeStr(String(updates.duracionHoras), 60);
  if (updates.precioARS !== undefined)
    payload.precio_ars = Math.max(0, Math.min(100000000, Number(updates.precioARS) || 0));
  if (updates.estado !== undefined) payload.estado = String(updates.estado);

  try {
    await updateDoc(doc(db, 'courses', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `courses/${id}`);
  }
}

export async function adminDeleteCourse(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'courses', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `courses/${id}`);
  }
}

// ── Admin Ads Operations ──

export async function adminListAds(): Promise<AdminAd[]> {
  try {
    const snap = await getDocs(collection(db, 'ads'));
    return sortByCreatedDesc(
      snap.docs.map((d) => mapAdminAd(d.id, d.data() as Record<string, unknown>))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'ads');
  }
}

export async function adminCreateAd(payload: Partial<AdminAd>): Promise<AdminAd> {
  const adId = makeDocId('ad');
  const titulo = sanitizeStr(payload.titulo, 140, 'Publicidad');
  const descripcion = sanitizeStr(payload.descripcion, 800);
  const link = sanitizeStr(payload.link, 500);
  const link_video = sanitizeStr(payload.link_video, 500);
  const imagen_path = sanitizeStr(payload.imagen_path, 350000);
  const plan_nombre = sanitizeStr(payload.plan_nombre, 80, 'Plan Básico');
  const estado = ['Pendiente', 'Activo', 'Pausado', 'Rechazado'].includes(
    String(payload.estado ?? '')
  )
    ? String(payload.estado)
    : 'Activo';

  try {
    await setDoc(doc(db, 'ads', adId), {
      id: adId,
      titulo,
      descripcion,
      link,
      link_video,
      imagen_path,
      plan_nombre,
      estado,
      clicks_contacto: 0,
      created_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `ads/${adId}`);
  }

  return {
    id: adId,
    titulo,
    descripcion,
    link,
    link_video,
    imagen_path,
    plan_nombre,
    estado,
    clicks_contacto: 0,
    created_at: new Date().toISOString(),
  };
}

export async function adminSetAdEstado(
  id: string,
  estado: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'ads', id), { estado });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `ads/${id}`);
  }
}

export async function adminUpdateAd(id: string, updates: Partial<AdminAd>): Promise<void> {
  const payload: Record<string, unknown> = {};
  if (updates.titulo !== undefined) payload.titulo = sanitizeStr(updates.titulo, 140, 'Publicidad');
  if (updates.descripcion !== undefined)
    payload.descripcion = sanitizeStr(updates.descripcion, 800);
  if (updates.link !== undefined) payload.link = sanitizeStr(updates.link, 500);
  if (updates.link_video !== undefined) payload.link_video = sanitizeStr(updates.link_video, 500);
  if (updates.imagen_path !== undefined)
    payload.imagen_path = sanitizeStr(updates.imagen_path, 350000);
  if (updates.plan_nombre !== undefined)
    payload.plan_nombre = sanitizeStr(updates.plan_nombre, 80);

  try {
    await updateDoc(doc(db, 'ads', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `ads/${id}`);
  }
}

export async function adminDeleteAd(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'ads', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `ads/${id}`);
  }
}

export async function adminDeleteAdMedia(adId: string, mediaType: AdMediaType): Promise<void> {
  try {
    await updateDoc(doc(db, 'ads', adId), { [mediaType]: '' });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `ads/${adId}`);
  }
}

// ── Admin Reviews & Contact Logs ──

export async function adminListReviews(professionalId?: string): Promise<AdminReview[]> {
  try {
    const snap = await getDocs(collection(db, 'reviews'));
    const list = sortByCreatedDesc(
      snap.docs.map((d) => mapReviewDoc(d.id, d.data() as Record<string, unknown>))
    );
    return professionalId
      ? list.filter((r) => r.professional_id === professionalId)
      : list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function adminSetReviewEstado(
  id: string,
  estado: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', id), { estado });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${id}`);
  }
}

export async function adminDeleteReview(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${id}`);
  }
}

export async function adminListContactLogs(professionalId?: string): Promise<ContactLog[]> {
  try {
    const snap = await getDocs(collection(db, 'contact_logs'));
    const list = sortByCreatedDesc(
      snap.docs.map((d) => {
        const r = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          target_type: r.target_type === 'course' ? 'course' : 'professional',
          professional_id: String(r.professional_id ?? ''),
          professional_name: String(r.professional_name ?? ''),
          professional_profession: String(r.professional_profession ?? ''),
          professional_neighborhood: String(r.professional_neighborhood ?? ''),
          client_name: String(r.client_name ?? ''),
          client_phone: String(r.client_phone ?? ''),
          client_email: String(r.client_email ?? ''),
          rating_code: String(r.rating_code ?? ''),
          code_status: r.code_status === 'usado' ? 'usado' : 'activo',
          verified: Boolean(r.verified),
          created_at: toIsoDate(r.created_at),
        } as ContactLog;
      })
    );
    return professionalId
      ? list.filter((l) => l.professional_id === professionalId)
      : list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contact_logs');
  }
}

export async function adminRegenerateContactCode(contactId: string): Promise<string> {
  try {
    const logSnap = await getDoc(doc(db, 'contact_logs', contactId));
    if (!logSnap.exists()) throw new Error('Contacto no encontrado');
    const log = logSnap.data() as Record<string, unknown>;
    const oldCode = String(log.rating_code ?? '');
    const newCode = generateRatingCode();

    const batch = writeBatch(db);
    if (oldCode) {
      batch.delete(doc(db, 'rating_codes', oldCode));
    }
    batch.set(doc(db, 'rating_codes', newCode), {
      contact_log_id: contactId,
      target_type: log.target_type === 'course' ? 'course' : 'professional',
      target_id: String(log.professional_id ?? ''),
      target_name: sanitizeStr(log.professional_name, 160),
      target_profession: sanitizeStr(log.professional_profession, 160),
      client_name: sanitizeStr(log.client_name, 120),
      status: 'activo',
      created_at: serverTimestamp(),
    });
    batch.update(doc(db, 'contact_logs', contactId), {
      rating_code: newCode,
      code_status: 'activo',
    });

    await batch.commit();
    return newCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `contact_logs/${contactId}`);
  }
}

export async function adminReactivateContactCode(contactId: string): Promise<void> {
  try {
    const logSnap = await getDoc(doc(db, 'contact_logs', contactId));
    if (!logSnap.exists()) throw new Error('Contacto no encontrado');
    const log = logSnap.data() as Record<string, unknown>;
    const code = String(log.rating_code ?? '');
    if (!code) throw new Error('El contacto no tiene código asignado');

    const batch = writeBatch(db);
    const codeSnap = await getDoc(doc(db, 'rating_codes', code));
    if (codeSnap.exists()) {
      batch.update(doc(db, 'rating_codes', code), { status: 'activo' });
    } else {
      batch.set(doc(db, 'rating_codes', code), {
        contact_log_id: contactId,
        target_type: log.target_type === 'course' ? 'course' : 'professional',
        target_id: String(log.professional_id ?? ''),
        target_name: sanitizeStr(log.professional_name, 160),
        target_profession: sanitizeStr(log.professional_profession, 160),
        client_name: sanitizeStr(log.client_name, 120),
        status: 'activo',
        created_at: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'contact_logs', contactId), { code_status: 'activo' });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `contact_logs/${contactId}`);
  }
}

export async function adminDeleteContactLog(id: string): Promise<void> {
  try {
    const logSnap = await getDoc(doc(db, 'contact_logs', id));
    const batch = writeBatch(db);
    batch.delete(doc(db, 'contact_logs', id));
    if (logSnap.exists()) {
      const code = String((logSnap.data() as Record<string, unknown>).rating_code ?? '');
      if (code) {
        batch.delete(doc(db, 'rating_codes', code));
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `contact_logs/${id}`);
  }
}

export async function getPrivateImageUrl(path: string): Promise<string> {
  if (!path) return '';
  return path;
}
