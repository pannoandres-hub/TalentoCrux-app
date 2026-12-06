import { useState, useEffect, useMemo } from 'react';
import {
  LogOut, Loader2, AlertCircle, CheckCircle2, XCircle, Pause, Play,
  Trash2, Edit3, Star, Eye, Image as ImageIcon,
  Users, Megaphone, MessageSquare, ShieldCheck,
  FileText, X, Save, Copy, Check, GraduationCap, ExternalLink, Link2,
  PhoneCall, MessageCircle, Clock, Filter, Search, User, RotateCcw,
  Plus, Mail, Radio, KeyRound, Lock, RefreshCw, UserCheck
} from 'lucide-react';
import {
  adminSignInWithGoogle, adminSignInWithEmailPassword, adminRegisterWithEmailPassword,
  adminResendVerificationEmail, adminRefreshSession, adminSendPasswordReset,
  adminSignOut, subscribeAdminAuth,
  subscribeAdminProfessionals, subscribeAdminCourses, subscribeAdminAds,
  subscribeAdminContactLogs, subscribeAdminReviews, subscribeAdminEmails,
  adminGetProfessionalDocs,
  adminSetProfessionalEstado, adminUpdateProfessional, adminDeleteProfessional,
  adminSetCourseEstado, adminUpdateCourse, adminDeleteCourse,
  adminSetAdEstado, adminUpdateAd, adminDeleteAd,
  adminSetReviewEstado, adminDeleteReview, adminDeleteContactLog,
  adminRegenerateContactCode, adminReactivateContactCode, adminDeleteProfessionalMedia, adminDeleteAdMedia,
  adminCreateProfessional, adminCreateCourse, adminCreateAd,
  adminAddAdminEmail, adminRemoveAdminEmail, isBootstrappedAdminEmail,
  getProfessionalReviewUrl,
  type AdminProfessional, type AdminAd, type AdminReview, type ContactLog,
  type ProfessionalMediaType, type AdminEmailEntry,
} from '@/lib/api';
import type { Course, CategoryId } from '@/types';
import { NEIGHBORHOODS, CATEGORIES } from '@/types';
import { FileUpload } from '@/components/FileUpload';
import { PWAInstallButton } from '@/components/PWAInstallButton';

type Tab = 'professionals' | 'contacts' | 'courses' | 'ads' | 'reviews' | 'team';

export function AdminPanel({ onExit }: { onExit?: () => void }) {
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<Tab>('professionals');
  const [currentAdminEmail, setCurrentAdminEmail] = useState('');

  // Real-time cloud collections
  const [professionals, setProfessionals] = useState<AdminProfessional[]>([]);
  const [profsLoading, setProfsLoading] = useState(true);
  const [profsError, setProfsError] = useState<string | null>(null);

  const [courses, setCourses] = useState<Course[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState<string | null>(null);

  const [ads, setAds] = useState<AdminAd[]>([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const [adsError, setAdsError] = useState<string | null>(null);

  const [contacts, setContacts] = useState<ContactLog[]>([]);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [contactsError, setContactsError] = useState<string | null>(null);

  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState<string | null>(null);

  const [adminEmails, setAdminEmails] = useState<AdminEmailEntry[]>([]);
  const [adminEmailsLoading, setAdminEmailsLoading] = useState(true);
  const [adminEmailsError, setAdminEmailsError] = useState<string | null>(null);

  const isPrimaryAdmin = isBootstrappedAdminEmail(currentAdminEmail);

  useEffect(() => {
    const unsub = subscribeAdminAuth((user, isAdmin) => {
      if (user && isAdmin) {
        setAuthed(true);
        setCurrentAdminEmail(user.email || '');
        setLoginError(null);
      } else {
        setAuthed(false);
        setCurrentAdminEmail('');
      }
      setChecking(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authed) return;

    setProfsLoading(true);
    setCoursesLoading(true);
    setAdsLoading(true);
    setContactsLoading(true);
    setReviewsLoading(true);

    const unsubProfs = subscribeAdminProfessionals(
      (data) => {
        setProfessionals(data);
        setProfsError(null);
        setProfsLoading(false);
      },
      (err) => {
        setProfsError(err.message);
        setProfsLoading(false);
      }
    );

    const unsubCourses = subscribeAdminCourses(
      (data) => {
        setCourses(data);
        setCoursesError(null);
        setCoursesLoading(false);
      },
      (err) => {
        setCoursesError(err.message);
        setCoursesLoading(false);
      }
    );

    const unsubAds = subscribeAdminAds(
      (data) => {
        setAds(data);
        setAdsError(null);
        setAdsLoading(false);
      },
      (err) => {
        setAdsError(err.message);
        setAdsLoading(false);
      }
    );

    const unsubContacts = subscribeAdminContactLogs(
      (data) => {
        setContacts(data);
        setContactsError(null);
        setContactsLoading(false);
      },
      (err) => {
        setContactsError(err.message);
        setContactsLoading(false);
      }
    );

    const unsubReviews = subscribeAdminReviews(
      (data) => {
        setReviews(data);
        setReviewsError(null);
        setReviewsLoading(false);
      },
      (err) => {
        setReviewsError(err.message);
        setReviewsLoading(false);
      }
    );

    let unsubEmails: (() => void) | null = null;
    if (isPrimaryAdmin) {
      setAdminEmailsLoading(true);
      unsubEmails = subscribeAdminEmails(
        (data) => {
          setAdminEmails(data);
          setAdminEmailsError(null);
          setAdminEmailsLoading(false);
        },
        (err) => {
          setAdminEmailsError(err.message);
          setAdminEmailsLoading(false);
        }
      );
    } else {
      setAdminEmails([]);
      setAdminEmailsLoading(false);
    }

    return () => {
      unsubProfs();
      unsubCourses();
      unsubAds();
      unsubContacts();
      unsubReviews();
      unsubEmails?.();
    };
  }, [authed, isPrimaryAdmin]);

  const pendingProfsCount = useMemo(
    () => professionals.filter((p) => p.estado === 'Pendiente').length,
    [professionals]
  );
  const pendingCoursesCount = useMemo(
    () => courses.filter((c) => c.estado === 'Pendiente').length,
    [courses]
  );
  const pendingAdsCount = useMemo(
    () => ads.filter((a) => a.estado === 'Pendiente').length,
    [ads]
  );

  const handleGoogleLogin = async () => {
    setLoginError(null);
    setLoggingIn(true);
    try {
      const user = await adminSignInWithGoogle();
      setCurrentAdminEmail(user.email || '');
      setAuthed(true);
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google'
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleAuthSuccess = (email: string) => {
    setCurrentAdminEmail(email || '');
    setLoginError(null);
    setAuthed(true);
  };

  const handleLogout = async () => {
    await adminSignOut();
    setAuthed(false);
    setCurrentAdminEmail('');
    setTab('professionals');
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  if (!authed) {
    return (
      <LoginScreen
        loginError={loginError}
        loggingIn={loggingIn}
        onGoogleLogin={handleGoogleLogin}
        onAuthSuccess={handleAuthSuccess}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 bg-slate-900 text-white shadow-lg">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 text-blue-400 flex-shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold truncate">Panel de Administración</h1>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                  <Radio className="w-2.5 h-2.5 animate-pulse" />
                  Cola en vivo
                </span>
              </div>
              <p className="text-[10px] text-slate-400 truncate">
                {currentAdminEmail} · Sincronizado en la nube
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-2.5">
            <PWAInstallButton variant="admin" />
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Cerrar sesión</span>
            </button>
            {onExit ? (
              <button
                onClick={onExit}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Ver sitio</span>
              </button>
            ) : (
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Ver sitio</span>
              </a>
            )}
          </div>
        </div>
      </header>

      <nav className="sticky top-16 z-20 bg-white border-b border-slate-200 shadow-sm overflow-x-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1">
          <TabBtn
            active={tab === 'professionals'}
            onClick={() => setTab('professionals')}
            icon={<Users className="w-4 h-4" />}
            label="Profesionales"
            badge={pendingProfsCount}
          />
          <TabBtn
            active={tab === 'contacts'}
            onClick={() => setTab('contacts')}
            icon={<PhoneCall className="w-4 h-4" />}
            label="Contactos & Calificaciones"
          />
          <TabBtn
            active={tab === 'courses'}
            onClick={() => setTab('courses')}
            icon={<GraduationCap className="w-4 h-4" />}
            label="Cursos"
            badge={pendingCoursesCount}
          />
          <TabBtn
            active={tab === 'ads'}
            onClick={() => setTab('ads')}
            icon={<Megaphone className="w-4 h-4" />}
            label="Anuncios"
            badge={pendingAdsCount}
          />
          <TabBtn
            active={tab === 'reviews'}
            onClick={() => setTab('reviews')}
            icon={<MessageSquare className="w-4 h-4" />}
            label="Opiniones"
          />
          {isPrimaryAdmin && (
            <TabBtn
              active={tab === 'team'}
              onClick={() => setTab('team')}
              icon={<UserCheck className="w-4 h-4" />}
              label="Equipo Admin"
              badge={adminEmails.length}
            />
          )}
        </div>
      </nav>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        {tab === 'professionals' && (
          <ProfessionalsTab list={professionals} loading={profsLoading} error={profsError} />
        )}
        {tab === 'contacts' && (
          <ContactsTab contacts={contacts} loading={contactsLoading} error={contactsError} />
        )}
        {tab === 'courses' && (
          <CoursesTab courses={courses} loading={coursesLoading} error={coursesError} />
        )}
        {tab === 'ads' && (
          <AdsTab list={ads} loading={adsLoading} error={adsError} />
        )}
        {tab === 'reviews' && (
          <ReviewsTab list={reviews} loading={reviewsLoading} error={reviewsError} />
        )}
        {tab === 'team' && isPrimaryAdmin && (
          <AdminTeamTab
            list={adminEmails}
            loading={adminEmailsLoading}
            error={adminEmailsError}
            primaryEmail={currentAdminEmail}
          />
        )}
      </main>
    </div>
  );
}

// ── Login Screen (Firebase Google Sign-In & Email/Password) ──

function LoginScreen({
  loginError,
  loggingIn,
  onGoogleLogin,
  onAuthSuccess,
  onExit,
}: {
  loginError: string | null;
  loggingIn: boolean;
  onGoogleLogin: () => void;
  onAuthSuccess: (email: string) => void;
  onExit?: () => void;
}) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);

  const rawError = localError || loginError;
  const unauthorizedHost = rawError?.startsWith('UNAUTHORIZED_DOMAIN:')
    ? rawError.replace('UNAUTHORIZED_DOMAIN:', '')
    : null;
  const displayError = unauthorizedHost ? null : rawError;
  const currentHost =
    typeof window !== 'undefined' ? window.location.hostname : '';

  const handleCopyDomain = async (domain: string) => {
    try {
      await navigator.clipboard.writeText(domain);
      setCopiedDomain(true);
      setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);
    setEmailBusy(true);
    try {
      if (authMode === 'login') {
        const user = await adminSignInWithEmailPassword(email, password);
        onAuthSuccess(user.email || email);
      } else {
        await adminRegisterWithEmailPassword(email, password);
        setNeedsVerification(true);
        setLocalSuccess(
          'Cuenta creada. Revisá tu casilla (y spam), hacé clic en el enlace de verificación y luego tocá "Ya verifiqué mi correo".'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error de autenticación';
      if (msg === 'UNVERIFIED_EMAIL') {
        setNeedsVerification(true);
        setLocalError(null);
      } else {
        setLocalError(msg);
      }
    } finally {
      setEmailBusy(false);
    }
  };

  const handleResetPassword = async () => {
    setLocalError(null);
    setLocalSuccess(null);
    setEmailBusy(true);
    try {
      await adminSendPasswordReset(email);
      setLocalSuccess(
        `Te enviamos un enlace para restablecer tu contraseña a ${email.trim().toLowerCase()}.`
      );
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'No se pudo enviar el correo');
    } finally {
      setEmailBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setLocalError(null);
    setLocalSuccess(null);
    setEmailBusy(true);
    try {
      await adminResendVerificationEmail();
      setLocalSuccess('Correo de verificación reenviado. Revisá tu bandeja de entrada o spam.');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'No se pudo reenviar el correo');
    } finally {
      setEmailBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    setLocalError(null);
    setLocalSuccess(null);
    setEmailBusy(true);
    try {
      const user = await adminRefreshSession();
      setNeedsVerification(false);
      onAuthSuccess(user.email || email);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al verificar sesión';
      if (msg === 'UNVERIFIED_EMAIL') {
        setLocalError(
          'Tu correo todavía figura sin verificar. Abrí el enlace del email que te enviamos y volvé a tocar este botón.'
        );
      } else {
        setNeedsVerification(false);
        setLocalError(msg);
      }
    } finally {
      setEmailBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-6 bg-slate-900 text-center border-b border-slate-800">
          <ShieldCheck className="w-12 h-12 text-blue-400 mx-auto mb-2" />
          <h1 className="text-xl font-bold text-white">Panel de Administración</h1>
          <p className="text-xs text-slate-400 mt-1">TalentoCrux · Gestión CABA en la nube</p>
        </div>

        <div className="p-6 space-y-4">
          {unauthorizedHost && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 space-y-1">
                  <p className="font-bold">Falta autorizar este dominio para Google</p>
                  <p className="leading-relaxed text-amber-800">
                    Para usar <strong>Ingresar con Google</strong> desde este sitio, agregá este dominio en{' '}
                    <strong>Firebase Console → Authentication → Settings → Authorized domains</strong> (proyecto{' '}
                    <code className="font-mono font-bold">dulcet-safeguard-44cnq</code>):
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-amber-200">
                <code className="text-xs font-mono font-bold text-slate-800 truncate">
                  {unauthorizedHost}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopyDomain(unauthorizedHost)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-bold flex-shrink-0"
                >
                  {copiedDomain ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedDomain ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <p className="text-[11px] text-amber-800">
                Mientras tanto, también podés ingresar aquí abajo con <strong>Email y contraseña</strong>.
              </p>
            </div>
          )}

          {displayError && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-600 leading-relaxed">{displayError}</p>
            </div>
          )}

          {localSuccess && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-green-50 border border-green-200">
              <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-green-800 leading-relaxed">{localSuccess}</p>
            </div>
          )}

          {needsVerification ? (
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-3">
              <div className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700 space-y-1">
                  <p className="font-bold text-slate-900">Verificá tu correo para entrar</p>
                  <p className="leading-relaxed">
                    Por seguridad, Firebase requiere confirmar tu email una única vez antes de habilitar el acceso de administrador.
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleCheckVerified}
                  disabled={emailBusy}
                  className="w-full py-2.5 px-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {emailBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  Ya verifiqué mi correo, entrar
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={emailBusy}
                    className="flex-1 py-2 px-3 rounded-lg bg-white border border-blue-200 hover:bg-blue-100/50 text-blue-700 text-xs font-semibold disabled:opacity-60"
                  >
                    Reenviar enlace
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminSignOut();
                      setNeedsVerification(false);
                      setLocalError(null);
                      setLocalSuccess(null);
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold"
                  >
                    Volver
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setLocalError(null);
                  setLocalSuccess(null);
                  onGoogleLogin();
                }}
                disabled={loggingIn || emailBusy}
                className="w-full py-3 px-4 rounded-xl bg-blue-700 text-white text-sm font-bold hover:bg-blue-800 active:scale-95 transition-all disabled:opacity-60 flex items-center justify-center gap-2.5 shadow-md shadow-blue-200"
              >
                {loggingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Verificando cuenta…
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    Ingresar con Google
                  </>
                )}
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200" />
                <span className="flex-shrink mx-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
                  o con email y contraseña
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <div className="flex rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setLocalError(null);
                    setLocalSuccess(null);
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-colors ${
                    authMode === 'login'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Ingresar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setLocalError(null);
                    setLocalSuccess(null);
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-colors ${
                    authMode === 'register'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Activar clave
                </button>
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Correo administrador autorizado
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={emailBusy || loggingIn}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {emailBusy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Procesando…
                    </>
                  ) : authMode === 'login' ? (
                    <>
                      <KeyRound className="w-4 h-4" />
                      Entrar con Email y contraseña
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      Crear clave y verificar email
                    </>
                  )}
                </button>

                {authMode === 'login' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleResetPassword}
                      disabled={emailBusy}
                      className="text-[11px] font-semibold text-blue-700 hover:underline disabled:opacity-60"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                )}
              </form>

              {currentHost && (
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="truncate">
                    Dominio actual: <strong className="text-slate-600 font-mono">{currentHost}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyDomain(currentHost)}
                    className="text-blue-600 hover:underline font-semibold flex-shrink-0"
                  >
                    {copiedDomain ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
              )}
            </>
          )}

          <PWAInstallButton variant="admin-card" />

          <div className="flex justify-center pt-1">
            {onExit ? (
              <button
                type="button"
                onClick={onExit}
                className="text-xs text-slate-400 hover:text-slate-600 font-semibold"
              >
                ← Volver al sitio
              </button>
            ) : (
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-600 font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Abrir sitio público
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Tab Button ──

function TabBtn({
  active,
  onClick,
  icon,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-3 border-b-2 text-sm font-semibold transition-colors whitespace-nowrap ${
        active
          ? 'border-blue-600 text-blue-700 bg-blue-50/40'
          : 'border-transparent text-slate-500 hover:text-slate-800'
      }`}
    >
      {icon}
      <span>{label}</span>
      {typeof badge === 'number' && badge > 0 && (
        <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold leading-none">
          {badge}
        </span>
      )}
    </button>
  );
}

// ── Inline Confirm Button (iFrame-safe replacement for window.confirm) ──

function ConfirmActionBtn({
  label,
  icon,
  onConfirm,
  className,
  title,
}: {
  label?: string;
  icon: React.ReactNode;
  onConfirm: () => Promise<void> | void;
  className: string;
  title?: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (confirming) {
    return (
      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          disabled={busy}
          onClick={async (e) => {
            e.stopPropagation();
            setBusy(true);
            try {
              await onConfirm();
            } finally {
              setBusy(false);
              setConfirming(false);
            }
          }}
          className="px-2 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition-colors disabled:opacity-60"
        >
          {busy ? 'Borrando…' : 'Confirmar'}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setConfirming(false);
          }}
          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold"
        >
          No
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setConfirming(true);
      }}
      className={className}
      title={title}
    >
      {icon}
      {label && <span>{label}</span>}
    </button>
  );
}

// ── Contacts Tab ──

function ContactsTab({
  contacts,
  loading,
  error,
}: {
  contacts: ContactLog[];
  loading: boolean;
  error: string | null;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleCopyReviewLink = async (log: ContactLog) => {
    const url = getProfessionalReviewUrl(log.professional_id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(log.id);
      setTimeout(() => setCopiedId(null), 3500);
    } catch {
      // ignore clipboard errors
    }
  };

  const getDaysElapsed = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    return Math.floor(diffMs / 86400000);
  };

  const getWaReminderLink = (log: ContactLog) => {
    const ratingUrl = getProfessionalReviewUrl(log.professional_id);
    const isCourse = log.target_type === 'course';
    const targetDesc = isCourse
      ? `el curso '${log.professional_name}'`
      : `el servicio de ${log.professional_name} (${log.professional_profession})`;
    const codeNotice = log.rating_code
      ? `\n\nTu CÓDIGO DE CALIFICACIÓN DE ÚNICO USO es: *${log.rating_code}* (deberás ingresarlo en el enlace para validar tu opinión).`
      : '';
    const text = `Hola ${log.client_name}, pasaron 2 semanas desde que consultaste por ${targetDesc} en TalentoCrux. Te invitamos a compartir tu experiencia y dejar tu calificación en este enlace:\n${ratingUrl}${codeNotice}`;
    const cleanPhone = log.client_phone.replace(/\D/g, '');
    const waPhone = cleanPhone.startsWith('54') ? cleanPhone : `549${cleanPhone}`;
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
  };

  const getMailReminderLink = (log: ContactLog) => {
    const ratingUrl = getProfessionalReviewUrl(log.professional_id);
    const isCourse = log.target_type === 'course';
    const subject = isCourse
      ? `Tu opinión sobre el curso ${log.professional_name} en TalentoCrux`
      : `Tu opinión sobre ${log.professional_name} en TalentoCrux`;
    const codeNotice = log.rating_code
      ? `\n\nTu CÓDIGO DE CALIFICACIÓN DE ÚNICO USO es: ${log.rating_code}\n(Ingresá este código en el formulario para validar tu calificación de forma segura).`
      : '';
    const body = `Hola ${log.client_name},\n\nPasaron 2 semanas desde que consultaste por ${isCourse ? 'el curso ' : ''}${log.professional_name} (${log.professional_profession}) a través de TalentoCrux.\n\nNos gustaría saber cómo fue tu experiencia. Por favor dejanos tu comentario y calificación haciendo clic en el siguiente enlace:\n${ratingUrl}${codeNotice}\n\n¡Muchas gracias!\nEquipo de TalentoCrux`;
    return `mailto:${log.client_email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleRegenerateCode = async (log: ContactLog) => {
    setNotice(null);
    try {
      const newCode = await adminRegenerateContactCode(log.id);
      setNotice({
        type: 'ok',
        text: `Nuevo código generado para ${log.client_name}: ${newCode}`,
      });
    } catch (e) {
      setNotice({
        type: 'err',
        text: e instanceof Error ? e.message : 'Error al generar código',
      });
    }
  };

  const handleReactivateCode = async (log: ContactLog) => {
    setNotice(null);
    try {
      await adminReactivateContactCode(log.id);
      setNotice({
        type: 'ok',
        text: `Código ${log.rating_code} reactivado con éxito para ${log.client_name}.`,
      });
    } catch (e) {
      setNotice({
        type: 'err',
        text: e instanceof Error ? e.message : 'Error al reactivar código',
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Registro de Contactos y Códigos de Calificación ({contacts.length})
          </h2>
          <p className="text-xs text-slate-500">
            Personas que contactaron a profesionales o cursos desde cualquier dispositivo.
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-xs font-semibold ${
            notice.type === 'ok'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="p-1 rounded hover:bg-black/5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
          {error}
        </div>
      ) : contacts.length === 0 ? (
        <div className="text-center py-16 text-sm text-slate-400 bg-white rounded-xl border border-slate-200">
          Aún no se han registrado contactos. Los contactos aparecerán en tiempo real cuando un usuario complete la verificación en el sitio.
        </div>
      ) : (
        <div className="space-y-3">
          {contacts.map((log) => {
            const days = getDaysElapsed(log.created_at);
            const isTwoWeeks = days >= 14;
            const isUsed = log.code_status === 'usado';
            const isCourse = log.target_type === 'course';

            return (
              <div
                key={log.id}
                className={`bg-white rounded-xl border p-4 shadow-sm space-y-3 transition-all ${
                  isTwoWeeks
                    ? 'border-amber-300 ring-1 ring-amber-200'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-slate-900">{log.client_name}</span>
                    <span className="text-xs text-slate-400">contactó a</span>
                    <span className="font-bold text-sm text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 flex items-center gap-1">
                      {isCourse ? <GraduationCap className="w-3.5 h-3.5" /> : null}
                      {log.professional_name} ({log.professional_profession})
                    </span>
                    {isCourse && (
                      <span className="text-[10px] bg-purple-100 text-purple-700 font-bold px-2 py-0.5 rounded">
                        Curso
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isTwoWeeks ? (
                      <span className="px-2.5 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-800 text-[11px] font-bold flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        ¡2 Semanas cumplidas! ({days} días)
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-medium flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        Hace {days === 0 ? 'hoy' : `${days} días`}
                      </span>
                    )}

                    {log.verified ? (
                      <span className="px-2 py-0.5 rounded-full bg-green-50 border border-green-200 text-green-700 text-[10px] font-bold">
                        Verificado
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-400 text-[10px]">
                        Pendiente
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Teléfono / WhatsApp
                    </span>
                    <span className="font-semibold text-slate-700">
                      {log.client_phone || 'No especificado'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Correo Electrónico
                    </span>
                    <span className="font-semibold text-slate-700 truncate block">
                      {log.client_email || 'No especificado'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Fecha de Contacto
                    </span>
                    <span className="text-slate-600">
                      {new Date(log.created_at).toLocaleDateString('es-AR', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div className="bg-white p-2 rounded-md border border-slate-200 flex flex-col justify-between">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Código de Único Uso
                    </span>
                    <div className="flex items-center justify-between gap-1 mt-0.5">
                      <span className="font-mono font-black text-sm text-blue-700 tracking-wider">
                        {log.rating_code || 'TC-PEND'}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          isUsed
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-green-100 text-green-800 border border-green-200'
                        }`}
                      >
                        {isUsed ? 'Usado' : 'Activo'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 text-xs text-blue-900 truncate">
                      <Link2 className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                      <span className="text-[11px] text-slate-500 truncate max-w-xs sm:max-w-md">
                        {getProfessionalReviewUrl(log.professional_id)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleRegenerateCode(log)}
                        className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors"
                        title="Generar un código nuevo para este contacto"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Nuevo código
                      </button>

                      {isUsed && (
                        <button
                          onClick={() => handleReactivateCode(log)}
                          className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 transition-colors"
                          title="Permitir que este código pueda volver a usarse"
                        >
                          <Play className="w-3 h-3" />
                          Reactivar código
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      onClick={() => handleCopyReviewLink(log)}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        copiedId === log.id
                          ? 'bg-green-600 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {copiedId === log.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedId === log.id ? '¡Link copiado!' : 'Copiar link'}
                    </button>

                    {log.client_phone && (
                      <a
                        href={getWaReminderLink(log)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-green-500 hover:bg-green-600 text-white shadow-sm transition-all"
                        title="Enviar recordatorio con código por WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Enviar por WhatsApp
                      </a>
                    )}

                    {log.client_email && (
                      <a
                        href={getMailReminderLink(log)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all border border-blue-200"
                        title="Enviar correo con código pidiendo calificación"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Enviar por Email
                      </a>
                    )}

                    <ConfirmActionBtn
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                      onConfirm={() => adminDeleteContactLog(log.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Eliminar registro"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Professionals Tab ──

function ProfessionalsTab({
  list,
  loading,
  error,
}: {
  list: AdminProfessional[];
  loading: boolean;
  error: string | null;
}) {
  const [editing, setEditing] = useState<AdminProfessional | null>(null);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<string>('Todos');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = filter === 'Todos' ? list : list.filter((p) => p.estado === filter);

  const handleCopyReviewLink = async (p: AdminProfessional) => {
    const url = getProfessionalReviewUrl(p.id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(p.id);
      setTimeout(() => setCopiedId(null), 3500);
    } catch {
      // ignore clipboard errors
    }
  };

  const estadoBadge = (estado: string) => {
    const map: Record<string, string> = {
      Pendiente: 'bg-amber-100 text-amber-700 border-amber-200',
      Aprobado: 'bg-green-100 text-green-700 border-green-200',
      Rechazado: 'bg-red-100 text-red-700 border-red-200',
      Pausado: 'bg-slate-200 text-slate-600 border-slate-300',
    };
    return map[estado] ?? 'bg-slate-100 text-slate-600 border-slate-200';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Profesionales ({list.length})</h2>
          <p className="text-xs text-slate-500">
            Las solicitudes enviadas desde cualquier dispositivo aparecen aquí en tiempo real.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setCreating(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Agregar profesional
          </button>
          <div className="flex gap-1.5 flex-wrap">
            {['Todos', 'Pendiente', 'Aprobado', 'Rechazado', 'Pausado'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  filter === f
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f}
                {f === 'Pendiente' && list.filter((x) => x.estado === 'Pendiente').length > 0
                  ? ` (${list.filter((x) => x.estado === 'Pendiente').length})`
                  : ''}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-sm text-slate-400 bg-white rounded-xl border border-slate-200">
          No hay profesionales en este estado.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:border-slate-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row">
                <div className="w-full sm:w-36 h-36 sm:h-auto flex-shrink-0 bg-slate-100 relative">
                  {p.photo_url ? (
                    <img
                      src={p.photo_url}
                      alt={p.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-slate-300">
                      {p.name.charAt(0)}
                    </div>
                  )}
                  {p.verificado && (
                    <span
                      className="absolute top-2 left-2 bg-green-600 text-white p-1 rounded-full shadow"
                      title="Matriculado verificado"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>

                <div className="flex-1 p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{p.name}</h3>
                      <p className="text-xs text-blue-700 font-semibold">
                        {p.profession} · {p.neighborhood}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Horarios: {p.schedule} | WA: {p.whatsapp}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${estadoBadge(
                        p.estado
                      )}`}
                    >
                      {p.estado}
                    </span>
                  </div>

                  {p.description && (
                    <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                      {p.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                    {p.numero_matricula && (
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold text-[11px] border border-blue-100">
                        Matrícula: {p.numero_matricula}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-[11px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {p.rating_avg.toFixed(1)} ({p.review_count}{' '}
                      {p.review_count === 1 ? 'opinión' : 'opiniones'})
                    </span>
                    <span className="text-[11px] text-slate-400">{p.clicks_contacto} clicks</span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-100 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 text-xs text-blue-900 min-w-0">
                      <Link2 className="w-4 h-4 text-blue-600 flex-shrink-0" />
                      <span className="font-semibold truncate">
                        URL para calificar a las 2 semanas:
                      </span>
                      <code className="text-[11px] bg-white px-2 py-0.5 rounded border border-blue-200 text-blue-700 truncate max-w-[200px] sm:max-w-xs">
                        {getProfessionalReviewUrl(p.id)}
                      </code>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleCopyReviewLink(p)}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          copiedId === p.id
                            ? 'bg-green-600 text-white'
                            : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                        }`}
                      >
                        {copiedId === p.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedId === p.id ? '¡Copiado!' : 'Copiar link'}
                      </button>
                      <a
                        href={getProfessionalReviewUrl(p.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-white border border-blue-200 text-blue-700 hover:bg-blue-50"
                        title="Abrir formulario de calificación"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {p.estado !== 'Aprobado' && (
                      <ActBtn
                        icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                        label="Aprobar"
                        color="green"
                        onClick={() => adminSetProfessionalEstado(p.id, 'Aprobado')}
                      />
                    )}
                    {p.estado !== 'Rechazado' && (
                      <ActBtn
                        icon={<XCircle className="w-3.5 h-3.5" />}
                        label="Rechazar"
                        color="red"
                        onClick={() => adminSetProfessionalEstado(p.id, 'Rechazado')}
                      />
                    )}
                    {p.estado === 'Aprobado' && (
                      <ActBtn
                        icon={<Pause className="w-3.5 h-3.5" />}
                        label="Pausar"
                        color="slate"
                        onClick={() => adminSetProfessionalEstado(p.id, 'Pausado')}
                      />
                    )}
                    {p.estado === 'Pausado' && (
                      <ActBtn
                        icon={<Play className="w-3.5 h-3.5" />}
                        label="Reactivar"
                        color="green"
                        onClick={() => adminSetProfessionalEstado(p.id, 'Aprobado')}
                      />
                    )}
                    <ActBtn
                      icon={<Eye className="w-3.5 h-3.5" />}
                      label="Ver multimedia & docs"
                      color="blue"
                      onClick={() => setEditing(p)}
                    />
                    <ActBtn
                      icon={<Edit3 className="w-3.5 h-3.5" />}
                      label="Editar info"
                      color="slate"
                      onClick={() => setEditing(p)}
                    />
                    <ConfirmActionBtn
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                      label="Eliminar"
                      onConfirm={() => adminDeleteProfessional(p.id)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <EditProfessionalModal
          prof={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {}}
        />
      )}

      {creating && (
        <AdminAddProfessionalModal
          onClose={() => setCreating(false)}
          onCreated={() => setCreating(false)}
        />
      )}
    </div>
  );
}

// ── Admin Direct Add Professional Modal ──

function AdminAddProfessionalModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState('');
  const [profession, setProfession] = useState('');
  const [category, setCategory] = useState<CategoryId>('hogar');
  const [neighborhood, setNeighborhood] = useState('');
  const [schedule, setSchedule] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [dniFrente, setDniFrente] = useState('');
  const [dniDorso, setDniDorso] = useState('');
  const [numeroMatricula, setNumeroMatricula] = useState('');
  const [fotoMatricula, setFotoMatricula] = useState('');
  const [estado, setEstado] = useState<'Aprobado' | 'Pendiente' | 'Pausado'>('Aprobado');
  const [verificado, setVerificado] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await adminCreateProfessional({
        name: name.trim() || undefined,
        profession: profession.trim() || undefined,
        category,
        neighborhood: neighborhood || undefined,
        schedule: schedule.trim() || undefined,
        whatsapp: whatsapp.trim() || undefined,
        description: description.trim() || undefined,
        photo_url: photoUrl || undefined,
        dni_frente_path: dniFrente || undefined,
        dni_dorso_path: dniDorso || undefined,
        numero_matricula: numeroMatricula.trim() || undefined,
        foto_matricula_path: fotoMatricula || undefined,
        estado,
        verificado,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear profesional');
    } finally {
      setSaving(false);
    }
  };

  const cls =
    'w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40';

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between px-5 py-4 bg-slate-900 text-white rounded-t-2xl z-10">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <Plus className="w-5 h-5 text-blue-400" />
              Agregar Profesional desde Admin
            </h3>
            <p className="text-xs text-slate-400">
              Todos los campos son opcionales y se publica directo en la nube.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/80 hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Nombre completo (opcional)">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Juan Pérez"
                className={cls}
              />
            </Field>
            <Field label="Oficio / Profesión (opcional)">
              <input
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                placeholder="Ej: Gasista Matriculado"
                className={cls}
              />
            </Field>
            <Field label="Categoría">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className={cls}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Barrio en CABA (opcional)">
              <select
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className={cls}
              >
                <option value="">Seleccionar barrio (opcional)</option>
                {NEIGHBORHOODS.filter((n) => n !== 'Todos los barrios').map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="WhatsApp de contacto (opcional)">
              <input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="Ej: 5491155551234"
                className={cls}
              />
            </Field>
            <Field label="Horario de atención (opcional)">
              <input
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="Ej: Lun a Vie 8:00 a 18:00"
                className={cls}
              />
            </Field>
          </div>

          <Field label="Descripción de servicios (opcional)">
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalle de trabajos, experiencia o servicios ofrecidos…"
              className={cls}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Número de Matrícula (opcional)">
              <input
                value={numeroMatricula}
                onChange={(e) => setNumeroMatricula(e.target.value)}
                placeholder="Ej: COPIME-12345"
                className={cls}
              />
            </Field>
            <Field label="Estado inicial">
              <select
                value={estado}
                onChange={(e) =>
                  setEstado(e.target.value as 'Aprobado' | 'Pendiente' | 'Pausado')
                }
                className={cls}
              >
                <option value="Aprobado">Aprobado (Visible en el sitio)</option>
                <option value="Pendiente">Pendiente</option>
                <option value="Pausado">Pausado</option>
              </select>
            </Field>
          </div>

          <div className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
            <input
              type="checkbox"
              id="prof-add-verificado"
              checked={verificado}
              onChange={(e) => setVerificado(e.target.checked)}
              className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
            />
            <label
              htmlFor="prof-add-verificado"
              className="text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Marcar perfil con tilde de Verificado
            </label>
          </div>

          <div className="border border-slate-200 bg-slate-50/70 rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
              Multimedia y Documentos (Todos opcionales)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FileUpload
                  label="Foto de Perfil"
                  onChange={(b64) => setPhotoUrl(b64 || '')}
                  required={false}
                />
                <input
                  type="url"
                  value={photoUrl.startsWith('data:') ? '' : photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="O pegar URL de imagen"
                  className="mt-1 w-full text-xs px-2.5 py-1.5 rounded border border-slate-200"
                />
              </div>
              <div>
                <FileUpload
                  label="DNI Frente"
                  onChange={(b64) => setDniFrente(b64 || '')}
                  required={false}
                />
                <input
                  type="url"
                  value={dniFrente.startsWith('data:') ? '' : dniFrente}
                  onChange={(e) => setDniFrente(e.target.value)}
                  placeholder="O pegar URL de imagen"
                  className="mt-1 w-full text-xs px-2.5 py-1.5 rounded border border-slate-200"
                />
              </div>
              <div>
                <FileUpload
                  label="DNI Dorso"
                  onChange={(b64) => setDniDorso(b64 || '')}
                  required={false}
                />
                <input
                  type="url"
                  value={dniDorso.startsWith('data:') ? '' : dniDorso}
                  onChange={(e) => setDniDorso(e.target.value)}
                  placeholder="O pegar URL de imagen"
                  className="mt-1 w-full text-xs px-2.5 py-1.5 rounded border border-slate-200"
                />
              </div>
              <div>
                <FileUpload
                  label="Foto Matrícula"
                  onChange={(b64) => setFotoMatricula(b64 || '')}
                  required={false}
                />
                <input
                  type="url"
                  value={fotoMatricula.startsWith('data:') ? '' : fotoMatricula}
                  onChange={(e) => setFotoMatricula(e.target.value)}
                  placeholder="O pegar URL de imagen"
                  className="mt-1 w-full text-xs px-2.5 py-1.5 rounded border border-slate-200"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow transition-all flex items-center gap-1.5 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Guardar Profesional
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Edit Professional Modal ──

function EditProfessionalModal({
  prof,
  onClose,
  onSaved,
}: {
  prof: AdminProfessional;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: prof.name,
    profession: prof.profession,
    neighborhood: prof.neighborhood,
    schedule: prof.schedule,
    whatsapp: prof.whatsapp,
    description: prof.description,
    category: prof.category,
    numero_matricula: prof.numero_matricula,
    verificado: prof.verificado,
    photo_url: prof.photo_url,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dniFrente, setDniFrente] = useState('');
  const [dniDorso, setDniDorso] = useState('');
  const [matricula, setMatricula] = useState('');
  const [loadingImgs, setLoadingImgs] = useState(true);
  const [activeMedia, setActiveMedia] = useState<string | null>(null);

  useEffect(() => {
    setLoadingImgs(true);
    adminGetProfessionalDocs(prof.id)
      .then((docs) => {
        setDniFrente(docs.dni_frente_path || prof.dni_frente_path || '');
        setDniDorso(docs.dni_dorso_path || prof.dni_dorso_path || '');
        setMatricula(docs.foto_matricula_path || prof.foto_matricula_path || '');
      })
      .catch(() => {
        setDniFrente(prof.dni_frente_path || '');
        setDniDorso(prof.dni_dorso_path || '');
        setMatricula(prof.foto_matricula_path || '');
      })
      .finally(() => setLoadingImgs(false));
  }, [prof]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await adminUpdateProfessional(prof.id, form);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMedia = async (type: ProfessionalMediaType) => {
    try {
      await adminDeleteProfessionalMedia(prof.id, type);
      if (type === 'photo_url') setForm((f) => ({ ...f, photo_url: '' }));
      if (type === 'dni_frente_path') setDniFrente('');
      if (type === 'dni_dorso_path') setDniDorso('');
      if (type === 'foto_matricula_path') setMatricula('');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar multimedia');
    }
  };

  const cls =
    'w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40';

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between px-5 py-4 bg-slate-900 text-white rounded-t-2xl z-10">
          <div>
            <h3 className="text-base font-bold">Revisión de Profesional & Multimedia</h3>
            <p className="text-xs text-slate-400">
              Inspeccioná documentos privados (solo admin), eliminá fotos inadecuadas y editá sus datos
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/80 hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600">
              {error}
            </div>
          )}

          <div className="border border-slate-200 bg-slate-50/60 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-600" />
                Documentación y Fotos Subidas (Auditoría Admin)
              </h4>
              <span className="text-[11px] text-slate-500">
                Podés eliminar fotos de perfil o documentos específicos
              </span>
            </div>
            {loadingImgs ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <PrivateImg
                  label="Foto de Perfil"
                  url={form.photo_url}
                  onClick={() => form.photo_url && setActiveMedia(form.photo_url)}
                  onDelete={() => handleDeleteMedia('photo_url')}
                />
                <PrivateImg
                  label="DNI Frente"
                  url={dniFrente}
                  onClick={() => dniFrente && setActiveMedia(dniFrente)}
                  onDelete={() => handleDeleteMedia('dni_frente_path')}
                />
                <PrivateImg
                  label="DNI Dorso"
                  url={dniDorso}
                  onClick={() => dniDorso && setActiveMedia(dniDorso)}
                  onDelete={() => handleDeleteMedia('dni_dorso_path')}
                />
                <PrivateImg
                  label="Foto Matrícula"
                  url={matricula}
                  onClick={() => matricula && setActiveMedia(matricula)}
                  onDelete={() => handleDeleteMedia('foto_matricula_path')}
                />
              </div>
            )}
            <p className="text-[11px] text-slate-400">
              Hacé clic en cualquier imagen para verla en pantalla completa, o tocá "Borrar" para eliminar ese archivo.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Nombre completo">
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={cls}
              />
            </Field>
            <Field label="Oficio / Profesión">
              <input
                value={form.profession}
                onChange={(e) => setForm({ ...form, profession: e.target.value })}
                className={cls}
              />
            </Field>
            <Field label="Barrio en CABA">
              <input
                value={form.neighborhood}
                onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                className={cls}
              />
            </Field>
            <Field label="Horarios de atención">
              <input
                value={form.schedule}
                onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                className={cls}
              />
            </Field>
            <Field label="WhatsApp (sin 0 ni 15)">
              <input
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                className={cls}
              />
            </Field>
            <Field label="Categoría">
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={cls}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="N° de Matrícula (opcional)">
              <input
                value={form.numero_matricula}
                onChange={(e) => setForm({ ...form, numero_matricula: e.target.value })}
                className={cls}
              />
            </Field>
            <Field label="URL Foto de Perfil">
              <div className="flex gap-1.5">
                <input
                  value={form.photo_url}
                  onChange={(e) => setForm({ ...form, photo_url: e.target.value })}
                  className={cls}
                />
                {form.photo_url && (
                  <button
                    type="button"
                    onClick={() => handleDeleteMedia('photo_url')}
                    className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 text-xs font-semibold flex items-center gap-1 flex-shrink-0"
                    title="Eliminar foto de perfil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Quitar
                  </button>
                )}
              </div>
            </Field>
          </div>

          <Field label="Descripción de servicios">
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className={`${cls} resize-none`}
            />
          </Field>

          <label className="flex items-center gap-2 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={form.verificado}
              onChange={(e) => setForm({ ...form, verificado: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-xs font-bold text-slate-800">
              Marcar como Matriculado / Verificado (muestra la insignia de verificación en su tarjeta)
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-bold hover:bg-blue-800 disabled:opacity-60 flex items-center gap-2 shadow-md"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Guardar cambios
            </button>
          </div>
        </form>
      </div>

      {activeMedia && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80"
          onClick={() => setActiveMedia(null)}
        >
          <div className="relative max-w-3xl max-h-[90vh] overflow-hidden rounded-2xl bg-black">
            <button
              onClick={() => setActiveMedia(null)}
              className="absolute top-3 right-3 p-2 bg-black/60 rounded-full text-white hover:bg-black"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={activeMedia}
              alt="Documento"
              className="max-w-full max-h-[85vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function PrivateImg({
  label,
  url,
  onClick,
  onDelete,
}: {
  label: string;
  url: string;
  onClick?: () => void;
  onDelete?: () => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold text-slate-600 uppercase tracking-wide truncate">
          {label}
        </p>
        {url && onDelete && (
          <ConfirmActionBtn
            icon={<Trash2 className="w-2.5 h-2.5" />}
            label="Borrar"
            onConfirm={onDelete}
            className="text-[10px] text-red-500 hover:text-red-700 flex items-center gap-0.5 hover:underline font-semibold"
            title={`Eliminar ${label}`}
          />
        )}
      </div>
      {url ? (
        <div className="relative group">
          <button
            type="button"
            onClick={onClick}
            className="w-full h-24 rounded-lg border border-slate-200 overflow-hidden hover:border-blue-500 hover:ring-2 hover:ring-blue-200 transition-all bg-white relative block"
          >
            <img src={url} alt={label} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1">
              <Eye className="w-4 h-4" />
            </div>
          </button>
        </div>
      ) : (
        <div className="w-full h-24 rounded-lg border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-300 bg-white p-2 text-center">
          <ImageIcon className="w-5 h-5 mb-1" />
          <span className="text-[9px] text-slate-400">Sin archivo</span>
        </div>
      )}
    </div>
  );
}

// ── Courses Tab ──

function CoursesTab({
  courses,
  loading,
  error,
}: {
  courses: Course[];
  loading: boolean;
  error: string | null;
}) {
  const [editing, setEditing] = useState<Course | null>(null);
  const [creating, setCreating] = useState(false);

  const estadoBadge = (estado?: string) => {
    const s = estado || 'Activo';
    const map: Record<string, string> = {
      Pendiente: 'bg-amber-100 text-amber-700 border-amber-200',
      Activo: 'bg-green-100 text-green-700 border-green-200',
      Pausado: 'bg-slate-200 text-slate-600 border-slate-300',
      Rechazado: 'bg-red-100 text-red-700 border-red-200',
    };
    return map[s] ?? 'bg-slate-100 text-slate-600 border-slate-200';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Cursos y Talleres ({courses.length})
          </h2>
          <p className="text-xs text-slate-500">
            Aprobá, modificá precios o pausá cursos publicados por profesionales en tiempo real.
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          Agregar curso
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
          {error}
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-16 text-sm text-slate-400 bg-white rounded-xl border border-slate-200">
          No hay cursos registrados.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {courses.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-2 hover:border-slate-300 transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{c.nombreCurso}</h3>
                  <p className="text-xs text-blue-700 font-semibold">
                    Instructor: {c.instructor}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${estadoBadge(
                    c.estado
                  )}`}
                >
                  {c.estado || 'Activo'}
                </span>
              </div>

              <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-lg">
                {c.descripcion}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <span className="font-bold text-green-700 text-sm">
                  ${c.precioARS.toLocaleString('es-AR')} ARS
                </span>
                <span className="text-slate-500 text-[11px]">
                  Duración: {c.duracionHoras}
                </span>
              </div>

              <div className="text-[11px] text-slate-400">
                WhatsApp: {c.whatsapp} | Clicks: {c.clicksContacto}
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                {c.estado !== 'Activo' && (
                  <ActBtn
                    icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    label="Activar"
                    color="green"
                    onClick={() => adminSetCourseEstado(c.id, 'Activo')}
                  />
                )}
                {c.estado === 'Activo' && (
                  <ActBtn
                    icon={<Pause className="w-3.5 h-3.5" />}
                    label="Pausar"
                    color="slate"
                    onClick={() => adminSetCourseEstado(c.id, 'Pausado')}
                  />
                )}
                <ActBtn
                  icon={<Edit3 className="w-3.5 h-3.5" />}
                  label="Editar"
                  color="slate"
                  onClick={() => setEditing(c)}
                />
                <ConfirmActionBtn
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                  label="Eliminar"
                  onConfirm={() => adminDeleteCourse(c.id)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <EditCourseModal
          course={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {}}
        />
      )}

      {creating && (
        <AdminAddCourseModal
          onClose={() => setCreating(false)}
          onCreated={() => setCreating(false)}
        />
      )}
    </div>
  );
}

// ── Admin Direct Add Course Modal ──

function AdminAddCourseModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [nombreCurso, setNombreCurso] = useState('');
  const [instructor, setInstructor] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [duracionHoras, setDuracionHoras] = useState('');
  const [precioARS, setPrecioARS] = useState<number | ''>('');
  const [estado, setEstado] = useState<'Activo' | 'Pendiente' | 'Pausado'>('Activo');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await adminCreateCourse({
        nombreCurso: nombreCurso.trim() || undefined,
        instructor: instructor.trim() || undefined,
        whatsapp: whatsapp.trim() || undefined,
        email: email.trim() || undefined,
        descripcion: descripcion.trim() || undefined,
        duracionHoras: duracionHoras.trim() || undefined,
        precioARS: typeof precioARS === 'number' ? precioARS : 0,
        estado,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear curso');
    } finally {
      setSaving(false);
    }
  };

  const cls =
    'w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40';

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between px-5 py-4 bg-slate-900 text-white rounded-t-2xl z-10">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <Plus className="w-5 h-5 text-blue-400" />
              Agregar Curso desde Admin
            </h3>
            <p className="text-xs text-slate-400">
              Todos los campos son opcionales y se sincroniza en la nube.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/80 hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600">
              {error}
            </div>
          )}

          <Field label="Nombre del curso / taller (opcional)">
            <input
              value={nombreCurso}
              onChange={(e) => setNombreCurso(e.target.value)}
              placeholder="Ej: Taller de Electricidad Domiciliaria"
              className={cls}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Instructor (opcional)">
              <input
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
                placeholder="Ej: Carlos Rossi"
                className={cls}
              />
            </Field>
            <Field label="WhatsApp de contacto (opcional)">
              <input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="Ej: 5491155551234"
                className={cls}
              />
            </Field>
            <Field label="Email de contacto (opcional)">
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="instructor@ejemplo.com"
                className={cls}
              />
            </Field>
            <Field label="Duración (opcional)">
              <input
                value={duracionHoras}
                onChange={(e) => setDuracionHoras(e.target.value)}
                placeholder="Ej: 8 horas (4 clases)"
                className={cls}
              />
            </Field>
            <Field label="Precio en ARS (opcional)">
              <input
                type="number"
                value={precioARS}
                onChange={(e) => setPrecioARS(e.target.value ? Number(e.target.value) : '')}
                placeholder="Ej: 25000"
                className={cls}
              />
            </Field>
            <Field label="Estado inicial">
              <select
                value={estado}
                onChange={(e) =>
                  setEstado(e.target.value as 'Activo' | 'Pendiente' | 'Pausado')
                }
                className={cls}
              >
                <option value="Activo">Activo (Visible en cursos)</option>
                <option value="Pendiente">Pendiente</option>
                <option value="Pausado">Pausado</option>
              </select>
            </Field>
          </div>

          <Field label="Descripción del curso (opcional)">
            <textarea
              rows={3}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Temario, requisitos, metodología y lugar o modalidad…"
              className={cls}
            />
          </Field>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow transition-all flex items-center gap-1.5 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Guardar Curso
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditCourseModal({
  course,
  onClose,
  onSaved,
}: {
  course: Course;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    nombreCurso: course.nombreCurso,
    instructor: course.instructor,
    whatsapp: course.whatsapp,
    email: course.email,
    descripcion: course.descripcion,
    duracionHoras: course.duracionHoras,
    precioARS: course.precioARS,
    estado: course.estado || 'Activo',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminUpdateCourse(course.id, form);
      onSaved();
      onClose();
    } catch {
      // handled by error boundary if critical
    } finally {
      setSaving(false);
    }
  };

  const cls =
    'w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40';

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Editar Curso</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <Field label="Nombre del Curso">
            <input
              value={form.nombreCurso}
              onChange={(e) => setForm({ ...form, nombreCurso: e.target.value })}
              className={cls}
              required
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Instructor">
              <input
                value={form.instructor}
                onChange={(e) => setForm({ ...form, instructor: e.target.value })}
                className={cls}
                required
              />
            </Field>
            <Field label="WhatsApp">
              <input
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                className={cls}
                required
              />
            </Field>
            <Field label="Precio ARS ($)">
              <input
                type="number"
                value={form.precioARS}
                onChange={(e) => setForm({ ...form, precioARS: Number(e.target.value) })}
                className={cls}
                required
              />
            </Field>
            <Field label="Duración">
              <input
                value={form.duracionHoras}
                onChange={(e) => setForm({ ...form, duracionHoras: e.target.value })}
                className={cls}
                required
              />
            </Field>
          </div>
          <Field label="Descripción">
            <textarea
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              rows={3}
              className={`${cls} resize-none`}
              required
            />
          </Field>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-blue-700 text-white text-xs font-bold hover:bg-blue-800 disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Guardar cambios
          </button>
        </form>
      </div>
    </div>
  );
}

// ── Ads Tab ──

function AdsTab({
  list,
  loading,
  error,
}: {
  list: AdminAd[];
  loading: boolean;
  error: string | null;
}) {
  const [filter, setFilter] = useState('Todos');
  const [editing, setEditing] = useState<AdminAd | null>(null);
  const [creating, setCreating] = useState(false);

  const filtered = filter === 'Todos' ? list : list.filter((a) => a.estado === filter);

  const estadoBadge = (estado: string) => {
    const map: Record<string, string> = {
      Pendiente: 'bg-amber-100 text-amber-700 border-amber-200',
      Activo: 'bg-green-100 text-green-700 border-green-200',
      Rechazado: 'bg-red-100 text-red-700 border-red-200',
      Pausado: 'bg-slate-200 text-slate-600 border-slate-300',
    };
    return map[estado] ?? 'bg-slate-100 text-slate-600 border-slate-200';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Publicidades y Anuncios ({list.length})
          </h2>
          <p className="text-xs text-slate-500">
            Revisá banners, videos, links y autorizá o pausá anuncios comerciales en tiempo real.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setCreating(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Agregar anuncio
          </button>
          <div className="flex gap-1.5 flex-wrap">
            {['Todos', 'Pendiente', 'Activo', 'Rechazado', 'Pausado'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  filter === f
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f}
                {f === 'Pendiente' && list.filter((x) => x.estado === 'Pendiente').length > 0
                  ? ` (${list.filter((x) => x.estado === 'Pendiente').length})`
                  : ''}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-sm text-slate-400 bg-white rounded-xl border border-slate-200">
          No hay anuncios en este estado.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((ad) => (
            <div
              key={ad.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:border-slate-300 transition-all"
            >
              <div className="flex items-start gap-3 p-4">
                <div className="w-24 h-24 rounded-lg overflow-hidden flex-shrink-0 bg-slate-100 border border-slate-100">
                  {ad.imagen_path ? (
                    <img
                      src={ad.imagen_path}
                      alt={ad.titulo}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-6 h-6 text-slate-300" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{ad.titulo}</h3>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold flex-shrink-0 ${estadoBadge(
                        ad.estado
                      )}`}
                    >
                      {ad.estado}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2">{ad.descripcion}</p>
                  {ad.plan_nombre && (
                    <p className="text-[11px] text-blue-700 font-semibold">
                      Plan: {ad.plan_nombre}
                    </p>
                  )}
                  {ad.link && (
                    <p className="text-[10px] text-slate-400 truncate">Link: {ad.link}</p>
                  )}
                  {ad.link_video && (
                    <p className="text-[10px] text-purple-600 truncate">
                      Video: {ad.link_video}
                    </p>
                  )}
                  <p className="text-[10px] text-slate-400">Clicks: {ad.clicks_contacto}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 px-4 pb-3 pt-1 border-t border-slate-100">
                {ad.estado !== 'Activo' && (
                  <ActBtn
                    icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    label="Activar"
                    color="green"
                    onClick={() => adminSetAdEstado(ad.id, 'Activo')}
                  />
                )}
                {ad.estado !== 'Rechazado' && (
                  <ActBtn
                    icon={<XCircle className="w-3.5 h-3.5" />}
                    label="Rechazar"
                    color="red"
                    onClick={() => adminSetAdEstado(ad.id, 'Rechazado')}
                  />
                )}
                {ad.estado === 'Activo' && (
                  <ActBtn
                    icon={<Pause className="w-3.5 h-3.5" />}
                    label="Pausar"
                    color="slate"
                    onClick={() => adminSetAdEstado(ad.id, 'Pausado')}
                  />
                )}
                {ad.imagen_path && (
                  <>
                    <a
                      href={ad.imagen_path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100"
                    >
                      <Eye className="w-3.5 h-3.5" /> Ver imagen
                    </a>
                    <ConfirmActionBtn
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                      label="Borrar imagen"
                      onConfirm={() => adminDeleteAdMedia(ad.id, 'imagen_path')}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
                      title="Eliminar banner publicitario"
                    />
                  </>
                )}
                {ad.link_video && (
                  <ConfirmActionBtn
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                    label="Borrar video"
                    onConfirm={() => adminDeleteAdMedia(ad.id, 'link_video')}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200"
                    title="Eliminar link de video"
                  />
                )}
                <ActBtn
                  icon={<Edit3 className="w-3.5 h-3.5" />}
                  label="Editar"
                  color="slate"
                  onClick={() => setEditing(ad)}
                />
                <ConfirmActionBtn
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                  label="Eliminar"
                  onConfirm={() => adminDeleteAd(ad.id)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <EditAdModal ad={editing} onClose={() => setEditing(null)} onSaved={() => {}} />
      )}

      {creating && (
        <AdminAddAdModal
          onClose={() => setCreating(false)}
          onCreated={() => setCreating(false)}
        />
      )}
    </div>
  );
}

// ── Admin Direct Add Ad Modal ──

function AdminAddAdModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [planNombre, setPlanNombre] = useState('Plan Básico');
  const [link, setLink] = useState('');
  const [linkVideo, setLinkVideo] = useState('');
  const [imagenPath, setImagenPath] = useState('');
  const [estado, setEstado] = useState<'Activo' | 'Pendiente' | 'Pausado'>('Activo');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await adminCreateAd({
        titulo: titulo.trim() || undefined,
        descripcion: descripcion.trim() || undefined,
        plan_nombre: planNombre || undefined,
        link: link.trim() || undefined,
        link_video: linkVideo.trim() || undefined,
        imagen_path: imagenPath || undefined,
        estado,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear anuncio');
    } finally {
      setSaving(false);
    }
  };

  const cls =
    'w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40';

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between px-5 py-4 bg-slate-900 text-white rounded-t-2xl z-10">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <Plus className="w-5 h-5 text-blue-400" />
              Agregar Anuncio desde Admin
            </h3>
            <p className="text-xs text-slate-400">
              Todos los campos son opcionales y se sincroniza en la nube.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/80 hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600">
              {error}
            </div>
          )}

          <Field label="Título del anuncio (opcional)">
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej: Distribuidora Eléctrica Palermo"
              className={cls}
            />
          </Field>

          <Field label="Descripción publicitaria (opcional)">
            <textarea
              rows={3}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Texto comercial, promociones, descuentos, servicios…"
              className={cls}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Plan publicitario (opcional)">
              <select
                value={planNombre}
                onChange={(e) => setPlanNombre(e.target.value)}
                className={cls}
              >
                <option value="Plan Básico">Plan Básico (15 días)</option>
                <option value="Plan Destacado">Plan Destacado (30 días)</option>
                <option value="Plan Premium">Plan Premium (60 días)</option>
                <option value="Anuncio Directo">Anuncio Directo Admin</option>
              </select>
            </Field>
            <Field label="Estado inicial">
              <select
                value={estado}
                onChange={(e) =>
                  setEstado(e.target.value as 'Activo' | 'Pendiente' | 'Pausado')
                }
                className={cls}
              >
                <option value="Activo">Activo (Visible en banners)</option>
                <option value="Pendiente">Pendiente</option>
                <option value="Pausado">Pausado</option>
              </select>
            </Field>
            <Field label="Enlace de destino / web / WhatsApp (opcional)">
              <input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://miempresa.com o https://wa.me/..."
                className={cls}
              />
            </Field>
            <Field label="Link de Video (YouTube / Vimeo / etc.) (opcional)">
              <input
                value={linkVideo}
                onChange={(e) => setLinkVideo(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className={cls}
              />
            </Field>
          </div>

          <div className="border border-slate-200 bg-slate-50/70 rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
              Banner / Imagen Publicitaria (Opcional)
            </h4>
            <FileUpload
              label="Cargar banner o imagen"
              onChange={(b64) => setImagenPath(b64 || '')}
              required={false}
            />
            <input
              type="url"
              value={imagenPath.startsWith('data:') ? '' : imagenPath}
              onChange={(e) => setImagenPath(e.target.value)}
              placeholder="O pegar URL directa de imagen"
              className="mt-1 w-full text-xs px-2.5 py-1.5 rounded border border-slate-200"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow transition-all flex items-center gap-1.5 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Guardar Anuncio
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditAdModal({
  ad,
  onClose,
  onSaved,
}: {
  ad: AdminAd;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    titulo: ad.titulo,
    descripcion: ad.descripcion,
    link: ad.link,
    link_video: ad.link_video,
    imagen_path: ad.imagen_path,
    plan_nombre: ad.plan_nombre,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminUpdateAd(ad.id, form);
      onSaved();
      onClose();
    } catch {
      // handled
    } finally {
      setSaving(false);
    }
  };

  const cls =
    'w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40';

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Editar Anuncio</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <Field label="Título">
            <input
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              className={cls}
              required
            />
          </Field>
          <Field label="Descripción">
            <textarea
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              rows={2}
              className={`${cls} resize-none`}
              required
            />
          </Field>
          <Field label="URL de Imagen / Banner">
            <div className="flex gap-1.5">
              <input
                value={form.imagen_path}
                onChange={(e) => setForm({ ...form, imagen_path: e.target.value })}
                className={cls}
              />
              {form.imagen_path && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, imagen_path: '' })}
                  className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 text-xs font-semibold flex items-center gap-1 flex-shrink-0"
                  title="Quitar imagen"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Quitar
                </button>
              )}
            </div>
          </Field>
          <Field label="Link de Destino / WhatsApp">
            <input
              value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })}
              className={cls}
            />
          </Field>
          <Field label="Link de Video (YouTube/Vimeo)">
            <div className="flex gap-1.5">
              <input
                value={form.link_video}
                onChange={(e) => setForm({ ...form, link_video: e.target.value })}
                className={cls}
              />
              {form.link_video && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, link_video: '' })}
                  className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 text-xs font-semibold flex items-center gap-1 flex-shrink-0"
                  title="Quitar video"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Quitar
                </button>
              )}
            </div>
          </Field>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-blue-700 text-white text-xs font-bold hover:bg-blue-800 disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Guardar cambios
          </button>
        </form>
      </div>
    </div>
  );
}

// ── Reviews Tab ──

function ReviewsTab({
  list,
  loading,
  error,
}: {
  list: AdminReview[];
  loading: boolean;
  error: string | null;
}) {
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [textFilter, setTextFilter] = useState('');
  const [clientFilter, setClientFilter] = useState('');
  const [targetFilter, setTargetFilter] = useState('Todos');
  const [sentimentFilter, setSentimentFilter] = useState('Todos');
  const [dateFilter, setDateFilter] = useState('Todos');

  const uniqueTargets = useMemo(() => {
    const map = new Map<string, string>();
    list.forEach((r) => {
      if (r.professional_id) {
        map.set(r.professional_id, r.professional_name || r.professional_id);
      }
    });
    return Array.from(map.entries());
  }, [list]);

  const hasActiveFilters =
    statusFilter !== 'Todos' ||
    textFilter.trim() !== '' ||
    clientFilter.trim() !== '' ||
    targetFilter !== 'Todos' ||
    sentimentFilter !== 'Todos' ||
    dateFilter !== 'Todos';

  const resetFilters = () => {
    setStatusFilter('Todos');
    setTextFilter('');
    setClientFilter('');
    setTargetFilter('Todos');
    setSentimentFilter('Todos');
    setDateFilter('Todos');
  };

  const filtered = useMemo(() => {
    return list.filter((r) => {
      if (statusFilter !== 'Todos' && r.estado !== statusFilter) return false;
      if (textFilter.trim()) {
        const q = textFilter.toLowerCase().trim();
        if (!(r.comment || '').toLowerCase().includes(q)) return false;
      }
      if (clientFilter.trim()) {
        const q = clientFilter.toLowerCase().trim();
        if (!(r.client_name || '').toLowerCase().includes(q)) return false;
      }
      if (targetFilter !== 'Todos') {
        if (r.professional_id !== targetFilter && r.professional_name !== targetFilter)
          return false;
      }
      if (sentimentFilter === 'Buenas' && r.rating < 4) return false;
      if (sentimentFilter === 'Regulares' && r.rating !== 3) return false;
      if (sentimentFilter === 'Malas' && r.rating > 2) return false;
      if (
        ['5', '4', '3', '2', '1'].includes(sentimentFilter) &&
        r.rating !== Number(sentimentFilter)
      )
        return false;
      if (dateFilter !== 'Todos') {
        const days = (Date.now() - new Date(r.created_at).getTime()) / 86400000;
        if (dateFilter === '7d' && days > 7) return false;
        if (dateFilter === '30d' && days > 30) return false;
        if (dateFilter === '90d' && days > 90) return false;
      }
      return true;
    });
  }, [list, statusFilter, textFilter, clientFilter, targetFilter, sentimentFilter, dateFilter]);

  const estadoBadge = (estado: string) => {
    const map: Record<string, string> = {
      Pendiente: 'bg-amber-100 text-amber-700 border-amber-200',
      Aprobado: 'bg-green-100 text-green-700 border-green-200',
      Rechazado: 'bg-red-100 text-red-700 border-red-200',
      Oculto: 'bg-slate-200 text-slate-600 border-slate-300',
    };
    return map[estado] ?? 'bg-slate-100 text-slate-600 border-slate-200';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Opiniones y Calificaciones ({list.length})
          </h2>
          <p className="text-xs text-slate-500">
            Filtra por cliente, profesional o curso, sentimientos, palabras y fecha.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="flex items-center gap-1 text-xs text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg border border-blue-200 font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Limpiar filtros
            </button>
          )}
          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1.5 rounded-lg border border-slate-200">
            Mostrando {filtered.length} de {list.length}
          </span>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
          <Filter className="w-4 h-4 text-blue-600" />
          Filtros de búsqueda avanzada
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-slate-600 font-semibold mb-1">
              Palabras en el comentario
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={textFilter}
                onChange={(e) => setTextFilter(e.target.value)}
                placeholder="Ej: puntual, tablero, excelente…"
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">
              Persona que lo escribió
            </label>
            <div className="relative">
              <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={clientFilter}
                onChange={(e) => setClientFilter(e.target.value)}
                placeholder="Ej: Luciana, Fernando, Silva…"
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">
              Profesional o Curso
            </label>
            <select
              value={targetFilter}
              onChange={(e) => setTargetFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40 bg-white"
            >
              <option value="Todos">Todos los profesionales y cursos</option>
              {uniqueTargets.map(([id, name]) => (
                <option key={id} value={id}>
                  {id.startsWith('course-') ? `[Curso] ${name}` : `[Prof] ${name}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">
              Calificación / Sentimiento
            </label>
            <select
              value={sentimentFilter}
              onChange={(e) => setSentimentFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40 bg-white"
            >
              <option value="Todos">Todas las calificaciones</option>
              <option value="Buenas">Buenas opiniones (4 y 5 ★)</option>
              <option value="Regulares">Regulares (3 ★)</option>
              <option value="Malas">Malas opiniones (1 y 2 ★)</option>
              <option value="5">Solo 5 Estrellas ★★★★★</option>
              <option value="4">Solo 4 Estrellas ★★★★☆</option>
              <option value="3">Solo 3 Estrellas ★★★☆☆</option>
              <option value="2">Solo 2 Estrellas ★★☆☆☆</option>
              <option value="1">Solo 1 Estrella ★☆☆☆☆</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">Fecha</label>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40 bg-white"
            >
              <option value="Todos">Todas las fechas</option>
              <option value="7d">Últimos 7 días</option>
              <option value="30d">Últimos 30 días</option>
              <option value="90d">Últimos 90 días</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">
              Estado de moderación
            </label>
            <div className="flex gap-1 flex-wrap">
              {['Todos', 'Pendiente', 'Aprobado', 'Rechazado', 'Oculto'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors ${
                    statusFilter === f
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-sm text-slate-400 bg-white rounded-xl border border-slate-200 space-y-2">
          <p className="font-semibold text-slate-600">
            No se encontraron opiniones con los filtros seleccionados.
          </p>
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="text-xs text-blue-700 underline font-semibold"
            >
              Restablecer todos los filtros
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((r) => {
            const isCourse =
              r.target_type === 'course' ||
              (r.professional_id && r.professional_id.startsWith('course-'));
            return (
              <div
                key={r.id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 hover:border-slate-300 transition-all space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < r.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-slate-200 text-slate-200'
                          }`}
                        />
                      ))}
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${estadoBadge(
                        r.estado
                      )}`}
                    >
                      {r.estado}
                    </span>

                    <span className="font-bold text-xs text-slate-900">
                      {r.client_name || 'Cliente'}
                    </span>

                    <span className="text-xs text-slate-400">calificó a</span>

                    <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 flex items-center gap-1">
                      {isCourse ? <GraduationCap className="w-3 h-3" /> : null}
                      {r.professional_name || r.professional_id}
                    </span>

                    {r.rating_code && (
                      <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                        Código: {r.rating_code}
                      </span>
                    )}
                  </div>

                  <span className="text-[10px] text-slate-400">
                    {new Date(r.created_at).toLocaleDateString('es-AR', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                {r.comment && (
                  <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg leading-relaxed border border-slate-100">
                    "{r.comment}"
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100">
                  {r.estado !== 'Aprobado' && (
                    <ActBtn
                      icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      label="Aprobar"
                      color="green"
                      onClick={() => adminSetReviewEstado(r.id, 'Aprobado')}
                    />
                  )}
                  {r.estado !== 'Rechazado' && (
                    <ActBtn
                      icon={<XCircle className="w-3.5 h-3.5" />}
                      label="Rechazar"
                      color="red"
                      onClick={() => adminSetReviewEstado(r.id, 'Rechazado')}
                    />
                  )}
                  {r.estado !== 'Oculto' && (
                    <ActBtn
                      icon={<Eye className="w-3.5 h-3.5" />}
                      label="Ocultar"
                      color="slate"
                      onClick={() => adminSetReviewEstado(r.id, 'Oculto')}
                    />
                  )}
                  <ConfirmActionBtn
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                    label="Eliminar"
                    onConfirm={() => adminDeleteReview(r.id)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Admin Team Tab (Multi-Admin Allowlist & Hosting Guide) ──

function AdminTeamTab({
  list,
  loading,
  error,
  primaryEmail,
}: {
  list: AdminEmailEntry[];
  loading: boolean;
  error: string | null;
  primaryEmail: string;
}) {
  const [newEmail, setNewEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);

  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

  const handleAddEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSaving(true);
    try {
      await adminAddAdminEmail(newEmail);
      setNotice({
        type: 'success',
        text: `Se autorizó a ${newEmail.trim().toLowerCase()} para ingresar al Panel Admin.`,
      });
      setNewEmail('');
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo agregar el correo',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyHost = async () => {
    if (!currentHost) return;
    try {
      await navigator.clipboard.writeText(currentHost);
      setCopiedHost(true);
      setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Equipo Administrador y Dominios</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Autorizá otros correos electrónicos para administrar TalentoCrux con Google o con Email y contraseña.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div
          className={`flex items-start gap-2 p-3 rounded-lg border text-xs ${
            notice.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Primary admin card */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-slate-900">{primaryEmail}</p>
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                Administrador principal
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Acceso permanente y único habilitado para agregar o quitar otros administradores.
            </p>
          </div>
        </div>
      </div>

      {/* Add new admin email */}
      <form
        onSubmit={handleAddEmail}
        className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-sm"
      >
        <h3 className="text-sm font-bold text-slate-900">Autorizar nuevo correo administrador</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Ej: socio@gmail.com"
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Autorizar correo
          </button>
        </div>
        <p className="text-[11px] text-slate-500">
          Luego esa persona podrá entrar con <strong>Google</strong> o usando la pestaña <strong>Activar clave</strong> con ese mismo correo verificado.
        </p>
      </form>

      {/* Authorized secondary admins list */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Correos autorizados ({list.length})
          </h3>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
          </div>
        ) : list.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Todavía no agregaste otros correos administradores.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {list.map((entry) => (
              <div
                key={entry.email}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">{entry.email}</p>
                  <p className="text-[11px] text-slate-400">
                    Autorizado por {entry.added_by} ·{' '}
                    {new Date(entry.created_at).toLocaleDateString('es-AR')}
                  </p>
                </div>
                <ConfirmActionBtn
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                  label="Revocar"
                  onConfirm={() => adminRemoveAdminEmail(entry.email)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Firebase Console checklist for Netlify / Vercel */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5 text-xs text-amber-900">
        <p className="font-bold">Configuración única en Firebase Console (Netlify / Vercel)</p>
        <ol className="list-decimal pl-4 space-y-1.5 text-amber-800 leading-relaxed">
          <li>
            Para <strong>Ingresar con Google</strong> desde un sitio externo, agregá el dominio de Netlify o Vercel en{' '}
            <strong>Firebase Console → Authentication → Settings → Authorized domains</strong> (proyecto{' '}
            <code className="font-mono font-bold">dulcet-safeguard-44cnq</code>).
          </li>
          <li>
            Para <strong>Email y contraseña</strong>, activá el proveedor en{' '}
            <strong>Firebase Console → Authentication → Sign-in method → Email/Password</strong>.
          </li>
        </ol>
        {currentHost && (
          <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-amber-200">
            <span className="text-[11px] text-slate-600 truncate">
              Dominio actual: <strong className="font-mono text-slate-900">{currentHost}</strong>
            </span>
            <button
              type="button"
              onClick={handleCopyHost}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-bold flex-shrink-0"
            >
              {copiedHost ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copiedHost ? 'Copiado' : 'Copiar dominio'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Helpers ──

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
      {children}
    </div>
  );
}

function ActBtn({
  icon,
  label,
  color,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  color: 'green' | 'red' | 'slate' | 'blue';
  onClick: () => void;
}) {
  const colors: Record<string, string> = {
    green: 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200',
    red: 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200',
    slate: 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200',
    blue: 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200',
  };
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${colors[color]}`}
    >
      {icon} {label}
    </button>
  );
}
