/**
 * environmentStorage.ts
 * IndexedDB storage helper for 3D GLB Environment Models, Custom Worlds, and Scene Props.
 * Stores large binary .glb files reliably without hitting localStorage size limits.
 */

export interface EnvironmentObjectData {
  id: string;
  name: string;
  fileName: string;
  fileSize: number;
  glbData?: ArrayBuffer;
  type: 'object' | 'world'; // 'object': prop/structure added to beach; 'world': replaces or overlays main terrain
  enabled: boolean;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number }; // Degrees
  scale: number; // Uniform scale factor
  castShadow: boolean;
  receiveShadow: boolean;
  autoScaleApplied?: number;
  dimensions?: { width: number; height: number; depth: number };
  isPreset?: boolean;
  presetKey?: string;
  createdAt: number;
}

export interface EnvironmentSettings {
  activeWorldId: string | null; // null = default 400m sunset beach
  hideDefaultRocks: boolean;
  hideDefaultPalms: boolean;
  hideDefaultTerrain: boolean;
  ambientLightIntensity: number; // 0.2 to 2.0 (default 0.9)
  sunLightIntensity: number; // 0.5 to 4.0 (default 2.7)
  atmospherePreset: 'sunset' | 'golden_hour' | 'twilight' | 'starlight';
  sunAzimuth?: number; // 160 to 300 degrees (default 235: sunset direction)
  sunElevation?: number; // 2 to 30 degrees (default 12: low golden sunset)
}

export const DEFAULT_ENVIRONMENT_SETTINGS: EnvironmentSettings = {
  activeWorldId: null,
  hideDefaultRocks: false,
  hideDefaultPalms: false,
  hideDefaultTerrain: false,
  ambientLightIntensity: 0.9,
  sunLightIntensity: 2.7,
  atmospherePreset: 'sunset',
  sunAzimuth: 235,
  sunElevation: 12,
};

const DB_NAME = 'SunsetBeachVR_EnvironmentDB';
const DB_VERSION = 1;
const OBJ_STORE_NAME = 'environment_objects';
const SETTINGS_KEY = 'sunset_beach_env_settings';

// Open or initialize IndexedDB
function openEnvDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB tidak didukung pada browser ini.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(OBJ_STORE_NAME)) {
        db.createObjectStore(OBJ_STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Save an environment object or custom world into IndexedDB
 */
export async function saveEnvironmentObjectToDB(item: EnvironmentObjectData): Promise<void> {
  const db = await openEnvDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(OBJ_STORE_NAME, 'readwrite');
    const store = tx.objectStore(OBJ_STORE_NAME);

    // Deep clone item with glbData
    const record: EnvironmentObjectData = {
      ...item,
      glbData: item.glbData ? item.glbData.slice(0) : undefined,
    };

    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Fetch all stored environment objects
 */
export async function getAllStoredEnvironmentObjects(): Promise<EnvironmentObjectData[]> {
  try {
    const db = await openEnvDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(OBJ_STORE_NAME, 'readonly');
      const store = tx.objectStore(OBJ_STORE_NAME);
      const req = store.getAll();

      req.onsuccess = () => {
        const results = req.result as EnvironmentObjectData[];
        resolve(results || []);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Gagal membaca database environment, fallback kosong:', err);
    return [];
  }
}

/**
 * Delete an environment object from IndexedDB
 */
export async function deleteEnvironmentObjectFromDB(id: string): Promise<void> {
  const db = await openEnvDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(OBJ_STORE_NAME, 'readwrite');
    const store = tx.objectStore(OBJ_STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Environment global settings persistence in localStorage
 */
export function getStoredEnvironmentSettings(): EnvironmentSettings {
  if (typeof window === 'undefined') return DEFAULT_ENVIRONMENT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_ENVIRONMENT_SETTINGS;
    return { ...DEFAULT_ENVIRONMENT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_ENVIRONMENT_SETTINGS;
  }
}

export function saveStoredEnvironmentSettings(settings: EnvironmentSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('Gagal menyimpan pengaturan environment:', err);
  }
}
