import React, { useState } from 'react';
import {
  X,
  Cloud,
  CloudCheck,
  LogOut,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  Database,
  User as UserIcon,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { loginWithGoogle, logoutUser, saveCollectionToFirestore } from '../firebase';

interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: FirebaseUser | null;
  collectedIds: string[];
  onNotification: (msg: string) => void;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  isOpen,
  onClose,
  user,
  collectedIds,
  onNotification,
}) => {
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  if (!isOpen) return null;

  const handleLogin = async () => {
    try {
      setLoading(true);
      const loggedUser = await loginWithGoogle();
      if (loggedUser) {
        // Immediately sync current collected items to user's Firestore document
        await saveCollectionToFirestore(loggedUser.uid, collectedIds);
        onNotification(`Selamat datang, ${loggedUser.displayName || 'Explorer'}! Koleksi berhasil disinkronkan ke Firebase.`);
      }
    } catch (err: unknown) {
      console.error(err);
      onNotification('Gagal masuk dengan Google. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      setLoading(true);
      await logoutUser();
      onNotification('Berhasil keluar dari akun Firebase. Progres tetap tersimpan di browser lokal.');
    } catch (err: unknown) {
      console.error(err);
      onNotification('Gagal keluar. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualSync = async () => {
    if (!user) return;
    try {
      setSyncing(true);
      await saveCollectionToFirestore(user.uid, collectedIds);
      onNotification('Data koleksi berhasil disinkronkan ke cloud Firestore!');
    } catch (err: unknown) {
      console.error(err);
      onNotification('Gagal menyinkronkan data.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-md bg-neutral-900/95 border border-amber-500/30 rounded-2xl p-6 shadow-2xl text-neutral-100 flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-amber-200">Firebase Cloud Sync</h3>
              <p className="text-xs text-neutral-400">Penyimpanan Progres Lintas Perangkat</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        {user ? (
          <div className="flex flex-col gap-3 p-4 rounded-xl bg-neutral-800/60 border border-white/10">
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  className="w-12 h-12 rounded-full border border-amber-400/40 object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-amber-600/30 border border-amber-400/40 flex items-center justify-center text-amber-300 font-bold text-lg">
                  {user.displayName ? user.displayName[0].toUpperCase() : <UserIcon className="w-6 h-6" />}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-neutral-100 truncate">
                    {user.displayName || 'Beach Explorer'}
                  </h4>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    <CloudCheck className="w-3 h-3" /> Aktif
                  </span>
                </div>
                <p className="text-xs text-neutral-400 truncate">{user.email}</p>
                <p className="text-[11px] text-amber-300/80 mt-0.5">
                  UID: <span className="font-mono text-[10px]">{user.uid.slice(0, 10)}...</span>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs">
              <span className="text-neutral-400">Total Koleksi Tersinkron:</span>
              <span className="font-semibold text-amber-300">{collectedIds.length} / 25 Item</span>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-1">
              <button
                onClick={handleManualSync}
                disabled={syncing}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/30 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Sinkron...' : 'Sinkronkan'}</span>
              </button>
              <button
                onClick={handleLogout}
                disabled={loading}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-red-950/30 hover:bg-red-900/40 text-red-300 border border-red-500/30 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 p-4 rounded-xl bg-neutral-800/60 border border-white/10">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400">
                <Cloud className="w-5 h-5" />
              </div>
              <div className="text-xs text-neutral-300 leading-relaxed">
                <p className="font-medium text-neutral-200 mb-1">Simpan Progres ke Firebase Cloud</p>
                Masuk dengan akun Google untuk mengamankan 20 kerang dan 5 batu unik yang telah kamu temukan di pantai, agar tidak hilang saat mengganti perangkat atau membersihkan browser.
              </div>
            </div>

            <button
              onClick={handleLogin}
              disabled={loading}
              className="flex items-center justify-center gap-2.5 w-full py-2.5 px-4 rounded-xl bg-white hover:bg-neutral-100 text-neutral-900 font-semibold text-xs shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer mt-1"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                />
              </svg>
              <span>{loading ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
            </button>
          </div>
        )}

        {/* Feature Highlights */}
        <div className="space-y-2 text-[11px] text-neutral-400 bg-neutral-950/40 p-3 rounded-xl border border-white/5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Database Firestore Enterprise Terenkripsi & Terproteksi Rule</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Sinkronisasi otomatis setiap kali menemukan kerang / batu baru</span>
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-medium text-xs transition-colors cursor-pointer"
        >
          Tutup
        </button>
      </div>
    </div>
  );
};
