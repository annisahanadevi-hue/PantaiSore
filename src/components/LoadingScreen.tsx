import React, { useState, useEffect } from 'react';
import { Sparkles, Play, Compass, Volume2, RotateCcw } from 'lucide-react';

interface LoadingScreenProps {
  isSceneReady: boolean;
  onEnterExperience: () => void;
  onAudioUnlock?: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  isSceneReady,
  onEnterExperience,
  onAudioUnlock,
}) => {
  const [progress, setProgress] = useState<number>(10);
  const [statusText, setStatusText] = useState<string>('Menyiapkan pesisir pantai 400 meter...');
  const [isReadyToEnter, setIsReadyToEnter] = useState<boolean>(false);
  const [isFadingOut, setIsFadingOut] = useState<boolean>(false);

  useEffect(() => {
    // Realistic multi-stage loading progression
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev < 30) {
          setStatusText('Membangkitkan ombak samudra & refleksi cahaya senja...');
          return prev + 4;
        } else if (prev < 60) {
          setStatusText('Memuat tekstur pasir keemasan & rumpun pohon kelapa...');
          return prev + 3;
        } else if (prev < 85) {
          setStatusText('Menyebarkan 20 kerang dan 5 batu permata unik di pesisir...');
          return prev + (isSceneReady ? 4 : 1.5);
        } else if (prev < 99) {
          if (isSceneReady) {
            setStatusText('Menyelaraskan karakter & kontrol penjelajahan 360°...');
            return prev + 5;
          }
          return prev;
        } else {
          setStatusText('Pantai siap dijelajahi! Selamat datang di Beach Explorer.');
          setIsReadyToEnter(true);
          clearInterval(interval);
          return 100;
        }
      });
    }, 75);

    return () => clearInterval(interval);
  }, [isSceneReady]);

  // Fast-track when Three.js scene is fully initialized
  useEffect(() => {
    if (isSceneReady && progress >= 90) {
      setProgress(100);
      setStatusText('Pantai siap dijelajahi! Selamat datang di Beach Explorer.');
      setIsReadyToEnter(true);
    }
  }, [isSceneReady, progress]);

  const handleStart = () => {
    onAudioUnlock?.();
    setIsFadingOut(true);
    setTimeout(() => {
      onEnterExperience();
    }, 600);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-neutral-950 p-2 sm:p-4 md:p-6 transition-opacity duration-700 select-none overflow-y-auto ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Ambient background glow & atmospheric sunset backdrop */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute inset-0 bg-cover bg-center filter blur-2xl scale-110 opacity-40 brightness-75 transition-all duration-1000"
          style={{
            backgroundImage: "url('./assets/aistudio/Layar_Pemuatan_Pantai_Tropis_Sunset_08089627.png')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/60 to-neutral-950/80" />
      </div>

      {/* Main Adaptive Landscape Container (16:9 ratio, responsive on mobile & desktop) */}
      <div className="relative z-10 w-full max-w-4xl lg:max-w-5xl my-auto flex flex-col items-center">
        {/* Landscape Artwork Frame (Fits within screen height on mobile landscape and portrait) */}
        <div className="relative w-full aspect-[16/9] max-h-[66vh] sm:max-h-[74vh] md:max-h-[78vh] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl shadow-amber-950/90 border border-amber-500/40 bg-neutral-900 group">
          <img
            src="./assets/aistudio/Layar_Pemuatan_Pantai_Tropis_Sunset_08089627.png"
            alt="Beach Explorer - Layar Pemuatan Pantai Tropis Sunset"
            className="w-full h-full object-cover object-center transition-transform duration-1000 group-hover:scale-[1.01]"
          />

          {/* Vignette gradient in lower third for optimal contrast and readability */}
          <div className="absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none" />

          {/* THE ONE AND ONLY UNIFIED ADAPTIVE LOADING SYSTEM */}
          <div className="absolute inset-x-0 bottom-2.5 sm:bottom-4 md:bottom-6 px-3 sm:px-6 flex flex-col items-center gap-1.5 sm:gap-2.5">
            {/* Status Text & Dynamic Shell Icon */}
            <div className="flex items-center justify-center gap-1.5 text-amber-100 text-[10px] sm:text-xs md:text-sm font-medium drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] text-center max-w-[92%] truncate">
              <span className="text-amber-300 animate-bounce text-xs sm:text-sm">🐚</span>
              <span className="truncate">{statusText}</span>
            </div>

            {/* Single Responsive Golden Progress Bar (Adapts width smoothly from mobile to desktop) */}
            <div className="w-[88%] sm:w-[70%] md:w-[58%] max-w-md relative">
              <div className="w-full h-2.5 sm:h-3.5 md:h-4 bg-neutral-950/90 rounded-full border border-amber-400/80 overflow-hidden p-0.5 shadow-xl shadow-amber-950/90 backdrop-blur-md">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-300 to-amber-400 shadow-md shadow-amber-300/70 transition-all duration-300 relative"
                  style={{ width: `${Math.min(100, Math.max(6, progress))}%` }}
                >
                  {/* Subtle light sweep animation */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent animate-pulse" />
                </div>
              </div>

              {/* Progress Labels: Adaptive text size */}
              <div className="flex justify-between items-center mt-1 px-1 text-[9px] sm:text-[11px] md:text-xs text-amber-200 font-bold tracking-wider drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-400 hidden xs:inline" />
                  MEMUAT PANTAI
                </span>
                <span className="font-mono">{Math.round(progress)}%</span>
              </div>
            </div>

            {/* Action Buttons: Responsive & Thumb-Friendly */}
            <div className="w-[88%] sm:w-[70%] md:w-[58%] max-w-md mt-0.5 sm:mt-1 flex justify-center">
              {isReadyToEnter ? (
                <button
                  onClick={handleStart}
                  className="w-full py-2 sm:py-2.5 px-4 sm:px-6 rounded-xl sm:rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-neutral-950 font-bold text-xs sm:text-sm md:text-base shadow-xl shadow-amber-500/50 border border-amber-200 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer animate-pulse"
                >
                  <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-neutral-950" />
                  <span>Mulai Petualangan Pantai</span>
                </button>
              ) : (
                <button
                  onClick={handleStart}
                  className="py-1 sm:py-1.5 px-3.5 sm:px-5 rounded-lg sm:rounded-xl bg-amber-950/70 hover:bg-amber-900/90 border border-amber-500/40 text-amber-300/90 hover:text-amber-100 text-[10px] sm:text-xs font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer backdrop-blur-md shadow-md"
                >
                  <Compass className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400" />
                  <span>Lewati Loading</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Feature Badges & Mobile Orientation Hint */}
        <div className="mt-2.5 sm:mt-3.5 w-full flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] sm:text-xs text-amber-200/80 font-medium">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-amber-950/50 border border-amber-500/30">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>Pesisir 400m</span>
            </span>
            <span className="flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-amber-950/50 border border-amber-500/30">
              <span>🐚 20 Kerang</span>
            </span>
            <span className="flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-amber-950/50 border border-amber-500/30">
              <span>💎 5 Batu Unik</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-amber-400/90 bg-neutral-900/80 border border-amber-500/25 px-2.5 py-0.5 sm:py-1 rounded-full">
            <RotateCcw className="w-3 h-3 text-amber-400" />
            <span className="text-[10px] sm:text-[10.5px]">Format Landscape (Adaptif Mobile & Desktop)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
