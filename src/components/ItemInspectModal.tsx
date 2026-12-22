/**
 * ItemInspectModal - 3D Close-up Inspection for Seashells & Beach Findings
 */
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { InteractiveItem } from './BeachScene';
import {
  createCollectible3DObject,
  createCoastalRock,
} from '../utils/proceduralAssets';
import { getCollectibleById } from '../utils/shellCollection';
import { parseEnvironmentGlbFromUrl } from '../utils/environmentGlbLoader';
import { X, Sparkles, Compass, MapPin } from 'lucide-react';

interface ItemInspectModalProps {
  item: InteractiveItem | null;
  onClose: () => void;
}

export const ItemInspectModal: React.FC<ItemInspectModalProps> = ({ item, onClose }) => {
  const mountRef = useRef<HTMLDivElement>(null);

  const collectible = item?.collectibleId ? getCollectibleById(item.collectibleId) : undefined;

  useEffect(() => {
    if (!item || !mountRef.current) return;

    const width = mountRef.current.clientWidth;
    const height = mountRef.current.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 50);
    camera.position.set(0, 0, 1.8);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mountRef.current.appendChild(renderer.domElement);

    // Warm Golden Lighting for inspection viewport
    const keyLight = new THREE.DirectionalLight(0xffbe85, 2.8);
    keyLight.position.set(2, 3, 2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x7fb3d5, 1.0);
    fillLight.position.set(-2, -1, 1);
    scene.add(fillLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    // Create 3D Model according to collectible, bundled GLB assetUrl, or general item
    let isCancelled = false;
    let targetObject: THREE.Object3D = new THREE.Group();
    if (item.assetUrl) {
      parseEnvironmentGlbFromUrl(item.assetUrl, { groundAtBase: true })
        .then((parsed) => {
          if (isCancelled) return;
          const maxDim = Math.max(parsed.dimensions.width, parsed.dimensions.height, parsed.dimensions.depth);
          const fitScale = 1.05 / Math.max(0.1, maxDim);
          parsed.scene.scale.setScalar(fitScale);
          parsed.scene.position.y = -(parsed.dimensions.height * fitScale) / 2;
          targetObject.add(parsed.scene);
        })
        .catch(() => {
          if (!isCancelled) {
            targetObject.add(createCollectible3DObject('fan_scallop', 2.4));
          }
        });
    } else if (collectible) {
      targetObject = createCollectible3DObject(collectible.subType, 2.4);
    } else if (item.collectibleId) {
      targetObject = createCollectible3DObject(item.collectibleId, 2.4);
    } else if (item.type === 'shell' || item.type === 'conch') {
      targetObject = createCollectible3DObject('fan_scallop', 2.4);
    } else if (item.type === 'glass') {
      targetObject = createCollectible3DObject('blue_crystal', 2.2);
    } else {
      targetObject = createCoastalRock(0.45, true);
    }

    scene.add(targetObject);

    // Drag to rotate object
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;

    const handleMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevMouseX;
      const dy = e.clientY - prevMouseY;
      targetObject.rotation.y += dx * 0.012;
      targetObject.rotation.x += dy * 0.012;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const handleMouseUp = () => {
      isDragging = false;
    };

    // Touch controls for mobile 3D rotation
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDragging = true;
        prevMouseX = e.touches[0].clientX;
        prevMouseY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - prevMouseX;
      const dy = e.touches[0].clientY - prevMouseY;
      targetObject.rotation.y += dx * 0.012;
      targetObject.rotation.x += dy * 0.012;
      prevMouseX = e.touches[0].clientX;
      prevMouseY = e.touches[0].clientY;
    };

    const handleTouchEnd = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    dom.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    // Auto rotate gently
    let reqId: number;
    const animate = () => {
      reqId = requestAnimationFrame(animate);
      if (!isDragging) {
        targetObject.rotation.y += 0.009;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      isCancelled = true;
      cancelAnimationFrame(reqId);
      dom.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      dom.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      renderer.dispose();
      if (mountRef.current?.contains(renderer.domElement)) {
        mountRef.current.removeChild(renderer.domElement);
      }
    };
  }, [item, collectible]);

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-neutral-900/95 border border-amber-500/35 rounded-3xl p-5 sm:p-6 shadow-2xl text-neutral-100 flex flex-col items-center max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-neutral-800/80 text-neutral-400 hover:text-white hover:bg-neutral-700 transition-colors"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mt-1 mb-2">
          <div className="flex items-center justify-center gap-1.5 text-xs text-amber-400 font-medium mb-1 tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {item.type === 'structure'
                ? 'Properti Pantai'
                : collectible?.type === 'stone'
                ? 'Koleksi Batu Unik'
                : 'Koleksi Kerang Pantai'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-serif-display font-semibold text-amber-100">
            {item.name}
          </h2>
          {collectible && (
            <div className="flex items-center justify-center gap-2 mt-1">
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  collectible.rarity === 'Legendaris'
                    ? 'bg-amber-500 text-neutral-950 shadow-sm'
                    : collectible.rarity === 'Langka'
                    ? 'bg-purple-900/60 text-purple-200 border border-purple-500/40'
                    : collectible.rarity === 'Menarik'
                    ? 'bg-teal-900/60 text-teal-200 border border-teal-500/40'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {collectible.rarity}
              </span>
              <span className="text-[11px] text-amber-200/70">{collectible.colorTag}</span>
            </div>
          )}
        </div>

        {/* 3D Interactive Viewport */}
        <div className="relative w-full h-52 sm:h-56 rounded-2xl bg-gradient-to-b from-neutral-950/90 to-neutral-900/70 border border-white/10 flex items-center justify-center overflow-hidden my-2 shadow-inner">
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
          <div className="absolute bottom-2 text-[10px] sm:text-[11px] text-neutral-400 pointer-events-none bg-neutral-900/80 px-2.5 py-0.5 rounded-full border border-white/10">
            Geser atau seret untuk memutar 360°
          </div>
        </div>

        {/* Description & Lore */}
        <div className="w-full space-y-2.5 mt-2 text-xs sm:text-sm text-neutral-300">
          <p className="leading-relaxed text-neutral-200">{item.description}</p>
          <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-500/25 text-amber-200/90 text-xs italic flex items-start gap-2">
            <Compass className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <span>{item.lore}</span>
          </div>
          {collectible && (
            <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Lokasi: {collectible.zoneHint}</span>
            </div>
          )}
        </div>

        {/* Back Button */}
        <button
          onClick={onClose}
          className="mt-5 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-neutral-950 font-semibold text-sm transition-all shadow-lg shadow-amber-600/25"
        >
          Kembali Berjalan Menyusuri Pantai
        </button>
      </div>
    </div>
  );
};
