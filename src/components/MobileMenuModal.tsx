/**
 * MobileMenuModal - Compact, elegant mobile drawer menu for Sunset Beach VR
 * Consolidates all controls into a clean, non-intrusive mobile interface.
 */
import React from 'react';
import {
  X,
  Compass,
  BookOpen,
  Trophy,
  Coffee,
  Eye,
  User,
  Volume2,
  VolumeX,
  Camera,
  Glasses,
  Sliders,
  MapPin,
  Sparkles,
  Cloud,
  CloudCheck,
  Layers,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';

interface MobileMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  // 1. Walk Controls
  onActivateWalk: () => void;
  // 2. Shell Collection
  onOpenCollection: () => void;
  collectedCount: number;
  totalShells: number;
  // 3. Sitting
  isSitting: boolean;
  onToggleSit: () => void;
  // 4. Perspective
  isThirdPerson: boolean;
  onTogglePerspective: () => void;
  // 5. Settings
  isMuted: boolean;
  onToggleMute: () => void;
  lookSensitivity: number;
  onChangeSensitivity: (val: number) => void;
  // Quick Viewspots
  onSelectViewSpot: (spotId: string) => void;
  // Photo & VR
  onTakeSnapshot: () => void;
  onTriggerVR: () => void;
  isVrSupported: boolean;
  // Firebase Cloud Sync
  firebaseUser?: FirebaseUser | null;
  onOpenCloudSync?: () => void;
  // Admin Character Manager
  onOpenAdmin?: () => void;
  // Environment 3D Manager (.GLB)
  onOpenEnvironmentManager?: () => void;
}

export const MobileMenuModal: React.FC<MobileMenuModalProps> = ({
  isOpen,
  onClose,
  onActivateWalk,
  onOpenCollection,
  collectedCount,
  totalShells,
  isSitting,
  onToggleSit,
  isThirdPerson,
  onTogglePerspective,
  isMuted,
  onToggleMute,
  lookSensitivity,
  onChangeSensitivity,
  onSelectViewSpot,
  onTakeSnapshot,
  onTriggerVR,
  isVrSupported,
  firebaseUser,
  onOpenCloudSync,
  onOpenAdmin,
  onOpenEnvironmentManager,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-neutral-950/75 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-md max-h-[90vh] flex flex-col bg-neutral-900/95 border border-amber-500/30 rounded-3xl shadow-2xl overflow-hidden text-neutral-100 animate-in zoom-in-95 duration-200"
        style={{
          paddingTop: 'max(16px, env(safe-area-inset-top))',
          paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-amber-400/60 shadow-sm shrink-0 bg-amber-950/40">
              <img
                src="./assets/aistudio/Petualangan_Pantai_Saat_Senja_3b752ed4.png"
                alt="Beach Explorer Logo"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-serif-display font-bold text-amber-300 leading-tight">
                Beach Explorer
              </span>
              <span className="text-[10px] text-amber-200/60 font-light leading-none">
                Menu Penjelajahan · Sunset Beach
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            aria-label="Tutup Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 space-y-3.5 overflow-y-auto overscroll-contain">
          {/* 1. KONTROL UTAMA: BERJALAN & DUDUK & PERSPEKTIF */}
          <div className="grid grid-cols-2 gap-2">
            {/* Berjalan (Walk) */}
            <button
              onClick={() => {
                onActivateWalk();
                onClose();
              }}
              className="flex flex-col items-start p-3 rounded-2xl bg-gradient-to-br from-amber-950/40 to-neutral-800/80 border border-amber-500/30 hover:border-amber-400 transition-all text-left shadow-sm active:scale-[0.98]"
            >
              <div className="flex items-center justify-between w-full mb-1">
                <Compass className="w-4 h-4 text-amber-400" />
                <span className="text-[10px] font-semibold uppercase text-amber-300 tracking-wider bg-amber-500/20 px-1.5 py-0.5 rounded-full">
                  Joystick
                </span>
              </div>
              <span className="text-xs font-semibold text-neutral-100">Berjalan</span>
              <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                Kontrol joystick 4 arah
              </span>
            </button>

            {/* Duduk Santai */}
            <button
              onClick={() => {
                onToggleSit();
                onClose();
              }}
              className={`flex flex-col items-start p-3 rounded-2xl border transition-all text-left shadow-sm active:scale-[0.98] ${
                isSitting
                  ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                  : 'bg-neutral-800/60 border-white/10 text-neutral-200 hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <Coffee className="w-4 h-4 text-amber-400" />
                <span className="text-[10px] font-semibold text-amber-300">
                  {isSitting ? 'Duduk' : 'Santai'}
                </span>
              </div>
              <span className="text-xs font-semibold">
                {isSitting ? 'Berdiri' : 'Duduk Santai'}
              </span>
              <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                {isSitting ? 'Kembali berjalan' : 'Nikmati sunset'}
              </span>
            </button>

            {/* Sudut Pandang (1st vs 3rd Person) */}
            <button
              onClick={onTogglePerspective}
              className={`flex flex-col items-start p-3 rounded-2xl border transition-all text-left shadow-sm active:scale-[0.98] ${
                isThirdPerson
                  ? 'bg-amber-950/30 border-amber-400/40 text-amber-200'
                  : 'bg-neutral-800/60 border-white/10 text-neutral-200 hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                {isThirdPerson ? (
                  <User className="w-4 h-4 text-amber-400" />
                ) : (
                  <Eye className="w-4 h-4 text-amber-400" />
                )}
                <span className="text-[10px] font-semibold text-amber-300">
                  {isThirdPerson ? '3rd Person' : '1st Person'}
                </span>
              </div>
              <span className="text-xs font-semibold">Sudut Pandang</span>
              <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                {isThirdPerson ? 'Melihat tubuh karakter' : 'Pandangan mata sendiri'}
              </span>
            </button>

            {/* Suara Ombak */}
            <button
              onClick={onToggleMute}
              className={`flex flex-col items-start p-3 rounded-2xl border transition-all text-left shadow-sm active:scale-[0.98] ${
                isMuted
                  ? 'bg-red-950/30 border-red-500/30 text-red-200'
                  : 'bg-neutral-800/60 border-white/10 text-neutral-200'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-red-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-amber-400" />
                )}
                <span className="text-[10px] font-semibold text-neutral-300">
                  {isMuted ? 'Mute' : 'Aktif'}
                </span>
              </div>
              <span className="text-xs font-semibold">Suara Pantai</span>
              <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                {isMuted ? 'Buka suara deburan' : 'Ombak & angin sore'}
              </span>
            </button>
          </div>

          {/* 2. KOLEKSI KERANG & BATU UNIK (SIDE QUEST) */}
          <div className="bg-neutral-800/50 border border-white/10 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-base">🐚</span>
                <div>
                  <div className="text-xs font-semibold text-neutral-100 flex items-center gap-1.5">
                    <span>Shells & Rare Stones</span>
                    {collectedCount >= (totalShells || 25) && (
                      <Trophy className="w-3.5 h-3.5 text-yellow-400" />
                    )}
                  </div>
                  <div className="text-[10px] text-neutral-400">
                    Pesisir 400 meter ({collectedCount} dari {totalShells || 25} item ditemukan)
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  onOpenCollection();
                  onClose();
                }}
                className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[11px] font-semibold text-amber-300 transition-all"
              >
                Buka Buku
              </button>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-neutral-900 h-1.5 rounded-full overflow-hidden">
              <div
                style={{ width: `${(collectedCount / (totalShells || 25)) * 100}%` }}
                className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 transition-all duration-300"
              />
            </div>
          </div>

          {/* 2.5. FIREBASE CLOUD SAVE */}
          <div className="bg-neutral-800/50 border border-white/10 rounded-2xl p-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-amber-500/15 text-amber-300 shrink-0">
                <Cloud className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-neutral-100 flex items-center gap-1.5">
                  <span>Firebase Cloud Sync</span>
                  {firebaseUser && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                </div>
                <div className="text-[10px] text-neutral-400 truncate">
                  {firebaseUser ? `Tersimpan: ${firebaseUser.displayName || 'Akun Google'}` : 'Simpan progres 25 item ke cloud'}
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                onOpenCloudSync?.();
                onClose();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[11px] font-semibold text-amber-300 transition-all cursor-pointer shrink-0 ml-2"
            >
              {firebaseUser ? 'Akun' : 'Masuk'}
            </button>
          </div>

          {/* 2.7. ADMIN KARAKTER 3D (.GLB) */}
          <div className="bg-gradient-to-r from-amber-950/40 to-neutral-800/60 border border-amber-500/30 rounded-2xl p-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-neutral-100 flex items-center gap-1.5">
                  <span>Panel Admin Karakter</span>
                  <span className="text-[10px] text-amber-300 bg-amber-500/20 px-1.5 py-0.2 rounded-full font-mono">
                    .GLB
                  </span>
                </div>
                <div className="text-[10px] text-neutral-400 truncate">
                  Unggah, pratinjau 3D & ganti avatar pemain
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                onOpenAdmin?.();
                onClose();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 text-[11px] font-semibold text-neutral-950 shadow-sm transition-all cursor-pointer shrink-0 ml-2"
            >
              Kelola
            </button>
          </div>

          {/* 2.8. KELOLA ENVIRONMENT & DUNIA 3D (.GLB) */}
          <div className="bg-gradient-to-r from-amber-950/40 to-neutral-800/60 border border-amber-500/30 rounded-2xl p-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-neutral-100 flex items-center gap-1.5">
                  <span>Environment & Scene</span>
                  <span className="text-[10px] text-amber-300 bg-amber-500/20 px-1.5 py-0.2 rounded-full font-mono">
                    .GLB
                  </span>
                </div>
                <div className="text-[10px] text-neutral-400 truncate">
                  Upload file .glb struktur atau ganti scene pantai
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                onOpenEnvironmentManager?.();
                onClose();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 text-[11px] font-semibold text-neutral-950 shadow-sm transition-all cursor-pointer shrink-0 ml-2"
            >
              Kelola
            </button>
          </div>

          {/* 3. LOKASI WISATA CEPAT (400 METER) */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-1">
              <MapPin className="w-3 h-3 text-amber-400" />
              <span>Titik Lokasi Pantai</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={() => {
                  onSelectViewSpot('west_cape');
                  onClose();
                }}
                className="py-1.5 px-2 rounded-xl bg-neutral-800/70 hover:bg-neutral-700 text-[11px] text-neutral-200 text-center truncate transition-colors"
              >
                Tanjung Barat
              </button>
              <button
                onClick={() => {
                  onSelectViewSpot('shoreline');
                  onClose();
                }}
                className="py-1.5 px-2 rounded-xl bg-neutral-800/70 hover:bg-neutral-700 text-[11px] text-neutral-200 text-center truncate transition-colors"
              >
                Pantai Tengah
              </button>
              <button
                onClick={() => {
                  onSelectViewSpot('east_boulders');
                  onClose();
                }}
                className="py-1.5 px-2 rounded-xl bg-neutral-800/70 hover:bg-neutral-700 text-[11px] text-neutral-200 text-center truncate transition-colors"
              >
                Karang Timur
              </button>
            </div>
          </div>

          {/* 4. PENGATURAN SENSITIVITAS KAMERA */}
          <div className="bg-neutral-800/40 border border-white/5 rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-neutral-300 font-medium">
                <Sliders className="w-3.5 h-3.5 text-amber-400" />
                <span>Sensitivitas Putaran Kamera</span>
              </div>
              <span className="text-amber-300 font-mono text-[11px]">
                {lookSensitivity.toFixed(1)}x
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[10px] text-neutral-500">Pelan</span>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={lookSensitivity}
                onChange={(e) => onChangeSensitivity(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
              <span className="text-[10px] text-neutral-500">Cepat</span>
            </div>
          </div>

          {/* 5. AKSI TAMBAHAN (FOTO & VR) */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => {
                onTakeSnapshot();
                onClose();
              }}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-amber-500/30 text-xs font-medium text-amber-200 transition-colors"
            >
              <Camera className="w-4 h-4 text-amber-400" />
              <span>Foto Sunset</span>
            </button>

            <button
              onClick={() => {
                onTriggerVR();
                onClose();
              }}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 text-xs font-semibold text-neutral-950 shadow-md shadow-amber-600/30 transition-all"
            >
              <Glasses className="w-4 h-4" />
              <span>{isVrSupported ? 'Mode VR' : 'VR / Gyro 360°'}</span>
            </button>
          </div>
        </div>

        {/* Footer: Tutup Menu Button */}
        <div className="p-3 border-t border-white/10 shrink-0">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-200 transition-colors flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Tutup Menu — Lanjut Eksplorasi</span>
          </button>
        </div>
      </div>
    </div>
  );
};
