/**
 * ShellMissionHUD - Discreet Side-Quest HUD for Shells & Rare Stones Collection
 * Displays current progress ("Koleksi: 12 / 25") with breakdown for 20 kerang & 5 batu unik.
 */
import React, { useState } from 'react';
import { Trophy, ChevronDown, ChevronUp, BookOpen, Sparkles } from 'lucide-react';
import { TOTAL_COLLECTIBLE_COUNT, TOTAL_SHELL_COUNT, TOTAL_STONE_COUNT } from '../utils/shellCollection';

interface ShellMissionHUDProps {
  collectedCount: number;
  shellsFound?: number;
  stonesFound?: number;
  onOpenCollectionBook: () => void;
}

export const ShellMissionHUD: React.FC<ShellMissionHUDProps> = ({
  collectedCount,
  shellsFound = 0,
  stonesFound = 0,
  onOpenCollectionBook,
}) => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const total = TOTAL_COLLECTIBLE_COUNT; // 25
  const isComplete = collectedCount >= total;

  return (
    <div className="absolute top-16 left-4 z-20 pointer-events-auto select-none transition-all duration-300">
      <div className="bg-neutral-950/80 backdrop-blur-md border border-amber-500/35 rounded-2xl p-3 shadow-xl text-neutral-100 max-w-[280px] sm:max-w-[300px]">
        {/* Header with collapse toggle */}
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/10">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-sm">🐚</span>
            <span className="text-xs font-semibold text-amber-300 tracking-wide uppercase truncate">
              Shells & Rare Stones
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={onOpenCollectionBook}
              className="p-1 rounded-lg text-neutral-400 hover:text-amber-300 hover:bg-neutral-800 transition-colors"
              title="Buka Buku Koleksi"
            >
              <BookOpen className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
              aria-label="Toggle Misi Sampingan"
            >
              {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Mission Content */}
        {!isCollapsed && (
          <div className="mt-2 space-y-1.5">
            <p className="text-[11px] text-neutral-300 leading-snug">
              Temukan 20 jenis kerang dan 5 batu unik di sepanjang pesisir 400 meter.
            </p>

            <div className="flex items-center justify-between text-xs font-medium text-neutral-200 pt-0.5">
              <span>Progres Koleksi:</span>
              <span className="text-amber-300 font-semibold font-mono text-xs">
                {collectedCount} / {total} ({Math.round((collectedCount / total) * 100)}%)
              </span>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-neutral-800 h-1.5 rounded-full overflow-hidden">
              <div
                style={{ width: `${(collectedCount / total) * 100}%` }}
                className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 transition-all duration-300"
              />
            </div>

            {/* Breakdown Indicators */}
            <div className="flex items-center justify-between text-[10px] text-neutral-400 pt-0.5">
              <span className="flex items-center gap-1">
                <span>🐚 Kerang:</span>
                <span className="font-mono text-amber-200">{shellsFound}/{TOTAL_SHELL_COUNT}</span>
              </span>
              <span className="flex items-center gap-1">
                <span>💎 Batu Unik:</span>
                <span className="font-mono text-cyan-200">{stonesFound}/{TOTAL_STONE_COUNT}</span>
              </span>
            </div>

            {/* Completed badge or open book button */}
            {isComplete ? (
              <div className="pt-1 text-[11px] font-bold text-amber-300 flex items-center gap-1.5 animate-pulse">
                <Trophy className="w-4 h-4 text-yellow-400 shrink-0" />
                <span>🏆 Master Coastal Collector!</span>
              </div>
            ) : (
              <button
                onClick={onOpenCollectionBook}
                className="w-full mt-1 py-1.5 text-[11px] font-semibold text-amber-200 hover:text-amber-100 bg-amber-950/40 hover:bg-amber-950/60 rounded-xl border border-amber-500/30 text-center transition-colors flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3 h-3 text-amber-400" />
                <span>Buku Koleksi ({total - collectedCount} tersisa)</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
