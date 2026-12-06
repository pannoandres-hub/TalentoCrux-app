import { useState } from 'react';
import { Download, Share, Smartphone, X, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'admin' | 'admin-card';
  className?: string;
}

export function PWAInstallButton({ variant = 'header', className }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAdminEntry, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Ocultar automáticamente si ya se está ejecutando como app instalada (standalone)
  if (isInstalled) {
    return null;
  }

  const handleAdminRedirect = () => {
    window.location.assign('/admin.html');
  };

  if (variant === 'admin-card') {
    return (
      <>
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-blue-400 flex items-center justify-center flex-shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800">Usar como App en tu celular</p>
              <p className="text-[11px] text-slate-500 leading-snug">
                Instalá <strong>Crux Admin</strong> en tu pantalla de inicio y mantené tu sesión abierta.
              </p>
            </div>
          </div>

          {!isAdminEntry ? (
            <button
              type="button"
              onClick={handleAdminRedirect}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 flex-shrink-0 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Preparar App
            </button>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 flex-shrink-0 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Instalar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 flex-shrink-0 transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Cómo instalar
            </button>
          )}
        </div>
        {showGuide && <InstallGuideModal isIOS={isIOS} isAdmin onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  if (variant === 'admin') {
    const onClickAction = !isAdminEntry
      ? handleAdminRedirect
      : isInstallable
      ? () => void install()
      : () => setShowGuide(true);

    return (
      <>
        <button
          type="button"
          onClick={onClickAction}
          title="Instalar Panel Admin como App en tu dispositivo"
          className={
            className ??
            'flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors'
          }
        >
          <Smartphone className="w-4 h-4" />
          <span className="hidden sm:inline">
            {!isAdminEntry ? 'Modo App' : 'Instalar App'}
          </span>
        </button>
        {showGuide && <InstallGuideModal isIOS={isIOS} isAdmin onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  // Header variant (public TalentoCrux app)
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          className ??
          'flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition-colors'
        }
      >
        <Download className="w-4 h-4 text-blue-700" />
        <span className="hidden sm:inline">Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={
            className ??
            'flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors'
          }
        >
          <Share className="w-3.5 h-3.5 text-blue-700" />
          <span className="hidden sm:inline">Instalar App</span>
        </button>
        {showGuide && <InstallGuideModal isIOS isAdmin={false} onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  return null;
}

function InstallGuideModal({
  isIOS,
  isAdmin,
  onClose,
}: {
  isIOS: boolean;
  isAdmin: boolean;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-blue-400" />
            <h3 className="text-sm font-bold">
              {isAdmin ? 'Instalar Crux Admin en el celu' : 'Instalar TalentoCrux en el celu'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-slate-600">
          {isIOS ? (
            <div className="space-y-2.5">
              <p className="font-bold text-slate-900">En iPhone / iPad (Safari):</p>
              <ol className="list-decimal pl-4 space-y-2 leading-relaxed">
                <li>
                  Asegurate de estar abriendo esta página desde <strong>Safari</strong> (no desde el navegador interno de WhatsApp o Instagram).
                </li>
                <li>
                  Tocá el botón <strong>Compartir</strong> (el cuadrado con una flecha hacia arriba en la barra inferior).
                </li>
                <li>
                  Deslizá hacia abajo y elegí <strong>Agregar a inicio</strong> (<em>Add to Home Screen</em>).
                </li>
                <li>
                  Tocá <strong>Agregar</strong> arriba a la derecha.
                </li>
              </ol>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="font-bold text-slate-900">En Android (Chrome / Edge):</p>
              <ol className="list-decimal pl-4 space-y-2 leading-relaxed">
                <li>
                  Abrí esta dirección en <strong>Google Chrome</strong> (si la abriste desde WhatsApp, tocá los tres puntos y elegí <em>Abrir en Chrome</em>).
                </li>
                <li>
                  Tocá el menú <strong>⋮</strong> (arriba a la derecha).
                </li>
                <li>
                  Elegí <strong>Instalar aplicación</strong> o <strong>Agregar a la pantalla principal</strong>.
                </li>
              </ol>
            </div>
          )}

          {isAdmin && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                Al abrir la app instalada desde el ícono de tu celular, entrás directo al Panel Admin y tu sesión queda guardada hasta que cierres sesión.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
