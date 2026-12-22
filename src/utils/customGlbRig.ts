/**
 * Custom GLB Character Rig Adapter
 * Loads, normalizes, and animates any user-uploaded 3D .glb/.gltf model
 * with smooth cross-fading between Idle, Walk, Run, and Pickup actions,
 * or realistic procedural bobbing/tilting fallback if the model has no animations.
 */
import * as THREE from 'three';
import { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createSafeGLTFLoader } from './safeGlbLoader';
import { CharacterRig } from './characterModel';
import { CharacterModelData, CharacterDimensions } from './characterStorage';
import {
  CharacterAnimationController,
  FacialExpressionType,
  GestureType,
} from './animationStateMachine';

export interface LoadedGlbCharacter {
  rig: CharacterRig;
  dimensions: CharacterDimensions;
  clips: string[];
  hasSkinning: boolean;
  meshCount: number;
}

/**
 * Analyzes and calculates bounding box and dimension info of a GLTF scene
 */
export function isInvisibleHelperMesh(obj: THREE.Object3D): boolean {
  if (!(obj as THREE.Mesh).isMesh) return false;
  const mesh = obj as THREE.Mesh;
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  if (mats.length === 0) return false;
  return mats.every((m) => {
    if (!m) return false;
    const mat = m as THREE.Material & { opacity?: number; transparent?: boolean };
    if (mat.name === 'ground' && (mat.opacity ?? 1) <= 0.01) return true;
    return mat.transparent === true && (mat.opacity ?? 1) <= 0.001;
  });
}

export function analyzeGlbScene(scene: THREE.Group | THREE.Object3D): {
  dimensions: CharacterDimensions;
  center: THREE.Vector3;
  minY: number;
  maxY: number;
} {
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3();
  scene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && !isInvisibleHelperMesh(child)) {
      box.expandByObject(child);
    }
  });
  if (box.isEmpty()) {
    box.setFromObject(scene);
  }
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();

  if (box.isEmpty()) {
    return {
      dimensions: { width: 1.0, height: 1.5, depth: 1.0 },
      center: new THREE.Vector3(0, 0.75, 0),
      minY: 0,
      maxY: 1.5,
    };
  }

  box.getSize(size);
  box.getCenter(center);

  return {
    dimensions: {
      width: Math.max(0.01, size.x),
      height: Math.max(0.01, size.y),
      depth: Math.max(0.01, size.z),
    },
    center,
    minY: box.min.y,
    maxY: box.max.y,
  };
}

/**
 * Detects idle, walk, and run animation clips by keywords
 */
export function detectCharacterClips(clips: THREE.AnimationClip[]): {
  idle?: string;
  walk?: string;
  run?: string;
} {
  const findClip = (keywords: string[]) => {
    for (const kw of keywords) {
      const match = clips.find((c) => c.name.toLowerCase().includes(kw));
      if (match) return match.name;
    }
    return undefined;
  };

  const idle =
    findClip(['idle', 'stand', 'standing', 'rest', 'breathe', 'breathing', 'pose', 'wait']) || clips[0]?.name;
  const walk =
    findClip(['walk', 'walking', 'step', 'jog', 'move', 'locomotion', 'march']) ||
    clips[1]?.name ||
    idle;
  const run =
    findClip(['run', 'running', 'sprint', 'fast', 'dash']) || walk;

  return { idle, walk, run };
}

/**
 * Stabilizes root motion in an animation clip to make it play in place
 */
export function stabilizeInPlaceAnimation(clip: THREE.AnimationClip): THREE.AnimationClip {
  clip.tracks = clip.tracks.map((track) => {
    if (track.name.toLowerCase().includes('.position') && /root|hips|pelvis/i.test(track.name)) {
      const values = track.values.slice();
      for (let i = 0; i < values.length; i += 3) {
        values[i] = 0; // X
        values[i + 2] = 0; // Z
      }
      return new THREE.VectorKeyframeTrack(track.name, track.times, values);
    }
    return track;
  });
  return clip;
}

/**
 * Loads a GLTF/GLB scene either from a bundled static asset URL (offline-cached) or an ArrayBuffer
 */
export async function loadGltfFromCharacterConfig(config: CharacterModelData): Promise<GLTF> {
  const loader = createSafeGLTFLoader();

  if (config.assetUrl) {
    return loader.loadAsync(config.assetUrl);
  }

  if (!config.glbData) {
    throw new Error('Data model 3D (.glb/.gltf) tidak ditemukan.');
  }

  return new Promise((resolve, reject) => {
    loader.parse(
      config.glbData!,
      '',
      (loaded) => resolve(loaded),
      (error) => reject(error)
    );
  });
}

/**
 * Loads a GLTF/GLB model from a bundled URL or ArrayBuffer and builds a complete CharacterRig
 */
export async function createGlbCharacterRig(
  config: CharacterModelData,
  _onProgress?: (percent: number) => void
): Promise<LoadedGlbCharacter> {
  const gltf: GLTF = await loadGltfFromCharacterConfig(config);

  const root = new THREE.Group();
  root.name = `CustomGLB_${config.name.replace(/\s+/g, '_')}`;

  const model = gltf.scene;
  root.add(model);

  // Analyze original geometry dimensions
  const analysis = analyzeGlbScene(model);
  const origHeight = analysis.dimensions.height;

  // Center model horizontally and place base at Y = 0
  model.position.x = -analysis.center.x;
  model.position.z = -analysis.center.z;
  model.position.y = -analysis.minY;

  // Apply user scale & rotation offset
  const userScale = Math.max(0.01, config.scale || 1.0);
  root.scale.set(userScale, userScale, userScale);

  let hasSkinning = false;
  let meshCount = 0;

  // Traverse materials & meshes for shadows and color correctness
  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      meshCount++;
      const mesh = child as THREE.Mesh;

      if (isInvisibleHelperMesh(mesh)) {
        mesh.visible = false;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        return;
      }

      mesh.castShadow = true;
      mesh.receiveShadow = true;

      if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
        hasSkinning = true;
      }

      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((mat) => {
          const texturedMat = mat as unknown as { map?: THREE.Texture };
          if (texturedMat.map) {
            texturedMat.map.colorSpace = THREE.SRGBColorSpace;
          }
          if ('roughness' in mat && (mat as THREE.MeshStandardMaterial).roughness === undefined) {
            (mat as THREE.MeshStandardMaterial).roughness = 0.7;
          }
        });
      }
    }
  });

  // Extract animation clips
  const rawClips = gltf.animations || [];
  const clipNames = rawClips.map((c) => c.name || 'Unnamed Clip');

  // Setup Animation Mixer if clips are available
  let mixer: THREE.AnimationMixer | null = null;
  const actions: { [name: string]: THREE.AnimationAction } = {};

  if (rawClips.length > 0) {
    mixer = new THREE.AnimationMixer(model);
    rawClips.forEach((clip) => {
      actions[clip.name] = mixer!.clipAction(clip);
    });
  }

  // Automatic clip detection if not manually set
  const findClipByKeywords = (keywords: string[]): string | undefined => {
    for (const kw of keywords) {
      const match = rawClips.find((c) => c.name.toLowerCase().includes(kw));
      if (match) return match.name;
    }
    return undefined;
  };

  const idleClipName =
    config.selectedIdleClip ||
    findClipByKeywords(['idle', 'stand', 'standing', 'rest', 'breathe', 'breathing', 'pose', 'wait']) ||
    (rawClips[0]?.name ?? '');

  const walkClipName =
    config.selectedWalkClip ||
    findClipByKeywords(['walk', 'walking', 'step', 'jog', 'move', 'locomotion', 'march']) ||
    (rawClips[1]?.name ?? idleClipName);

  const runClipName =
    config.selectedRunClip ||
    findClipByKeywords(['run', 'running', 'sprint', 'fast', 'dash']) ||
    walkClipName;

  const pickupClipName =
    config.selectedPickupClip ||
    findClipByKeywords(['pick', 'take', 'bend', 'collect', 'interact', 'grab']) ||
    undefined;

  const jumpClipName =
    findClipByKeywords(['jump', 'leap', 'hop', 'air']) ||
    undefined;

  const waveClipName = findClipByKeywords(['wave', 'hello', 'hi']);
  const pointClipName = findClipByKeywords(['point', 'aim']);
  const cheerClipName = findClipByKeywords(['cheer', 'dance', 'victory', 'clap']);
  const greetClipName = findClipByKeywords(['greet', 'bow', 'salute']);

  // Detect Bones for Head Tracking & Look-At
  let headBone: THREE.Bone | null = null;
  model.traverse((child) => {
    if ((child as THREE.Bone).isBone) {
      const bone = child as THREE.Bone;
      if (/head|neck/i.test(bone.name) && !headBone) {
        headBone = bone;
      }
    }
  });

  // Detect Meshes with Morph Targets for Expressions
  const morphMeshes: {
    mesh: THREE.Mesh;
    dict: { [key: string]: number };
  }[] = [];
  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      if (m.morphTargetDictionary && m.morphTargetInfluences) {
        morphMeshes.push({ mesh: m, dict: m.morphTargetDictionary });
      }
    }
  });

  // Active playing action tracking
  let currentActionName: string = '';
  let manualActiveClip: string | null = null;

  // Default animation on spawn is standing upright ("berdiri tegak")
  if (idleClipName && actions[idleClipName]) {
    actions[idleClipName].play();
    currentActionName = idleClipName;
  }

  const crossFadeToAction = (targetName: string, duration = 0.25) => {
    if (!mixer || !targetName || currentActionName === targetName) return;
    const currentAction = actions[currentActionName];
    const nextAction = actions[targetName];

    if (!nextAction) return;

    nextAction.reset();
    nextAction.fadeIn(duration);
    nextAction.play();

    if (currentAction) {
      currentAction.fadeOut(duration);
    }
    currentActionName = targetName;
  };

  // State variables for rig update
  const animationController = new CharacterAnimationController();
  let walkCycle = 0;
  let isThirdPersonView = true;

  const setThirdPerson = (tp: boolean) => {
    isThirdPersonView = tp;
    model.visible = tp;
  };

  const triggerPickupAnimation = (itemType: string = 'shell') => {
    animationController.triggerPickup(itemType);
    if (pickupClipName && actions[pickupClipName]) {
      crossFadeToAction(pickupClipName, 0.15);
    }
  };

  const playGesture = (gesture: GestureType) => {
    animationController.playGesture(gesture);
    let targetClip: string | undefined;
    if (gesture === 'wave') targetClip = waveClipName;
    else if (gesture === 'point') targetClip = pointClipName;
    else if (gesture === 'cheer') targetClip = cheerClipName;
    else if (gesture === 'greet') targetClip = greetClipName;

    if (targetClip && actions[targetClip]) {
      crossFadeToAction(targetClip, 0.2);
    }
  };

  const setExpression = (expr: FacialExpressionType) => {
    animationController.setFacialExpression(expr);
  };

  const getExpression = () => animationController.expression;
  const getCurrentGesture = () => animationController.currentGesture;

  const playClip = (clipName: string) => {
    if (!mixer || !actions[clipName]) return;
    if (manualActiveClip === clipName) {
      stopClip();
      return;
    }
    manualActiveClip = clipName;
    crossFadeToAction(clipName, 0.2);
    if (actions[clipName]) {
      actions[clipName].timeScale = 1.0;
    }
  };

  const stopClip = () => {
    manualActiveClip = null;
    if (mixer) {
      if (idleClipName && actions[idleClipName]) {
        crossFadeToAction(idleClipName, 0.25);
      } else if (currentActionName && actions[currentActionName]) {
        actions[currentActionName].fadeOut(0.2);
        currentActionName = '';
      }
    }
  };

  const getActiveClipName = () => manualActiveClip;

  const update = (
    delta: number,
    isMoving: boolean,
    speed: number,
    isSitting: boolean,
    sitProgress: number,
    isThirdPerson: boolean,
    camPitch: number,
    isBending?: boolean,
    isGrounded?: boolean,
    verticalVelocity?: number,
    camYawOffset?: number,
    isSprinting?: boolean
  ) => {
    if (isThirdPerson !== isThirdPersonView) {
      setThirdPerson(isThirdPerson);
    }

    if (isBending && animationController.jumpState === 'grounded') {
      triggerPickupAnimation();
    }

    const groundSpeed = isMoving ? speed : 0.0;
    const pose = animationController.update(
      delta,
      groundSpeed,
      isGrounded ?? true,
      verticalVelocity ?? 0,
      isSitting,
      sitProgress,
      camPitch,
      camYawOffset ?? 0,
      isSprinting
    );

    // Apply head look-at if head bone is present
    if (headBone) {
      headBone.rotation.x = pose.headRotationX;
      headBone.rotation.y = pose.headRotationY;
    }

    // Apply Morph Targets (Blinking & Expressions)
    if (morphMeshes.length > 0) {
      morphMeshes.forEach(({ mesh, dict }) => {
        if (!mesh.morphTargetInfluences) return;

        // Blinking
        const blinkIdx = dict['eyeBlinkLeft'] ?? dict['blink'] ?? dict['Blink'];
        if (blinkIdx !== undefined) {
          mesh.morphTargetInfluences[blinkIdx] = animationController.isBlinking ? 1.0 : 0.0;
        }
        const blinkRIdx = dict['eyeBlinkRight'];
        if (blinkRIdx !== undefined) {
          mesh.morphTargetInfluences[blinkRIdx] = animationController.isBlinking ? 1.0 : 0.0;
        }

        // Smile / Happy
        const smileIdx = dict['smile'] ?? dict['Smile'] ?? dict['mouthSmile'];
        if (smileIdx !== undefined) {
          mesh.morphTargetInfluences[smileIdx] =
            animationController.expression === 'happy' ? 1.0 : 0.1;
        }

        // Surprised / Mouth Open
        const openIdx = dict['mouthOpen'] ?? dict['jawOpen'] ?? dict['surprised'];
        if (openIdx !== undefined) {
          mesh.morphTargetInfluences[openIdx] =
            animationController.expression === 'surprised' ? 0.8 : 0.0;
        }

        // Sad
        const sadIdx = dict['sad'] ?? dict['frown'];
        if (sadIdx !== undefined) {
          mesh.morphTargetInfluences[sadIdx] =
            animationController.expression === 'sad' ? 0.8 : 0.0;
        }
      });
    }

    // Animation Mixer Update
    if (mixer) {
      if (animationController.pickupPhase !== 'none' && pickupClipName && actions[pickupClipName]) {
        crossFadeToAction(pickupClipName, 0.15);
      } else if (animationController.jumpState === 'airborne' && jumpClipName && actions[jumpClipName]) {
        crossFadeToAction(jumpClipName, 0.15);
      } else if (animationController.currentGesture !== 'none') {
        // Handled by playGesture
      } else if (isMoving && !isSitting) {
        // Locomotion: Walk vs Run (Shift held)
        const isRun = isSprinting ?? (speed > 3.4);
        const targetClip = isRun && runClipName ? runClipName : (walkClipName || idleClipName);
        if (targetClip) {
          crossFadeToAction(targetClip, 0.2);
          if (actions[targetClip]) {
            actions[targetClip].timeScale = isRun
              ? Math.min(2.0, Math.max(1.0, speed / 2.6))
              : Math.min(1.4, Math.max(0.7, speed / 2.6));
          }
        }
      } else if (manualActiveClip && actions[manualActiveClip]) {
        // Animation activated manually from animation selection box
        crossFadeToAction(manualActiveClip, 0.2);
        if (actions[manualActiveClip]) {
          actions[manualActiveClip].timeScale = 1.0;
        }
      } else {
        // Character is standing still: default standing upright animation ("berdiri tegak")
        if (idleClipName && actions[idleClipName]) {
          crossFadeToAction(idleClipName, 0.25);
          if (actions[idleClipName]) {
            actions[idleClipName].timeScale = 1.0;
          }
        } else if (currentActionName && !manualActiveClip) {
          actions[currentActionName]?.fadeOut(0.25);
          currentActionName = '';
        }
      }

      mixer.update(delta);
    } else {
      // Fallback procedural animation for static GLB models (no animation clips)
      if (isMoving && !isSitting) {
        const isRun = isSprinting ?? (speed > 3.4);
        walkCycle += delta * (isRun ? 11 : 6.8);
        const bob = Math.abs(Math.sin(walkCycle * 2)) * (isRun ? 0.05 : 0.035);
        const tilt = Math.sin(walkCycle) * (isRun ? 0.04 : 0.025);
        model.position.y = -analysis.minY + bob;
        model.rotation.z = tilt;
        model.rotation.x = isRun ? 0.08 : 0.02;
      } else {
        // Default standing upright ("berdiri tegak")
        model.position.y = -analysis.minY;
        model.rotation.z = 0;
        model.rotation.x = 0;
      }
    }

    // Sitting posture adjustment
    if (isSitting || sitProgress > 0.01) {
      const p = sitProgress;
      model.position.y = -analysis.minY - p * 0.45;
      model.rotation.x = -p * 0.25;
    } else {
      model.rotation.x = 0;
    }
  };

  // Provide dummy child groups for CharacterRig interface compatibility
  const dummyGroup = new THREE.Group();

  const rig: CharacterRig = {
    root,
    bodyGroup: root,
    fpvArmsGroup: dummyGroup,
    headGroup: dummyGroup,
    torsoGroup: dummyGroup,
    hipsGroup: dummyGroup,
    leftArm: dummyGroup,
    rightArm: dummyGroup,
    leftLeg: dummyGroup,
    rightLeg: dummyGroup,
    leftForearm: dummyGroup,
    rightForearm: dummyGroup,
    leftCalf: dummyGroup,
    rightCalf: dummyGroup,
    leftFoot: dummyGroup,
    rightFoot: dummyGroup,
    shoulderBag: dummyGroup,
    update,
    setThirdPerson,
    triggerPickupAnimation,
    playGesture,
    setExpression,
    getExpression,
    getCurrentGesture,
    playClip,
    stopClip,
    getActiveClipName,
    animationController,
  };

  return {
    rig,
    dimensions: analysis.dimensions,
    clips: clipNames,
    hasSkinning,
    meshCount,
  };
}
