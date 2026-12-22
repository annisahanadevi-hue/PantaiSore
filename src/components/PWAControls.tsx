import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWA';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'panel';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={
          variant === 'panel'
            ? 'w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer'
            : 'flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
        title="Pasang aplikasi agar bisa dimainkan secara offline"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Pasang Offline</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'panel'
              ? 'w-full py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-amber-200 border border-amber-500/30 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer'
              : 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-neutral-900/80 hover:bg-neutral-800 text-amber-200 border border-amber-500/30 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer'
          }
          title="Cara pasang di iPhone / iPad"
        >
          <Smartphone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Pasang iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-neutral-900 border border-amber-500/40 p-5 shadow-2xl text-neutral-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold text-amber-200">
                  Pasang di iPhone / iPad
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-lg bg-neutral-800 text-neutral-300 hover:text-white cursor-pointer"
                  aria-label="Tutup panduan"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-xs text-neutral-300 list-decimal list-inside">
                <li>
                  Ketuk tombol <strong className="text-amber-200">Bagikan (Share)</strong> di bilah
                  Safari.
                </li>
                <li>
                  Gulir ke bawah lalu pilih{' '}
                  <strong className="text-amber-200">Tambahkan ke Layar Utama</strong>.
                </li>
                <li>Buka dari layar utama untuk bermain penuh tanpa internet.</li>
              </ol>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full py-2 rounded-xl bg-amber-500 text-neutral-950 font-semibold text-xs cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-xl bg-neutral-900/95 border border-amber-500/50 px-3 py-2 text-xs font-medium text-amber-200 shadow-lg pointer-events-none"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span className="whitespace-nowrap">Mode Offline · Aset Lokal Aktif</span>
    </div>
  );
};
