/**
 * environmentGlbLoader.ts
 * Robust loader, parser, sanitizer and preset generator for 3D environment models in Sunset Beach VR.
 */
import * as THREE from 'three';
import { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createSafeGLTFLoader } from './safeGlbLoader';
import { EnvironmentObjectData } from './environmentStorage';

export interface ParsedEnvironmentModel {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  mixer?: THREE.AnimationMixer;
  dimensions: { width: number; height: number; depth: number };
  center: THREE.Vector3;
  suggestedScale: number;
  vertexCount: number;
  meshCount: number;
}

/**
 * Sanitize and validate Three.js BufferGeometry to prevent NaN errors in computeBoundingSphere
 */
export function sanitizeGeometry(geom: THREE.BufferGeometry): void {
  const pos = geom.getAttribute('position');
  if (!pos) return;
  let hasNaN = false;
  for (let i = 0; i < pos.count * pos.itemSize; i++) {
    const val = pos.array[i];
    if (Number.isNaN(val) || !Number.isFinite(val)) {
      pos.array[i] = 0;
      hasNaN = true;
    }
  }
  if (hasNaN) {
    pos.needsUpdate = true;
  }
}

function finalizeParsedEnvironmentModel(
  gltf: GLTF,
  options?: { isWorld?: boolean; groundAtBase?: boolean }
): ParsedEnvironmentModel {
  const rawRoot = gltf.scene;

  let vertexCount = 0;
  let meshCount = 0;

  // Sanitize, count vertices, enable shadows and adjust material tone
  rawRoot.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      meshCount++;
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      if (mesh.geometry) {
        sanitizeGeometry(mesh.geometry);
        vertexCount += mesh.geometry.attributes.position ? mesh.geometry.attributes.position.count : 0;
        try {
          mesh.geometry.computeBoundingBox();
          mesh.geometry.computeBoundingSphere();
        } catch {
          // ignore bounding errors
        }
      }

      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((mat) => {
          if ('roughness' in mat && typeof mat.roughness === 'number') {
            mat.roughness = Math.max(0.2, mat.roughness);
          }
          const stdMat = mat as THREE.MeshStandardMaterial;
          if (stdMat.map) {
            stdMat.map.colorSpace = THREE.SRGBColorSpace;
          }
          if (stdMat.emissiveMap) {
            stdMat.emissiveMap.colorSpace = THREE.SRGBColorSpace;
          }
          if (stdMat.name === 'Emission_Light') {
            stdMat.emissive = new THREE.Color(0xffd27a);
            stdMat.emissiveIntensity = Math.max(stdMat.emissiveIntensity || 1.0, 2.2);
          }
        });
      }
    }
  });

  // Calculate overall bounding box
  const box = new THREE.Box3().setFromObject(rawRoot);
  const size = new THREE.Vector3();
  box.getSize(size);
  const center = new THREE.Vector3();
  box.getCenter(center);

  let sceneGroup: THREE.Group = rawRoot;
  if (options?.groundAtBase) {
    const wrapper = new THREE.Group();
    rawRoot.position.set(-center.x, -box.min.y, -center.z);
    wrapper.add(rawRoot);
    sceneGroup = wrapper;
  }

  // If bounding box is invalid or zero
  const width = Math.max(0.1, Number.isFinite(size.x) ? size.x : 1.0);
  const height = Math.max(0.1, Number.isFinite(size.y) ? size.y : 1.0);
  const depth = Math.max(0.1, Number.isFinite(size.z) ? size.z : 1.0);

  // Suggested scale
  let suggestedScale = 1.0;
  if (options?.isWorld) {
    const maxDim = Math.max(width, depth);
    if (maxDim < 20) {
      suggestedScale = 50 / maxDim;
    } else if (maxDim > 500) {
      suggestedScale = 300 / maxDim;
    }
  } else {
    if (height > 30) {
      suggestedScale = 3.5 / height;
    } else if (height < 0.2) {
      suggestedScale = 2.0 / height;
    }
  }

  // Animation mixer if animations exist
  let mixer: THREE.AnimationMixer | undefined;
  if (gltf.animations && gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(rawRoot);
    gltf.animations.forEach((clip) => {
      mixer?.clipAction(clip).play();
    });
  }

  return {
    scene: sceneGroup,
    animations: gltf.animations || [],
    mixer,
    dimensions: {
      width: Math.round(width * 100) / 100,
      height: Math.round(height * 100) / 100,
      depth: Math.round(depth * 100) / 100,
    },
    center,
    suggestedScale: Math.round(suggestedScale * 100) / 100,
    vertexCount,
    meshCount,
  };
}

/**
 * Load and analyze GLB ArrayBuffer for environment/world usage
 */
export async function parseEnvironmentGlb(
  buffer: ArrayBuffer,
  options?: { isWorld?: boolean }
): Promise<ParsedEnvironmentModel> {
  const loader = createSafeGLTFLoader();

  const gltf: GLTF = await new Promise((resolve, reject) => {
    loader.parse(
      buffer,
      '',
      (loaded) => resolve(loaded),
      (err) => reject(err)
    );
  });

  return finalizeParsedEnvironmentModel(gltf, options);
}

/**
 * Load a bundled static GLB/GLTF environment asset from a local URL (offline-cached by Service Worker)
 */
export async function parseEnvironmentGlbFromUrl(
  assetUrl: string,
  options?: { isWorld?: boolean; groundAtBase?: boolean }
): Promise<ParsedEnvironmentModel> {
  const loader = createSafeGLTFLoader();
  const gltf: GLTF = await loader.loadAsync(assetUrl);
  return finalizeParsedEnvironmentModel(gltf, {
    groundAtBase: true,
    ...options,
  });
}

/**
 * Built-in Preset Generators (3D Models created with Three.js geometries/materials)
 * Provides instant gratification if user wants to spawn beautiful structures without external files!
 */
export function createPresetEnvironmentScene(presetKey: string): THREE.Group {
  const group = new THREE.Group();

  if (presetKey === 'gazebo_sunset') {
    // 1. Gazebo Santai Sunset (4 wooden pillars, raised deck, thatched/tiled roof, warm lanterns)
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e4a2a, roughness: 0.8 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x8a623e, roughness: 0.7 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xa87c4f, roughness: 0.9 });
    const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffd577, emissive: 0xffaa22, emissiveIntensity: 0.8 });

    // Deck base
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 4.2), deckMat);
    deck.position.y = 0.4;
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    // Foundation stilts
    const stiltPositions = [
      [-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8],
      [0, -1.8], [0, 1.8], [-1.8, 0], [1.8, 0],
    ];
    stiltPositions.forEach(([x, z]) => {
      const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 8), woodMat);
      stilt.position.set(x, 0.2, z);
      stilt.castShadow = true;
      group.add(stilt);
    });

    // 4 Corner Pillars
    const pillarCoords = [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]];
    pillarCoords.forEach(([x, z]) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 8), woodMat);
      pillar.position.set(x, 1.95, z);
      pillar.castShadow = true;
      group.add(pillar);
    });

    // Railings
    const railGeom = new THREE.BoxGeometry(3.6, 0.1, 0.08);
    const railF = new THREE.Mesh(railGeom, woodMat);
    railF.position.set(0, 1.2, 1.8);
    const railB = new THREE.Mesh(railGeom, woodMat);
    railB.position.set(0, 1.2, -1.8);
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 3.6), woodMat);
    railL.position.set(-1.8, 1.2, 0);
    group.add(railF, railB, railL);

    // Roof (Pyramid structure)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.8, 4), roofMat);
    roof.position.y = 4.2;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);

    // Warm Hanging Lantern
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 0.3), lanternMat);
    lantern.position.set(0, 2.9, 0);
    group.add(lantern);

    // Central low table
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.45, 12), woodMat);
    table.position.set(0, 0.8, 0);
    group.add(table);

  } else if (presetKey === 'beach_bungalow') {
    // 2. Beach Bungalow / Pondok Tropis Kayu
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3b22, roughness: 0.8 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x93734b, roughness: 0.75 });
    const thatchMat = new THREE.MeshStandardMaterial({ color: 0xcaa066, roughness: 0.95 });

    // Raised floor
    const floor = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.4, 6.0), woodMat);
    floor.position.y = 0.5;
    floor.castShadow = true;
    group.add(floor);

    // Walls
    const room = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.6, 4.0), wallMat);
    room.position.set(0, 2.0, -0.6);
    room.castShadow = true;
    group.add(room);

    // Front Veranda Roof & Main Roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.4, 4), thatchMat);
    roof.position.set(0, 4.4, -0.4);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);

    // Veranda posts
    [-2.2, 2.2].forEach((x) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 8), woodMat);
      post.position.set(x, 1.9, 2.4);
      post.castShadow = true;
      group.add(post);
    });

  } else if (presetKey === 'lifeguard_tower') {
    // 3. Menara Pengawas Pantai (Iconic Lifeguard Tower)
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x3d6688, roughness: 0.7 });
    const stiltMat = new THREE.MeshStandardMaterial({ color: 0xd4c2a5, roughness: 0.8 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.5 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x22384a, roughness: 0.6 });

    // 4 High Stilts
    [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].forEach(([x, z]) => {
      const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.2, 8), stiltMat);
      stilt.position.set(x, 1.6, z);
      stilt.castShadow = true;
      group.add(stilt);
    });

    // Cabin Platform
    const plat = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 3.2), stiltMat);
    plat.position.y = 3.2;
    plat.castShadow = true;
    group.add(plat);

    // Observation Cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 2.4), towerMat);
    cabin.position.set(0, 4.3, 0);
    cabin.castShadow = true;
    group.add(cabin);

    // Overhanging Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.2, 3.0), roofMat);
    roof.position.set(0, 5.4, 0);
    roof.castShadow = true;
    group.add(roof);

    // Lifebuoy ring (Torus) on cabin wall
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.09, 12, 24), redMat);
    buoy.position.set(0, 4.3, 1.25);
    group.add(buoy);

    // Wooden ladder
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.4, 0.06), stiltMat);
    ladder.position.set(0, 1.6, 1.4);
    ladder.rotation.x = 0.15;
    group.add(ladder);

  } else if (presetKey === 'campfire_lounge') {
    // 4. Campfire & Kursi Santai Senja
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5a5a56, roughness: 0.9 });
    const logMat = new THREE.MeshStandardMaterial({ color: 0x482d1b, roughness: 0.85 });
    const fireMat = new THREE.MeshStandardMaterial({
      color: 0xff6600,
      emissive: 0xff4400,
      emissiveIntensity: 1.2,
      roughness: 0.3,
    });
    const chairMat = new THREE.MeshStandardMaterial({ color: 0xa8865c, roughness: 0.7 });

    // Stone firepit ring
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18), stoneMat);
      stone.position.set(Math.cos(angle) * 0.9, 0.12, Math.sin(angle) * 0.9);
      stone.castShadow = true;
      group.add(stone);
    }

    // Fire logs
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI;
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 6), logMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = angle;
      log.position.y = 0.12;
      group.add(log);
    }

    // Glowing flame pyramid
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 7), fireMat);
    flame.position.y = 0.45;
    group.add(flame);

    // Point Light for warm evening glow
    const fireLight = new THREE.PointLight(0xff7722, 1.6, 10);
    fireLight.position.set(0, 0.6, 0);
    group.add(fireLight);

    // 2 Relax Beach Chairs facing campfire and sea
    [-1.6, 1.6].forEach((x, idx) => {
      const chair = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.7), chairMat);
      seat.position.y = 0.35;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.08), chairMat);
      back.position.set(0, 0.7, -0.32);
      back.rotation.x = -0.25;
      chair.add(seat, back);
      chair.position.set(x, 0, 1.5);
      chair.rotation.y = idx === 0 ? 0.3 : -0.3;
      group.add(chair);
    });

  } else if (presetKey === 'sunset_pier') {
    // 5. Dermaga Kayu Pantai (Pier extending into the ocean)
    const plankMat = new THREE.MeshStandardMaterial({ color: 0x6e5239, roughness: 0.8 });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x443020, roughness: 0.9 });

    // Main long walkway (16 meters long, 2.2 meters wide)
    const walkway = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 16.0), plankMat);
    walkway.position.set(0, 0.6, -7.0);
    walkway.castShadow = true;
    walkway.receiveShadow = true;
    group.add(walkway);

    // Supporting pilings
    for (let z = 0; z >= -14; z -= 3.5) {
      [-1.1, 1.1].forEach((x) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 8), postMat);
        post.position.set(x, -0.4, z);
        post.castShadow = true;
        group.add(post);
      });
    }

    // End platform (T-shape dock)
    const tDock = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.18, 3.0), plankMat);
    tDock.position.set(0, 0.6, -15.5);
    tDock.castShadow = true;
    group.add(tDock);

    // Warm lamp posts at pier end
    [-2.2, 2.2].forEach((x) => {
      const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), postMat);
      lampPost.position.set(x, 1.7, -15.5);
      const lampHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xffea88, emissive: 0xffaa22, emissiveIntensity: 1.0 })
      );
      lampHead.position.set(x, 2.8, -15.5);
      group.add(lampPost, lampHead);
    });
  }

  return group;
}

/**
 * Built-in Preset Definitions for UI Catalog
 */
export const ENVIRONMENT_PRESETS = [
  {
    key: 'gazebo_sunset',
    name: 'Gazebo Santai Sunset',
    category: 'Struktur Pantai',
    description: 'Gazebo bambu dengan atap jerami, lantai kayu, dan lentera hangat tepi pantai.',
    defaultPos: { x: -8, y: 0.8, z: 8 },
    defaultScale: 1.0,
    icon: '🏠',
  },
  {
    key: 'beach_bungalow',
    name: 'Pondok Kayu Tropis (Bungalow)',
    category: 'Bangunan',
    description: 'Pondok pantai tradisional dengan panggung kayu dan teras menghadap sunset.',
    defaultPos: { x: 22, y: 1.6, z: 18 },
    defaultScale: 1.1,
    icon: '🛖',
  },
  {
    key: 'lifeguard_tower',
    name: 'Menara Pengawas Pantai',
    category: 'Struktur Pantai',
    description: 'Menara penjaga pantai klasik dengan tangga kayu, kabin observasi, dan pelampung.',
    defaultPos: { x: -35, y: 0.4, z: -2 },
    defaultScale: 1.0,
    icon: '🗼',
  },
  {
    key: 'campfire_lounge',
    name: 'Api Unggun & Kursi Santai Senja',
    category: 'Dekorasi & Suasana',
    description: 'Perapian batu pantai yang menyala hangat lengkap dengan 2 kursi santai kayu.',
    defaultPos: { x: 5, y: 0.35, z: 5 },
    defaultScale: 1.0,
    icon: '🔥',
  },
  {
    key: 'sunset_pier',
    name: 'Dermaga Kayu Menjorok ke Laut',
    category: 'Struktur Laut',
    description: 'Dermaga kayu panjang membelah ombak sunset dengan lentera di ujungnya.',
    defaultPos: { x: -16, y: 0.2, z: -4 },
    defaultScale: 1.0,
    icon: '🪵',
  },
];
