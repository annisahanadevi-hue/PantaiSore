/**
 * BeachScene - 400-Meter Coastal Exploration in Sunset Beach VR
 * Features:
 * - 400-meter expansive coastline with 5 natural environmental zones
 * - 10 collectible beach shell species with interactive collection quest
 * - Realistic coconut palms with pinnate fronds and natural leans
 * - Female character model with first-person hands/body awareness and third-person view
 * - High-realism animated Gerstner wave ocean with golden sunset reflection
 */
import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { beachAudio } from '../utils/audioEngine';
import { BeachVRControls } from '../utils/vrControls';
import { createFemaleCharacter, CharacterRig } from '../utils/characterModel';
import { CharacterModelData } from '../utils/characterStorage';
import { createGlbCharacterRig } from '../utils/customGlbRig';
import { EnvironmentObjectData, EnvironmentSettings } from '../utils/environmentStorage';
import {
  parseEnvironmentGlb,
  parseEnvironmentGlbFromUrl,
  createPresetEnvironmentScene,
} from '../utils/environmentGlbLoader';
import { SHELL_AND_STONE_LIST, CollectibleItem, getCollectibleById } from '../utils/shellCollection';
import { CharacterAnimationHUD } from './CharacterAnimationHUD';
import { GestureType, FacialExpressionType } from '../utils/animationStateMachine';
import { globalCollisionSystem, getBeachTerrainElevation } from '../utils/collisionSystem';
import {
  createSandTexture,
  createSandNormalTexture,
  createSunsetSkyShader,
  createRealisticOceanShader,
  createCollectible3DObject,
  createScallopShellMesh,
  createConchShellMesh,
  createClamShellMesh,
  createCowrieShellMesh,
  createNautilusShellMesh,
  createSeaGlassMesh,
  createCoastalRock,
  createGrassTuft,
  beachGrassWindUniforms,
  createRealisticPalmTree,
  createDriftwoodLog,
  createFootprintTexture,
} from '../utils/proceduralAssets';

export interface InteractiveItem {
  id: string;
  name: string;
  type: 'shell' | 'conch' | 'glass' | 'pebble' | 'log' | 'collectible' | 'structure';
  position: THREE.Vector3;
  description: string;
  lore: string;
  collectibleId?: string;
  assetUrl?: string;
}

interface BeachSceneProps {
  onItemInspect: (item: InteractiveItem) => void;
  onNotification: (msg: string) => void;
  onPhotoCaptureReady?: (captureFn: () => string) => void;
  isMuted: boolean;
  activeViewSpot: string;
  onViewSpotHandled: () => void;
  vrRequested: boolean;
  onVrReady: (isSupported: boolean) => void;
  isThirdPerson: boolean;
  onPerspectiveChange: (isThirdPerson: boolean) => void;
  collectedShellIds: string[];
  onShellCollected: (shellId: string, shellName: string) => void;
  lookSensitivity?: number;
  isJoystickVisible?: boolean;
  onSitStateChange?: (isSitting: boolean) => void;
  sitToggleRequested?: boolean;
  onSitToggleHandled?: () => void;
  activeCharacter?: CharacterModelData;
  environmentObjects?: EnvironmentObjectData[];
  environmentSettings?: EnvironmentSettings;
  customTeleportTarget?: { x: number; y: number; z: number } | null;
  onCustomTeleportHandled?: () => void;
  requestedGesture?: GestureType | null;
  onGestureHandled?: () => void;
  requestedExpression?: FacialExpressionType | null;
  onExpressionHandled?: () => void;
  requestedClip?: { action: 'play' | 'stop'; name?: string } | null;
  onClipHandled?: () => void;
  jumpRequested?: boolean;
  onJumpHandled?: () => void;
  sprintToggleRequested?: boolean;
  onSprintToggleHandled?: () => void;
  onActiveClipNameChange?: (name: string | null) => void;
  onSprintingChange?: (isSprinting: boolean) => void;
  onGroundedChange?: (isGrounded: boolean) => void;
  onSceneReady?: () => void;
}

export const BeachScene: React.FC<BeachSceneProps> = ({
  onItemInspect,
  onNotification,
  onPhotoCaptureReady,
  onSceneReady,
  isMuted,
  activeViewSpot,
  onViewSpotHandled,
  vrRequested,
  onVrReady,
  isThirdPerson,
  onPerspectiveChange,
  collectedShellIds,
  onShellCollected,
  lookSensitivity = 1.0,
  isJoystickVisible = true,
  onSitStateChange,
  sitToggleRequested = false,
  onSitToggleHandled,
  activeCharacter,
  environmentObjects,
  environmentSettings,
  customTeleportTarget,
  onCustomTeleportHandled,
  requestedGesture,
  onGestureHandled,
  requestedExpression,
  onExpressionHandled,
  requestedClip,
  onClipHandled,
  jumpRequested = false,
  onJumpHandled,
  sprintToggleRequested = false,
  onSprintToggleHandled,
  onActiveClipNameChange,
  onSprintingChange,
  onGroundedChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // References to engine objects
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<BeachVRControls | null>(null);
  const characterRigRef = useRef<CharacterRig | null>(null);
  const activeCharacterRef = useRef<CharacterModelData | undefined>(activeCharacter);

  // References to customizable environment scene elements
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const sunMeshRef = useRef<THREE.Mesh | null>(null);
  const terrainMeshRef = useRef<THREE.Mesh | null>(null);
  const coastalRocksGroupRef = useRef<THREE.Group | null>(null);
  const palmsGroupRef = useRef<THREE.Group | null>(null);
  const environmentGroupRef = useRef<THREE.Group | null>(null);
  const environmentMixersRef = useRef<Map<string, THREE.AnimationMixer>>(new Map());

  // Shaders & animated meshes
  const skyMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const oceanMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const foliageListRef = useRef<THREE.Group[]>([]);
  const footprintsRef = useRef<{ mesh: THREE.Mesh; born: number }[]>([]);

  // Collectible Shell Meshes map: id -> Mesh/Group
  const collectibleMeshesRef = useRef<Map<string, THREE.Object3D>>(new Map());

  // Interactive items
  const interactiveItemsRef = useRef<InteractiveItem[]>([]);
  const hoveredItemRef = useRef<InteractiveItem | null>(null);
  const [hoveredPrompt, setHoveredPrompt] = useState<string | null>(null);
  const [isCrosshairActive, setIsCrosshairActive] = useState<boolean>(false);
  const [isSittingState, setIsSittingState] = useState<boolean>(false);
  const [isSprintingState, setIsSprintingState] = useState<boolean>(false);
  const [isGroundedState, setIsGroundedState] = useState<boolean>(true);
  const [activeGestureState, setActiveGestureState] = useState<GestureType>('none');
  const [activeExpressionState, setActiveExpressionState] = useState<FacialExpressionType>('neutral');
  const [activeClipNameState, setActiveClipNameState] = useState<string | null>(null);

  // Setup Three.js World
  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.fog = new THREE.FogExp2(0xfca262, 0.0055); // Warm golden sunset atmospheric haze

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(72, width / height, 0.1, 900);
    cameraRef.current = camera;

    // 3. Renderer with WebXR capabilities
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    rendererRef.current = renderer;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    if ('xr' in navigator) {
      renderer.xr.enabled = true;
      (navigator as unknown as { xr?: { isSessionSupported: (mode: string) => Promise<boolean> } }).xr
        ?.isSessionSupported('immersive-vr')
        .then((supported) => {
          onVrReady(supported);
        })
        .catch(() => onVrReady(false));
    } else {
      onVrReady(false);
    }

    // 4. VR & First-Person / Third-Person Controls
    const controls = new BeachVRControls(camera, canvasRef.current);
    controlsRef.current = controls;
    controls.onNotification = onNotification;
    controls.onPerspectiveChange = (tp) => onPerspectiveChange(tp);

    // 5. Female Character Rig
    const characterRig = createFemaleCharacter();
    characterRigRef.current = characterRig;
    scene.add(characterRig.root);

    // 6. Lighting Setup (Low Golden Sun)
    const sunPos = new THREE.Vector3(-80, 14, -120);

    const ambientLight = new THREE.AmbientLight(0xffbe85, 0.9);
    ambientLightRef.current = ambientLight;
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffaa66, 0x5a3e2a, 0.75);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffaa44, 2.7);
    sunLightRef.current = sunLight;
    sunLight.position.copy(sunPos);
    sunLight.castShadow = true;

    // Custom Environment Group for user-uploaded .glb models & presets
    const envGroup = new THREE.Group();
    environmentGroupRef.current = envGroup;
    scene.add(envGroup);
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 280;
    const shadowD = 120;
    sunLight.shadow.camera.left = -shadowD;
    sunLight.shadow.camera.right = shadowD;
    sunLight.shadow.camera.top = shadowD;
    sunLight.shadow.camera.bottom = -shadowD;
    sunLight.shadow.bias = -0.0003;
    scene.add(sunLight);

    const sunMeshGeom = new THREE.SphereGeometry(6.0, 32, 32);
    const sunMeshMat = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });
    const sunMesh = new THREE.Mesh(sunMeshGeom, sunMeshMat);
    sunMesh.position.copy(sunPos);
    sunMeshRef.current = sunMesh;
    scene.add(sunMesh);

    // 7. Sunset Sky Dome
    const skyMat = createSunsetSkyShader();
    skyMatRef.current = skyMat;
    const skyGeom = new THREE.SphereGeometry(600, 32, 24);
    const skyMesh = new THREE.Mesh(skyGeom, skyMat);
    scene.add(skyMesh);

    // 8. 400-Meter Dynamic Ocean Surface
    const oceanMat = createRealisticOceanShader();
    oceanMatRef.current = oceanMat;
    const oceanGeom = new THREE.PlaneGeometry(460, 165, 240, 130);
    oceanGeom.rotateX(-Math.PI / 2);
    const oceanMesh = new THREE.Mesh(oceanGeom, oceanMat);
    oceanMesh.position.set(0, 0.0, -90);
    scene.add(oceanMesh);

    // 9. 400-Meter Beach Terrain (420m × 90m) with Natural Curving Shoreline
    const terrainX = 420;
    const terrainZ = 90;
    const terrainSegmentsX = 220;
    const terrainSegmentsZ = 60;
    const terrainGeom = new THREE.PlaneGeometry(terrainX, terrainZ, terrainSegmentsX, terrainSegmentsZ);
    terrainGeom.rotateX(-Math.PI / 2);

    const posAttr = terrainGeom.attributes.position;
    const colorAttr = new Float32Array(posAttr.count * 3);

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);

      // Natural gentle curving bay along the 400-meter coastline
      const shoreCurve = Math.sin(x * 0.015) * 3.5 + Math.cos(x * 0.008) * 2.0;
      const effZ = z - shoreCurve;

      let y = 0.0;
      if (effZ < -12) {
        y = Math.max(-2.5, (effZ + 12) * 0.16);
      } else {
        const t = Math.max(0.0, (effZ + 12) / 50);
        y = Math.pow(t, 1.45) * 2.8;
        y += Math.sin(x * 0.06) * Math.cos(effZ * 0.12) * 0.45;
        y += Math.sin(x * 0.15 + effZ * 0.15) * 0.1;
      }

      // Lateral towering rocky cliff barriers at West (x < -185) and East (x > 185)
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

      posAttr.setY(i, Number.isFinite(y) ? y : 0);

      // Vertex color tinting (wet vs dry sand)
      let r = 0.95, g = 0.76, b = 0.54;
      if (effZ <= -4) {
        const wetFactor = Math.max(0.0, Math.min(1.0, (-effZ - 4) / 8.0));
        r = THREE.MathUtils.lerp(0.95, 0.65, wetFactor);
        g = THREE.MathUtils.lerp(0.76, 0.48, wetFactor);
        b = THREE.MathUtils.lerp(0.54, 0.32, wetFactor);
      }
      colorAttr[i * 3] = r;
      colorAttr[i * 3 + 1] = g;
      colorAttr[i * 3 + 2] = b;
    }

    terrainGeom.setAttribute('color', new THREE.BufferAttribute(colorAttr, 3));
    terrainGeom.computeVertexNormals();

    const sandTex = createSandTexture();
    const sandNormalTex = createSandNormalTexture();

    const sandMat = new THREE.MeshStandardMaterial({
      map: sandTex,
      normalMap: sandNormalTex,
      normalScale: new THREE.Vector2(0.5, 0.5),
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.08,
    });

    const terrainMesh = new THREE.Mesh(terrainGeom, sandMat);
    terrainMesh.receiveShadow = true;
    terrainMeshRef.current = terrainMesh;
    scene.add(terrainMesh);

    // 10. Natural Rock Formations along 400m Coast (Western Sea Stacks & Eastern Boulders)
    const coastalRocksGroup = new THREE.Group();
    coastalRocksGroupRef.current = coastalRocksGroup;
    scene.add(coastalRocksGroup);

    const coastalRockCoords = [
      // Far West Boundary Sea Stacks (x: -180 to -205)
      { x: -188, z: -10, s: 6.8, wet: true },
      { x: -195, z: -2,  s: 8.5 },
      { x: -190, z: 8,   s: 7.0 },
      { x: -202, z: 18,  s: 9.5 },
      { x: -185, z: 26,  s: 7.8 },
      { x: -196, z: -18, s: 5.5, wet: true },

      // West Rocky Tidepools (x: -140 to -110)
      { x: -135, z: -12, s: 3.8, wet: true },
      { x: -142, z: -6,  s: 4.5 },
      { x: -128, z: 4,   s: 3.2 },

      // East Rocky Outcrops (x: 110 to 145)
      { x: 125,  z: -11, s: 4.2, wet: true },
      { x: 138,  z: 6,   s: 5.0 },
      { x: 142,  z: -5,  s: 3.6 },

      // Far East Boundary Giant Boulders & Hidden Cove (x: 175 to 205)
      { x: 178,  z: -12, s: 6.5, wet: true },
      { x: 185,  z: -4,  s: 8.2 },
      { x: 174,  z: 10,  s: 7.2 },
      { x: 192,  z: 18,  s: 9.0 },
      { x: 188,  z: -16, s: 5.8, wet: true },
      { x: 182,  z: 28,  s: 8.0 },
    ];

    coastalRockCoords.forEach((r) => {
      const rock = createCoastalRock(r.s, !!r.wet);
      rock.position.set(r.x, r.s * 0.35, r.z);
      rock.rotation.y = Math.random() * Math.PI * 2;
      coastalRocksGroup.add(rock);
    });

    // Small smooth pebbles along the 400m shoreline
    for (let i = 0; i < 90; i++) {
      const px = (Math.random() - 0.5) * 360;
      const pz = -11 + Math.random() * 8;
      const ps = 0.12 + Math.random() * 0.35;
      const pebble = createCoastalRock(ps, true);
      pebble.position.set(px, ps * 0.3, pz);
      pebble.rotation.set(Math.random(), Math.random(), Math.random());
      coastalRocksGroup.add(pebble);
    }

    // 11. Realistic Coconut Palms (Organically distributed across 400m dunes)
    const foliageList: THREE.Group[] = [];

    const getBeachElevation = getBeachTerrainElevation;

    const palmPlacements = [
      // 1. Far West Grove - Cluster of 3 palms (x: -164)
      { x: -166, z: 24, h: 1.18, lean: 2.6, angle: -1.45 },
      { x: -162, z: 26, h: 0.92, lean: 1.9, angle: -1.75 },
      { x: -160, z: 22, h: 1.05, lean: 2.2, angle: -1.25 },

      // 2. West Bay Solo Palm (x: -138)
      { x: -138, z: 27, h: 1.22, lean: 2.5, angle: -1.50 },

      // 3. West Coast Cluster of 2 palms (x: -108)
      { x: -110, z: 23, h: 1.14, lean: 2.3, angle: -1.35 },
      { x: -106, z: 25, h: 0.88, lean: 1.7, angle: -1.65 },

      // 4. West Dunes Cluster of 3 palms (x: -78)
      { x: -80,  z: 26, h: 1.20, lean: 2.7, angle: -1.40 },
      { x: -76,  z: 28, h: 0.95, lean: 1.8, angle: -1.80 },
      { x: -74,  z: 23, h: 1.08, lean: 2.1, angle: -1.20 },

      // 5. West Central Solo Palm (x: -52)
      { x: -52,  z: 22, h: 1.02, lean: 2.0, angle: -1.55 },

      // 6. Central Sunset Vista - Cluster of 3 palms (x: -26)
      { x: -28,  z: 25, h: 1.25, lean: 2.7, angle: -1.30 },
      { x: -24,  z: 28, h: 0.90, lean: 1.6, angle: -1.70 },
      { x: -22,  z: 23, h: 1.12, lean: 2.2, angle: -1.45 },

      // 7. Central Vista Solo Feature Palm (x: 6)
      { x: 6,    z: 29, h: 1.28, lean: 2.8, angle: -1.50 },

      // 8. Central East Cluster of 2 palms (x: 32)
      { x: 30,   z: 24, h: 1.10, lean: 2.2, angle: -1.35 },
      { x: 34,   z: 26, h: 0.86, lean: 1.5, angle: -1.65 },

      // 9. East Coast Oasis - Lush Cluster of 4 palms (x: 68)
      { x: 66,   z: 23, h: 1.24, lean: 2.7, angle: -1.40 },
      { x: 70,   z: 26, h: 1.02, lean: 2.1, angle: -1.80 },
      { x: 72,   z: 21, h: 0.88, lean: 1.7, angle: -1.15 },
      { x: 75,   z: 27, h: 1.16, lean: 2.4, angle: -1.55 },

      // 10. East Dunes Solo Palm (x: 100)
      { x: 100,  z: 22, h: 1.06, lean: 2.0, angle: -1.45 },

      // 11. East Ridge Cluster of 3 palms (x: 126)
      { x: 124,  z: 26, h: 1.20, lean: 2.6, angle: -1.35 },
      { x: 128,  z: 28, h: 0.92, lean: 1.8, angle: -1.70 },
      { x: 130,  z: 23, h: 1.08, lean: 2.3, angle: -1.25 },

      // 12. East Rocky Boundary Cluster of 3 palms (x: 165)
      { x: 162,  z: 24, h: 1.18, lean: 2.5, angle: -1.40 },
      { x: 166,  z: 27, h: 0.94, lean: 1.9, angle: -1.75 },
      { x: 170,  z: 22, h: 1.10, lean: 2.2, angle: -1.20 },
    ];

    const palmsGroup = new THREE.Group();
    palmsGroupRef.current = palmsGroup;
    scene.add(palmsGroup);

    palmPlacements.forEach((pc) => {
      const palm = createRealisticPalmTree(pc.h, pc.lean, pc.angle);
      const groundY = getBeachElevation(pc.x, pc.z);
      // Place precisely on sand dune contour so base sits directly in the sand
      palm.position.set(pc.x, groundY, pc.z);
      palmsGroup.add(palm);
      foliageList.push(palm);
    });

    // 12. Realistic 3D Coastal Beach Grass Clumps distributed along dunes (400m span)
    for (let i = 0; i < 195; i++) {
      const gx = (Math.random() - 0.5) * 380;
      const gz = 11 + Math.random() * 22;
      const scale = 0.82 + Math.random() * 0.44;
      const tuft = createGrassTuft(scale);
      const groundY = getBeachElevation(gx, gz);
      tuft.position.set(gx, groundY, gz);
      tuft.rotation.y = Math.random() * Math.PI * 2;
      palmsGroup.add(tuft);
      foliageList.push(tuft);
    }

    foliageListRef.current = foliageList;

    // 12. Driftwood Logs placed along the beach
    const driftwoodLocations = [
      { x: -6, z: 4, rot: 0.25 },
      { x: -85, z: 6, rot: -0.3 },
      { x: 72, z: 8, rot: 0.45 },
      { x: 148, z: 5, rot: -0.2 },
    ];

    driftwoodLocations.forEach((dw) => {
      const log = createDriftwoodLog();
      log.position.set(dw.x, 0.35, dw.z);
      log.rotation.y = dw.rot;
      scene.add(log);
    });

    // 13. Shell Collection Items System (10 Distinct Collectible Species)
    const items: InteractiveItem[] = [];
    const collectibleMap = new Map<string, THREE.Object3D>();

    // Driftwood sitting spots
    items.push({
      id: 'driftwood_bench_main',
      name: 'Batang Kayu Terdampar (Tempat Duduk)',
      type: 'log',
      position: new THREE.Vector3(-6, 0.35, 4),
      description: 'Batang kayu pantai halus yang terdampar secara alami. Tempat yang sempurna untuk duduk santai menikmati ombak sunset.',
      lore: 'Bongkahan kayu pohon pantai yang terdampar secara alami. Kehangatan sinar senja masih terasa di permukaannya.',
    });
    items.push({
      id: 'driftwood_bench_east',
      name: 'Kayu Hanyut Pesisir Timur',
      type: 'log',
      position: new THREE.Vector3(72, 0.35, 8),
      description: 'Kayu pantai kering di bawah keteduhan deretan pohon kelapa timur.',
      lore: 'Saksi bisu pasang surut air laut yang tenang.',
    });

    // Helper to calculate exact sand surface elevation anywhere along 400m
    const getSandElevationAt = getBeachTerrainElevation;

    // Instantiate 25 Collectibles (20 Seashells + 5 Rare Stones)
    SHELL_AND_STONE_LIST.forEach((itemData) => {
      const mesh = createCollectible3DObject(itemData.subType, 1.25);

      // Clamp exactly to sand surface
      const sandY = getSandElevationAt(itemData.position.x, itemData.position.z);
      const exactPos = new THREE.Vector3(itemData.position.x, sandY + 0.045, itemData.position.z);
      mesh.position.copy(exactPos);
      mesh.rotation.y = Math.random() * Math.PI * 2;
      mesh.rotation.x = (Math.random() - 0.5) * 0.12;

      // Gentle ambient sparkle ring beacon so players can spot items during golden hour
      const beaconGeom = new THREE.RingGeometry(0.12, 0.18, 16);
      beaconGeom.rotateX(-Math.PI / 2);
      const beaconMat = new THREE.MeshBasicMaterial({
        color: itemData.type === 'stone' ? 0x00e5ff : 0xffd54f,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beaconMesh = new THREE.Mesh(beaconGeom, beaconMat);
      beaconMesh.position.y = 0.015;
      mesh.add(beaconMesh);
      mesh.userData.beacon = beaconMesh;

      // If already collected, do not display
      if (collectedShellIds.includes(itemData.id)) {
        mesh.visible = false;
      }

      scene.add(mesh);
      collectibleMap.set(itemData.id, mesh);

      items.push({
        id: `item_${itemData.id}`,
        name: itemData.name,
        type: 'collectible',
        position: exactPos,
        description: itemData.description,
        lore: itemData.funFact,
        collectibleId: itemData.id,
      });
    });

    collectibleMeshesRef.current = collectibleMap;

    // Additional ambient decorative shells along 400m
    for (let i = 0; i < 65; i++) {
      const sx = (Math.random() - 0.5) * 360;
      const sz = -11.0 + Math.random() * 7.5;
      const sScale = 0.5 + Math.random() * 0.5;
      const r = Math.random();

      let decMesh: THREE.Object3D;
      if (r < 0.35) {
        decMesh = createScallopShellMesh(sScale);
      } else if (r < 0.7) {
        decMesh = createClamShellMesh(sScale);
      } else {
        decMesh = createConchShellMesh(sScale);
      }
      decMesh.position.set(sx, 0.05, sz);
      decMesh.rotation.y = Math.random() * Math.PI * 2;
      scene.add(decMesh);
    }

    interactiveItemsRef.current = items;

    // 14. Dynamic Footprints System
    const footprintTex = createFootprintTexture();
    const footprintGeom = new THREE.PlaneGeometry(0.24, 0.42);
    footprintGeom.rotateX(-Math.PI / 2);

    controls.onFootprint = (pos, rotY, isRight) => {
      const fpMat = new THREE.MeshBasicMaterial({
        map: footprintTex,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      });
      const fpMesh = new THREE.Mesh(footprintGeom, fpMat);
      fpMesh.position.copy(pos);
      fpMesh.rotation.y = rotY + (isRight ? 0.05 : -0.05);
      scene.add(fpMesh);
      footprintsRef.current.push({ mesh: fpMesh, born: performance.now() });

      if (footprintsRef.current.length > 70) {
        const oldest = footprintsRef.current.shift();
        if (oldest) {
          scene.remove(oldest.mesh);
          oldest.mesh.geometry.dispose();
        }
      }
    };

    // 15. Photo Capture Function Callback
    if (onPhotoCaptureReady) {
      onPhotoCaptureReady(() => {
        renderer.render(scene, camera);
        return canvasRef.current?.toDataURL('image/jpeg', 0.95) || '';
      });
    }

    // 16. Raycaster for Interaction Gaze
    const raycaster = new THREE.Raycaster();
    const centerScreen = new THREE.Vector2(0, 0);
    const camLookDir = new THREE.Vector3();
    const dirToItem = new THREE.Vector3();

    // 17. Render Loop
    let lastTime = performance.now();

    const animate = () => {
      const now = performance.now();
      const delta = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      const elapsedTime = now / 1000;

      if (skyMatRef.current) {
        skyMatRef.current.uniforms.time.value = elapsedTime;
      }
      if (oceanMatRef.current) {
        oceanMatRef.current.uniforms.time.value = elapsedTime;
        oceanMatRef.current.uniforms.eyePosition.value.copy(camera.position);
      }

      // Update global grass wind time for GPU vertex wind shader
      beachGrassWindUniforms.uTime.value = elapsedTime;

      // Update any animated custom environment models
      environmentMixersRef.current.forEach((mixer) => {
        mixer.update(delta);
      });

      // Wind sway on palm trees (detailed frond fluttering & crown sway) & dune grass
      foliageListRef.current.forEach((foliage, idx) => {
        if (foliage.userData.updateWind) {
          foliage.userData.updateWind(elapsedTime, 1.0);
        } else {
          const sway = Math.sin(elapsedTime * 1.5 + idx * 0.4) * 0.035;
          foliage.rotation.z = sway;
        }
      });

      // Ambient pulse and gentle spin on uncollected item beacons
      collectibleMeshesRef.current.forEach((mesh) => {
        if (mesh.visible && mesh.userData.beacon) {
          const b = mesh.userData.beacon as THREE.Mesh;
          b.rotation.z += 0.018;
          (b.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(elapsedTime * 3.2) * 0.22;
        }
      });

      // Footprints fade
      const currentTime = performance.now();
      footprintsRef.current.forEach((fp) => {
        const ageSec = (currentTime - fp.born) / 1000;
        const mat = fp.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0.0, 0.65 - ageSec * 0.015);
      });

      const isXrActive = renderer.xr.isPresenting;
      controls.update(delta, isXrActive);

      // Sync sitting state to React state
      if (controls.isSitting !== isSittingState) {
        setIsSittingState(controls.isSitting);
        onSitStateChange?.(controls.isSitting);
      }

      // Synchronize Female Character Model
      if (characterRigRef.current) {
        const charRoot = characterRigRef.current.root;
        const groundY = globalCollisionSystem.getGroundHeight(controls.position.x, controls.position.z);
        const charYOffset = Math.max(0.02, activeCharacterRef.current?.yOffset ?? 0.02);
        const charRotYOffset = ((activeCharacterRef.current?.rotationYOffset || 0) * Math.PI) / 180;

        const jumpElevation = controls.jumpElevation || 0;
        charRoot.position.set(controls.position.x, groundY + charYOffset + jumpElevation, controls.position.z);

        // Synchronize character facing direction and gaze with the camera view direction
        camera.getWorldDirection(camLookDir);
        const camForwardYaw = Math.atan2(camLookDir.x, camLookDir.z);
        const camPitch = -Math.asin(Math.max(-1.0, Math.min(1.0, camLookDir.y)));

        controls.characterHeading = camForwardYaw;

        const targetRotY = camForwardYaw + charRotYOffset;
        let rotDiff = targetRotY - charRoot.rotation.y;
        while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
        while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;

        // Smooth and swift rotation (~24 rad/s) so character immediately faces camera look direction
        charRoot.rotation.y += rotDiff * Math.min(1.0, delta * 24.0);

        const charSpeed = Math.hypot(
          (controls as unknown as { velocity: THREE.Vector3 }).velocity?.x || 0,
          (controls as unknown as { velocity: THREE.Vector3 }).velocity?.z || 0
        );
        const charMoving = charSpeed > 0.05 && !controls.isSitting;

        characterRigRef.current.update(
          delta,
          charMoving,
          charSpeed,
          controls.isSitting,
          controls.sitProgress,
          controls.isThirdPerson,
          camPitch,
          false,
          controls.isGrounded,
          controls.verticalVelocity,
          0,
          controls.isRunning
        );

        if (controls.isRunning !== isSprintingState) {
          setIsSprintingState(controls.isRunning);
        }
        if (controls.isGrounded !== isGroundedState) {
          setIsGroundedState(controls.isGrounded);
        }
      }

      // Raycast Gaze & Proximity for Interactive items & Collectible Shells
      let closestItem: InteractiveItem | null = null;
      let closestDist = 7.0;

      for (const item of interactiveItemsRef.current) {
        // Skip already collected shells
        if (item.collectibleId && collectedShellIds.includes(item.collectibleId)) {
          continue;
        }

        const camDist = camera.position.distanceTo(item.position);
        const playerDist = controls.position.distanceTo(item.position);

        // Generous pickup radius: allows pickup if standing nearby (playerDist < 3.2m)
        // or looking towards it within 6.5m in FPV or TPV
        if (playerDist < 3.2) {
          closestItem = item;
          break;
        }

        if (camDist < closestDist) {
          dirToItem.copy(item.position).sub(camera.position).normalize();
          const dot = camLookDir.dot(dirToItem);
          if (dot > 0.72) {
            closestItem = item;
            closestDist = camDist;
          }
        }
      }

      hoveredItemRef.current = closestItem;
      if (closestItem) {
        setIsCrosshairActive(true);
        if (closestItem.type === 'collectible') {
          const isStone = closestItem.collectibleId?.startsWith('stone');
          setHoveredPrompt(`[E / Ketuk] Ambil ${isStone ? 'Batu Unik' : 'Kerang'}: ${closestItem.name}`);
        } else if (closestItem.type === 'log') {
          setHoveredPrompt(`[E / Ketuk] Duduk di ${closestItem.name}`);
        } else if (closestItem.type === 'structure') {
          setHoveredPrompt(`[E / Ketuk] Periksa ${closestItem.name}`);
        } else {
          setHoveredPrompt(`[E / Ketuk] Ambil & Periksa ${closestItem.name}`);
        }
      } else {
        setIsCrosshairActive(false);
        setHoveredPrompt(null);
      }

      renderer.render(scene, camera);
    };

    renderer.setAnimationLoop(animate);
    onSceneReady?.();

    const handleResize = () => {
      if (!containerRef.current || !renderer || !camera) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const handleInteractionKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyE') {
        triggerActiveInteraction();
      } else if (e.code === 'Digit1') {
        characterRigRef.current?.playGesture('wave');
        setActiveGestureState('wave');
        onNotification('Gestur: Melambai manis.');
      } else if (e.code === 'Digit2') {
        characterRigRef.current?.playGesture('point');
        setActiveGestureState('point');
        onNotification('Gestur: Menunjuk ke arah horizon sunset.');
      } else if (e.code === 'Digit3') {
        characterRigRef.current?.playGesture('cheer');
        setActiveGestureState('cheer');
        onNotification('Gestur: Bersorak gembira.');
      } else if (e.code === 'Digit4') {
        characterRigRef.current?.playGesture('greet');
        setActiveGestureState('greet');
        onNotification('Gestur: Memberi salam hangat.');
      } else if (e.code === 'Digit5') {
        characterRigRef.current?.playGesture('breeze');
        setActiveGestureState('breeze');
        onNotification('Gestur: Menikmati angin pantai sore.');
      } else if (e.code === 'Digit6') {
        characterRigRef.current?.setExpression('happy');
        setActiveExpressionState('happy');
        onNotification('Ekspresi Wajah: Tersenyum Senang.');
      } else if (e.code === 'Digit7') {
        characterRigRef.current?.setExpression('surprised');
        setActiveExpressionState('surprised');
        onNotification('Ekspresi Wajah: Terkejut & Terpukau.');
      } else if (e.code === 'Digit8') {
        characterRigRef.current?.setExpression('sad');
        setActiveExpressionState('sad');
        onNotification('Ekspresi Wajah: Sedih Lembut.');
      } else if (e.code === 'Digit9') {
        characterRigRef.current?.setExpression('pout');
        setActiveExpressionState('pout');
        onNotification('Ekspresi Wajah: Merengut Gemas.');
      } else if (e.code === 'Digit0') {
        characterRigRef.current?.setExpression('neutral');
        setActiveExpressionState('neutral');
        onNotification('Ekspresi Wajah: Netral Alami.');
      }
    };
    window.addEventListener('keydown', handleInteractionKey);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleInteractionKey);
      renderer.setAnimationLoop(null);
      renderer.dispose();
      controls.destroy();
    };
  }, []);

  // Sync collected shells visibility
  useEffect(() => {
    collectedShellIds.forEach((shellId) => {
      const mesh = collectibleMeshesRef.current.get(shellId);
      if (mesh) {
        mesh.visible = false;
      }
    });
  }, [collectedShellIds]);

  // Sync perspective state
  useEffect(() => {
    if (controlsRef.current && controlsRef.current.isThirdPerson !== isThirdPerson) {
      controlsRef.current.isThirdPerson = isThirdPerson;
    }
    if (characterRigRef.current) {
      characterRigRef.current.setThirdPerson(isThirdPerson);
    }
  }, [isThirdPerson]);

  // Sync Active Character (Default Chibi vs Custom GLB)
  useEffect(() => {
    activeCharacterRef.current = activeCharacter;
    if (!sceneRef.current) return;
    const scene = sceneRef.current;
    let isCancelled = false;

    // Apply walk speed
    if (controlsRef.current && activeCharacter?.walkSpeed) {
      controlsRef.current.customWalkSpeed = activeCharacter.walkSpeed;
    }

    const switchCharacter = async () => {
      // 1. If default procedural chibi character
      if (!activeCharacter || activeCharacter.isDefault || (!activeCharacter.glbData && !activeCharacter.assetUrl)) {
        if (characterRigRef.current) {
          scene.remove(characterRigRef.current.root);
        }
        const newRig = createFemaleCharacter();
        if (!isCancelled) {
          characterRigRef.current = newRig;
          newRig.setThirdPerson(isThirdPerson);
          scene.add(newRig.root);
        }
        return;
      }

      // 2. Custom GLB character model
      try {
        const loaded = await createGlbCharacterRig(activeCharacter);
        if (!isCancelled) {
          if (characterRigRef.current) {
            scene.remove(characterRigRef.current.root);
          }
          characterRigRef.current = loaded.rig;
          loaded.rig.setThirdPerson(isThirdPerson);
          scene.add(loaded.rig.root);
        }
      } catch (err) {
        console.warn('Gagal memuat GLB kustom di BeachScene, kembali ke default:', err);
        if (!isCancelled) {
          if (characterRigRef.current) {
            scene.remove(characterRigRef.current.root);
          }
          const fallbackRig = createFemaleCharacter();
          characterRigRef.current = fallbackRig;
          fallbackRig.setThirdPerson(isThirdPerson);
          scene.add(fallbackRig.root);
        }
      }
    };

    switchCharacter();

    return () => {
      isCancelled = true;
    };
  }, [activeCharacter, isThirdPerson]);

  // Sync Environment Settings (toggles for procedural rocks, palms, terrain, and light intensities)
  useEffect(() => {
    if (!environmentSettings) return;

    globalCollisionSystem.setHideRocks(!!environmentSettings.hideDefaultRocks);
    globalCollisionSystem.setHidePalms(!!environmentSettings.hideDefaultPalms);

    if (coastalRocksGroupRef.current) {
      coastalRocksGroupRef.current.visible = !environmentSettings.hideDefaultRocks;
    }
    if (palmsGroupRef.current) {
      palmsGroupRef.current.visible = !environmentSettings.hideDefaultPalms;
    }
    if (terrainMeshRef.current) {
      terrainMeshRef.current.visible = !environmentSettings.hideDefaultTerrain;
    }
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = environmentSettings.ambientLightIntensity;
    }
    if (sunLightRef.current) {
      sunLightRef.current.intensity = environmentSettings.sunLightIntensity;

      const az = environmentSettings.sunAzimuth ?? 235;
      const el = environmentSettings.sunElevation ?? 12;
      const radAz = (az * Math.PI) / 180;
      const radEl = (el * Math.PI) / 180;
      const sunDist = 145;
      const sx = Math.sin(radAz) * Math.cos(radEl) * sunDist;
      const sy = Math.max(2, Math.sin(radEl) * sunDist);
      const sz = Math.cos(radAz) * Math.cos(radEl) * sunDist;

      sunLightRef.current.position.set(sx, sy, sz);

      if (sunMeshRef.current) {
        sunMeshRef.current.position.set(sx, sy, sz);
      }
      if (oceanMatRef.current) {
        oceanMatRef.current.uniforms.sunPosition.value.set(sx, sy, sz);
      }
    }
  }, [environmentSettings]);

  // Sync Environment Objects (3D .glb models and built-in beach presets)
  useEffect(() => {
    // Keep solid collision barrier updated for all custom GLBs and beach presets
    globalCollisionSystem.syncEnvironmentObjects(environmentObjects || []);

    if (!sceneRef.current || !environmentGroupRef.current) return;
    const group = environmentGroupRef.current;
    let isCancelled = false;

    // Clear previous environment objects and mixers
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    environmentMixersRef.current.clear();

    // Remove previous dynamic bundled inspection points and re-register active ones
    interactiveItemsRef.current = interactiveItemsRef.current.filter(
      (it) => !it.id.startsWith('env_inspect_')
    );

    if (!environmentObjects || environmentObjects.length === 0) return;

    const loadObjects = async () => {
      for (const item of environmentObjects) {
        if (!item.enabled) continue;

        try {
          let modelNode: THREE.Object3D | null = null;

          if (item.isPreset && item.presetKey) {
            modelNode = createPresetEnvironmentScene(item.presetKey);
          } else if (item.assetUrl) {
            const parsed = await parseEnvironmentGlbFromUrl(item.assetUrl, {
              isWorld: item.type === 'world',
              groundAtBase: true,
            });
            if (isCancelled) return;
            modelNode = parsed.scene;
            if (parsed.mixer) {
              environmentMixersRef.current.set(item.id, parsed.mixer);
            }

            if (item.id === 'bundled_tridacna_gigas') {
              interactiveItemsRef.current.push({
                id: `env_inspect_${item.id}`,
                name: item.name,
                type: 'shell',
                position: new THREE.Vector3(item.position.x, item.position.y + 0.45, item.position.z),
                description:
                  'Kima Raksasa (Tridacna gigas) adalah spesies kerang terbesar di samudra tropis yang dapat tumbuh lebih dari 1,2 meter.',
                lore: 'Terbawa pasang surut senja hingga ke tepian pasir keemasan Pantai Sore sebagai penanda alami pesisir yang asri.',
                assetUrl: item.assetUrl,
              });
            } else if (item.id === 'bundled_gubuk_pantai') {
              interactiveItemsRef.current.push({
                id: `env_inspect_${item.id}`,
                name: item.name,
                type: 'structure',
                position: new THREE.Vector3(item.position.x, item.position.y + 1.6, item.position.z),
                description:
                  'Gubuk kayu beratap bambu tradisional khas pesisir tropis untuk berteduh sambil menikmati angin laut dan matahari terbenam.',
                lore: 'Dibangun oleh penduduk nelayan setempat dari bambu pilihan dan kayu pantai tahan angin asin.',
                assetUrl: item.assetUrl,
              });
            } else if (item.id === 'bundled_lighthouse') {
              // Add warm sunset beacon light inside the lantern room
              const beaconLight = new THREE.PointLight(0xffcf77, 18, 45, 1.4);
              beaconLight.position.set(0, 4.05, 0);
              modelNode.add(beaconLight);

              interactiveItemsRef.current.push({
                id: `env_inspect_${item.id}`,
                name: item.name,
                type: 'structure',
                position: new THREE.Vector3(item.position.x, item.position.y + 1.8, item.position.z),
                description:
                  'Mercusuar batu pesisir berpenampilan klasik dengan atap genteng tanah liat dan lampu suar hangat di puncaknya.',
                lore: 'Menjadi penunjuk arah kapal-kapal nelayan sejak lama setiap kali matahari mulai tenggelam di ufuk barat.',
                assetUrl: item.assetUrl,
              });
            } else if (item.id === 'bundled_beach_chair') {
              interactiveItemsRef.current.push({
                id: `env_inspect_${item.id}`,
                name: item.name,
                type: 'structure',
                position: new THREE.Vector3(item.position.x, item.position.y + 0.7, item.position.z),
                description:
                  'Kursi pantai santai menghadap langsung ke cakrawala ombak sunset yang hangat.',
                lore: 'Tempat terbaik untuk menikmati semilir angin laut sore hari.',
                assetUrl: item.assetUrl,
              });
            } else if (item.id === 'bundled_meja_kursi_payung') {
              interactiveItemsRef.current.push({
                id: `env_inspect_${item.id}`,
                name: item.name,
                type: 'structure',
                position: new THREE.Vector3(item.position.x, item.position.y + 1.1, item.position.z),
                description:
                  'Set meja, kursi, dan payung peneduh di depan gubuk pantai bambu.',
                lore: 'Menawarkan ruang bersantai teduh sambil menikmati suasana senja pesisir.',
                assetUrl: item.assetUrl,
              });
            } else if (item.id === 'bundled_beach_kit') {
              interactiveItemsRef.current.push({
                id: `env_inspect_${item.id}`,
                name: item.name,
                type: 'structure',
                position: new THREE.Vector3(item.position.x, item.position.y + 1.0, item.position.z),
                description:
                  'Perlengkapan piknik pantai lengkap: kursi lipat, payung, coolbox, handuk, boombox, dan bola pantai.',
                lore: 'Siap menemani sore santai di sepanjang tepian pasir keemasan.',
                assetUrl: item.assetUrl,
              });
            } else if (item.id === 'bundled_beach_scene') {
              interactiveItemsRef.current.push({
                id: `env_inspect_${item.id}`,
                name: item.name,
                type: 'structure',
                position: new THREE.Vector3(item.position.x, item.position.y + 1.1, item.position.z),
                description:
                  'Area teduh berpayung pantai dengan kursi santai di antara tepi pantai tengah dan mercusuar.',
                lore: 'Sudut favorit pengunjung untuk menyaksikan pergantian cahaya keemasan menuju senja.',
                assetUrl: item.assetUrl,
              });
            } else if (item.id === 'bundled_psx_beach_pack') {
              interactiveItemsRef.current.push({
                id: `env_inspect_${item.id}`,
                name: item.name,
                type: 'structure',
                position: new THREE.Vector3(item.position.x, item.position.y + 1.2, item.position.z),
                description:
                  'Paket properti resort pantai berisi kursi berjemur, pelampung, koktail, kelapa segar, dan tanaman palem mini.',
                lore: 'Menambah nuansa liburan tropis klasik di sisi barat pantai.',
                assetUrl: item.assetUrl,
              });
            }
          } else if (item.glbData) {
            const parsed = await parseEnvironmentGlb(item.glbData, { isWorld: item.type === 'world' });
            if (isCancelled) return;
            modelNode = parsed.scene;
            if (parsed.mixer) {
              environmentMixersRef.current.set(item.id, parsed.mixer);
            }
          }

          if (modelNode && !isCancelled) {
            modelNode.position.set(item.position.x, item.position.y, item.position.z);
            const rx = ((item.rotation?.x || 0) * Math.PI) / 180;
            const ry = ((item.rotation?.y || 0) * Math.PI) / 180;
            const rz = ((item.rotation?.z || 0) * Math.PI) / 180;
            modelNode.rotation.set(rx, ry, rz);
            modelNode.scale.setScalar(item.scale);
            group.add(modelNode);
          }
        } catch (err) {
          console.warn(`Gagal memuat model environment "${item.name}":`, err);
        }
      }
    };

    loadObjects();

    return () => {
      isCancelled = true;
    };
  }, [environmentObjects]);

  // Teleport to Custom Environment Model when requested
  useEffect(() => {
    if (!customTeleportTarget || !controlsRef.current) return;
    controlsRef.current.teleportTo(
      customTeleportTarget.x,
      customTeleportTarget.z,
      customTeleportTarget.y,
      'Tiba di lokasi model 3D kustom.'
    );
    onCustomTeleportHandled?.();
  }, [customTeleportTarget, onCustomTeleportHandled]);

  const triggerActiveInteraction = useCallback(() => {
    if (!controlsRef.current) return;

    if (controlsRef.current.isSitting) {
      controlsRef.current.standUpIfNeeded();
      return;
    }

    const item = hoveredItemRef.current;
    if (item) {
      if (item.type === 'collectible' && item.collectibleId) {
        // Play pickup bending animation with 3D held prop
        characterRigRef.current?.triggerPickupAnimation(item.collectibleId);
        beachAudio.playShellCollect();
        const mesh = collectibleMeshesRef.current.get(item.collectibleId);
        if (mesh) mesh.visible = false;

        // Visual sparkle burst effect rising from sand
        if (sceneRef.current) {
          const isStone = item.collectibleId.startsWith('stone');
          const pColor = isStone ? 0x00e5ff : 0xffd54f;
          for (let p = 0; p < 8; p++) {
            const sparkGeom = new THREE.SphereGeometry(0.022, 6, 6);
            const sparkMat = new THREE.MeshBasicMaterial({
              color: pColor,
              transparent: true,
              opacity: 0.95,
            });
            const spark = new THREE.Mesh(sparkGeom, sparkMat);
            spark.position.copy(item.position).add(
              new THREE.Vector3((Math.random() - 0.5) * 0.18, 0.04, (Math.random() - 0.5) * 0.18)
            );
            sceneRef.current.add(spark);

            const startTime = performance.now();
            const vy = 0.007 + Math.random() * 0.007;
            const anim = () => {
              const age = performance.now() - startTime;
              if (age > 650) {
                sceneRef.current?.remove(spark);
                sparkGeom.dispose();
                sparkMat.dispose();
              } else {
                spark.position.y += vy;
                sparkMat.opacity = Math.max(0.0, 0.95 * (1.0 - age / 650));
                requestAnimationFrame(anim);
              }
            };
            requestAnimationFrame(anim);
          }
        }

        onShellCollected(item.collectibleId, item.name);
      } else if (item.type === 'log') {
        beachAudio.playShellInteract();
        controlsRef.current.sitDown(item.position);
      } else {
        characterRigRef.current?.triggerPickupAnimation();
        beachAudio.playShellInteract();
        onItemInspect(item);
      }
    } else {
      controlsRef.current.sitDown();
    }
  }, [onItemInspect, onShellCollected]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    beachAudio.resume();
    if (hoveredItemRef.current) {
      triggerActiveInteraction();
    } else if (
      e.nativeEvent?.isTrusted &&
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches
    ) {
      // Don't auto-lock pointer on mobile devices, touch screens, or non-user clicks
      controlsRef.current?.lockPointer();
    }
  };

  useEffect(() => {
    beachAudio.setMuted(isMuted);
  }, [isMuted]);

  // Sync Look Sensitivity to VR Controls
  useEffect(() => {
    if (controlsRef.current && lookSensitivity !== undefined) {
      controlsRef.current.lookSensitivity = lookSensitivity;
    }
  }, [lookSensitivity]);

  // Handle Sit / Stand Toggle Request
  useEffect(() => {
    if (!sitToggleRequested || !controlsRef.current) return;
    if (controlsRef.current.isSitting) {
      controlsRef.current.standUpIfNeeded();
      setIsSittingState(false);
      onSitStateChange?.(false);
    } else {
      controlsRef.current.sitDown();
      setIsSittingState(true);
      onSitStateChange?.(true);
    }
    onSitToggleHandled?.();
  }, [sitToggleRequested, onSitToggleHandled, onSitStateChange]);

  // Teleport to View Spots spanning 400m
  useEffect(() => {
    if (!activeViewSpot || !controlsRef.current) return;

    if (activeViewSpot === 'west_cape') {
      controlsRef.current.teleportTo(-140, -6, 0.15, 'Tiba di Teluk Karang Purba Barat.');
    } else if (activeViewSpot === 'shoreline') {
      controlsRef.current.teleportTo(0, -9, 0.1, 'Tiba di Garis Pantai Tengah (Teluk Ombak Senja).');
    } else if (activeViewSpot === 'palm_grove') {
      controlsRef.current.teleportTo(70, 16, 0.25, 'Tiba di Gundukan Nyiur Melambai (Deretan Pohon Kelapa).');
    } else if (activeViewSpot === 'east_boulders') {
      controlsRef.current.teleportTo(165, 4, -0.85, 'Tiba di Tanjung Karang Timur & Teluk Tersembunyi.');
    } else if (activeViewSpot === 'relax_bench') {
      controlsRef.current.teleportTo(-5.8, 4.2, 0.25, 'Duduk santai di pantai sore hari.');
      const logItem = interactiveItemsRef.current.find((i) => i.id === 'driftwood_bench_main');
      controlsRef.current.sitDown(logItem?.position);
    }

    onViewSpotHandled();
  }, [activeViewSpot, onViewSpotHandled]);

  // WebXR Session Handler
  useEffect(() => {
    if (!vrRequested || !rendererRef.current) return;

    if ('xr' in navigator && (navigator as unknown as { xr?: { requestSession: (m: string) => Promise<XRSession> } }).xr) {
      (navigator as unknown as { xr: { requestSession: (m: string) => Promise<XRSession> } }).xr
        .requestSession('immersive-vr')
        .then((session) => {
          rendererRef.current?.xr.setSession(session);
          onNotification('Memasuki Mode Immersive VR. Nikmati suasana pantai!');
        })
        .catch((err) => {
          console.warn('VR session fallback:', err);
          controlsRef.current?.enableGyroscope();
          onNotification('Mode Gyroskop 360 aktif untuk perangkat Anda.');
        });
    } else {
      controlsRef.current?.enableGyroscope();
      onNotification('Mode Gyroskop 360 aktif. Gerakkan ponselmu untuk melihat sekeliling.');
    }
  }, [vrRequested, onNotification]);

  const handlePlayGesture = (gesture: GestureType) => {
    characterRigRef.current?.playGesture(gesture);
    setActiveGestureState(gesture);
    const labels: Record<GestureType, string> = {
      wave: 'Melambai manis',
      point: 'Menunjuk ke arah horizon',
      cheer: 'Bersorak gembira',
      greet: 'Memberi salam hangat',
      breeze: 'Menikmati hembusan angin pantai',
      foldarms: 'Melipat tangan santai',
      shrug: 'Mengangkat bahu',
      thumbsup: 'Mengacungkan jempol',
      none: '',
    };
    if (labels[gesture]) onNotification(`Gestur: ${labels[gesture]}.`);
  };

  const handleSetExpression = (expr: FacialExpressionType) => {
    characterRigRef.current?.setExpression(expr);
    setActiveExpressionState(expr);
    const labels: Record<FacialExpressionType, string> = {
      happy: 'Senang berseri',
      surprised: 'Terkejut & terpukau',
      sad: 'Sedih lembut',
      pout: 'Merengut gemas',
      neutral: 'Netral alami',
      smirk: 'Tersenyum simpul',
    };
    onNotification(`Ekspresi Wajah: ${labels[expr]}.`);
  };

  const handleJump = () => {
    controlsRef.current?.jump();
  };

  const handleToggleSprint = () => {
    controlsRef.current?.toggleRunning();
    setIsSprintingState(controlsRef.current?.isRunning ?? false);
  };

  const handlePlayClip = (clip: string) => {
    if (activeClipNameState === clip) {
      characterRigRef.current?.stopClip?.();
      setActiveClipNameState(null);
      onNotification(`Animasi "${clip}" dijeda.`);
    } else {
      characterRigRef.current?.playClip?.(clip);
      setActiveClipNameState(clip);
      onNotification(`Memainkan animasi: "${clip}".`);
    }
  };

  const handleStopClip = () => {
    characterRigRef.current?.stopClip?.();
    setActiveClipNameState(null);
    onNotification('Animasi dihentikan.');
  };

  // Synchronize remote/modal animation & gesture triggers
  useEffect(() => {
    if (requestedGesture) {
      handlePlayGesture(requestedGesture);
      onGestureHandled?.();
    }
  }, [requestedGesture]);

  useEffect(() => {
    if (requestedExpression) {
      handleSetExpression(requestedExpression);
      onExpressionHandled?.();
    }
  }, [requestedExpression]);

  useEffect(() => {
    if (requestedClip) {
      if (requestedClip.action === 'play' && requestedClip.name) {
        handlePlayClip(requestedClip.name);
      } else if (requestedClip.action === 'stop') {
        handleStopClip();
      }
      onClipHandled?.();
    }
  }, [requestedClip]);

  useEffect(() => {
    if (jumpRequested) {
      handleJump();
      onJumpHandled?.();
    }
  }, [jumpRequested]);

  useEffect(() => {
    if (sprintToggleRequested) {
      handleToggleSprint();
      onSprintToggleHandled?.();
    }
  }, [sprintToggleRequested]);

  useEffect(() => {
    onActiveClipNameChange?.(activeClipNameState);
  }, [activeClipNameState]);

  useEffect(() => {
    onSprintingChange?.(isSprintingState);
  }, [isSprintingState]);

  useEffect(() => {
    onGroundedChange?.(isGroundedState);
  }, [isGroundedState]);

  return (
    <div ref={containerRef} className="relative w-full h-full select-none overflow-hidden bg-neutral-950">
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="w-full h-full block cursor-crosshair focus:outline-none"
      />

      {/* Subtle First-Person / Third-Person Crosshair */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div
          className={`w-2 h-2 rounded-full transition-all duration-200 ${
            isCrosshairActive
              ? 'scale-150 bg-amber-400 ring-4 ring-amber-300/40 shadow-lg shadow-amber-500/50'
              : 'bg-white/40 ring-1 ring-white/20'
          }`}
        />
      </div>

      {/* Interactive Tooltip Banner */}
      {hoveredPrompt && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 z-20">
          <div className="bg-neutral-900/80 backdrop-blur-md border border-amber-400/40 text-amber-100 text-xs sm:text-sm px-4 py-2 rounded-full shadow-2xl flex items-center gap-2 animate-bounce">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span>{hoveredPrompt}</span>
          </div>
        </div>
      )}

      {/* Mobile Contextual Floating Action Button */}
      {(hoveredPrompt || isSittingState) && (
        <div
          className="md:hidden fixed z-30 animate-in fade-in slide-in-from-bottom-2 duration-200"
          style={{
            bottom: 'max(24px, env(safe-area-inset-bottom))',
            right: 'max(20px, env(safe-area-inset-right))',
          }}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              triggerActiveInteraction();
            }}
            className="px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-600 to-amber-500 text-neutral-950 font-bold text-xs shadow-xl shadow-amber-500/30 border border-amber-300 flex items-center gap-2 active:scale-95 transition-transform cursor-pointer"
          >
            {isSittingState ? (
              <>
                <span className="text-sm">🚶</span>
                <span>Berdiri</span>
              </>
            ) : hoveredItemRef.current?.type === 'collectible' ? (
              <>
                <span className="text-sm">
                  {hoveredItemRef.current.collectibleId?.startsWith('stone') ? '💎' : '🐚'}
                </span>
                <span>
                  Ambil {hoveredItemRef.current.collectibleId?.startsWith('stone') ? 'Batu' : 'Kerang'}
                </span>
              </>
            ) : hoveredItemRef.current?.type === 'log' ? (
              <>
                <span className="text-sm">🪵</span>
                <span>Duduk di Kayu</span>
              </>
            ) : (
              <>
                <span className="text-sm">✨</span>
                <span>Periksa Objek</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Mobile Virtual Joystick with robust Pointer Capture */}
      <MobileTouchJoystick
        visible={isJoystickVisible}
        onMove={(vec) => {
          if (controlsRef.current) {
            controlsRef.current.touchMoveVector = vec;
          }
        }}
      />

      {/* 3D Character Animation & Expression Controller HUD */}
      <CharacterAnimationHUD
        onPlayGesture={handlePlayGesture}
        onSetExpression={handleSetExpression}
        onJump={handleJump}
        onToggleSprint={handleToggleSprint}
        isSprinting={isSprintingState}
        isGrounded={isGroundedState}
        isSitting={isSittingState}
        activeGesture={activeGestureState}
        activeExpression={activeExpressionState}
        isThirdPerson={isThirdPerson}
        onTogglePerspective={() => onPerspectiveChange(!isThirdPerson)}
        animationClips={activeCharacter?.animationClips || []}
        activeClipName={activeClipNameState}
        onPlayClip={handlePlayClip}
        onStopClip={handleStopClip}
      />
    </div>
  );
};

const MobileTouchJoystick: React.FC<{
  visible?: boolean;
  onMove: (vec: { x: number; y: number }) => void;
}> = ({ visible = true, onMove }) => {
  const [active, setActive] = useState(false);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const baseRef = useRef<HTMLDivElement>(null);
  const activePointerId = useRef<number | null>(null);
  const DEADZONE = 0.18;
  const MAX_RADIUS = 46;

  const updateJoystickPosition = (clientX: number, clientY: number) => {
    if (!baseRef.current) return;
    const rect = baseRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);

    let kx = dx;
    let ky = dy;
    if (dist > MAX_RADIUS) {
      kx = (dx / dist) * MAX_RADIUS;
      ky = (dy / dist) * MAX_RADIUS;
    }
    setKnobPos({ x: kx, y: ky });

    const normDist = dist / MAX_RADIUS;
    if (normDist <= DEADZONE) {
      onMove({ x: 0, y: 0 });
    } else {
      const scale = (Math.min(1.0, normDist) - DEADZONE) / (1.0 - DEADZONE);
      const dirX = dx / (dist || 1);
      const dirY = dy / (dist || 1);
      onMove({
        x: dirX * scale,
        y: -dirY * scale,
      });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    activePointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setActive(true);
    beachAudio.resume();
    updateJoystickPosition(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    updateJoystickPosition(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current === e.pointerId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      activePointerId.current = null;
      setActive(false);
      setKnobPos({ x: 0, y: 0 });
      onMove({ x: 0, y: 0 });
    }
  };

  if (!visible) return null;

  return (
    <div
      ref={baseRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        touchAction: 'none',
        left: 'max(20px, env(safe-area-inset-left))',
        bottom: 'max(20px, env(safe-area-inset-bottom))',
      }}
      className="md:hidden fixed z-30 w-32 h-32 rounded-full bg-neutral-950/65 backdrop-blur-md border-2 border-amber-500/35 flex items-center justify-center select-none shadow-2xl"
      aria-label="Virtual Walk Joystick"
    >
      {/* Direction Guide Indicators */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <span className="absolute top-2 text-[9px] font-bold text-amber-200/50">W</span>
        <span className="absolute bottom-2 text-[9px] font-bold text-amber-200/50">S</span>
        <span className="absolute left-2.5 text-[9px] font-bold text-amber-200/50">A</span>
        <span className="absolute right-2.5 text-[9px] font-bold text-amber-200/50">D</span>
      </div>

      {/* Deadzone Ring */}
      <div className="w-8 h-8 rounded-full border border-dashed border-amber-400/25 pointer-events-none absolute" />

      {/* Draggable Knob */}
      <div
        style={{
          transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
          transition: active ? 'none' : 'transform 0.12s ease-out',
        }}
        className={`w-14 h-14 rounded-full bg-gradient-to-tr from-amber-600 via-amber-500 to-amber-300 shadow-xl border-2 border-amber-200/90 flex items-center justify-center pointer-events-none ${
          active ? 'scale-110 ring-4 ring-amber-400/50 shadow-amber-500/50' : 'scale-100'
        }`}
      >
        <div className="w-5 h-5 rounded-full bg-amber-950/40 flex items-center justify-center">
          <div className="w-2 h-2 rounded-full bg-amber-100" />
        </div>
      </div>
    </div>
  );
};
