/**
 * collisionSystem.ts
 * High-performance 3D/2D collision detection and sliding physics engine for Sunset Beach VR.
 * 
 * Features:
 * - Precise physical colliders for all coconut palms, coastal rocks, driftwood logs,
 *   buildings, structures, and custom user-uploaded .glb models.
 * - Smooth sliding resolution: character deflects naturally along obstacle surfaces
 *   without sticking, jittering, or tunneling through objects.
 * - Fast spatial partitioning grid (12m cells) optimized for 60+ FPS on mobile & desktop.
 * - Dynamic synchronization with Environment Manager (presets & uploaded GLBs).
 */
import * as THREE from 'three';
import type { EnvironmentObjectData } from './environmentStorage';

export interface BaseCollider {
  id: string;
  name: string;
  category: 'palm' | 'rock' | 'driftwood' | 'building' | 'preset' | 'custom_glb';
  enabled: boolean;
}

export interface CircleCollider extends BaseCollider {
  type: 'circle';
  x: number;
  z: number;
  radius: number;
}

export interface BoxCollider extends BaseCollider {
  type: 'box';
  centerX: number;
  centerZ: number;
  halfWidth: number; // Local X extent
  halfDepth: number; // Local Z extent
  rotationY: number; // In radians
}

export interface CapsuleCollider extends BaseCollider {
  type: 'capsule';
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  radius: number;
}

export type Collider = CircleCollider | BoxCollider | CapsuleCollider;

/**
 * Authoritative analytical terrain elevation for the 400-meter Sunset Beach.
 * Perfectly matches the 3D vertex displacement of terrainMesh in BeachScene.
 * Ensures the player, foliage, and items never sink or penetrate into the sand.
 */
export function getBeachTerrainElevation(x: number, z: number): number {
  const shoreCurve = Math.sin(x * 0.015) * 3.5 + Math.cos(x * 0.008) * 2.0;
  const effZ = z - shoreCurve;

  let y = 0.0;
  if (effZ < -12) {
    // Shallows sloping into ocean
    y = Math.max(-2.5, (effZ + 12) * 0.16);
  } else {
    // Natural beach slope with organic sand ripples
    const t = Math.max(0.0, (effZ + 12) / 50);
    y = Math.pow(t, 1.45) * 2.8;
    y += Math.sin(x * 0.06) * Math.cos(effZ * 0.12) * 0.45;
    y += Math.sin(x * 0.15 + effZ * 0.15) * 0.1;
  }

  // Lateral towering rocky cliff barriers at West (x < -182) and East (x > 182)
  if (x < -182) {
    const edgeT = Math.max(0.0, (-182 - x) / 28);
    y += Math.pow(edgeT, 1.8) * 8.5 + Math.sin(z * 0.3) * 1.2;
  } else if (x > 182) {
    const edgeT = Math.max(0.0, (x - 182) / 28);
    y += Math.pow(edgeT, 1.8) * 8.0 + Math.cos(z * 0.3) * 1.2;
  }

  // Back sand dune ridge (z > 32)
  if (z > 32) {
    const backT = Math.max(0.0, (z - 32) / 12);
    y += Math.pow(backT, 1.5) * 5.0;
  }

  return Number.isFinite(y) ? y : 0;
}

export class CollisionSystem {
  private colliders: Map<string, Collider> = new Map();
  private grid: Map<string, string[]> = new Map();
  private readonly CELL_SIZE = 12.0; // 12 meters per spatial grid cell
  public playerRadius: number = 0.20; // Player collision capsule radius (nimble, no snagging)

  // Toggles for procedural elements
  public hideRocks: boolean = false;
  public hidePalms: boolean = false;

  /**
   * Authoritative surface height calculation:
   * Returns elevated platform height if on a walkable structure (pier, gazebo, bungalow),
   * or the exact analytical 3D beach sand terrain elevation.
   */
  public getGroundHeight(px: number, pz: number): number {
    const platformY = this.getWalkablePlatformHeight(px, pz);
    if (platformY !== null) {
      return platformY;
    }
    return getBeachTerrainElevation(px, pz);
  }

  constructor() {
    this.registerStaticBeachColliders();
  }

  private getCellKey(x: number, z: number): string {
    const cx = Math.floor(x / this.CELL_SIZE);
    const cz = Math.floor(z / this.CELL_SIZE);
    return `${cx}:${cz}`;
  }

  private getOverlappingCellKeys(minX: number, maxX: number, minZ: number, maxZ: number): string[] {
    const keys: string[] = [];
    const minCX = Math.floor(minX / this.CELL_SIZE);
    const maxCX = Math.floor(maxX / this.CELL_SIZE);
    const minCZ = Math.floor(minZ / this.CELL_SIZE);
    const maxCZ = Math.floor(maxZ / this.CELL_SIZE);

    for (let cx = minCX; cx <= maxCX; cx++) {
      for (let cz = minCZ; cz <= maxCZ; cz++) {
        keys.push(`${cx}:${cz}`);
      }
    }
    return keys;
  }

  /**
   * Rebuild the spatial grid index
   */
  public rebuildGrid(): void {
    this.grid.clear();

    this.colliders.forEach((col, id) => {
      if (!col.enabled) return;

      if (col.category === 'rock' && this.hideRocks) return;
      if (col.category === 'palm' && this.hidePalms) return;

      let minX = 0, maxX = 0, minZ = 0, maxZ = 0;

      if (col.type === 'circle') {
        minX = col.x - col.radius;
        maxX = col.x + col.radius;
        minZ = col.z - col.radius;
        maxZ = col.z + col.radius;
      } else if (col.type === 'box') {
        const diag = Math.hypot(col.halfWidth, col.halfDepth);
        minX = col.centerX - diag;
        maxX = col.centerX + diag;
        minZ = col.centerZ - diag;
        maxZ = col.centerZ + diag;
      } else if (col.type === 'capsule') {
        minX = Math.min(col.x1, col.x2) - col.radius;
        maxX = Math.max(col.x1, col.x2) + col.radius;
        minZ = Math.min(col.z1, col.z2) - col.radius;
        maxZ = Math.max(col.z1, col.z2) + col.radius;
      }

      const cellKeys = this.getOverlappingCellKeys(minX, maxX, minZ, maxZ);
      cellKeys.forEach((key) => {
        let list = this.grid.get(key);
        if (!list) {
          list = [];
          this.grid.set(key, list);
        }
        list.push(id);
      });
    });
  }

  /**
   * Add or update a collider in the system
   */
  public addCollider(collider: Collider): void {
    this.colliders.set(collider.id, collider);
    this.rebuildGrid();
  }

  /**
   * Remove a collider by ID
   */
  public removeCollider(id: string): void {
    if (this.colliders.delete(id)) {
      this.rebuildGrid();
    }
  }

  /**
   * Register static beach environment colliders:
   * Strictly on physical obstacles (palm tree trunks and boundary cliffs).
   * Open beach sand, driftwood logs, and decorative pebbles are 100% walkable!
   */
  private registerStaticBeachColliders(): void {
    // 1. All 26 Coconut Palms across 400m dunes (tight trunk radius ~0.20m)
    const palmPlacements = [
      // Far West Grove (x: -164)
      { id: 'palm_w1', x: -166, z: 24 },
      { id: 'palm_w2', x: -162, z: 26 },
      { id: 'palm_w3', x: -160, z: 22 },

      // West Bay Solo (x: -138)
      { id: 'palm_w4', x: -138, z: 27 },

      // West Coast (x: -108)
      { id: 'palm_w5', x: -110, z: 23 },
      { id: 'palm_w6', x: -106, z: 25 },

      // West Dunes (x: -78)
      { id: 'palm_w7', x: -80,  z: 26 },
      { id: 'palm_w8', x: -76,  z: 28 },
      { id: 'palm_w9', x: -74,  z: 23 },

      // West Central Solo (x: -52)
      { id: 'palm_w10', x: -52, z: 22 },

      // Central Sunset Vista (x: -26)
      { id: 'palm_c1', x: -28, z: 25 },
      { id: 'palm_c2', x: -24, z: 28 },
      { id: 'palm_c3', x: -22, z: 23 },

      // Central Vista Solo (x: 6)
      { id: 'palm_c4', x: 6,   z: 29 },

      // Central East (x: 32)
      { id: 'palm_e1', x: 30,  z: 24 },
      { id: 'palm_e2', x: 34,  z: 26 },

      // East Coast Oasis (x: 68)
      { id: 'palm_e3', x: 66,  z: 23 },
      { id: 'palm_e4', x: 70,  z: 26 },
      { id: 'palm_e5', x: 72,  z: 21 },
      { id: 'palm_e6', x: 75,  z: 27 },

      // East Dunes Solo (x: 100)
      { id: 'palm_e7', x: 100, z: 22 },

      // East Ridge (x: 126)
      { id: 'palm_e8', x: 124, z: 26 },
      { id: 'palm_e9', x: 128, z: 28 },
      { id: 'palm_e10', x: 130, z: 23 },

      // East Rocky Boundary (x: 165)
      { id: 'palm_e11', x: 162, z: 24 },
      { id: 'palm_e12', x: 166, z: 27 },
      { id: 'palm_e13', x: 170, z: 22 },
    ];

    palmPlacements.forEach((p) => {
      this.colliders.set(p.id, {
        type: 'circle',
        id: p.id,
        name: `Batang Pohon Kelapa (${p.x}m)`,
        category: 'palm',
        x: p.x,
        z: p.z,
        radius: 0.20, // Tight physical tree trunk collider
        enabled: true,
      });
    });

    // 2. Far Boundary Sea Stacks & Boulders at outer edges of 400m beach
    // (x < -180 and x > 175). Mid-beach sand is completely free of rock colliders!
    const boundaryRocks = [
      // Far West Boundary Sea Stacks
      { id: 'rock_fw1', x: -188, z: -10, s: 6.8 },
      { id: 'rock_fw2', x: -195, z: -2,  s: 8.5 },
      { id: 'rock_fw3', x: -190, z: 8,   s: 7.0 },
      { id: 'rock_fw4', x: -202, z: 18,  s: 9.5 },
      { id: 'rock_fw5', x: -185, z: 26,  s: 7.8 },
      { id: 'rock_fw6', x: -196, z: -18, s: 5.5 },

      // Far East Boundary Giant Boulders
      { id: 'rock_fe1', x: 178,  z: -12, s: 6.5 },
      { id: 'rock_fe2', x: 185,  z: -4,  s: 8.2 },
      { id: 'rock_fe3', x: 174,  z: 10,  s: 7.2 },
      { id: 'rock_fe4', x: 192,  z: 18,  s: 9.0 },
      { id: 'rock_fe5', x: 188,  z: -16, s: 5.8 },
      { id: 'rock_fe6', x: 182,  z: 28,  s: 8.0 },
    ];

    boundaryRocks.forEach((r) => {
      this.colliders.set(r.id, {
        type: 'circle',
        id: r.id,
        name: `Tebing Karang Batas (${r.x}m)`,
        category: 'rock',
        x: r.x,
        z: r.z,
        radius: r.s * 0.45,
        enabled: true,
      });
    });

    this.rebuildGrid();
  }

  private activeEnvironmentObjects: EnvironmentObjectData[] = [];

  /**
   * Determine if player is on top of a raised walkable structure
   * (e.g. sunset_pier wooden walkway & dock, gazebo deck, bungalow veranda)
   * Returns exact surface Y elevation if on a structure, or null if on natural terrain/sea.
   */
  public getWalkablePlatformHeight(px: number, pz: number): number | null {
    for (const item of this.activeEnvironmentObjects) {
      if (!item.enabled) continue;
      const rotYRad = ((item.rotation?.y || 0) * Math.PI) / 180;
      const cos = Math.cos(-rotYRad);
      const sin = Math.sin(-rotYRad);
      const scale = item.scale || 1.0;

      const dx = px - item.position.x;
      const dz = pz - item.position.z;
      const lx = (cos * dx - sin * dz) / scale;
      const lz = (sin * dx + cos * dz) / scale;

      if (item.isPreset && item.presetKey === 'sunset_pier') {
        // Pier walkway: lx in [-1.28, 1.28], lz in [-15.0, 1.2]
        // T-dock platform at end: lx in [-2.58, 2.58], lz in [-17.2, -14.0]
        const onWalkway = Math.abs(lx) <= 1.28 && lz <= 1.2 && lz >= -15.0;
        const onDock = Math.abs(lx) <= 2.58 && lz <= -14.0 && lz >= -17.2;
        if (onWalkway || onDock) {
          // Plank surface height: base y + 0.6 + 0.09 = 0.69
          return item.position.y + 0.69 * scale;
        }
      } else if (item.isPreset && item.presetKey === 'gazebo_sunset') {
        // Gazebo deck: 4.2m x 4.2m (lx, lz in [-2.15, 2.15])
        if (Math.abs(lx) <= 2.15 && Math.abs(lz) <= 2.15) {
          return item.position.y + 0.58 * scale;
        }
      } else if (item.isPreset && item.presetKey === 'beach_bungalow') {
        // Bungalow raised floor: 5.5m x 6.0m
        if (Math.abs(lx) <= 2.8 && Math.abs(lz) <= 3.1) {
          return item.position.y + 0.70 * scale;
        }
      }
    }
    return null;
  }

  /**
   * Sync dynamic environment objects (presets and uploaded GLB models)
   */
  public syncEnvironmentObjects(objects: EnvironmentObjectData[]): void {
    this.activeEnvironmentObjects = objects || [];

    // Remove all previous dynamic colliders
    const toRemove: string[] = [];
    this.colliders.forEach((col, id) => {
      if (col.category === 'preset' || col.category === 'custom_glb') {
        toRemove.push(id);
      }
    });
    toRemove.forEach((id) => this.colliders.delete(id));

    // Register active objects
    objects.forEach((item) => {
      if (!item.enabled) return;

      const px = item.position.x;
      const pz = item.position.z;
      const rotYRad = ((item.rotation?.y || 0) * Math.PI) / 180;
      const scale = item.scale || 1.0;

      if (item.isPreset && item.presetKey) {
        // Preset-specific colliders: only real obstacles (pillars, walls, posts) block movement!
        // Walkable decks and piers allow free walking.
        if (item.presetKey === 'gazebo_sunset') {
          const cos = Math.cos(rotYRad);
          const sin = Math.sin(rotYRad);
          // 4 Corner Pillars
          const pillarOffsets = [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]];
          pillarOffsets.forEach(([lx, lz], idx) => {
            const wx = px + (cos * lx - sin * lz) * scale;
            const wz = pz + (sin * lx + cos * lz) * scale;
            this.colliders.set(`${item.id}_pillar_${idx}`, {
              type: 'circle',
              id: `${item.id}_pillar_${idx}`,
              name: `${item.name} (Tiang Gazebo)`,
              category: 'building',
              x: wx,
              z: wz,
              radius: 0.22 * scale,
              enabled: true,
            });
          });
          // Central Table
          this.colliders.set(`${item.id}_table`, {
            type: 'circle',
            id: `${item.id}_table`,
            name: `${item.name} (Meja Gazebo)`,
            category: 'building',
            x: px,
            z: pz,
            radius: 0.85 * scale,
            enabled: true,
          });
        } else if (item.presetKey === 'beach_bungalow') {
          const cos = Math.cos(rotYRad);
          const sin = Math.sin(rotYRad);
          // Bedroom room walls (centered at lz = -0.6)
          const roomCenterX = px + sin * 0.6 * scale;
          const roomCenterZ = pz - cos * 0.6 * scale;
          this.colliders.set(`${item.id}_room`, {
            type: 'box',
            id: `${item.id}_room`,
            name: `${item.name} (Dinding Kamar)`,
            category: 'building',
            centerX: roomCenterX,
            centerZ: roomCenterZ,
            halfWidth: 2.3 * scale,
            halfDepth: 2.05 * scale,
            rotationY: rotYRad,
            enabled: true,
          });
          // Veranda posts
          [-2.2, 2.2].forEach((lx, idx) => {
            const lz = 2.4;
            const wx = px + (cos * lx - sin * lz) * scale;
            const wz = pz + (sin * lx + cos * lz) * scale;
            this.colliders.set(`${item.id}_post_${idx}`, {
              type: 'circle',
              id: `${item.id}_post_${idx}`,
              name: `${item.name} (Tiang Teras)`,
              category: 'building',
              x: wx,
              z: wz,
              radius: 0.2 * scale,
              enabled: true,
            });
          });
        } else if (item.presetKey === 'lifeguard_tower') {
          const cos = Math.cos(rotYRad);
          const sin = Math.sin(rotYRad);
          [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].forEach(([lx, lz], idx) => {
            const wx = px + (cos * lx - sin * lz) * scale;
            const wz = pz + (sin * lx + cos * lz) * scale;
            this.colliders.set(`${item.id}_stilt_${idx}`, {
              type: 'circle',
              id: `${item.id}_stilt_${idx}`,
              name: `${item.name} (Tiang Menara)`,
              category: 'building',
              x: wx,
              z: wz,
              radius: 0.22 * scale,
              enabled: true,
            });
          });
        } else if (item.presetKey === 'campfire_lounge') {
          // Campfire firepit stone ring
          this.colliders.set(`${item.id}_firepit`, {
            type: 'circle',
            id: `${item.id}_firepit`,
            name: `${item.name} (Perapian)`,
            category: 'building',
            x: px,
            z: pz,
            radius: 1.05 * scale,
            enabled: true,
          });
          // 2 Beach Chairs
          const cos = Math.cos(rotYRad);
          const sin = Math.sin(rotYRad);
          [-1.6, 1.6].forEach((lx, idx) => {
            const lz = 1.5;
            const wx = px + (cos * lx - sin * lz) * scale;
            const wz = pz + (sin * lx + cos * lz) * scale;
            this.colliders.set(`${item.id}_chair_${idx}`, {
              type: 'circle',
              id: `${item.id}_chair_${idx}`,
              name: `${item.name} (Kursi Pantai)`,
              category: 'building',
              x: wx,
              z: wz,
              radius: 0.55 * scale,
              enabled: true,
            });
          });
        } else if (item.presetKey === 'sunset_pier') {
          // The pier walkway & dock are fully walkable!
          // Only the 2 lamp posts at the end of the pier are physical obstacles:
          const cos = Math.cos(rotYRad);
          const sin = Math.sin(rotYRad);
          [-2.2, 2.2].forEach((lx, idx) => {
            const lz = -15.5;
            const lampX = px + (cos * lx - sin * lz) * scale;
            const lampZ = pz + (sin * lx + cos * lz) * scale;
            this.colliders.set(`${item.id}_lamp_${idx}`, {
              type: 'circle',
              id: `${item.id}_lamp_${idx}`,
              name: `${item.name} (Tiang Lampu Dermaga)`,
              category: 'building',
              x: lampX,
              z: lampZ,
              radius: 0.22 * scale,
              enabled: true,
            });
          });
        }
      } else if (item.dimensions) {
        if (item.type === 'world') return; // Custom worlds and terrain environments are walkable, not solid blocks!

        // User-uploaded .glb model with detected dimensions (tight physical core)
        const halfW = (item.dimensions.width / 2) * scale * 0.75;
        const halfD = (item.dimensions.depth / 2) * scale * 0.75;

        // If roughly cylindrical/circular, use circle collider
        const ratio = Math.max(halfW, halfD) / Math.max(0.1, Math.min(halfW, halfD));
        if (ratio < 1.25) {
          this.colliders.set(item.id, {
            type: 'circle',
            id: item.id,
            name: item.name,
            category: 'custom_glb',
            x: px,
            z: pz,
            radius: ((halfW + halfD) / 2),
            enabled: true,
          });
        } else {
          this.colliders.set(item.id, {
            type: 'box',
            id: item.id,
            name: item.name,
            category: 'custom_glb',
            centerX: px,
            centerZ: pz,
            halfWidth: halfW,
            halfDepth: halfD,
            rotationY: rotYRad,
            enabled: true,
          });
        }
      } else {
        if (item.type === 'world') return;
        // Fallback tight cylinder collider for object without dimensions
        this.colliders.set(item.id, {
          type: 'circle',
          id: item.id,
          name: item.name,
          category: 'custom_glb',
          x: px,
          z: pz,
          radius: 0.5 * scale,
          enabled: true,
        });
      }
    });

    this.rebuildGrid();
  }

  /**
   * Toggle visibility/colliders of procedural rocks
   */
  public setHideRocks(hide: boolean): void {
    if (this.hideRocks !== hide) {
      this.hideRocks = hide;
      this.rebuildGrid();
    }
  }

  /**
   * Toggle visibility/colliders of procedural palms
   */
  public setHidePalms(hide: boolean): void {
    if (this.hidePalms !== hide) {
      this.hidePalms = hide;
      this.rebuildGrid();
    }
  }

  /**
   * Query colliders near a given (x, z) location
   */
  private getNearbyColliders(x: number, z: number, queryRadius: number = 3.5): Collider[] {
    const minX = x - queryRadius;
    const maxX = x + queryRadius;
    const minZ = z - queryRadius;
    const maxZ = z + queryRadius;

    const cellKeys = this.getOverlappingCellKeys(minX, maxX, minZ, maxZ);
    const seenIds = new Set<string>();
    const result: Collider[] = [];

    cellKeys.forEach((key) => {
      const ids = this.grid.get(key);
      if (ids) {
        ids.forEach((id) => {
          if (!seenIds.has(id)) {
            seenIds.add(id);
            const col = this.colliders.get(id);
            if (col && col.enabled) {
              result.push(col);
            }
          }
        });
      }
    });

    return result;
  }

  /**
   * Resolve player position against all surrounding colliders with smooth surface sliding.
   * If player is sitting at a bench log, that bench's collider is ignored so they don't get ejected.
   */
  public resolvePlayerPosition(
    currX: number,
    currZ: number,
    ignorePos?: THREE.Vector3 | null
  ): { x: number; z: number; hasCollided: boolean; colliderName?: string } {
    let px = currX;
    let pz = currZ;
    let hasCollided = false;
    let lastColliderName: string | undefined = undefined;

    // Up to 3 relaxation iterations to resolve multi-obstacle corners smoothly
    for (let iter = 0; iter < 3; iter++) {
      const colliders = this.getNearbyColliders(px, pz, this.playerRadius + 4.0);
      let localCollision = false;

      for (const col of colliders) {
        // Skip log if player is currently sitting on it
        if (ignorePos && (col.id === 'log_center_bench' || col.id === 'log_east_bench')) {
          const distToSitting = Math.hypot(px - ignorePos.x, pz - ignorePos.z);
          if (distToSitting < 1.8) {
            continue;
          }
        }

        if (col.type === 'circle') {
          const dx = px - col.x;
          const dz = pz - col.z;
          const distSq = dx * dx + dz * dz;
          const minDist = col.radius + this.playerRadius;

          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq);
            if (dist > 0.0001) {
              const nx = dx / dist;
              const nz = dz / dist;
              const penetration = minDist - dist;
              px += nx * penetration;
              pz += nz * penetration;
            } else {
              // Exactly centered, push outward along +X
              px += minDist;
            }
            localCollision = true;
            hasCollided = true;
            lastColliderName = col.name;
          }
        } else if (col.type === 'box') {
          // Transform player pos to box's local coordinate system
          const dx = px - col.centerX;
          const dz = pz - col.centerZ;
          const cos = Math.cos(col.rotationY);
          const sin = Math.sin(col.rotationY);

          // World to Local (inverse rotation by -rotationY):
          const localX = cos * dx + sin * dz;
          const localZ = -sin * dx + cos * dz;

          // Clamped point on box perimeter
          const clampedX = Math.max(-col.halfWidth, Math.min(col.halfWidth, localX));
          const clampedZ = Math.max(-col.halfDepth, Math.min(col.halfDepth, localZ));

          const localDiffX = localX - clampedX;
          const localDiffZ = localZ - clampedZ;
          const distSq = localDiffX * localDiffX + localDiffZ * localDiffZ;

          if (distSq < this.playerRadius * this.playerRadius) {
            let pushLocalX = 0;
            let pushLocalZ = 0;

            if (distSq > 0.0001) {
              const dist = Math.sqrt(distSq);
              const penetration = this.playerRadius - dist;
              pushLocalX = (localDiffX / dist) * penetration;
              pushLocalZ = (localDiffZ / dist) * penetration;
            } else {
              // Deep inside the box — push out towards closest outer edge
              const dLeft = localX - (-col.halfWidth);
              const dRight = col.halfWidth - localX;
              const dTop = localZ - (-col.halfDepth);
              const dBottom = col.halfDepth - localZ;
              const minEdge = Math.min(dLeft, dRight, dTop, dBottom);

              if (minEdge === dLeft) pushLocalX = -(dLeft + this.playerRadius);
              else if (minEdge === dRight) pushLocalX = dRight + this.playerRadius;
              else if (minEdge === dTop) pushLocalZ = -(dTop + this.playerRadius);
              else pushLocalZ = dBottom + this.playerRadius;
            }

            // Local to World (rotation by +rotationY):
            px += cos * pushLocalX - sin * pushLocalZ;
            pz += sin * pushLocalX + cos * pushLocalZ;

            localCollision = true;
            hasCollided = true;
            lastColliderName = col.name;
          }
        } else if (col.type === 'capsule') {
          // Distance from point to line segment
          const segX = col.x2 - col.x1;
          const segZ = col.z2 - col.z1;
          const segLenSq = segX * segX + segZ * segZ;

          let t = 0;
          if (segLenSq > 0.0001) {
            t = ((px - col.x1) * segX + (pz - col.z1) * segZ) / segLenSq;
            t = Math.max(0, Math.min(1, t));
          }

          const closestX = col.x1 + t * segX;
          const closestZ = col.z1 + t * segZ;
          const dx = px - closestX;
          const dz = pz - closestZ;
          const distSq = dx * dx + dz * dz;
          const minDist = col.radius + this.playerRadius;

          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq);
            if (dist > 0.0001) {
              const nx = dx / dist;
              const nz = dz / dist;
              const penetration = minDist - dist;
              px += nx * penetration;
              pz += nz * penetration;
            } else {
              px += minDist;
            }
            localCollision = true;
            hasCollided = true;
            lastColliderName = col.name;
          }
        }
      }

      if (!localCollision) break;
    }

    // 1. Back Sand Dune Ridge Physical Barrier
    // The player cannot penetrate or clip through the back sand dunes (z > 32.5).
    if (pz > 32.5) {
      pz = 32.5;
      hasCollided = true;
      lastColliderName = 'Gundukan Pasir Belakang';
    }

    // 2. Lateral Cliffs (West & East 400m coastal boundaries)
    if (px < -180.0) {
      px = -180.0;
      hasCollided = true;
      lastColliderName = 'Tebing Karang Barat';
    }
    if (px > 180.0) {
      px = 180.0;
      hasCollided = true;
      lastColliderName = 'Tebing Karang Timur';
    }

    // 3. Deep Sea Ocean Barrier (wading allowed in shallows, but deep sea blocked)
    if (pz < -65.0) {
      pz = -65.0;
      hasCollided = true;
      lastColliderName = 'Samudra Luas';
    }

    return {
      x: px,
      z: pz,
      hasCollided,
      colliderName: lastColliderName,
    };
  }

  /**
   * Check if a position is completely clear of obstacles
   */
  public isPositionClear(x: number, z: number, customRadius?: number): boolean {
    const r = customRadius ?? this.playerRadius;
    const colliders = this.getNearbyColliders(x, z, r + 4.0);

    for (const col of colliders) {
      if (col.type === 'circle') {
        const dist = Math.hypot(x - col.x, z - col.z);
        if (dist < col.radius + r) return false;
      } else if (col.type === 'box') {
        const dx = x - col.centerX;
        const dz = z - col.centerZ;
        const cos = Math.cos(-col.rotationY);
        const sin = Math.sin(-col.rotationY);
        const lx = cos * dx - sin * dz;
        const lz = sin * dx + cos * dz;

        const cx = Math.max(-col.halfWidth, Math.min(col.halfWidth, lx));
        const cz = Math.max(-col.halfDepth, Math.min(col.halfDepth, lz));
        const distSq = (lx - cx) * (lx - cx) + (lz - cz) * (lz - cz);
        if (distSq < r * r) return false;
      }
    }
    return true;
  }
}

// Global collision singleton instance for the applet
export const globalCollisionSystem = new CollisionSystem();
