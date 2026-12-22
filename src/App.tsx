/**
 * Sunset Beach VR - Eksplorasi Pantai Sore Hari (400 Meter)
 * First-person & Third-person 3D VR simulation of a peaceful golden hour beach.
 * Includes "🐚 Koleksi Kerang Pantai" side quest across 400m coastline.
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  BeachScene,
  InteractiveItem,
} from './components/BeachScene';
import { ItemInspectModal } from './components/ItemInspectModal';
import { PhotoModal } from './components/PhotoModal';
import { BreathingWidget } from './components/BreathingWidget';
import { ShellMissionHUD } from './components/ShellMissionHUD';
import { ShellCollectionModal } from './components/ShellCollectionModal';
import { MobileMenuModal } from './components/MobileMenuModal';
import { CloudSyncModal } from './components/CloudSyncModal';
import { AdminPanel } from './components/AdminPanel';
import { EnvironmentManagerModal } from './components/EnvironmentManagerModal';
import { UnifiedSettingsModal } from './components/UnifiedSettingsModal';
import { LoadingScreen } from './components/LoadingScreen';
import { GestureType, FacialExpressionType } from './utils/animationStateMachine';
import { PWAInstallButton, OfflineIndicator } from './components/PWAControls';
import {
  CharacterModelData,
  DEFAULT_CHIBI_CHARACTER,
  getBundledCharactersWithOverrides,
  getAllAvailableCharacters,
  getStoredActiveCharacterId,
  setStoredActiveCharacterId,
} from './utils/characterStorage';
import {
  EnvironmentObjectData,
  EnvironmentSettings,
  DEFAULT_ENVIRONMENT_SETTINGS,
  getBundledEnvironmentObjectsWithOverrides,
  getAllAvailableEnvironmentObjects,
  getStoredEnvironmentSettings,
} from './utils/environmentStorage';
import {
  auth,
  saveCollectionToFirestore,
  loadCollectionFromFirestore,
} from './firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  loadSavedCollectibles,
  saveCollectibles,
  TOTAL_COLLECTIBLE_COUNT,
  getCollectibleById,
} from './utils/shellCollection';
import { beachAudio } from './utils/audioEngine';
import {
  Settings,
  Volume2,
  VolumeX,
  Camera,
  Glasses,
  Wind,
  HelpCircle,
  X,
  Compass,
  Sparkles,
  User,
  Eye,
  BookOpen,
  Menu,
  Cloud,
  CloudCheck,
  Layers,
} from 'lucide-react';

export default function App() {
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [activeItem, setActiveItem] = useState<InteractiveItem | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [captureFn, setCaptureFn] = useState<(() => string) | null>(null);
  const [showBreathing, setShowBreathing] = useState<boolean>(false);
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [activeViewSpot, setActiveViewSpot] = useState<string>('');
  const [isVrSupported, setIsVrSupported] = useState<boolean>(false);
  const [vrRequested, setVrRequested] = useState<boolean>(false);
  const [isThirdPerson, setIsThirdPerson] = useState<boolean>(false);

  // Loading Screen & Scene Ready State
  const [isSceneReady, setIsSceneReady] = useState<boolean>(false);
  const [showLoadingScreen, setShowLoadingScreen] = useState<boolean>(true);

  // Firebase Auth & Cloud Sync State
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isCloudSyncOpen, setIsCloudSyncOpen] = useState<boolean>(false);

  // Mobile Menu & Controls State
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isJoystickVisible, setIsJoystickVisible] = useState<boolean>(true);
  const [isSitting, setIsSitting] = useState<boolean>(false);
  const [sitToggleRequested, setSitToggleRequested] = useState<boolean>(false);
  const [lookSensitivity, setLookSensitivity] = useState<number>(1.0);

  // Unified Settings Popup State
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // Animation & Control Remote Sync State
  const [activeClipName, setActiveClipName] = useState<string | null>(null);
  const [requestedClip, setRequestedClip] = useState<{ action: 'play' | 'stop'; name?: string } | null>(null);
  const [requestedGesture, setRequestedGesture] = useState<GestureType | null>(null);
  const [requestedExpression, setRequestedExpression] = useState<FacialExpressionType | null>(null);
  const [jumpRequested, setJumpRequested] = useState<boolean>(false);
  const [sprintToggleRequested, setSprintToggleRequested] = useState<boolean>(false);
  const [isSprinting, setIsSprinting] = useState<boolean>(false);
  const [isGrounded, setIsGrounded] = useState<boolean>(true);

  // Shell & Rare Stones Collection Side-Quest State (Persistent)
  const [collectedShellIds, setCollectedShellIds] = useState<string[]>(() => loadSavedCollectibles());
  const [isCollectionOpen, setIsCollectionOpen] = useState<boolean>(false);

  // Admin 3D Character Manager (.GLB) State
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);
  const [characters, setCharacters] = useState<CharacterModelData[]>(() => [
    DEFAULT_CHIBI_CHARACTER,
    ...getBundledCharactersWithOverrides(),
  ]);
  const [activeCharacterId, setActiveCharacterId] = useState<string>(() => getStoredActiveCharacterId());

  // Restore all available characters (bundled main-app assets + local IndexedDB uploads)
  useEffect(() => {
    getAllAvailableCharacters().then((allChars) => {
      setCharacters(allChars);
      const storedActiveId = getStoredActiveCharacterId();
      if (storedActiveId && allChars.some((c) => c.id === storedActiveId)) {
        setActiveCharacterId(storedActiveId);
      } else {
        setActiveCharacterId(DEFAULT_CHIBI_CHARACTER.id);
      }
    });
  }, []);

  const activeCharacter =
    characters.find((c) => c.id === activeCharacterId) || DEFAULT_CHIBI_CHARACTER;

  const handleSelectActiveCharacter = (char: CharacterModelData) => {
    setActiveCharacterId(char.id);
    setStoredActiveCharacterId(char.id);
    if (char.cameraMode === 'first_person') {
      setIsThirdPerson(false);
    } else {
      setIsThirdPerson(true);
    }
  };

  const handleSaveCharacter = (char: CharacterModelData) => {
    setCharacters((prev) => {
      const idx = prev.findIndex((c) => c.id === char.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = char;
        return next;
      }
      return [...prev, char];
    });
  };

  const handleDeleteCharacter = (charId: string) => {
    setCharacters((prev) => prev.filter((c) => c.id !== charId));
    if (activeCharacterId === charId) {
      setActiveCharacterId(DEFAULT_CHIBI_CHARACTER.id);
      setStoredActiveCharacterId(DEFAULT_CHIBI_CHARACTER.id);
    }
  };

  // Environment 3D Models & Scene Customization State
  const [isEnvModalOpen, setIsEnvModalOpen] = useState<boolean>(false);
  const [environmentObjects, setEnvironmentObjects] = useState<EnvironmentObjectData[]>(() =>
    getBundledEnvironmentObjectsWithOverrides()
  );
  const [environmentSettings, setEnvironmentSettings] = useState<EnvironmentSettings>(() =>
    getStoredEnvironmentSettings()
  );
  const [customTeleportTarget, setCustomTeleportTarget] = useState<{ x: number; y: number; z: number } | null>(null);

  // Restore bundled main-app assets combined with local IndexedDB models
  useEffect(() => {
    getAllAvailableEnvironmentObjects().then((allObjs) => {
      if (allObjs && allObjs.length > 0) {
        setEnvironmentObjects(allObjs);
      }
    });
  }, []);

  const handleSaveEnvironmentObject = (obj: EnvironmentObjectData) => {
    setEnvironmentObjects((prev) => {
      const idx = prev.findIndex((o) => o.id === obj.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = obj;
        return next;
      }
      return [...prev, obj];
    });
  };

  const handleDeleteEnvironmentObject = (id: string) => {
    setEnvironmentObjects((prev) => prev.filter((o) => o.id !== id));
  };

  const handleUpdateEnvironmentSettings = (settings: EnvironmentSettings) => {
    setEnvironmentSettings(settings);
  };

  const notifTimerRef = useRef<number | null>(null);

  // Trigger floating notifications
  const handleNotification = (msg: string) => {
    setNotification(msg);
    if (notifTimerRef.current) clearTimeout(notifTimerRef.current);
    notifTimerRef.current = window.setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  // Handle Item Collected (Shell or Stone)
  const handleShellCollected = (itemId: string, itemName: string) => {
    setCollectedShellIds((prev) => {
      if (prev.includes(itemId)) return prev;
      const nextList = [...prev, itemId];
      saveCollectibles(nextList);

      // Cloud Firestore sync if authenticated
      if (firebaseUser) {
        saveCollectionToFirestore(firebaseUser.uid, nextList).catch((err) =>
          console.warn('Firestore autosave error:', err)
        );
      }

      const count = nextList.length;
      const itemObj = getCollectibleById(itemId);
      const isStone = itemObj?.type === 'stone';

      if (count >= TOTAL_COLLECTIBLE_COUNT) {
        beachAudio.playAllShellsCompleted();
        handleNotification(
          '🏆 Tantangan Selesai! Selamat! Kamu telah menemukan semua 25 jenis kerang dan batu unik di Sunset Beach. Gelar: Master Coastal Collector!'
        );
      } else {
        handleNotification(
          `${isStone ? '💎' : '🐚'} Berhasil Mengoleksi: ${itemName}! (${count}/${TOTAL_COLLECTIBLE_COUNT})`
        );
      }
      return nextList;
    });
  };

  const handleResetProgress = () => {
    setCollectedShellIds([]);
    if (firebaseUser) {
      saveCollectionToFirestore(firebaseUser.uid, []).catch((err) =>
        console.warn('Firestore reset sync error:', err)
      );
    }
    handleNotification('Progres koleksi telah direset. Silakan jelajahi pantai untuk menemukan kembali 25 item!');
  };

  const shellsFoundCount = collectedShellIds.filter((id) => !id.startsWith('stone')).length;
  const stonesFoundCount = collectedShellIds.filter((id) => id.startsWith('stone')).length;

  // Firebase Auth Listener & Two-Way Cloud Merge
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const remoteIds = await loadCollectionFromFirestore(user.uid);
          if (remoteIds && remoteIds.length > 0) {
            setCollectedShellIds((localIds) => {
              const combined = Array.from(new Set([...localIds, ...remoteIds]));
              saveCollectibles(combined);
              saveCollectionToFirestore(user.uid, combined).catch(console.warn);
              return combined;
            });
          } else {
            // First time this user logs in, back up any already collected items
            const localSaved = loadSavedCollectibles();
            if (localSaved.length > 0) {
              saveCollectionToFirestore(user.uid, localSaved).catch(console.warn);
            }
          }
        } catch (error) {
          console.warn('Initial cloud sync error:', error);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Capture Sunset Photo
  const handleTakeSnapshot = () => {
    if (captureFn) {
      const url = captureFn();
      setPhotoUrl(url);
    }
  };

  // Toggle First-Person / Third-Person View
  const handleTogglePerspective = () => {
    const nextVal = !isThirdPerson;
    setIsThirdPerson(nextVal);
    handleNotification(
      nextVal
        ? 'Sudut Pandang Orang Ketiga (Melihat Karakter Sendiri).'
        : 'Sudut Pandang Orang Pertama (First-Person View).'
    );
  };

  // Auto-hide help after 8.5 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowHelp(false);
    }, 8500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-neutral-950 font-sans select-none text-neutral-100">
      {/* 1. TOP BAR NAVIGATION */}
      <header
        className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-3 sm:px-8 py-3 bg-gradient-to-b from-neutral-950/85 via-neutral-950/45 to-transparent backdrop-blur-[2px]"
        style={{
          paddingTop: 'max(12px, env(safe-area-inset-top))',
          paddingLeft: 'max(12px, env(safe-area-inset-left))',
          paddingRight: 'max(12px, env(safe-area-inset-right))',
        }}
      >
        {/* Mobile Header (With Beach Explorer Logo) */}
        <div className="flex md:hidden items-center justify-between w-full">
          <button
            onClick={() => setShowLoadingScreen(true)}
            className="flex items-center gap-2 text-left cursor-pointer active:scale-95 transition-transform"
            title="Beach Explorer: Petualangan Pantai Saat Senja"
          >
            <div className="relative w-8 h-8 rounded-xl overflow-hidden border border-amber-400/70 shadow-md shadow-amber-950/60 shrink-0 bg-amber-950/40">
              <img
                src="./assets/aistudio/Petualangan_Pantai_Saat_Senja_3b752ed4.png"
                alt="Beach Explorer Logo"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-xs sm:text-sm font-serif-display font-bold tracking-tight text-amber-200 leading-tight">
                Beach Explorer
              </span>
              <span className="text-[9.5px] text-amber-400/80 font-sans tracking-wide leading-none">
                Sunset Beach VR
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {/* Quick Photo Snapshot */}
            <button
              onClick={handleTakeSnapshot}
              className="p-2 rounded-xl bg-neutral-900/70 border border-amber-500/25 text-amber-300 active:scale-95 transition-transform cursor-pointer"
              title="Ambil Foto Sunset"
              aria-label="Ambil Foto"
            >
              <Camera className="w-4 h-4" />
            </button>

            {/* UNIFIED SETTINGS POPUP BUTTON (MOBILE) */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-600/35 via-amber-500/25 to-amber-600/35 hover:from-amber-600/50 text-amber-200 border border-amber-400/50 text-xs font-bold backdrop-blur-md shadow-md active:scale-95 transition-all cursor-pointer"
              aria-label="Buka Pengaturan"
            >
              <Settings className="w-4 h-4 text-amber-300" />
              <span>Pengaturan</span>
              {firebaseUser && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </button>
          </div>
        </div>

        {/* Desktop Header Navigation (Hidden on mobile screens) */}
        <div className="hidden md:flex items-center justify-between w-full">
          {/* Zone 1: Wordmark with Beach Explorer Logo */}
          <button
            onClick={() => setShowLoadingScreen(true)}
            className="flex items-center gap-2.5 text-left cursor-pointer group active:scale-98 transition-transform"
            title="Klik untuk melihat Splash & Info Game"
          >
            <div className="relative w-9 h-9 rounded-xl overflow-hidden border border-amber-400/70 shadow-md shadow-amber-950/50 shrink-0 bg-amber-950/40 group-hover:border-amber-300 transition-colors">
              <img
                src="./assets/aistudio/Petualangan_Pantai_Saat_Senja_3b752ed4.png"
                alt="Beach Explorer Logo"
                className="w-full h-full object-cover object-top group-hover:scale-110 transition-transform duration-300"
              />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-serif-display font-bold tracking-tight text-amber-200 group-hover:text-amber-100 transition-colors leading-tight">
                  Beach Explorer
                </span>
                <span className="text-[10px] font-sans font-semibold px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  VR 360°
                </span>
              </div>
              <span className="text-xs text-amber-300/70 font-sans font-light tracking-wide leading-tight">
                Sunset Beach · 400m Golden Coast
              </span>
            </div>
          </button>

          {/* Zone 2: 5 clean text navigation links across the 400m beach */}
          <nav className="hidden xl:flex items-center gap-5 text-xs sm:text-sm font-medium text-neutral-300">
            <button
              onClick={() => setActiveViewSpot('west_cape')}
              className="hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer hover:underline underline-offset-4"
            >
              Tanjung Barat
            </button>
            <button
              onClick={() => setActiveViewSpot('shoreline')}
              className="hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer hover:underline underline-offset-4"
            >
              Pantai Tengah
            </button>
            <button
              onClick={() => setActiveViewSpot('palm_grove')}
              className="hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer hover:underline underline-offset-4"
            >
              Gundukan Nyiur
            </button>
            <button
              onClick={() => setActiveViewSpot('east_boulders')}
              className="hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer hover:underline underline-offset-4"
            >
              Karang Timur
            </button>
            <button
              onClick={() => setActiveViewSpot('relax_bench')}
              className="hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer hover:underline underline-offset-4 text-amber-400 font-semibold"
            >
              Duduk Santai
            </button>
          </nav>

          {/* Zone 3: Primary Desktop Actions - Unified into One Settings Menu at the Top */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* PWA Offline Install Action */}
            <PWAInstallButton variant="compact" />

            {/* Quick Shell Collection Badge */}
            <button
              onClick={() => setIsCollectionOpen(true)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-950/40 hover:bg-amber-900/60 text-amber-300 border border-amber-500/30 transition-all shadow-sm cursor-pointer"
              title="Buku Koleksi Kerang Pantai"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span className="whitespace-nowrap">
                Koleksi ({collectedShellIds.length}/{TOTAL_COLLECTIBLE_COUNT})
              </span>
            </button>

            {/* UNIFIED SETTINGS MENU BUTTON (PLACED AT TOP) */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-600/35 via-amber-500/25 to-neutral-900/90 hover:from-amber-600/45 hover:to-neutral-800 text-amber-200 hover:text-amber-100 text-xs font-bold border border-amber-400/50 hover:border-amber-300 transition-all shadow-md shadow-amber-950/30 active:scale-95 cursor-pointer relative"
              title="Buka Menu Pengaturan & Studio (Karakter, Environment 3D, Audio, Cloud)"
              aria-label="Menu Pengaturan"
            >
              <Settings className="w-4 h-4 text-amber-400" />
              <span className="whitespace-nowrap">Pengaturan</span>
              {firebaseUser && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Cloud Tersinkron" />
              )}
            </button>

            {/* Photo Capture */}
            <button
              onClick={handleTakeSnapshot}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900/70 hover:bg-neutral-800 text-amber-200 text-xs font-medium border border-amber-500/30 transition-all hover:border-amber-400 shadow-sm cursor-pointer"
              title="Ambil Foto Sunset"
            >
              <Camera className="w-3.5 h-3.5 text-amber-400" />
              <span className="whitespace-nowrap">Foto</span>
            </button>

            {/* VR Mode Trigger */}
            <button
              onClick={() => setVrRequested(true)}
              className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-neutral-950 text-xs font-bold shadow-md shadow-amber-600/30 transition-all cursor-pointer whitespace-nowrap"
              title="Mode VR Headset / 360°"
            >
              <Glasses className="w-4 h-4" />
              <span>{isVrSupported ? 'Mode VR' : 'VR / 360°'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. 3D WEBGL VR CANVAS SCENE (400-Meter Coastal Expanse) */}
      <main className="w-full h-full">
        <BeachScene
          onItemInspect={(item) => setActiveItem(item)}
          onNotification={handleNotification}
          onPhotoCaptureReady={(fn) => setCaptureFn(() => fn)}
          isMuted={isMuted}
          activeViewSpot={activeViewSpot}
          onViewSpotHandled={() => setActiveViewSpot('')}
          vrRequested={vrRequested}
          onVrReady={(supported) => setIsVrSupported(supported)}
          isThirdPerson={isThirdPerson}
          onPerspectiveChange={(tp) => setIsThirdPerson(tp)}
          collectedShellIds={collectedShellIds}
          onShellCollected={handleShellCollected}
          lookSensitivity={lookSensitivity}
          isJoystickVisible={isJoystickVisible}
          onSitStateChange={(sit) => setIsSitting(sit)}
          sitToggleRequested={sitToggleRequested}
          onSitToggleHandled={() => setSitToggleRequested(false)}
          activeCharacter={activeCharacter}
          environmentObjects={environmentObjects}
          environmentSettings={environmentSettings}
          customTeleportTarget={customTeleportTarget}
          onCustomTeleportHandled={() => setCustomTeleportTarget(null)}
          requestedGesture={requestedGesture}
          onGestureHandled={() => setRequestedGesture(null)}
          requestedExpression={requestedExpression}
          onExpressionHandled={() => setRequestedExpression(null)}
          requestedClip={requestedClip}
          onClipHandled={() => setRequestedClip(null)}
          jumpRequested={jumpRequested}
          onJumpHandled={() => setJumpRequested(false)}
          sprintToggleRequested={sprintToggleRequested}
          onSprintToggleHandled={() => setSprintToggleRequested(false)}
          onActiveClipNameChange={(name) => setActiveClipName(name)}
          onSprintingChange={(sp) => setIsSprinting(sp)}
          onGroundedChange={(gr) => setIsGrounded(gr)}
          onSceneReady={() => setIsSceneReady(true)}
        />
      </main>

      {/* 2.5 IMMERSIVE LOADING SCREEN & HERO ARTWORK */}
      {showLoadingScreen && (
        <LoadingScreen
          isSceneReady={isSceneReady}
          onEnterExperience={() => setShowLoadingScreen(false)}
          onAudioUnlock={() => beachAudio.resume()}
        />
      )}

      {/* 3. SIDE QUEST MISSION HUD (Desktop Only - Clean unobstructed view on mobile) */}
      <div className="hidden md:block">
        <ShellMissionHUD
          collectedCount={collectedShellIds.length}
          shellsFound={shellsFoundCount}
          stonesFound={stonesFoundCount}
          onOpenCollectionBook={() => setIsCollectionOpen(true)}
        />
      </div>

      {/* 4. COMPACT MOBILE MENU DRAWER (Smartphone Optimized) */}
      <MobileMenuModal
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        onActivateWalk={() => {
          setIsJoystickVisible(true);
          handleNotification('Kontrol berjalan (Joystick) siap digunakan.');
        }}
        onOpenCollection={() => setIsCollectionOpen(true)}
        collectedCount={collectedShellIds.length}
        totalShells={TOTAL_COLLECTIBLE_COUNT}
        isSitting={isSitting}
        onToggleSit={() => {
          setSitToggleRequested(true);
        }}
        isThirdPerson={isThirdPerson}
        onTogglePerspective={handleTogglePerspective}
        isMuted={isMuted}
        onToggleMute={() => {
          setIsMuted((prev) => !prev);
          handleNotification(isMuted ? 'Suara pantai diaktifkan.' : 'Suara pantai dibisukan.');
        }}
        lookSensitivity={lookSensitivity}
        onChangeSensitivity={(val) => setLookSensitivity(val)}
        onSelectViewSpot={(spot) => setActiveViewSpot(spot)}
        onTakeSnapshot={handleTakeSnapshot}
        onTriggerVR={() => setVrRequested(true)}
        isVrSupported={isVrSupported}
        firebaseUser={firebaseUser}
        onOpenCloudSync={() => setIsCloudSyncOpen(true)}
        onOpenAdmin={() => setIsAdminOpen(true)}
        onOpenEnvironmentManager={() => setIsEnvModalOpen(true)}
      />

      {/* 4.5 UNIFIED SETTINGS POPUP MODAL (Semua Menu Pengaturan & Studio) */}
      <UnifiedSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        isMuted={isMuted}
        onToggleMute={() => {
          setIsMuted((prev) => !prev);
          handleNotification(isMuted ? 'Suara pantai diaktifkan.' : 'Suara pantai dibisukan.');
        }}
        showBreathing={showBreathing}
        onToggleBreathing={() => setShowBreathing((prev) => !prev)}
        isThirdPerson={isThirdPerson}
        onTogglePerspective={handleTogglePerspective}
        activeViewSpot={activeViewSpot}
        onSelectViewSpot={(spot) => setActiveViewSpot(spot)}
        lookSensitivity={lookSensitivity}
        onChangeSensitivity={(val) => setLookSensitivity(val)}
        isJoystickVisible={isJoystickVisible}
        onToggleJoystick={() => {
          setIsJoystickVisible((prev) => !prev);
          handleNotification(!isJoystickVisible ? 'Joystick virtual diaktifkan.' : 'Joystick virtual disembunyikan.');
        }}
        isSitting={isSitting}
        onToggleSit={() => setSitToggleRequested(true)}
        activeCharacter={activeCharacter}
        onOpenCharacterAdmin={() => setIsAdminOpen(true)}
        animationClips={activeCharacter?.animationClips || []}
        activeClipName={activeClipName}
        onPlayClip={(clip) => setRequestedClip({ action: 'play', name: clip })}
        onStopClip={() => setRequestedClip({ action: 'stop' })}
        onPlayGesture={(gesture) => setRequestedGesture(gesture)}
        onSetExpression={(expr) => setRequestedExpression(expr)}
        onJump={() => setJumpRequested(true)}
        onToggleSprint={() => setSprintToggleRequested(true)}
        isSprinting={isSprinting}
        isGrounded={isGrounded}
        environmentObjectsCount={environmentObjects.length}
        environmentSettings={environmentSettings}
        onUpdateEnvironmentSettings={handleUpdateEnvironmentSettings}
        onOpenEnvironmentManager={() => setIsEnvModalOpen(true)}
        firebaseUser={firebaseUser}
        onOpenCloudSync={() => setIsCloudSyncOpen(true)}
        collectedCount={collectedShellIds.length}
        totalShells={TOTAL_COLLECTIBLE_COUNT}
        onOpenCollection={() => setIsCollectionOpen(true)}
        onTakeSnapshot={handleTakeSnapshot}
        onTriggerVR={() => setVrRequested(true)}
        isVrSupported={isVrSupported}
        onOpenLoadingScreen={() => setShowLoadingScreen(true)}
      />

      {/* 5. SHELL & RARE STONES COLLECTION BOOK MODAL */}
      <ShellCollectionModal
        isOpen={isCollectionOpen}
        onClose={() => setIsCollectionOpen(false)}
        collectedIds={collectedShellIds}
        onInspectItem={(item) => setActiveItem(item)}
        onResetProgress={handleResetProgress}
        user={firebaseUser}
        onOpenCloudSync={() => setIsCloudSyncOpen(true)}
      />

      {/* 5.5 FIREBASE CLOUD SYNC & AUTH MODAL */}
      <CloudSyncModal
        isOpen={isCloudSyncOpen}
        onClose={() => setIsCloudSyncOpen(false)}
        user={firebaseUser}
        collectedIds={collectedShellIds}
        onNotification={handleNotification}
      />

      {/* 6. ADMIN 3D CHARACTER MANAGER MODAL (.GLB) */}
      <AdminPanel
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        characters={characters}
        activeCharacterId={activeCharacterId}
        onSelectActiveCharacter={handleSelectActiveCharacter}
        onSaveCharacter={handleSaveCharacter}
        onDeleteCharacter={handleDeleteCharacter}
        onNotification={handleNotification}
        onOpenEnvironmentManager={() => {
          setIsAdminOpen(false);
          setIsEnvModalOpen(true);
        }}
      />

      {/* 6.5 ENVIRONMENT & 3D SCENE MANAGER MODAL (.GLB) */}
      <EnvironmentManagerModal
        isOpen={isEnvModalOpen}
        onClose={() => setIsEnvModalOpen(false)}
        environmentObjects={environmentObjects}
        environmentSettings={environmentSettings}
        onSaveObject={handleSaveEnvironmentObject}
        onDeleteObject={handleDeleteEnvironmentObject}
        onUpdateSettings={handleUpdateEnvironmentSettings}
        onTeleportTo={(pos) => setCustomTeleportTarget(pos)}
        onNotification={handleNotification}
        onOpenCharacterAdmin={() => {
          setIsEnvModalOpen(false);
          setIsAdminOpen(true);
        }}
      />

      {/* 7. NOTIFICATION POPUP */}
      {notification && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-[80] animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="bg-neutral-900/90 backdrop-blur-md border border-amber-400/40 text-amber-100 text-xs sm:text-sm px-4 sm:px-5 py-2 sm:py-2.5 rounded-full shadow-2xl flex items-center gap-2 max-w-sm sm:max-w-lg text-center">
            <Compass className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{notification}</span>
          </div>
        </div>
      )}

      {/* 8. GUIDED BREATHING WIDGET */}
      {showBreathing && <BreathingWidget onClose={() => setShowBreathing(false)} />}

      {/* 9. 3D ITEM INSPECT MODAL */}
      <ItemInspectModal item={activeItem} onClose={() => setActiveItem(null)} />

      {/* 10. PHOTO SNAPSHOT MODAL */}
      <PhotoModal photoUrl={photoUrl} onClose={() => setPhotoUrl(null)} />

      {/* 10. DESKTOP HELPER BAR (Hidden on mobile to preserve 100% full screen view) */}
      <footer className="hidden md:flex absolute bottom-4 left-4 right-4 z-20 pointer-events-none items-end justify-between">
        {/* Quick Location & Ambiance Info */}
        <div className="pointer-events-auto bg-neutral-950/60 backdrop-blur-md border border-white/10 rounded-xl px-4 py-2.5 text-xs text-neutral-300 max-w-md">
          <div className="flex items-center gap-1.5 text-amber-300 font-semibold mb-0.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Pesisir Sunset 400 Meter · 25 Item Koleksi (20 Kerang & 5 Batu Unik)</span>
          </div>
          <p className="text-[11px] text-neutral-400 leading-normal">
            Jelajahi garis pantai luas dari tanjung karang barat hingga timur. Tekan <kbd className="px-1 py-0.2 bg-neutral-800 rounded border border-neutral-700 text-amber-300 font-mono">V</kbd> untuk melihat karaktermu, dan <kbd className="px-1 py-0.2 bg-neutral-800 rounded border border-neutral-700 text-amber-300 font-mono">ESC</kbd> untuk melepas kursor.
          </p>
        </div>

        {/* Controls Help Badge Toggle */}
        <button
          onClick={() => setShowHelp((prev) => !prev)}
          className="pointer-events-auto p-2 rounded-xl bg-neutral-950/60 backdrop-blur-md border border-white/10 text-neutral-400 hover:text-amber-200 transition-colors ml-2"
          aria-label="Petunjuk Kontrol"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </footer>

      {/* 11. DESKTOP CONTROLS GUIDE OVERLAY (Toggle) */}
      {showHelp && (
        <div className="hidden md:block absolute top-16 right-4 sm:right-8 z-30 w-72 sm:w-80 bg-neutral-900/90 backdrop-blur-md border border-amber-500/30 rounded-2xl p-4 shadow-2xl text-neutral-200 animate-in fade-in duration-200">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
            <span className="text-xs font-semibold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              Petunjuk Navigasi VR
            </span>
            <button
              onClick={() => setShowHelp(false)}
              className="text-neutral-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 text-xs text-neutral-300">
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">Jalan Santai:</span>
              <kbd className="px-1.5 py-0.5 bg-neutral-800 rounded border border-neutral-700 text-[11px] font-mono text-amber-200">W A S D / Joystick</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">Lihat 360°:</span>
              <span className="text-neutral-200">Klik & Gerakkan Mouse / Seret Layar</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">Sudut Pandang (1st / 3rd):</span>
              <kbd className="px-1.5 py-0.5 bg-neutral-800 rounded border border-neutral-700 text-[11px] font-mono text-amber-200">Tombol V / C</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">Ambil Kerang / Duduk:</span>
              <kbd className="px-1.5 py-0.5 bg-neutral-800 rounded border border-neutral-700 text-[11px] font-mono text-amber-200">E / Ketuk Layar</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">Lari Santai:</span>
              <kbd className="px-1.5 py-0.5 bg-neutral-800 rounded border border-neutral-700 text-[11px] font-mono text-amber-200">Shift</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">Lepaskan Kursor:</span>
              <kbd className="px-1.5 py-0.5 bg-neutral-800 rounded border border-neutral-700 text-[11px] font-mono text-amber-200">ESC</kbd>
            </div>
          </div>
        </div>
      )}

      {/* 12. OFFLINE STATUS INDICATOR */}
      <OfflineIndicator />
    </div>
  );
}


