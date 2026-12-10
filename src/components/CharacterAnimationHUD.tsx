import React, { useState, useEffect } from 'react';
import { FacialExpressionType, GestureType } from '../utils/animationStateMachine';
import {
  Sparkles,
  Smile,
  Zap,
  Activity,
  Play,
  Pause,
  Clapperboard,
  X,
  User,
  Eye,
} from 'lucide-react';

interface CharacterAnimationHUDProps {
  onPlayGesture: (gesture: GestureType) => void;
  onSetExpression: (expr: FacialExpressionType) => void;
  onJump: () => void;
  onToggleSprint: () => void;
  isSprinting: boolean;
  isGrounded: boolean;
  isSitting: boolean;
  activeGesture: GestureType;
  activeExpression: FacialExpressionType;
  isThirdPerson: boolean;
  onTogglePerspective: () => void;
  animationClips?: string[];
  activeClipName?: string | null;
  onPlayClip?: (clipName: string) => void;
  onStopClip?: () => void;
}

export const CharacterAnimationHUD: React.FC<CharacterAnimationHUDProps> = ({
  onPlayGesture,
  onSetExpression,
  onJump,
  onToggleSprint,
  isSprinting,
  isGrounded,
  isSitting,
  activeGesture,
  activeExpression,
  isThirdPerson,
  onTogglePerspective,
  animationClips = [],
  activeClipName = null,
  onPlayClip,
  onStopClip,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'clips' | 'gestures' | 'expressions'>(
    animationClips && animationClips.length > 0 ? 'clips' : 'gestures'
  );

  // Close on Escape key
  useEffect(() => {
    if (!isExpanded) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsExpanded(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isExpanded]);

  const gestures: { id: GestureType; label: string; icon: string; key: string }[] = [
    { id: 'wave', label: 'Melambai', icon: '🙋', key: '1' },
    { id: 'point', label: 'Menunjuk', icon: '👉', key: '2' },
    { id: 'cheer', label: 'Bersorak', icon: '🎉', key: '3' },
    { id: 'greet', label: 'Beri Salam', icon: '🙏', key: '4' },
    { id: 'breeze', label: 'Angin Sore', icon: '🍃', key: '5' },
    { id: 'foldarms', label: 'Lipat Tangan', icon: '🤷', key: '6' },
    { id: 'thumbsup', label: 'Jempol', icon: '👍', key: '7' },
  ];

  const expressions: { id: FacialExpressionType; label: string; icon: string; key: string }[] = [
    { id: 'neutral', label: 'Netral', icon: '😌', key: '0' },
    { id: 'happy', label: 'Senang', icon: '😊', key: '6' },
    { id: 'surprised', label: 'Terkejut', icon: '😲', key: '7' },
    { id: 'sad', label: 'Sedih', icon: '🥺', key: '8' },
    { id: 'pout', label: 'Merengut', icon: '😤', key: '9' },
    { id: 'smirk', label: 'Simpul', icon: '😏', key: '-' },
  ];

  return (
    <>
      {/* 1. Mobile Floating Action Buttons (Jump, Sprint, Anim Menu) */}
      <div
        className="md:hidden fixed z-20 flex flex-col items-end gap-2.5 pointer-events-auto"
        style={{
          bottom: 'max(90px, env(safe-area-inset-bottom))',
          right: 'max(16px, env(safe-area-inset-right))',
        }}
      >
        {/* Sprint Toggle */}
        <button
          onClick={onToggleSprint}
          className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-xs shadow-lg border transition-all active:scale-90 ${
            isSprinting
              ? 'bg-amber-500 text-neutral-950 border-amber-300 ring-2 ring-amber-400/50'
              : 'bg-neutral-900/80 backdrop-blur-md text-amber-200 border-white/20'
          }`}
          title="Mode Lari (Sprint)"
        >
          <Zap className="w-5 h-5 fill-current" />
        </button>

        {/* Jump Button */}
        <button
          onClick={onJump}
          disabled={!isGrounded || isSitting}
          className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-xs shadow-lg border transition-all active:scale-90 ${
            !isGrounded || isSitting
              ? 'opacity-40 bg-neutral-800 text-neutral-400 border-neutral-700 cursor-not-allowed'
              : 'bg-gradient-to-tr from-amber-600 to-amber-400 text-neutral-950 border-amber-300 ring-2 ring-amber-500/40'
          }`}
          title="Lompat (Space)"
        >
          <span className="text-xl">🦘</span>
        </button>

        {/* Animation Pop-up Trigger (Mobile) */}
        <button
          onClick={() => setIsExpanded(true)}
          className="px-3.5 py-2.5 rounded-2xl flex items-center gap-1.5 text-xs font-bold shadow-xl border bg-gradient-to-r from-amber-600/40 via-amber-500/30 to-neutral-950/90 text-amber-200 border-amber-400/50 backdrop-blur-md transition-all active:scale-95 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>Animasi</span>
          {activeClipName && (
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          )}
        </button>
      </div>

      {/* 2. Desktop Floating Pill Trigger (Zero Viewport Occlusion) */}
      <div className="hidden md:flex fixed bottom-3 left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
        <button
          onClick={() => setIsExpanded(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-neutral-950/85 hover:bg-neutral-900 text-amber-200 hover:text-amber-100 border border-amber-500/40 hover:border-amber-300 text-xs font-semibold backdrop-blur-md shadow-2xl transition-all cursor-pointer active:scale-95 group"
          title="Buka Pop-up Kotak Animasi & Gestur Karakter"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400 group-hover:rotate-12 transition-transform" />
          <span>
            {activeClipName
              ? `Animasi Aktif: "${activeClipName}"`
              : 'Animasi & Gestur Karakter'}
          </span>
          {activeClipName ? (
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          ) : (
            <span className="text-[10px] text-amber-400/70 font-mono">[Pop-up]</span>
          )}
        </button>
      </div>

      {/* 3. POP-UP MODAL (Kotak Pilihan Animasi & Gestur Karakter) */}
      {isExpanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200 select-none"
          onClick={() => setIsExpanded(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '676px',
              maxWidth: '94vw',
              maxHeight: '85vh',
            }}
            className="relative bg-gradient-to-b from-neutral-900/98 to-neutral-950/98 border border-amber-500/40 rounded-3xl p-4 sm:p-5 shadow-2xl backdrop-blur-xl text-neutral-100 flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
          >
            {/* Pop-up Header */}
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-amber-500/20">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-300">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-amber-100 flex items-center gap-2">
                    <span>Animasi & Gestur Karakter 3D</span>
                    {activeClipName && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium">
                        Aktif: {activeClipName}
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    Pilih klip gerakan, gestur santai, dan ekspresi wajah karakter
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsExpanded(false)}
                className="p-1.5 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                title="Tutup Pop-up [Esc]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Top Bar: Tabs & Quick Action Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-white/10">
              {/* Tab Switcher */}
              <div className="flex items-center gap-1 bg-neutral-900/90 p-1 rounded-xl border border-white/10 text-xs font-medium">
                {animationClips.length > 0 && (
                  <button
                    onClick={() => setActiveTab('clips')}
                    className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                      activeTab === 'clips'
                        ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    <Clapperboard className="w-3.5 h-3.5" />
                    <span>Klip Karakter ({animationClips.length})</span>
                  </button>
                )}
                <button
                  onClick={() => setActiveTab('gestures')}
                  className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                    activeTab === 'gestures'
                      ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <span>🙋</span>
                  <span>Gestur Tangan</span>
                </button>
                <button
                  onClick={() => setActiveTab('expressions')}
                  className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                    activeTab === 'expressions'
                      ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <Smile className="w-3.5 h-3.5" />
                  <span>Ekspresi Wajah</span>
                </button>
              </div>

              {/* Quick Action Buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={onJump}
                  disabled={!isGrounded || isSitting}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 border transition-all cursor-pointer ${
                    !isGrounded || isSitting
                      ? 'bg-neutral-800 text-neutral-500 border-neutral-700 cursor-not-allowed'
                      : 'bg-neutral-900 hover:bg-neutral-800 text-amber-300 border-amber-500/30 hover:border-amber-400'
                  }`}
                  title="Lompat (Space)"
                >
                  <span>🦘</span>
                  <span className="hidden sm:inline">Lompat</span>
                  <span className="text-[10px] text-amber-400/70 hidden sm:inline">[Space]</span>
                </button>

                <button
                  onClick={onToggleSprint}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 border transition-all cursor-pointer ${
                    isSprinting
                      ? 'bg-amber-500 text-neutral-950 border-amber-300'
                      : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border-white/10'
                  }`}
                  title="Lari Cepat (Shift)"
                >
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  <span className="hidden sm:inline">{isSprinting ? 'Lari Aktif' : 'Jalan'}</span>
                  <span className="text-[10px] opacity-70 hidden sm:inline">[Shift]</span>
                </button>

                <button
                  onClick={onTogglePerspective}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 border transition-all cursor-pointer ${
                    isThirdPerson
                      ? 'bg-neutral-900 text-amber-300 border-amber-500/40'
                      : 'bg-neutral-900 text-neutral-300 border-white/10'
                  }`}
                  title="Ganti Sudut Pandang (V / C)"
                >
                  {isThirdPerson ? <User className="w-3.5 h-3.5 text-amber-300" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{isThirdPerson ? 'Orang Ketiga' : 'Orang Pertama'}</span>
                  <span className="text-[10px] opacity-70 hidden sm:inline">[V]</span>
                </button>
              </div>
            </div>

            {/* Scrollable Tab Content Area */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {/* TAB 0: 3D CHARACTER ANIMATION CLIPS */}
              {activeTab === 'clips' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-amber-300/90 font-medium flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      Pilih animasi untuk diputar pada karakter:
                    </span>
                    {activeClipName ? (
                      <button
                        onClick={onStopClip}
                        className="px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Pause className="w-3 h-3" />
                        <span>Hentikan Animasi ({activeClipName})</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-neutral-400 bg-neutral-900/60 px-2 py-0.5 rounded-full border border-white/5">
                        Karakter Diam (Siap Memilih)
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 p-1.5 bg-neutral-900/50 rounded-xl border border-white/10">
                    {animationClips.map((clip) => {
                      const isActive = activeClipName === clip;
                      return (
                        <button
                          key={`hud_clip_${clip}`}
                          onClick={() => onPlayClip?.(clip)}
                          className={`p-2.5 rounded-xl border flex items-center justify-between gap-1.5 text-left transition-all active:scale-95 cursor-pointer ${
                            isActive
                              ? 'bg-amber-500 text-neutral-950 font-bold border-amber-300 ring-2 ring-amber-400/40 shadow-md'
                              : 'bg-neutral-900/70 hover:bg-neutral-800 text-neutral-200 border-white/10 hover:border-amber-400/40'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="text-xs block truncate">{clip}</span>
                            <span
                              className={`text-[9px] block leading-none mt-0.5 ${
                                isActive ? 'text-neutral-900 font-semibold' : 'text-neutral-400'
                              }`}
                            >
                              {isActive ? 'Sedang Berputar' : 'Klik untuk Putar'}
                            </span>
                          </div>
                          {isActive ? (
                            <Pause className="w-3.5 h-3.5 shrink-0 fill-current" />
                          ) : (
                            <Play className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 1: Gestures */}
              {activeTab === 'gestures' && (
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-2">
                  {gestures.map((g) => {
                    const isActive = activeGesture === g.id;
                    return (
                      <button
                        key={g.id}
                        onClick={() => onPlayGesture(g.id)}
                        className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all active:scale-95 cursor-pointer ${
                          isActive
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200 ring-2 ring-amber-400/30'
                            : 'bg-neutral-900/60 hover:bg-neutral-800/80 border-white/10 text-neutral-300 hover:text-white'
                        }`}
                      >
                        <span className="text-2xl mb-1">{g.icon}</span>
                        <span className="text-[11px] font-medium leading-tight truncate max-w-full">
                          {g.label}
                        </span>
                        <span className="text-[9px] text-amber-400/60 font-mono mt-0.5 hidden sm:block">[{g.key}]</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* TAB 2: Expressions */}
              {activeTab === 'expressions' && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
                  {expressions.map((e) => {
                    const isActive = activeExpression === e.id;
                    return (
                      <button
                        key={e.id}
                        onClick={() => onSetExpression(e.id)}
                        className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all active:scale-95 cursor-pointer ${
                          isActive
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200 ring-2 ring-amber-400/30'
                            : 'bg-neutral-900/60 hover:bg-neutral-800/80 border-white/10 text-neutral-300 hover:text-white'
                        }`}
                      >
                        <span className="text-2xl mb-1">{e.icon}</span>
                        <span className="text-[11px] font-medium leading-tight truncate max-w-full">
                          {e.label}
                        </span>
                        <span className="text-[9px] text-amber-400/60 font-mono mt-0.5 hidden sm:block">[{e.key}]</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pop-up Footer */}
            <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-neutral-400">
              <div className="flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  Status:{' '}
                  <strong className="text-amber-200 font-semibold">
                    {activeClipName
                      ? `"${activeClipName}"`
                      : isSitting
                      ? 'Duduk di Pasir'
                      : !isGrounded
                      ? 'Melompat'
                      : isSprinting
                      ? 'Sprint'
                      : 'Standar'}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-neutral-500">Tekan [Esc] untuk tutup</span>
                <button
                  onClick={() => setIsExpanded(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Tutup Pop-up
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
