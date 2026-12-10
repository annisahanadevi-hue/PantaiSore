/**
 * BreathingWidget - Guided Breathing with Ocean Waves
 * Synced to the 7.5s procedural wave swell & foam recession
 */
import React, { useEffect, useState } from 'react';
import { Wind, X } from 'lucide-react';

interface BreathingWidgetProps {
  onClose: () => void;
}

export const BreathingWidget: React.FC<BreathingWidgetProps> = ({ onClose }) => {
  const [phase, setPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');

  useEffect(() => {
    let timeoutId: number;

    const cycle = () => {
      // Inhale 3.5s (ombak mendekat)
      setPhase('inhale');
      timeoutId = window.setTimeout(() => {
        // Hold 1.5s (puncak ombak)
        setPhase('hold');
        timeoutId = window.setTimeout(() => {
          // Exhale 3.5s (ombak surut)
          setPhase('exhale');
          timeoutId = window.setTimeout(cycle, 3500);
        }, 1500);
      }, 3500);
    };

    cycle();

    return () => clearTimeout(timeoutId);
  }, []);

  const getPhaseText = () => {
    if (phase === 'inhale') return 'Tarik Napas Perlahan (Ombak Naik)';
    if (phase === 'hold') return 'Tahan Sejenak...';
    return 'Hembuskan Napas (Ombak Surut)';
  };

  return (
    <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center animate-in fade-in zoom-in-95 duration-200">
      <div className="relative px-6 py-4 rounded-2xl bg-neutral-900/80 backdrop-blur-md border border-amber-500/30 text-amber-100 shadow-2xl flex flex-col items-center min-w-[280px]">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-neutral-400 hover:text-white transition-colors"
          aria-label="Tutup Meditasi"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 text-xs text-amber-400 font-semibold mb-3 uppercase tracking-wider">
          <Wind className="w-4 h-4 animate-spin" style={{ animationDuration: '8s' }} />
          <span>Irama Napas Bersama Ombak</span>
        </div>

        {/* Pulsing Breathing Ring */}
        <div className="relative w-24 h-24 my-2 flex items-center justify-center">
          <div
            className={`absolute inset-0 rounded-full border-2 border-amber-400/40 transition-all duration-[3500ms] ease-in-out ${
              phase === 'inhale'
                ? 'scale-125 bg-amber-500/20'
                : phase === 'hold'
                ? 'scale-125 bg-amber-400/30'
                : 'scale-75 bg-transparent'
            }`}
          />
          <span className="relative text-xs font-medium text-amber-200 uppercase tracking-widest text-center">
            {phase}
          </span>
        </div>

        <p className="text-sm font-medium text-amber-100 mt-2 text-center">
          {getPhaseText()}
        </p>
      </div>
    </div>
  );
};
