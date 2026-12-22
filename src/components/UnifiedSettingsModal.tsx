import React, { useState } from 'react';
import {
  Settings,
  X,
  Volume2,
  VolumeX,
  Wind,
  Eye,
  User,
  Layers,
  Cloud,
  CloudCheck,
  BookOpen,
  Camera,
  Glasses,
  Sparkles,
  Smile,
  Zap,
  Sliders,
  Sun,
  Compass,
  CheckCircle2,
  ChevronRight,
  Play,
  Pause,
  Clapperboard,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { CharacterModelData } from '../utils/characterStorage';
import { EnvironmentSettings } from '../utils/environmentStorage';
import { GestureType, FacialExpressionType } from '../utils/animationStateMachine';
import { PWAInstallButton } from './PWAControls';

export type SettingsTab = 'all' | 'environment' | 'character' | 'audio' | 'cloud';

interface UnifiedSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Audio
  isMuted: boolean;
  onToggleMute: () => void;
  showBreathing: boolean;
  onToggleBreathing: () => void;
  // Perspective & View
  isThirdPerson: boolean;
  onTogglePerspective: () => void;
  activeViewSpot: string;
  onSelectViewSpot: (spot: string) => void;
  // Controls
  lookSensitivity: number;
  onChangeSensitivity: (val: number) => void;
  isJoystickVisible: boolean;
  onToggleJoystick: () => void;
  isSitting: boolean;
  onToggleSit: () => void;
  // Character & Animation
  activeCharacter: CharacterModelData;
  onOpenCharacterAdmin: () => void;
  animationClips?: string[];
  activeClipName?: string | null;
  onPlayClip?: (clipName: string) => void;
  onStopClip?: () => void;
  onPlayGesture?: (gesture: GestureType) => void;
  onSetExpression?: (expr: FacialExpressionType) => void;
  onJump?: () => void;
  onToggleSprint?: () => void;
  isSprinting?: boolean;
  isGrounded?: boolean;
  // Environment 3D
  environmentObjectsCount: number;
  environmentSettings: EnvironmentSettings;
  onUpdateEnvironmentSettings: (settings: EnvironmentSettings) => void;
  onOpenEnvironmentManager: () => void;
  // Cloud & Collection
  firebaseUser: FirebaseUser | null;
  onOpenCloudSync: () => void;
  collectedCount: number;
  totalShells: number;
  onOpenCollection: () => void;
  // Actions
  onTakeSnapshot: () => void;
  onTriggerVR: () => void;
  isVrSupported: boolean;
  onOpenLoadingScreen?: () => void;
}

export const UnifiedSettingsModal: React.FC<UnifiedSettingsModalProps> = ({
  isOpen,
  onClose,
  isMuted,
  onToggleMute,
  showBreathing,
  onToggleBreathing,
  isThirdPerson,
  onTogglePerspective,
  activeViewSpot,
  onSelectViewSpot,
  lookSensitivity,
  onChangeSensitivity,
  isJoystickVisible,
  onToggleJoystick,
  isSitting,
  onToggleSit,
  activeCharacter,
  onOpenCharacterAdmin,
  animationClips = [],
  activeClipName = null,
  onPlayClip,
  onStopClip,
  onPlayGesture,
  onSetExpression,
  onJump,
  onToggleSprint,
  isSprinting = false,
  isGrounded = true,
  environmentObjectsCount,
  environmentSettings,
  onUpdateEnvironmentSettings,
  onOpenEnvironmentManager,
  firebaseUser,
  onOpenCloudSync,
  collectedCount,
  totalShells,
  onOpenCollection,
  onTakeSnapshot,
  onTriggerVR,
  isVrSupported,
  onOpenLoadingScreen,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('all');

  if (!isOpen) return null;

  const gestures: { id: GestureType; label: string; icon: string }[] = [
    { id: 'wave', label: 'Melambai', icon: '🙋' },
    { id: 'point', label: 'Menunjuk', icon: '👉' },
    { id: 'cheer', label: 'Bersorak', icon: '🎉' },
    { id: 'greet', label: 'Beri Salam', icon: '🙏' },
    { id: 'breeze', label: 'Angin Sore', icon: '🍃' },
    { id: 'foldarms', label: 'Lipat Tangan', icon: '🤷' },
    { id: 'thumbsup', label: 'Jempol', icon: '👍' },
  ];

  const expressions: { id: FacialExpressionType; label: string; icon: string }[] = [
    { id: 'neutral', label: 'Netral', icon: '😌' },
    { id: 'happy', label: 'Senang', icon: '😊' },
    { id: 'surprised', label: 'Terkejut', icon: '😲' },
    { id: 'sad', label: 'Sedih', icon: '🥺' },
    { id: 'pout', label: 'Merengut', icon: '😤' },
    { id: 'smirk', label: 'Simpul', icon: '😏' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 select-none">
      <div
        className="relative w-full max-w-2xl max-h-[90vh] bg-gradient-to-b from-neutral-900/98 to-neutral-950/98 border border-amber-500/40 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-neutral-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Beach Explorer Logo */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-amber-500/20 bg-neutral-900/60">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-amber-400/60 shadow-md shrink-0 bg-amber-950/40">
              <img
                src="./assets/aistudio/Petualangan_Pantai_Saat_Senja_3b752ed4.png"
                alt="Beach Explorer Logo"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-serif-display font-bold text-amber-100 flex items-center gap-2">
                <span>Beach Explorer</span>
                <span className="text-[11px] font-sans font-medium px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  Pengaturan
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                Pusat kontrol lingkungan 3D, karakter, audio, dan petualangan pantai
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Tutup Pengaturan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Tab Bar */}
        <div className="flex items-center gap-1.5 px-4 sm:px-6 py-2.5 border-b border-white/5 bg-neutral-950/40 overflow-x-auto scrollbar-none text-xs font-medium">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'all'
                ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                : 'text-neutral-400 hover:text-amber-200 hover:bg-neutral-800/60'
            }`}
          >
            Semua Menu
          </button>
          <button
            onClick={() => setActiveTab('environment')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'environment'
                ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                : 'text-neutral-400 hover:text-amber-200 hover:bg-neutral-800/60'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Environment 3D</span>
          </button>
          <button
            onClick={() => setActiveTab('character')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'character'
                ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                : 'text-neutral-400 hover:text-amber-200 hover:bg-neutral-800/60'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Karakter & Kamera</span>
          </button>
          <button
            onClick={() => setActiveTab('audio')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'audio'
                ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                : 'text-neutral-400 hover:text-amber-200 hover:bg-neutral-800/60'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Audio & Relaksasi</span>
          </button>
          <button
            onClick={() => setActiveTab('cloud')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'cloud'
                ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                : 'text-neutral-400 hover:text-amber-200 hover:bg-neutral-800/60'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>Cloud & Koleksi</span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-sm">
          {/* GAME ARTWORK & LOGO BANNER */}
          {activeTab === 'all' && (
            <div className="relative rounded-2xl overflow-hidden border border-amber-500/40 bg-gradient-to-r from-amber-950/70 via-neutral-900/90 to-amber-950/50 p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4 shadow-xl">
              <div className="relative w-36 sm:w-44 aspect-[16/9] rounded-xl overflow-hidden border border-amber-400/50 shadow-md shrink-0 bg-neutral-900">
                <img
                  src="./assets/aistudio/Layar_Pemuatan_Pantai_Tropis_Sunset_08089627.png"
                  alt="Beach Explorer Artwork Landscape"
                  className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="flex-1 text-center sm:text-left space-y-1.5">
                <div className="flex items-center justify-center sm:justify-start gap-1.5 text-amber-400 text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Petualangan Pantai Saat Senja</span>
                </div>
                <h3 className="text-base sm:text-lg font-serif-display font-bold text-amber-100">
                  Beach Explorer · Sunset Beach VR
                </h3>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  Kumpulkan cinderamata pantai seperti cangkang kerang dan batu unik di sepanjang pesisir 400 meter dengan ombak sunset realistis.
                </p>
                {onOpenLoadingScreen && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenLoadingScreen();
                    }}
                    className="inline-flex items-center gap-1.5 mt-2 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-neutral-950 text-xs font-bold shadow-md shadow-amber-500/25 active:scale-95 transition-all cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-neutral-950" />
                    <span>Buka Loading Screen & Poster</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* SECTION 1: ENVIRONMENT & OBJEK 3D */}
          {(activeTab === 'all' || activeTab === 'environment') && (
            <div className="p-4 rounded-2xl bg-neutral-900/60 border border-amber-500/25 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-400" />
                  <span className="font-semibold text-amber-200">Studio Environment & Objek 3D (.GLB)</span>
                </div>
                <span className="text-xs text-amber-300/80 bg-amber-950/40 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                  {environmentObjectsCount} Objek Terpasang
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Kelola objek 3D di pantai, tambahkan gazebo, rumah panggung, pohon, edit rotasi 3-sumbu, dan atur arah matahari sunset.
              </p>

              <button
                onClick={() => {
                  onClose();
                  onOpenEnvironmentManager();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-neutral-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-98 transition-all cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>Buka Studio Pengelola Objek 3D & GLB Pantai</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Quick Environmental Toggles */}
              <div className="pt-2 border-t border-white/5 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <button
                  onClick={() =>
                    onUpdateEnvironmentSettings({
                      ...environmentSettings,
                      hideDefaultRocks: !environmentSettings.hideDefaultRocks,
                    })
                  }
                  className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    !environmentSettings.hideDefaultRocks
                      ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                      : 'bg-neutral-800/40 border-neutral-700 text-neutral-400'
                  }`}
                >
                  <span className="font-medium block">Tebing & Karang</span>
                  <span className="text-[10px] opacity-70">
                    {!environmentSettings.hideDefaultRocks ? 'Aktif' : 'Disembunyikan'}
                  </span>
                </button>

                <button
                  onClick={() =>
                    onUpdateEnvironmentSettings({
                      ...environmentSettings,
                      hideDefaultPalms: !environmentSettings.hideDefaultPalms,
                    })
                  }
                  className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    !environmentSettings.hideDefaultPalms
                      ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                      : 'bg-neutral-800/40 border-neutral-700 text-neutral-400'
                  }`}
                >
                  <span className="font-medium block">Pohon Kelapa</span>
                  <span className="text-[10px] opacity-70">
                    {!environmentSettings.hideDefaultPalms ? 'Aktif' : 'Disembunyikan'}
                  </span>
                </button>

                <button
                  onClick={() =>
                    onUpdateEnvironmentSettings({
                      ...environmentSettings,
                      hideDefaultTerrain: !environmentSettings.hideDefaultTerrain,
                    })
                  }
                  className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    !environmentSettings.hideDefaultTerrain
                      ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                      : 'bg-neutral-800/40 border-neutral-700 text-neutral-400'
                  }`}
                >
                  <span className="font-medium block">Daratan Pasir</span>
                  <span className="text-[10px] opacity-70">
                    {!environmentSettings.hideDefaultTerrain ? 'Aktif' : 'Disembunyikan'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* SECTION 2: KARAKTER 3D & SUDUT PANDANG */}
          {(activeTab === 'all' || activeTab === 'character') && (
            <div className="p-4 rounded-2xl bg-neutral-900/60 border border-amber-500/25 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-amber-400" />
                  <span className="font-semibold text-amber-200">Karakter 3D (.GLB) & Kamera</span>
                </div>
                <span className="text-xs text-amber-300/80 bg-amber-950/40 px-2.5 py-0.5 rounded-full border border-amber-500/30 truncate max-w-[120px]">
                  {activeCharacter.name}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {/* Switch Perspective */}
                <button
                  onClick={onTogglePerspective}
                  className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                    isThirdPerson
                      ? 'bg-amber-500/15 border-amber-400/50 text-amber-100'
                      : 'bg-neutral-800/60 border-white/10 text-neutral-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {isThirdPerson ? (
                      <User className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Eye className="w-4 h-4 text-amber-300" />
                    )}
                    <div className="text-left">
                      <div className="font-semibold">
                        {isThirdPerson ? 'Orang Ketiga (Melihat Karakter)' : 'Orang Pertama (FPV)'}
                      </div>
                      <div className="text-[10px] text-neutral-400">Tekan tombol [V] untuk ganti</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-amber-400">Ganti</span>
                </button>

                {/* Sit / Stand Toggle */}
                <button
                  onClick={onToggleSit}
                  className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                    isSitting
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                      : 'bg-neutral-800/60 border-white/10 text-neutral-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">{isSitting ? '🧘' : '🚶'}</span>
                    <div className="text-left">
                      <div className="font-semibold">{isSitting ? 'Sedang Duduk di Pasir' : 'Sedang Berdiri'}</div>
                      <div className="text-[10px] text-neutral-400">Tekan [C] untuk duduk santai</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-amber-400">
                    {isSitting ? 'Berdiri' : 'Duduk'}
                  </span>
                </button>
              </div>

              {/* Character Admin GLB Trigger */}
              <button
                onClick={() => {
                  onClose();
                  onOpenCharacterAdmin();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-950/70 via-neutral-900 to-amber-950/70 hover:bg-neutral-800 text-amber-300 font-semibold text-xs border border-amber-500/40 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <User className="w-4 h-4 text-amber-400" />
                <span>Buka Panel Admin Karakter 3D (Upload & Kelola GLB)</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Look Sensitivity Slider */}
              <div className="pt-2 border-t border-white/5 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-300 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-amber-400" />
                    Sensitivitas Putaran Kamera:
                  </span>
                  <span className="font-mono text-amber-300">{lookSensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="2.5"
                  step="0.1"
                  value={lookSensitivity}
                  onChange={(e) => onChangeSensitivity(parseFloat(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {/* Virtual Joystick Toggle */}
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-neutral-300">Tampilkan Virtual Joystick (Mobile):</span>
                <button
                  onClick={onToggleJoystick}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    isJoystickVisible
                      ? 'bg-amber-500 text-neutral-950 border-amber-300'
                      : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                  }`}
                >
                  {isJoystickVisible ? 'Aktif' : 'Nonaktif'}
                </button>
              </div>
            </div>
          )}

          {/* SECTION 3: ANIMASI & GESTUR KARAKTER */}
          {(activeTab === 'all' || activeTab === 'character') && (
            <div className="p-4 rounded-2xl bg-neutral-900/60 border border-amber-500/25 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span className="font-semibold text-amber-200">Animasi & Gestur Karakter</span>
                </div>
                {activeClipName && (
                  <span className="text-xs text-emerald-300 bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {activeClipName}
                  </span>
                )}
              </div>

              {/* Animation Clips list if custom GLB has animations */}
              {animationClips.length > 0 && onPlayClip && onStopClip && (
                <div className="space-y-2">
                  <div className="text-xs text-neutral-300 font-medium flex items-center justify-between">
                    <span>Klip Animasi 3D ({animationClips.length}):</span>
                    {activeClipName && (
                      <button
                        onClick={onStopClip}
                        className="text-[11px] text-red-300 hover:underline cursor-pointer"
                      >
                        Hentikan Animasi
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1 bg-neutral-950/50 rounded-xl border border-white/5">
                    {animationClips.map((clip) => {
                      const isPlaying = activeClipName === clip;
                      return (
                        <button
                          key={clip}
                          onClick={() => (isPlaying ? onStopClip() : onPlayClip(clip))}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-all cursor-pointer ${
                            isPlaying
                              ? 'bg-amber-500 text-neutral-950 font-bold border-amber-300'
                              : 'bg-neutral-800/80 hover:bg-neutral-750 text-neutral-300 border-white/10'
                          }`}
                        >
                          {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 text-amber-400" />}
                          <span className="truncate max-w-[120px]">{clip}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Gestures & Expressions Grid */}
              <div className="space-y-2 pt-1">
                <span className="text-xs text-neutral-300 font-medium block">Gestur Tangan Cepat:</span>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 text-xs">
                  {gestures.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => onPlayGesture?.(g.id)}
                      className="p-1.5 rounded-lg bg-neutral-800/60 hover:bg-neutral-800 text-neutral-200 hover:text-amber-200 border border-white/5 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>{g.icon}</span>
                      <span className="truncate">{g.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <span className="text-xs text-neutral-300 font-medium block">Ekspresi Wajah:</span>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-xs">
                  {expressions.map((e) => (
                    <button
                      key={e.id}
                      onClick={() => onSetExpression?.(e.id)}
                      className="p-1.5 rounded-lg bg-neutral-800/60 hover:bg-neutral-800 text-neutral-200 hover:text-amber-200 border border-white/5 flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>{e.icon}</span>
                      <span className="truncate">{e.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: AUDIO & MEDITASI OMBAK */}
          {(activeTab === 'all' || activeTab === 'audio') && (
            <div className="p-4 rounded-2xl bg-neutral-900/60 border border-amber-500/25 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-amber-400" />
                  <span className="font-semibold text-amber-200">Suara & Relaksasi Senja</span>
                </div>
                <span className="text-xs text-neutral-400">Audio Spasial Laut</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {/* Audio Mute/Unmute */}
                <button
                  onClick={onToggleMute}
                  className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                    isMuted
                      ? 'bg-red-500/15 border-red-500/40 text-red-200'
                      : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {isMuted ? (
                      <VolumeX className="w-4 h-4 text-red-400" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-emerald-400" />
                    )}
                    <div className="text-left">
                      <div className="font-semibold">{isMuted ? 'Suara Ombak Dibisukan' : 'Suara Ombak Berbunyi'}</div>
                      <div className="text-[10px] opacity-75">Klik untuk {isMuted ? 'membuka' : 'membisukan'}</div>
                    </div>
                  </div>
                  <span className="font-bold">{isMuted ? 'Muted' : 'Aktif'}</span>
                </button>

                {/* Breathing Meditation */}
                <button
                  onClick={onToggleBreathing}
                  className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                    showBreathing
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                      : 'bg-neutral-800/60 border-white/10 text-neutral-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Wind className="w-4 h-4 text-amber-400" />
                    <div className="text-left">
                      <div className="font-semibold">Irama Napas Ombak</div>
                      <div className="text-[10px] text-neutral-400">Panduan relaksasi pernapasan</div>
                    </div>
                  </div>
                  <span className="font-bold text-amber-400">{showBreathing ? 'Buka' : 'Tutup'}</span>
                </button>
              </div>
            </div>
          )}

          {/* SECTION 5: CLOUD SYNC & KOLEKSI KERANG */}
          {(activeTab === 'all' || activeTab === 'cloud') && (
            <div className="p-4 rounded-2xl bg-neutral-900/60 border border-amber-500/25 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-amber-400" />
                  <span className="font-semibold text-amber-200">Akun Cloud & Koleksi Pantai</span>
                </div>
                {firebaseUser ? (
                  <span className="text-xs text-emerald-300 bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
                    <CloudCheck className="w-3.5 h-3.5" />
                    Tersinkron
                  </span>
                ) : (
                  <span className="text-xs text-amber-300/80 bg-neutral-800 px-2 py-0.5 rounded-full border border-white/10">
                    Mode Tamu
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {/* Cloud Sync Modal Trigger */}
                <button
                  onClick={() => {
                    onClose();
                    onOpenCloudSync();
                  }}
                  className="p-3 rounded-xl bg-neutral-800/70 hover:bg-neutral-800 text-amber-200 border border-amber-500/30 flex items-center justify-between transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Cloud className="w-4 h-4 text-amber-400" />
                    <div className="text-left">
                      <div className="font-semibold">Firebase Cloud Sync</div>
                      <div className="text-[10px] text-neutral-400">
                        {firebaseUser ? firebaseUser.displayName : 'Login & simpan progres'}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-amber-400" />
                </button>

                {/* Shell Collection Book Trigger */}
                <button
                  onClick={() => {
                    onClose();
                    onOpenCollection();
                  }}
                  className="p-3 rounded-xl bg-neutral-800/70 hover:bg-neutral-800 text-amber-200 border border-amber-500/30 flex items-center justify-between transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <BookOpen className="w-4 h-4 text-amber-400" />
                    <div className="text-left">
                      <div className="font-semibold">Buku Koleksi Kerang</div>
                      <div className="text-[10px] text-neutral-400">
                        Terkumpul: {collectedCount}/{totalShells} Spesies
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-amber-400" />
                </button>
              </div>

              <div className="pt-1">
                <PWAInstallButton variant="panel" />
              </div>
            </div>
          )}

          {/* SECTION 6: TELEPORTASI SPOT PANTAI (400M) */}
          <div className="p-4 rounded-2xl bg-neutral-900/60 border border-amber-500/25 space-y-2.5">
            <span className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              Teleportasi Cepat Titik Pantai 400 Meter:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-xs">
              {[
                { id: 'west_cape', name: 'Tanjung Barat' },
                { id: 'shoreline', name: 'Pantai Tengah' },
                { id: 'palm_grove', name: 'Gundukan Nyiur' },
                { id: 'east_boulders', name: 'Karang Timur' },
                { id: 'relax_bench', name: 'Duduk Santai' },
              ].map((spot) => (
                <button
                  key={spot.id}
                  onClick={() => {
                    onSelectViewSpot(spot.id);
                    onClose();
                  }}
                  className={`p-2 rounded-xl text-center border transition-all cursor-pointer ${
                    activeViewSpot === spot.id
                      ? 'bg-amber-500 text-neutral-950 font-bold border-amber-300'
                      : 'bg-neutral-800/70 hover:bg-neutral-800 text-neutral-300 border-white/5 hover:text-amber-200'
                  }`}
                >
                  <span className="truncate block">{spot.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Bar: Quick Photo & VR Launch */}
        <div className="p-4 sm:px-6 border-t border-amber-500/20 bg-neutral-900/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onTakeSnapshot();
              }}
              className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-amber-200 text-xs font-semibold border border-amber-500/30 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Camera className="w-4 h-4 text-amber-400" />
              <span>Ambil Foto Sunset</span>
            </button>

            <button
              onClick={() => {
                onClose();
                onTriggerVR();
              }}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-neutral-950 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
            >
              <Glasses className="w-4 h-4" />
              <span>{isVrSupported ? 'Mode VR Headset' : 'Mode VR / 360°'}</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-neutral-800/80 hover:bg-neutral-750 text-neutral-300 hover:text-white text-xs font-medium transition-colors cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};
