/**
 * Character Storage & Bundled Offline Asset Registry for Sunset Beach VR
 * Supports:
 * 1. Procedural default character (Sunset Chibi Explorer)
 * 2. Bundled static 3D character assets (.GLB/.GLTF) packaged directly in the main app (offline-ready, zero DB)
 * 3. Optional user-uploaded custom .GLB models stored locally in IndexedDB
 */

export interface CharacterDimensions {
  width: number;
  height: number;
  depth: number;
}

export interface CharacterModelData {
  id: string;
  name: string;
  isDefault?: boolean;
  isBundled?: boolean;
  assetUrl?: string; // Static relative URL (e.g. ./assets/characters/hero.glb) for bundled offline assets
  fileName?: string;
  fileSize?: number; // size in bytes
  glbData?: ArrayBuffer; // binary GLB payload for local user uploads
  scale: number; // visual scale factor (default: 1.0)
  yOffset: number; // vertical height offset for ground contact
  rotationYOffset: number; // rotation offset in degrees
  walkSpeed: number; // speed in m/s (default: 2.8)
  cameraMode: 'third_person' | 'first_person';
  detectedDimensions?: CharacterDimensions;
  animationClips?: string[];
  selectedIdleClip?: string;
  selectedWalkClip?: string;
  selectedRunClip?: string;
  selectedPickupClip?: string;
  hasSkinning?: boolean;
  meshCount?: number;
  createdAt: number;
}

export const DEFAULT_CHIBI_CHARACTER: CharacterModelData = {
  id: 'default_chibi_explorer',
  name: 'Sunset Chibi Explorer (Bawaan)',
  isDefault: true,
  fileName: 'procedural_chibi.glb',
  fileSize: 1024 * 34,
  scale: 1.0,
  yOffset: 0.0,
  rotationYOffset: 0,
  walkSpeed: 2.8,
  cameraMode: 'third_person',
  detectedDimensions: { width: 0.52, height: 1.45, depth: 0.38 },
  animationClips: ['Idle (Breathing)', 'Walk (Baggy Jeans)', 'Sit (Beach Relax)', 'Pickup (Shell Collect)'],
  selectedIdleClip: 'Idle (Breathing)',
  selectedWalkClip: 'Walk (Baggy Jeans)',
  selectedRunClip: 'Walk (Baggy Jeans)',
  selectedPickupClip: 'Pickup (Shell Collect)',
  hasSkinning: true,
  meshCount: 28,
  createdAt: 0,
};

/**
 * Bundled 3D Character Assets embedded directly into the main application (no database needed).
 * Precached automatically by the PWA Service Worker for full offline play.
 */
export const BUNDLED_CHARACTERS: CharacterModelData[] = [
  {
    id: 'bundled_scifi_girl_v01',
    name: 'Sci-Fi Girl v.01',
    isBundled: true,
    assetUrl: './assets/characters/scifi_girl_v.01.glb',
    fileName: 'scifi_girl_v.01.glb',
    fileSize: 25505476,
    scale: 0.8,
    yOffset: 0.0,
    // Model eyes face +X in glTF world space; rotate 270 deg (-90 deg) around Y to face forward (+Z)
    rotationYOffset: 270,
    walkSpeed: 3.0,
    cameraMode: 'third_person',
    detectedDimensions: { width: 0.66, height: 1.93, depth: 0.36 },
    animationClips: [],
    hasSkinning: false,
    meshCount: 17,
    createdAt: 1,
  },
];

const DB_NAME = 'sunset_beach_vr_characters';
const STORE_NAME = 'characters';
const ACTIVE_KEY = 'active_character_id';
const BUNDLED_OVERRIDES_KEY = 'sunset_beach_bundled_char_overrides_v1';

interface BundledOverride {
  name?: string;
  scale?: number;
  yOffset?: number;
  rotationYOffset?: number;
  walkSpeed?: number;
  cameraMode?: 'third_person' | 'first_person';
  selectedIdleClip?: string;
  selectedWalkClip?: string;
  selectedRunClip?: string;
  selectedPickupClip?: string;
}

function getBundledOverridesMap(): Record<string, BundledOverride> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(BUNDLED_OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, BundledOverride>) : {};
  } catch {
    return {};
  }
}

export function saveBundledCharacterOverride(character: CharacterModelData): void {
  if (typeof window === 'undefined' || !character.isBundled) return;
  try {
    const map = getBundledOverridesMap();
    map[character.id] = {
      name: character.name,
      scale: character.scale,
      yOffset: character.yOffset,
      rotationYOffset: character.rotationYOffset,
      walkSpeed: character.walkSpeed,
      cameraMode: character.cameraMode,
      selectedIdleClip: character.selectedIdleClip,
      selectedWalkClip: character.selectedWalkClip,
      selectedRunClip: character.selectedRunClip,
      selectedPickupClip: character.selectedPickupClip,
    };
    localStorage.setItem(BUNDLED_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // Ignore localStorage quota errors
  }
}

export function getBundledCharactersWithOverrides(): CharacterModelData[] {
  const overrides = getBundledOverridesMap();
  return BUNDLED_CHARACTERS.map((char) => {
    const ov = overrides[char.id];
    return ov ? { ...char, ...ov, isBundled: true, assetUrl: char.assetUrl } : char;
  });
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB tidak didukung pada browser ini.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Loads all saved custom characters from IndexedDB
 */
export async function getAllStoredCharacters(): Promise<CharacterModelData[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        const stored = (request.result as CharacterModelData[]) || [];
        resolve(stored);
      };
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.warn('Gagal memuat karakter dari IndexedDB:', error);
    return [];
  }
}

/**
 * Returns all available characters: procedural default + bundled main-app assets + local IndexedDB uploads
 */
export async function getAllAvailableCharacters(): Promise<CharacterModelData[]> {
  const bundled = getBundledCharactersWithOverrides();
  const stored = await getAllStoredCharacters();
  const bundledIds = new Set(bundled.map((c) => c.id));
  const filteredStored = stored.filter(
    (c) => c.id !== DEFAULT_CHIBI_CHARACTER.id && !bundledIds.has(c.id)
  );
  return [DEFAULT_CHIBI_CHARACTER, ...bundled, ...filteredStored];
}

/**
 * Saves or updates a character (persists tuning overrides for bundled assets in localStorage, or custom uploads in IndexedDB)
 */
export async function saveCharacterToDB(character: CharacterModelData): Promise<void> {
  if (character.isDefault) return;
  if (character.isBundled) {
    saveBundledCharacterOverride(character);
    return;
  }

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(character);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Deletes a custom character from IndexedDB (built-in and bundled characters are protected)
 */
export async function deleteCharacterFromDB(id: string): Promise<void> {
  if (id === DEFAULT_CHIBI_CHARACTER.id) return;
  if (BUNDLED_CHARACTERS.some((c) => c.id === id)) return;

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    store.delete(id);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error || new Error('Gagal menghapus karakter dari IndexedDB.'));
    };
    transaction.onabort = () => {
      db.close();
      reject(transaction.error || new Error('Transaksi penghapusan karakter dibatalkan.'));
    };
  });
}

/**
 * Get active character ID from localStorage (defaults to DEFAULT_CHIBI_CHARACTER)
 */
export function getStoredActiveCharacterId(): string {
  const defaultFallback = DEFAULT_CHIBI_CHARACTER.id;
  if (typeof window === 'undefined') return defaultFallback;
  return localStorage.getItem(ACTIVE_KEY) || defaultFallback;
}

/**
 * Set active character ID in localStorage
 */
export function setStoredActiveCharacterId(id: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACTIVE_KEY, id);
}
