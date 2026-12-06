import { StrictMode, Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { AlertCircle } from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';
import { AdminPanel } from '@/components/AdminPanel';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import './index.css';

registerSW({ immediate: true });

class AdminErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('Admin app initialization error:', error);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <h1 className="text-lg font-bold text-slate-900 mb-2">
              No se pudo cargar el Panel Admin
            </h1>
            <p className="text-sm text-slate-500 mb-1">{this.state.error.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
            >
              Recargar panel
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AdminErrorBoundary>
      <AdminPanel />
      <OfflineIndicator />
    </AdminErrorBoundary>
  </StrictMode>
);
