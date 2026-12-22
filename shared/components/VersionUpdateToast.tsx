import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, Sparkles } from 'lucide-react';

const CHECK_INTERVAL_MS = 60_000;
const INITIAL_DELAY_MS = 12_000;
const FOCUS_THROTTLE_MS = 20_000;

interface VersionManifest {
  buildId?: string;
  builtAt?: string;
}

/**
 * Monitora /version.json gerado automaticamente em cada build de produção.
 * Quando um novo deploy entra no ar, exibe um toast persistente no topo da tela
 * acima de todos os elementos para o usuário atualizar com 1 clique.
 */
export const VersionUpdateToast: React.FC = () => {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [reloading, setReloading] = useState(false);
  const lastCheckRef = useRef<number>(0);

  const checkForNewVersion = useCallback(async (force = false) => {
    if (import.meta.env.DEV) return;
    if (typeof __RUNA_BUILD_ID__ !== 'string' || !__RUNA_BUILD_ID__) return;

    const now = Date.now();
    if (!force && now - lastCheckRef.current < FOCUS_THROTTLE_MS) return;
    lastCheckRef.current = now;

    try {
      const response = await fetch(`/version.json?t=${now}`, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
        },
      });

      if (!response.ok) return;
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) return;

      const data = (await response.json()) as VersionManifest;
      if (data?.buildId && data.buildId !== __RUNA_BUILD_ID__) {
        setUpdateAvailable(true);
      }
    } catch {
      // Silencioso em quedas temporárias de rede
    }
  }, []);

  useEffect(() => {
    if (import.meta.env.DEV) return;

    const initialTimer = window.setTimeout(() => {
      void checkForNewVersion(true);
    }, INITIAL_DELAY_MS);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkForNewVersion(false);
      }
    }, CHECK_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkForNewVersion(false);
      }
    };

    const handleFocus = () => {
      void checkForNewVersion(false);
    };

    // Erro nativo do Vite quando um chunk antigo foi substituído por um novo deploy
    const handleVitePreloadError = () => {
      setUpdateAvailable(true);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('vite:preloadError', handleVitePreloadError);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('vite:preloadError', handleVitePreloadError);
    };
  }, [checkForNewVersion]);

  const handleRefresh = async () => {
    setReloading(true);
    try {
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((key) => window.caches.delete(key)));
      }
    } catch {
      // Ignora caso Cache API não esteja acessível
    }
    window.location.reload();
  };

  return (
    <AnimatePresence>
      {updateAvailable && (
        <div className="no-print fixed inset-x-0 top-3 z-[9999] flex justify-center px-3 pointer-events-none">
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="w-full max-w-xl pointer-events-auto"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-[14px] border-[1.5px] border-ink-primary dark:border-paper bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary shadow-2xl">
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div className="p-2 rounded-[10px] bg-paper/15 dark:bg-ink-primary/10 shrink-0">
                  <Sparkles size={16} />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em]">
                    Nova versão do Runa disponível
                  </p>
                  <p className="text-xs opacity-80 leading-snug">
                    Atualize a página para aplicar as melhorias mais recentes e evitar instabilidades.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={reloading}
                onClick={handleRefresh}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-paper text-ink-primary dark:bg-ink-primary dark:text-paper font-mono text-[10px] font-bold uppercase tracking-[0.14em] hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer shrink-0"
              >
                <RefreshCw size={12} className={reloading ? 'animate-spin' : ''} />
                <span>{reloading ? 'Atualizando...' : 'Atualizar agora'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default VersionUpdateToast;
