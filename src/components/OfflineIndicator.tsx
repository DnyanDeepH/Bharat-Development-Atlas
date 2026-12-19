import { useEffect, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export default function OfflineIndicator() {
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [justReconnected, setJustReconnected] = useState<boolean>(false);

  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
      setJustReconnected(false);
    };
    const handleOnline = () => {
      setIsOffline(false);
      setJustReconnected(true);
      window.setTimeout(() => setJustReconnected(false), 3200);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return (
    <AnimatePresence>
      {(isOffline || justReconnected) && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`fixed bottom-5 left-5 z-50 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium shadow-lg border ${
            isOffline
              ? 'bg-slate-950 text-amber-300 border-amber-500/40'
              : 'bg-slate-950 text-emerald-300 border-emerald-500/40'
          }`}
        >
          {isOffline ? (
            <>
              <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Offline mode — showing cached atlas data</span>
            </>
          ) : (
            <>
              <Wifi className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Back online — live updates restored</span>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
