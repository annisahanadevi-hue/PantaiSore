/**
 * environmentStorage.ts
 * Bundled offline 3D environment props + IndexedDB storage helper for Sunset Beach VR.
 * Supports:
 * 1. Bundled static .GLB models packaged directly into the main app (offline-ready, zero DB)
 * 2. User-uploaded custom .GLB models stored locally in IndexedDB
 */
import { getBeachTerrainElevation } from './collisionSystem';

export interface EnvironmentObjectData {
  id: string;
  name: string;
  fileName: string;
  fileSize: number;
  isBundled?: boolean;
  assetUrl?: string; // Static relative URL (e.g. ./assets/models/tridacna_gigas.glb)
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

/**
 * Built-in static 3D environment assets bundled directly with the main app
 * and precached by the Service Worker for full offline play.
 */
const TRIDACNA_X = 8.5;
const TRIDACNA_Z = -5.5;
const TRIDACNA_Y = Number(getBeachTerrainElevation(TRIDACNA_X, TRIDACNA_Z).toFixed(2));

const GUBUK_X = -14.0;
const GUBUK_Z = 12.0;
// Sink ~0.30m below center elevation so the seaside corner never floats on the beach slope
const GUBUK_Y = Number((getBeachTerrainElevation(GUBUK_X, GUBUK_Z) - 0.30).toFixed(2));

const LIGHTHOUSE_X = 38.0;
const LIGHTHOUSE_Z = 4.5;
// Sink ~0.20m below center elevation so the base rests firmly on sand
const LIGHTHOUSE_Y = Number((getBeachTerrainElevation(LIGHTHOUSE_X, LIGHTHOUSE_Z) - 0.20).toFixed(2));

export const BUNDLED_ENVIRONMENT_OBJECTS: EnvironmentObjectData[] = [
  {
    id: 'bundled_tridacna_gigas',
    name: 'Kima Raksasa (Tridacna gigas)',
    fileName: 'tridacna_gigas.glb',
    fileSize: 10622908,
    isBundled: true,
    assetUrl: './assets/models/tridacna_gigas.glb',
    type: 'object',
    enabled: true,
    position: { x: TRIDACNA_X, y: TRIDACNA_Y, z: TRIDACNA_Z },
    rotation: { x: 0, y: -35, z: 0 },
    scale: 1.55,
    castShadow: true,
    receiveShadow: true,
    autoScaleApplied: 1.55,
    dimensions: { width: 1.51, height: 0.9, depth: 1.19 },
    createdAt: 0,
  },
  {
    id: 'bundled_gubuk_pantai',
    name: 'Gubuk Pantai Bambu',
    fileName: 'gubuk.glb',
    fileSize: 3549748,
    isBundled: true,
    assetUrl: './assets/models/gubuk.glb',
    type: 'object',
    enabled: true,
    position: { x: GUBUK_X, y: GUBUK_Y, z: GUBUK_Z },
    rotation: { x: 0, y: 18, z: 0 },
    scale: 0.16,
    castShadow: true,
    receiveShadow: true,
    autoScaleApplied: 0.16,
    dimensions: { width: 49.38, height: 34.32, depth: 51.86 },
    createdAt: 0,
  },
  {
    id: 'bundled_lighthouse',
    name: 'Mercusuar Pantai Senja',
    fileName: 'lighthouse.glb',
    fileSize: 1350996,
    isBundled: true,
    assetUrl: './assets/models/lighthouse.glb',
    type: 'object',
    enabled: true,
    position: { x: LIGHTHOUSE_X, y: LIGHTHOUSE_Y, z: LIGHTHOUSE_Z },
    rotation: { x: 0, y: -25, z: 0 },
    scale: 3.2,
    castShadow: true,
    receiveShadow: true,
    autoScaleApplied: 3.2,
    dimensions: { width: 1.71, height: 4.69, depth: 1.71 },
    createdAt: 0,
  },
];

const DB_NAME = 'SunsetBeachVR_EnvironmentDB';
const DB_VERSION = 1;
const OBJ_STORE_NAME = 'environment_objects';
const SETTINGS_KEY = 'sunset_beach_env_settings';
const BUNDLED_ENV_OVERRIDES_KEY = 'sunset_beach_bundled_env_overrides_v1';

interface BundledEnvOverride {
  name?: string;
  enabled?: boolean;
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number };
  scale?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

function getBundledEnvOverridesMap(): Record<string, BundledEnvOverride> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(BUNDLED_ENV_OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, BundledEnvOverride>) : {};
  } catch {
    return {};
  }
}

function saveBundledEnvOverride(item: EnvironmentObjectData): void {
  if (typeof window === 'undefined' || !item.isBundled) return;
  try {
    const map = getBundledEnvOverridesMap();
    map[item.id] = {
      name: item.name,
      enabled: item.enabled,
      position: item.position,
      rotation: item.rotation,
      scale: item.scale,
      castShadow: item.castShadow,
      receiveShadow: item.receiveShadow,
    };
    localStorage.setItem(BUNDLED_ENV_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // Ignore localStorage quota issues
  }
}

export function getBundledEnvironmentObjectsWithOverrides(): EnvironmentObjectData[] {
  const overrides = getBundledEnvOverridesMap();
  return BUNDLED_ENVIRONMENT_OBJECTS.map((obj) => {
    const ov = overrides[obj.id];
    return ov ? { ...obj, ...ov, isBundled: true, assetUrl: obj.assetUrl } : obj;
  });
}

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
 * Save an environment object or custom world (bundled asset overrides save to localStorage; custom uploads save to IndexedDB)
 */
export async function saveEnvironmentObjectToDB(item: EnvironmentObjectData): Promise<void> {
  if (item.isBundled) {
    saveBundledEnvOverride(item);
    return;
  }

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
 * Fetch all stored environment objects from IndexedDB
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
 * Returns bundled main-app environment objects combined with local IndexedDB custom uploads
 */
export async function getAllAvailableEnvironmentObjects(): Promise<EnvironmentObjectData[]> {
  const bundled = getBundledEnvironmentObjectsWithOverrides();
  const stored = await getAllStoredEnvironmentObjects();
  const bundledIds = new Set(bundled.map((o) => o.id));
  const filteredStored = stored.filter((o) => !bundledIds.has(o.id));
  return [...bundled, ...filteredStored];
}

/**
 * Delete a custom environment object from IndexedDB (bundled assets are protected)
 */
export async function deleteEnvironmentObjectFromDB(id: string): Promise<void> {
  if (BUNDLED_ENVIRONMENT_OBJECTS.some((o) => o.id === id)) return;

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
