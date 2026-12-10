/**
 * PhotoModal - Golden Hour Sunset Beach Snapshot
 */
import React from 'react';
import { X, Download, Share2, Sparkles } from 'lucide-react';

interface PhotoModalProps {
  photoUrl: string | null;
  onClose: () => void;
}

export const PhotoModal: React.FC<PhotoModalProps> = ({ photoUrl, onClose }) => {
  if (!photoUrl) return null;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = photoUrl;
    link.download = `Sunset-Beach-VR-${Date.now()}.jpg`;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-neutral-900/90 border border-amber-500/30 rounded-2xl p-6 shadow-2xl text-neutral-100 flex flex-col items-center">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-neutral-800/80 text-neutral-400 hover:text-white hover:bg-neutral-700 transition-colors"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wider mb-2">
          <Sparkles className="w-4 h-4" />
          <span>Foto Sunset Pantai Sore Hari</span>
        </div>
        <h3 className="text-xl font-serif-display font-medium text-amber-100 mb-4">
          Kenangan Sunset di Pesisir Pantai
        </h3>

        {/* Photo Container */}
        <div className="w-full rounded-xl overflow-hidden border-2 border-amber-400/30 shadow-inner bg-black">
          <img
            src={photoUrl}
            alt="Pemandangan Sunset Pantai VR"
            className="w-full h-auto max-h-[60vh] object-contain"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 w-full mt-5">
          <button
            onClick={handleDownload}
            className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-amber-500/20"
          >
            <Download className="w-4 h-4" />
            <span>Simpan Foto</span>
          </button>
          <button
            onClick={onClose}
            className="py-2.5 px-5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-sm font-medium transition-colors border border-white/10"
          >
            Kembali
          </button>
        </div>
      </div>
    </div>
  );
};
