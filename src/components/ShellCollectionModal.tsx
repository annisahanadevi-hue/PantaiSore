/**
 * ShellCollectionModal - Interactive Collection Book for 20 Seashells & 5 Rare Stones
 * Features:
 * - 25 Collectibles (20 Kerang + 5 Batu Unik)
 * - Tabs: Semua (25), Kerang (20), Batu Unik (5)
 * - Filter by Found / Missing
 * - Live 3D inspection modal integration upon clicking any collected item
 * - Overall progress and breakdown badges
 * - Reset progress option
 */
import React, { useState, useMemo } from 'react';
import {
  X,
  Trophy,
  Sparkles,
  MapPin,
  CheckCircle2,
  HelpCircle,
  Gem,
  RotateCcw,
  Eye,
} from 'lucide-react';
import {
  SHELL_AND_STONE_LIST,
  CollectibleItem,
  TOTAL_COLLECTIBLE_COUNT,
  TOTAL_SHELL_COUNT,
  TOTAL_STONE_COUNT,
  clearCollectibles,
} from '../utils/shellCollection';
import { InteractiveItem } from './BeachScene';
import { User as FirebaseUser } from 'firebase/auth';
import { Cloud, CloudCheck } from 'lucide-react';

interface ShellCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  collectedIds: string[];
  onInspectItem?: (item: InteractiveItem) => void;
  onResetProgress?: () => void;
  user?: FirebaseUser | null;
  onOpenCloudSync?: () => void;
}

export const ShellCollectionModal: React.FC<ShellCollectionModalProps> = ({
  isOpen,
  onClose,
  collectedIds,
  onInspectItem,
  onResetProgress,
  user,
  onOpenCloudSync,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'shell' | 'stone'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'found' | 'missing'>('all');
  const [selectedItem, setSelectedItem] = useState<CollectibleItem | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Statistics
  const totalCount = TOTAL_COLLECTIBLE_COUNT;
  const foundCount = collectedIds.length;
  const isAllCompleted = foundCount >= totalCount;

  const foundShellsCount = useMemo(() => {
    return SHELL_AND_STONE_LIST.filter(
      (i) => i.type === 'shell' && collectedIds.includes(i.id)
    ).length;
  }, [collectedIds]);

  const foundStonesCount = useMemo(() => {
    return SHELL_AND_STONE_LIST.filter(
      (i) => i.type === 'stone' && collectedIds.includes(i.id)
    ).length;
  }, [collectedIds]);

  // Filtered list
  const filteredItems = useMemo(() => {
    return SHELL_AND_STONE_LIST.filter((item) => {
      // Type tab
      if (activeTab === 'shell' && item.type !== 'shell') return false;
      if (activeTab === 'stone' && item.type !== 'stone') return false;

      // Status filter
      const isFound = collectedIds.includes(item.id);
      if (statusFilter === 'found' && !isFound) return false;
      if (statusFilter === 'missing' && isFound) return false;

      return true;
    });
  }, [activeTab, statusFilter, collectedIds]);

  if (!isOpen) return null;

  const handleCardClick = (item: CollectibleItem) => {
    const isFound = collectedIds.includes(item.id);
    if (!isFound) {
      setSelectedItem(item);
      return;
    }
    setSelectedItem(item);
    if (onInspectItem) {
      onInspectItem({
        id: `inspect_${item.id}`,
        name: item.name,
        type: item.type === 'stone' ? 'pebble' : 'shell',
        position: item.position,
        description: item.description,
        lore: item.funFact,
        collectibleId: item.id,
      });
    }
  };

  const handleConfirmReset = () => {
    clearCollectibles();
    onResetProgress?.();
    setShowResetConfirm(false);
    setSelectedItem(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl max-h-[92vh] bg-neutral-900/95 border border-amber-500/35 rounded-3xl shadow-2xl flex flex-col text-neutral-100 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-white/10 bg-gradient-to-r from-amber-950/50 via-neutral-900 to-neutral-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/35 flex items-center justify-center text-amber-300 shadow-inner">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-serif-display font-semibold text-amber-100 tracking-wide">
                  🐚 Shells & Rare Stones Collection
                </h2>
                {isAllCompleted && (
                  <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-neutral-950 uppercase tracking-wider shadow">
                    <Trophy className="w-3 h-3" />
                    Selesai
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-neutral-400">
                Pesisir Pantai 400 Meter · Total Ditemukan:{' '}
                <span className="font-semibold text-amber-300 font-mono">
                  {foundCount}
                </span>{' '}
                / {totalCount} item
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenCloudSync && (
              <button
                onClick={onOpenCloudSync}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-neutral-800/80 hover:bg-neutral-800 border border-white/10 text-xs font-medium text-amber-200 transition-colors"
                title="Firebase Cloud Sync"
              >
                {user ? (
                  <>
                    <CloudCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="hidden sm:inline text-[11px] text-emerald-300">Tersinkron Cloud</span>
                  </>
                ) : (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-amber-400" />
                    <span className="hidden sm:inline text-[11px]">Simpan ke Cloud</span>
                  </>
                )}
              </button>
            )}

            <button
              onClick={() => setShowResetConfirm(true)}
              className="p-2 rounded-xl text-neutral-400 hover:text-amber-300 hover:bg-neutral-800 transition-colors"
              title="Reset Progres Koleksi"
              aria-label="Reset Progres"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-700 transition-colors"
              aria-label="Tutup Menu Koleksi"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Progress Bar & Badges */}
        <div className="px-5 sm:px-6 py-2.5 bg-neutral-950/65 border-b border-white/5 flex flex-col gap-2 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs">
            <div className="flex items-center gap-3">
              <span className="text-neutral-300 text-[11px]">
                Progres Keseluruhan:{' '}
                <span className="font-bold text-amber-300 font-mono">
                  {Math.round((foundCount / totalCount) * 100)}%
                </span>
              </span>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded-md bg-amber-950/40 border border-amber-500/25 text-amber-200">
                  🐚 Kerang: {foundShellsCount} / {TOTAL_SHELL_COUNT}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-cyan-950/40 border border-cyan-500/25 text-cyan-200">
                  💎 Batu Unik: {foundStonesCount} / {TOTAL_STONE_COUNT}
                </span>
              </div>
            </div>

            <span className="text-[11px] text-neutral-400 italic">
              Tekan item yang sudah ditemukan untuk memeriksa model 3D 360°
            </span>
          </div>

          <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden">
            <div
              style={{ width: `${(foundCount / totalCount) * 100}%` }}
              className="h-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-300 transition-all duration-500"
            />
          </div>

          {/* Trophy Banner */}
          {isAllCompleted && (
            <div className="p-2.5 rounded-2xl bg-gradient-to-r from-amber-600/20 via-amber-500/15 to-yellow-500/20 border border-amber-400/40 text-amber-200 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-6 h-6 text-yellow-400 shrink-0 animate-bounce" />
                <div>
                  <span className="font-bold text-amber-300 text-sm">
                    🏆 Master Coastal Collector!
                  </span>
                  <p className="text-[11px] text-amber-200/90 leading-tight">
                    Luar biasa! Kamu telah menjelajahi seluruh pesisir 400 meter dan mengumpulkan semua 20 jenis kerang serta 5 batu unik di Sunset Beach!
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Filter Navigation Tabs */}
        <div className="px-5 sm:px-6 py-2.5 bg-neutral-900 border-b border-white/5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          {/* Main Category Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-neutral-950/70 border border-white/5">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'all'
                  ? 'bg-amber-500 text-neutral-950 shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Semua ({totalCount})
            </button>
            <button
              onClick={() => setActiveTab('shell')}
              className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'shell'
                  ? 'bg-amber-500 text-neutral-950 shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <span>🐚 Kerang</span>
              <span className="text-[10px] opacity-75">({TOTAL_SHELL_COUNT})</span>
            </button>
            <button
              onClick={() => setActiveTab('stone')}
              className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'stone'
                  ? 'bg-amber-500 text-neutral-950 shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Gem className="w-3 h-3 text-cyan-300" />
              <span>Batu Unik</span>
              <span className="text-[10px] opacity-75">({TOTAL_STONE_COUNT})</span>
            </button>
          </div>

          {/* Status Filter Buttons */}
          <div className="flex items-center gap-1 text-xs">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1 rounded-lg border transition-colors ${
                statusFilter === 'all'
                  ? 'bg-neutral-800 border-amber-500/40 text-amber-200'
                  : 'bg-transparent border-white/5 text-neutral-400 hover:text-white'
              }`}
            >
              Semua Status
            </button>
            <button
              onClick={() => setStatusFilter('found')}
              className={`px-2.5 py-1 rounded-lg border transition-colors flex items-center gap-1 ${
                statusFilter === 'found'
                  ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                  : 'bg-transparent border-white/5 text-neutral-400 hover:text-white'
              }`}
            >
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>Ditemukan ({foundCount})</span>
            </button>
            <button
              onClick={() => setStatusFilter('missing')}
              className={`px-2.5 py-1 rounded-lg border transition-colors flex items-center gap-1 ${
                statusFilter === 'missing'
                  ? 'bg-neutral-800 border-neutral-600 text-neutral-300'
                  : 'bg-transparent border-white/5 text-neutral-400 hover:text-white'
              }`}
            >
              <HelpCircle className="w-3 h-3 text-neutral-400" />
              <span>Belum ({totalCount - foundCount})</span>
            </button>
          </div>
        </div>

        {/* Grid of Collectible Cards */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 overscroll-contain">
          {filteredItems.map((item, index) => {
            const isFound = collectedIds.includes(item.id);
            const isSelected = selectedItem?.id === item.id;

            return (
              <div
                key={item.id}
                onClick={() => handleCardClick(item)}
                className={`p-3.5 sm:p-4 rounded-2xl border transition-all text-left flex flex-col justify-between ${
                  isFound
                    ? 'bg-neutral-800/60 hover:bg-neutral-800 border-amber-500/30 hover:border-amber-400/60 cursor-pointer shadow-md'
                    : 'bg-neutral-900/35 border-white/5 opacity-65 cursor-pointer hover:opacity-85'
                } ${isSelected ? 'ring-2 ring-amber-400 bg-neutral-800' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono text-neutral-400">
                      #{String(index + 1).padStart(2, '0')} · {item.type === 'stone' ? 'Batu' : 'Kerang'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                          item.rarity === 'Legendaris'
                            ? 'bg-amber-500/30 text-amber-300 border border-amber-400/40'
                            : item.rarity === 'Langka'
                            ? 'bg-purple-500/30 text-purple-300 border border-purple-400/40'
                            : item.rarity === 'Menarik'
                            ? 'bg-teal-500/30 text-teal-300 border border-teal-400/40'
                            : 'bg-neutral-800 text-neutral-400'
                        }`}
                      >
                        {item.rarity}
                      </span>

                      {isFound ? (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Ditemukan</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] text-neutral-400 bg-neutral-800 px-2 py-0.5 rounded-full">
                          <HelpCircle className="w-3 h-3" />
                          <span>Belum</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 my-2">
                    {/* Visual Icon / Badge */}
                    <div
                      style={{
                        backgroundColor: isFound ? item.accentColor : '#212121',
                        borderColor: isFound ? '#f59e0b' : '#3a3a3a',
                      }}
                      className="w-12 h-12 rounded-2xl border-2 flex items-center justify-center text-2xl shadow-inner shrink-0 transition-transform hover:scale-105"
                    >
                      {isFound ? (item.type === 'stone' ? '💎' : '🐚') : '❓'}
                    </div>

                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-neutral-100 line-clamp-1">
                        {isFound ? item.name : '??? (Tersembunyi)'}
                      </h4>
                      <p className="text-[11px] text-amber-300/80 truncate">
                        {isFound ? item.colorTag : 'Petunjuk Eksplorasi'}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-neutral-300 mt-2 line-clamp-2 leading-relaxed">
                    {isFound ? item.description : item.zoneHint}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-neutral-400">
                  <span className="flex items-center gap-1 truncate max-w-[200px]">
                    <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                    <span className="truncate">{item.zoneHint.split('(')[0]}</span>
                  </span>
                  {isFound ? (
                    <span className="flex items-center gap-1 text-amber-300 font-semibold hover:underline">
                      <Eye className="w-3 h-3" />
                      <span>3D</span>
                    </span>
                  ) : (
                    <span className="text-[10px] text-neutral-500 italic">Cari di pantai</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Item Detailed Card */}
        {selectedItem && (
          <div className="p-4 bg-neutral-950 border-t border-amber-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <span className="text-3xl shrink-0">
                {collectedIds.includes(selectedItem.id)
                  ? selectedItem.type === 'stone'
                    ? '💎'
                    : '🐚'
                  : '❓'}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-amber-200">
                    {collectedIds.includes(selectedItem.id)
                      ? selectedItem.name
                      : 'Belum Ditemukan: ' + selectedItem.name}
                  </h3>
                  <span className="text-[10px] text-neutral-400">
                    ({selectedItem.rarity})
                  </span>
                </div>
                <p className="text-xs text-neutral-300">
                  {collectedIds.includes(selectedItem.id)
                    ? selectedItem.funFact
                    : `Petunjuk Lokasi: ${selectedItem.zoneHint}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              {collectedIds.includes(selectedItem.id) && onInspectItem && (
                <button
                  onClick={() => handleCardClick(selectedItem)}
                  className="text-xs font-semibold text-neutral-950 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 transition-colors flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Periksa 3D</span>
                </button>
              )}
              <button
                onClick={() => setSelectedItem(null)}
                className="text-xs text-neutral-400 hover:text-white px-3 py-1.5 rounded-xl bg-neutral-800 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="px-5 sm:px-6 py-3 border-t border-white/10 bg-neutral-950 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-400 shrink-0">
          <span>Jelajahi garis pantai 400 meter dari Barat ke Timur saat matahari terbenam.</span>
          <button
            onClick={onClose}
            className="w-full sm:w-auto py-2 px-5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-neutral-950 font-semibold transition-all shadow-md shadow-amber-600/25"
          >
            Lanjut Berjalan di Pantai
          </button>
        </div>

        {/* Reset Confirmation Overlay */}
        {showResetConfirm && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="bg-neutral-900 border border-amber-500/40 rounded-2xl p-5 max-w-sm text-center space-y-3 shadow-2xl">
              <RotateCcw className="w-8 h-8 text-amber-400 mx-auto" />
              <h4 className="text-sm font-bold text-neutral-100">Reset Progres Koleksi?</h4>
              <p className="text-xs text-neutral-300">
                Apakah kamu ingin mengulang misi pencarian dan mengembalikan seluruh 25 kerang & batu unik ke pesisir pantai?
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3 py-1.5 rounded-xl bg-neutral-800 text-neutral-300 text-xs hover:bg-neutral-700"
                >
                  Batal
                </button>
                <button
                  onClick={handleConfirmReset}
                  className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs shadow-md"
                >
                  Ya, Reset Koleksi
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
