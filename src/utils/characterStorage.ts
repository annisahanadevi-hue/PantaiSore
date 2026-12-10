/**
 * IndexedDB storage helper for 3D GLB Character Models & Settings
 * Stores large binary .glb files reliably without hitting localStorage size limits.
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
  fileName?: string;
  fileSize?: number; // size in bytes
  glbData?: ArrayBuffer; // binary GLB payload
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

const DB_NAME = 'sunset_beach_vr_characters';
const STORE_NAME = 'characters';
const ACTIVE_KEY = 'active_character_id';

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
 * Saves or updates a custom character in IndexedDB
 */
export async function saveCharacterToDB(character: CharacterModelData): Promise<void> {
  if (character.isDefault) return; // do not store procedural default in DB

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
 * Deletes a custom character from IndexedDB
 */
export async function deleteCharacterFromDB(id: string): Promise<void> {
  if (id === DEFAULT_CHIBI_CHARACTER.id) return;

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Get active character ID from localStorage
 */
export function getStoredActiveCharacterId(): string {
  if (typeof window === 'undefined') return DEFAULT_CHIBI_CHARACTER.id;
  return localStorage.getItem(ACTIVE_KEY) || DEFAULT_CHIBI_CHARACTER.id;
}

/**
 * Set active character ID in localStorage
 */
export function setStoredActiveCharacterId(id: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACTIVE_KEY, id);
}
