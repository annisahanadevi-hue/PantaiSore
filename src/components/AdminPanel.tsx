/**
 * AdminPanel.tsx - Admin Character Manager for Sunset Beach VR
 * Allows uploading, previewing in 3D (Three.js), configuring, and switching .glb player avatars.
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createSafeGLTFLoader } from '../utils/safeGlbLoader';
import {
  CharacterModelData,
  DEFAULT_CHIBI_CHARACTER,
  BUNDLED_CHARACTERS,
  CharacterDimensions,
  saveCharacterToDB,
  deleteCharacterFromDB,
} from '../utils/characterStorage';
import {
  analyzeGlbScene,
  detectCharacterClips,
  isInvisibleHelperMesh,
  stabilizeInPlaceAnimation,
  loadGltfFromCharacterConfig,
} from '../utils/customGlbRig';
import {
  Upload,
  User,
  Sliders,
  FolderOpen,
  Trash2,
  CheckCircle,
  Play,
  Pause,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  X,
  Compass,
  AlertCircle,
  Eye,
  Info,
  Layers,
  Sparkles,
  RefreshCw,
  Save,
  Check,
} from 'lucide-react';

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  characters: CharacterModelData[];
  activeCharacterId: string;
  onSelectActiveCharacter: (character: CharacterModelData) => void;
  onSaveCharacter: (character: CharacterModelData) => void;
  onDeleteCharacter: (characterId: string) => void;
  onNotification?: (msg: string) => void;
  onOpenEnvironmentManager?: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isOpen,
  onClose,
  characters,
  activeCharacterId,
  onSelectActiveCharacter,
  onSaveCharacter,
  onDeleteCharacter,
  onNotification,
  onOpenEnvironmentManager,
}) => {
  // Tabs: 'preview_config' | 'upload' | 'catalog'
  const [activeTab, setActiveTab] = useState<'preview_config' | 'upload' | 'catalog'>('preview_config');

  // Currently inspected/edited character
  const activeChar = characters.find((c) => c.id === activeCharacterId) || characters[0] || DEFAULT_CHIBI_CHARACTER;
  const [selectedChar, setSelectedChar] = useState<CharacterModelData>(activeChar);

  // Editable configuration fields
  const [charName, setCharName] = useState<string>(activeChar.name);
  const [charScale, setCharScale] = useState<number>(activeChar.scale);
  const [charYOffset, setCharYOffset] = useState<number>(activeChar.yOffset);
  const [charRotationY, setCharRotationY] = useState<number>(activeChar.rotationYOffset);
  const [charWalkSpeed, setCharWalkSpeed] = useState<number>(activeChar.walkSpeed);
  const [charCameraMode, setCharCameraMode] = useState<'third_person' | 'first_person'>(activeChar.cameraMode);
  const [selectedIdleClip, setSelectedIdleClip] = useState<string>(activeChar.selectedIdleClip || '');
  const [selectedWalkClip, setSelectedWalkClip] = useState<string>(activeChar.selectedWalkClip || '');
  const [selectedRunClip, setSelectedRunClip] = useState<string>(activeChar.selectedRunClip || '');

  // File Upload State
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isParsingModel, setIsParsingModel] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [confirmDeleteChar, setConfirmDeleteChar] = useState<CharacterModelData | null>(null);
  const [isDeletingChar, setIsDeletingChar] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 3D Preview Canvas references & state
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewSceneRef = useRef<THREE.Scene | null>(null);
  const previewCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const previewRendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const previewModelGroupRef = useRef<THREE.Group | null>(null);
  const previewGltfRef = useRef<GLTF | null>(null);
  const previewMixerRef = useRef<THREE.AnimationMixer | null>(null);
  const previewActionRef = useRef<THREE.AnimationAction | null>(null);
  const previewClockRef = useRef<THREE.Clock>(new THREE.Clock());

  // Camera Orbit state for preview
  const [orbitYaw, setOrbitYaw] = useState<number>(0.2);
  const [orbitPitch, setOrbitPitch] = useState<number>(0.15);
  const [orbitDistance, setOrbitDistance] = useState<number>(2.6);
  // Default to false: animation does NOT auto loop on load
  const [isPlayingAnimation, setIsPlayingAnimation] = useState<boolean>(false);
  const [previewClipName, setPreviewClipName] = useState<string>('');

  const isPointerDownRef = useRef<boolean>(false);
  const pointerStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Sync state whenever selected character changes
  useEffect(() => {
    setCharName(selectedChar.name);
    setCharScale(selectedChar.scale);
    setCharYOffset(selectedChar.yOffset);
    setCharRotationY(selectedChar.rotationYOffset);
    setCharWalkSpeed(selectedChar.walkSpeed);
    setCharCameraMode(selectedChar.cameraMode);
    setSelectedIdleClip(selectedChar.selectedIdleClip || '');
    setSelectedWalkClip(selectedChar.selectedWalkClip || '');
    setSelectedRunClip(selectedChar.selectedRunClip || '');
    setPreviewClipName(selectedChar.selectedIdleClip || selectedChar.animationClips?.[0] || '');
    setIsPlayingAnimation(false); // Stop automatic animation loop on character switch
  }, [selectedChar]);

  // Keep selectedChar in sync if characters array updates
  useEffect(() => {
    const updated = characters.find((c) => c.id === selectedChar.id);
    if (updated) setSelectedChar(updated);
  }, [characters, selectedChar.id]);

  // Clear pending delete confirmation when panel closes
  useEffect(() => {
    if (!isOpen) {
      setConfirmDeleteChar(null);
      setIsDeletingChar(false);
    }
  }, [isOpen]);

  // --------------------------------------------------------------------------
  // 3D Three.js Preview Setup & Render Loop
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!isOpen || !previewCanvasRef.current) return;

    const canvas = previewCanvasRef.current;
    const width = canvas.clientWidth || 400;
    const height = canvas.clientHeight || 400;

    // 1. Scene
    const scene = new THREE.Scene();
    previewSceneRef.current = scene;
    scene.background = new THREE.Color(0x181412); // Warm dark ambient

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 50);
    previewCameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    previewRendererRef.current = renderer;

    // 4. Lights
    const ambientLight = new THREE.AmbientLight(0xffecd0, 1.4);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffcaa0, 0x443322, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffbf77, 2.5);
    keyLight.position.set(2.5, 4.0, 3.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffaa55, 1.2);
    rimLight.position.set(-2.5, 2.0, -2.5);
    scene.add(rimLight);

    // 5. Studio Platform (Sand/Beach Stone Pedestal)
    const pedestalGroup = new THREE.Group();
    scene.add(pedestalGroup);

    const ringGeom = new THREE.CylinderGeometry(1.2, 1.25, 0.08, 48);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x3d2c1f,
      roughness: 0.85,
      metalness: 0.1,
    });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.position.y = -0.04;
    ringMesh.receiveShadow = true;
    pedestalGroup.add(ringMesh);

    // Inner glowing golden rim
    const innerRimGeom = new THREE.TorusGeometry(1.15, 0.015, 16, 64);
    innerRimGeom.rotateX(Math.PI / 2);
    const innerRimMat = new THREE.MeshBasicMaterial({ color: 0xd99b42 });
    const innerRimMesh = new THREE.Mesh(innerRimGeom, innerRimMat);
    innerRimMesh.position.y = 0.002;
    pedestalGroup.add(innerRimMesh);

    // Grid helper
    const grid = new THREE.GridHelper(2.4, 12, 0xd99b42, 0x5a4433);
    grid.position.y = 0.003;
    pedestalGroup.add(grid);

    // Container for preview character model
    const modelGroup = new THREE.Group();
    previewModelGroupRef.current = modelGroup;
    scene.add(modelGroup);

    // Resize listener
    const handleResize = () => {
      if (!canvas || !renderer || !camera) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const delta = previewClockRef.current.getDelta();

      if (previewMixerRef.current && isPlayingAnimation) {
        previewMixerRef.current.update(delta);
      }

      // Update Camera based on Orbit spherical coordinates
      const camY = Math.sin(orbitPitch) * orbitDistance;
      const camHoriz = Math.cos(orbitPitch) * orbitDistance;
      const camX = Math.sin(orbitYaw) * camHoriz;
      const camZ = Math.cos(orbitYaw) * camHoriz;

      camera.position.set(camX, camY + 0.75, camZ);
      camera.lookAt(0, 0.75, 0);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      previewSceneRef.current = null;
      previewRendererRef.current = null;
      previewCameraRef.current = null;
    };
  }, [isOpen, orbitPitch, orbitYaw, orbitDistance, isPlayingAnimation]);

  // --------------------------------------------------------------------------
  // Update Preview Model when selectedChar, scale, offset, or rotation changes
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!isOpen || !previewSceneRef.current || !previewModelGroupRef.current) return;
    const group = previewModelGroupRef.current;

    // Clear old model
    while (group.children.length > 0) {
      const obj = group.children[0];
      group.remove(obj);
    }
    if (previewMixerRef.current) {
      previewMixerRef.current.stopAllAction();
      previewMixerRef.current = null;
    }

    if (selectedChar.isDefault || (!selectedChar.glbData && !selectedChar.assetUrl)) {
      // Create preview procedural mannequin / placeholder representing the chibi default
      const defaultPreviewGroup = new THREE.Group();

      const headMat = new THREE.MeshStandardMaterial({ color: 0xfceee3, roughness: 0.6 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x5a3d2c, roughness: 0.8 });
      const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf0ebe1, roughness: 0.8 });
      const pantsMat = new THREE.MeshStandardMaterial({ color: 0x86a8c7, roughness: 0.8 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.7 });

      // Head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), headMat);
      head.position.y = 1.15;
      head.castShadow = true;
      defaultPreviewGroup.add(head);

      // Hair bun
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), hairMat);
      bun.position.set(0, 1.45, -0.05);
      defaultPreviewGroup.add(bun);

      // Torso
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.35, 16), shirtMat);
      torso.position.y = 0.82;
      torso.castShadow = true;
      defaultPreviewGroup.add(torso);

      // Legs
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.5, 12), pantsMat);
      legL.position.set(-0.12, 0.38, 0);
      legL.castShadow = true;
      defaultPreviewGroup.add(legL);

      const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.5, 12), pantsMat);
      legR.position.set(0.12, 0.38, 0);
      legR.castShadow = true;
      defaultPreviewGroup.add(legR);

      // Shoes
      const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.18), shoeMat);
      shoeL.position.set(-0.12, 0.05, 0.04);
      shoeL.castShadow = true;
      defaultPreviewGroup.add(shoeL);

      const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.18), shoeMat);
      shoeR.position.set(0.12, 0.05, 0.04);
      shoeR.castShadow = true;
      defaultPreviewGroup.add(shoeR);

      group.add(defaultPreviewGroup);
    } else {
      // Load bundled static assetUrl or custom ArrayBuffer GLB for preview
      let cancelled = false;
      loadGltfFromCharacterConfig(selectedChar)
        .then((gltf: GLTF) => {
          if (cancelled) return;
          const model = gltf.scene;

          const analysis = analyzeGlbScene(model);
          model.position.x = -analysis.center.x;
          model.position.z = -analysis.center.z;
          model.position.y = -analysis.minY;

          model.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              if (isInvisibleHelperMesh(mesh)) {
                mesh.visible = false;
                mesh.castShadow = false;
                mesh.receiveShadow = false;
                return;
              }
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              if (mesh.material) {
                const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                mats.forEach((m) => {
                  const texturedMat = m as unknown as { map?: THREE.Texture };
                  if (texturedMat.map) texturedMat.map.colorSpace = THREE.SRGBColorSpace;
                });
              }
            }
          });

          previewGltfRef.current = gltf;

          if (gltf.animations && gltf.animations.length > 0) {
            const mixer = new THREE.AnimationMixer(model);
            previewMixerRef.current = mixer;

            if (isPlayingAnimation) {
              const clipToPlay =
                gltf.animations.find((c) => c.name === previewClipName) || gltf.animations[0];
              if (clipToPlay) {
                const action = mixer.clipAction(clipToPlay);
                action.play();
                previewActionRef.current = action;
              }
            }
          }

          group.add(model);
        })
        .catch((err) => {
          console.warn('Gagal memuat pratinjau GLB:', err);
        });

      group.scale.set(charScale, charScale, charScale);
      group.position.y = charYOffset;
      group.rotation.y = (charRotationY * Math.PI) / 180;

      return () => {
        cancelled = true;
      };
    }

    // Apply scale, yOffset, and rotation
    group.scale.set(charScale, charScale, charScale);
    group.position.y = charYOffset;
    group.rotation.y = (charRotationY * Math.PI) / 180;
  }, [selectedChar, charScale, charYOffset, charRotationY, isOpen]);

  // Dynamically play or pause preview animation without re-parsing GLB
  useEffect(() => {
    if (!previewMixerRef.current || !previewGltfRef.current) return;
    const mixer = previewMixerRef.current;
    const gltf = previewGltfRef.current;

    mixer.stopAllAction();
    if (isPlayingAnimation && previewClipName && gltf.animations && gltf.animations.length > 0) {
      const clipToPlay =
        gltf.animations.find((c) => c.name === previewClipName) || gltf.animations[0];
      if (clipToPlay) {
        const action = mixer.clipAction(clipToPlay);
        action.reset();
        action.play();
        previewActionRef.current = action;
      }
    } else {
      previewActionRef.current = null;
    }
  }, [isPlayingAnimation, previewClipName]);

  // --------------------------------------------------------------------------
  // Camera Orbit Interaction Handlers
  // --------------------------------------------------------------------------
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isPointerDownRef.current = true;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };

    setOrbitYaw((prev) => prev - dx * 0.01);
    setOrbitPitch((prev) => Math.max(-Math.PI / 3, Math.min(Math.PI / 2.5, prev + dy * 0.01)));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isPointerDownRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    setOrbitDistance((prev) => Math.max(0.8, Math.min(6.5, prev + e.deltaY * 0.003)));
  };

  // View Angle Presets
  const setViewAngle = (yaw: number) => {
    setOrbitYaw(yaw);
    setOrbitPitch(0.12);
  };

  const resetCamera = () => {
    setOrbitYaw(0.2);
    setOrbitPitch(0.15);
    setOrbitDistance(2.6);
  };

  // --------------------------------------------------------------------------
  // File Upload Logic
  // --------------------------------------------------------------------------
  const handleFileSelected = async (file: File) => {
    setUploadError(null);
    setIsParsingModel(true);
    setUploadProgress(20);

    const extension = file.name.split('.').pop()?.toLowerCase();
    if (extension !== 'glb' && extension !== 'gltf') {
      setUploadError('Format tidak valid. Hanya file .glb atau .gltf yang didukung.');
      setIsParsingModel(false);
      return;
    }

    try {
      setUploadProgress(40);
      const arrayBuffer = await file.arrayBuffer();
      setUploadProgress(70);

      // Validate through Safe GLTFLoader
      const loader = createSafeGLTFLoader();
      const gltf = await new Promise<GLTF>((resolve, reject) => {
        loader.parse(
          arrayBuffer,
          '',
          (loaded) => resolve(loaded),
          (err) => reject(err)
        );
      });

      setUploadProgress(90);

      // Analyze bounding box
      const analysis = analyzeGlbScene(gltf.scene);
      // Extract animation clips & stabilize root motion for preview
      const rawClips = gltf.animations || [];
      rawClips.forEach((clip) => stabilizeInPlaceAnimation(clip));
      const clips = rawClips.map((c) => c.name || 'Clip');
      const detected = detectCharacterClips(rawClips);

      let hasSkinning = false;
      let meshCount = 0;
      gltf.scene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          meshCount++;
          if ((child as THREE.SkinnedMesh).isSkinnedMesh) hasSkinning = true;
        }
      });

      // Calculate auto scale to target ~1.5 meters human/chibi height
      const targetHeight = 1.5;
      const autoScale = Number(
        Math.max(0.01, Math.min(10.0, targetHeight / Math.max(0.05, analysis.dimensions.height))).toFixed(2)
      );

      const newChar: CharacterModelData = {
        id: `char_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        name: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
        fileName: file.name,
        fileSize: file.size,
        glbData: arrayBuffer,
        scale: autoScale,
        yOffset: 0.0,
        rotationYOffset: 0,
        walkSpeed: 2.8,
        cameraMode: 'third_person',
        detectedDimensions: analysis.dimensions,
        animationClips: clips,
        selectedIdleClip: detected.idle,
        selectedWalkClip: detected.walk,
        selectedRunClip: detected.run,
        hasSkinning,
        meshCount,
        createdAt: Date.now(),
      };

      await saveCharacterToDB(newChar);
      onSaveCharacter(newChar);
      setSelectedChar(newChar);
      setActiveTab('preview_config');
      setIsParsingModel(false);
      setUploadProgress(100);

      onNotification?.(`Model 3D "${newChar.name}" berhasil diunggah & siap digunakan!`);
    } catch (err: unknown) {
      console.error('Error parsing GLB:', err);
      setUploadError(
        'Gagal memuat file GLB. Pastikan file valid, tidak korup, dan berisi geometri 3D yang benar.'
      );
      setIsParsingModel(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  // --------------------------------------------------------------------------
  // Save Settings & Activate Character
  // --------------------------------------------------------------------------
  const handleSaveCurrentSettings = async () => {
    const updated: CharacterModelData = {
      ...selectedChar,
      name: charName.trim() || selectedChar.name,
      scale: charScale,
      yOffset: charYOffset,
      rotationYOffset: charRotationY,
      walkSpeed: charWalkSpeed,
      cameraMode: charCameraMode,
      selectedIdleClip: selectedIdleClip,
      selectedWalkClip: selectedWalkClip,
      selectedRunClip: selectedRunClip,
    };

    if (!updated.isDefault) {
      await saveCharacterToDB(updated);
    }
    onSaveCharacter(updated);
    setSelectedChar(updated);
    onNotification?.(`Pengaturan karakter "${updated.name}" berhasil disimpan.`);
  };

  const handleActivateCurrentCharacter = async () => {
    await handleSaveCurrentSettings();
    const target = {
      ...selectedChar,
      name: charName.trim() || selectedChar.name,
      scale: charScale,
      yOffset: charYOffset,
      rotationYOffset: charRotationY,
      walkSpeed: charWalkSpeed,
      cameraMode: charCameraMode,
      selectedIdleClip: selectedIdleClip,
      selectedWalkClip: selectedWalkClip,
      selectedRunClip: selectedRunClip,
    };

    onSelectActiveCharacter(target);
    onNotification?.(`Karakter "${target.name}" sekarang aktif sebagai karakter pemain!`);
  };

  const handleResetSettings = () => {
    const targetHeight = 1.5;
    const baseHeight = selectedChar.detectedDimensions?.height || 1.5;
    const defaultScale = Number(Math.max(0.01, targetHeight / Math.max(0.05, baseHeight)).toFixed(2));

    setCharScale(selectedChar.isDefault ? 1.0 : defaultScale);
    setCharYOffset(0.0);
    setCharRotationY(0);
    setCharWalkSpeed(2.8);
    setCharCameraMode('third_person');
    onNotification?.('Pengaturan dikembalikan ke nilai awal.');
  };

  const requestDeleteCharacter = (char: CharacterModelData) => {
    if (
      char.isDefault ||
      char.isBundled ||
      char.id === DEFAULT_CHIBI_CHARACTER.id ||
      BUNDLED_CHARACTERS.some((c) => c.id === char.id)
    ) {
      onNotification?.('Karakter bawaan aplikasi tidak dapat dihapus.');
      return;
    }
    setConfirmDeleteChar(char);
  };

  const confirmAndDeleteCharacter = async () => {
    if (!confirmDeleteChar || isDeletingChar) return;
    const target = confirmDeleteChar;
    setIsDeletingChar(true);
    try {
      await deleteCharacterFromDB(target.id);
      onDeleteCharacter(target.id);
      if (selectedChar.id === target.id) {
        setSelectedChar(DEFAULT_CHIBI_CHARACTER);
      }
      setConfirmDeleteChar(null);
      onNotification?.(`Karakter "${target.name}" berhasil dihapus.`);
    } catch (err) {
      console.error('Gagal menghapus karakter:', err);
      onNotification?.('Gagal menghapus karakter dari penyimpanan browser.');
    } finally {
      setIsDeletingChar(false);
    }
  };

  if (!isOpen) return null;

  const isCurrentActive = selectedChar.id === activeCharacterId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-neutral-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-5xl h-[94vh] max-h-[920px] flex flex-col bg-neutral-900/95 border border-amber-500/30 rounded-3xl shadow-2xl overflow-hidden text-neutral-100 animate-in zoom-in-95 duration-200"
        style={{
          paddingTop: 'max(12px, env(safe-area-inset-top))',
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        }}
      >
        {/* ================================================================== */}
        {/* HEADER */}
        {/* ================================================================== */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/10 shrink-0 bg-neutral-950/40">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/30 border border-amber-400/40 text-amber-300">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-serif-display font-semibold text-amber-300">
                  Panel Admin Karakter 3D (.GLB)
                </h2>
                <span className="text-[10px] uppercase tracking-wider bg-amber-500/20 text-amber-200 border border-amber-400/30 px-2 py-0.5 rounded-full font-mono">
                  GLTF Manager
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Unggah, atur skala/posisi, pratinjau 3D, dan jadikan karakter pemain di pantai Sunset Beach VR.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenEnvironmentManager && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEnvironmentManager();
                }}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-semibold border border-amber-500/30 transition-all cursor-pointer"
                title="Buka Studio Pengelola Environment & Objek Pantai"
              >
                <span>🏝️ Kelola Environment Scene</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              aria-label="Tutup Panel Admin"
              title="Kembali ke Permainan"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ================================================================== */}
        {/* NAVIGATION TABS */}
        {/* ================================================================== */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-2 border-b border-white/10 bg-neutral-900/60 shrink-0 overflow-x-auto gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setActiveTab('preview_config')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'preview_config'
                  ? 'bg-amber-500/25 border border-amber-400/50 text-amber-200 shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/60'
              }`}
            >
              <Eye className="w-4 h-4 text-amber-400" />
              <span>Pratinjau & Pengaturan</span>
            </button>

            <button
              onClick={() => setActiveTab('upload')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'upload'
                  ? 'bg-amber-500/25 border border-amber-400/50 text-amber-200 shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/60'
              }`}
            >
              <Upload className="w-4 h-4 text-amber-400" />
              <span>Unggah File GLB</span>
            </button>

            <button
              onClick={() => setActiveTab('catalog')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'catalog'
                  ? 'bg-amber-500/25 border border-amber-400/50 text-amber-200 shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/60'
              }`}
            >
              <FolderOpen className="w-4 h-4 text-amber-400" />
              <span>Katalog Karakter ({characters.length})</span>
            </button>
          </div>

          {/* Quick Active Badge */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-800/80 border border-white/10 text-xs">
            <span className="text-neutral-400">Karakter Aktif:</span>
            <span className="font-semibold text-amber-300 truncate max-w-[150px]">
              {characters.find((c) => c.id === activeCharacterId)?.name || 'Sunset Chibi Explorer'}
            </span>
          </div>
        </div>

        {/* ================================================================== */}
        {/* MAIN BODY VIEWPORT */}
        {/* ================================================================== */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {/* TAB 1: PREVIEW & CONFIGURATION */}
          {activeTab === 'preview_config' && (
            <div className="h-full flex flex-col md:grid md:grid-cols-12 min-h-0">
              {/* LEFT / TOP: THREE.JS 3D PREVIEW CANVAS */}
              <div className="md:col-span-7 flex flex-col bg-neutral-950/70 border-b md:border-b-0 md:border-r border-white/10 relative min-h-[300px] md:min-h-full">
                {/* Canvas Container */}
                <div className="relative flex-1 w-full h-full min-h-[260px] overflow-hidden">
                  <canvas
                    ref={previewCanvasRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onWheel={handleWheel}
                    className="w-full h-full cursor-grab active:cursor-grabbing touch-none block"
                  />

                  {/* 3D View Overlay Controls */}
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10 pointer-events-auto">
                    <button
                      onClick={() => setViewAngle(0)}
                      className="px-2.5 py-1 rounded-lg bg-neutral-900/80 hover:bg-neutral-800 border border-white/15 text-[11px] text-neutral-200 transition-colors"
                      title="Lihat dari Depan"
                    >
                      Depan
                    </button>
                    <button
                      onClick={() => setViewAngle(Math.PI)}
                      className="px-2.5 py-1 rounded-lg bg-neutral-900/80 hover:bg-neutral-800 border border-white/15 text-[11px] text-neutral-200 transition-colors"
                      title="Lihat dari Belakang"
                    >
                      Belakang
                    </button>
                    <button
                      onClick={() => setViewAngle(Math.PI / 2)}
                      className="px-2.5 py-1 rounded-lg bg-neutral-900/80 hover:bg-neutral-800 border border-white/15 text-[11px] text-neutral-200 transition-colors"
                      title="Lihat dari Samping Kiri"
                    >
                      Kiri
                    </button>
                    <button
                      onClick={() => setViewAngle(-Math.PI / 2)}
                      className="px-2.5 py-1 rounded-lg bg-neutral-900/80 hover:bg-neutral-800 border border-white/15 text-[11px] text-neutral-200 transition-colors"
                      title="Lihat dari Samping Kanan"
                    >
                      Kanan
                    </button>
                  </div>

                  {/* Camera Tools (Reset & Zoom) */}
                  <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10 pointer-events-auto">
                    <button
                      onClick={resetCamera}
                      className="p-1.5 rounded-lg bg-neutral-900/80 hover:bg-neutral-800 border border-white/15 text-neutral-300 hover:text-amber-300 transition-colors"
                      title="Reset Kamera"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setOrbitDistance((d) => Math.max(0.8, d - 0.4))}
                      className="p-1.5 rounded-lg bg-neutral-900/80 hover:bg-neutral-800 border border-white/15 text-neutral-300 hover:text-amber-300 transition-colors"
                      title="Perbesar (Zoom In)"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setOrbitDistance((d) => Math.min(6.5, d + 0.4))}
                      className="p-1.5 rounded-lg bg-neutral-900/80 hover:bg-neutral-800 border border-white/15 text-neutral-300 hover:text-amber-300 transition-colors"
                      title="Perkecil (Zoom Out)"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Animation Playback Bar (if animations exist) */}
                  {selectedChar.animationClips && selectedChar.animationClips.length > 0 && (
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 p-2 rounded-xl bg-neutral-950/85 backdrop-blur-md border border-white/15 z-10">
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          onClick={() => setIsPlayingAnimation((p) => !p)}
                          className="p-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 transition-colors cursor-pointer"
                          title={isPlayingAnimation ? 'Jeda Animasi' : 'Putar Animasi'}
                        >
                          {isPlayingAnimation ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </button>

                        <div className="min-w-0">
                          <label className="text-[10px] text-neutral-400 block leading-none mb-0.5">
                            Klip Animasi Preview
                          </label>
                          <select
                            value={previewClipName}
                            onChange={(e) => setPreviewClipName(e.target.value)}
                            className="bg-neutral-900 border border-white/20 text-xs text-amber-200 rounded px-2 py-0.5 truncate max-w-[180px] sm:max-w-[220px]"
                          >
                            {selectedChar.animationClips.map((clip) => (
                              <option key={clip} value={clip}>
                                {clip}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <span className="text-[10px] text-emerald-400 font-mono bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded-full shrink-0">
                        {selectedChar.animationClips.length} Klip
                      </span>
                    </div>
                  )}

                  {/* Notice if no animation clips */}
                  {(!selectedChar.animationClips || selectedChar.animationClips.length === 0) && (
                    <div className="absolute bottom-3 left-3 z-10 px-2.5 py-1 rounded-lg bg-neutral-900/80 border border-white/10 text-[11px] text-neutral-400 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-amber-400" />
                      <span>Model Statis — Sistem otomatis menyediakan simulasi gerak alami.</span>
                    </div>
                  )}
                </div>

                {/* Model Metadata Footer */}
                <div className="px-4 py-2.5 bg-neutral-950/90 border-t border-white/10 flex flex-wrap items-center justify-between text-[11px] text-neutral-400 gap-2 shrink-0">
                  <div className="flex items-center gap-3">
                    <span>
                      Ukuran Asli:{' '}
                      <span className="text-neutral-200 font-mono">
                        {selectedChar.detectedDimensions
                          ? `${selectedChar.detectedDimensions.width.toFixed(2)}m × ${selectedChar.detectedDimensions.height.toFixed(2)}m × ${selectedChar.detectedDimensions.depth.toFixed(2)}m`
                          : '1.45m'}
                      </span>
                    </span>
                    <span>
                      Meshes: <span className="text-neutral-200 font-mono">{selectedChar.meshCount ?? 1}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedChar.fileSize && (
                      <span className="font-mono text-neutral-400">
                        {(selectedChar.fileSize / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    )}
                    <span className="text-neutral-500">· Putar & zoom 360°</span>
                  </div>
                </div>
              </div>

              {/* RIGHT / BOTTOM: CHARACTER CONFIGURATION CONTROLS */}
              <div className="md:col-span-5 p-4 sm:p-5 overflow-y-auto space-y-4 bg-neutral-900/70">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-amber-400" />
                    <h3 className="text-sm font-semibold text-neutral-100">Parameter Model</h3>
                  </div>

                  <button
                    onClick={handleResetSettings}
                    className="text-[11px] text-amber-300/80 hover:text-amber-200 flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Reset Nilai Awal</span>
                  </button>
                </div>

                {/* 1. Nama Karakter */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-neutral-300">Nama Karakter</label>
                  <input
                    type="text"
                    value={charName}
                    onChange={(e) => setCharName(e.target.value)}
                    placeholder="Beri nama karakter..."
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950/70 border border-white/15 text-xs text-neutral-100 focus:outline-none focus:border-amber-400 transition-colors"
                  />
                </div>

                {/* 2. Skala Karakter */}
                <div className="space-y-1.5 p-3 rounded-2xl bg-neutral-950/40 border border-white/5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-300 font-medium">Skala Karakter</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          const targetHeight = 1.5;
                          const h = selectedChar.detectedDimensions?.height || 1.5;
                          setCharScale(Number((targetHeight / h).toFixed(2)));
                        }}
                        className="text-[10px] bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 px-2 py-0.5 rounded border border-amber-500/30 transition-colors"
                      >
                        Auto-Fit 1.5m
                      </button>
                      <span className="text-amber-300 font-mono text-xs font-semibold">
                        {charScale.toFixed(2)}x
                      </span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min="0.1"
                    max="3.5"
                    step="0.05"
                    value={charScale}
                    onChange={(e) => setCharScale(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-amber-400"
                  />
                  <div className="flex justify-between text-[10px] text-neutral-500">
                    <span>Kecil (0.1x)</span>
                    <span>Tinggi Proposional</span>
                    <span>Besar (3.5x)</span>
                  </div>
                </div>

                {/* 3. Posisi Vertikal (Offset Y) - Menapak Pasir */}
                <div className="space-y-1.5 p-3 rounded-2xl bg-neutral-950/40 border border-white/5">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="text-neutral-300 font-medium">Posisi Vertikal (Tinggi Kaki)</span>
                      <p className="text-[10px] text-neutral-400">Pastikan telapak kaki tepat menapak di pasir</p>
                    </div>
                    <span className="text-amber-300 font-mono text-xs font-semibold">
                      {charYOffset > 0 ? `+${charYOffset.toFixed(2)}m` : `${charYOffset.toFixed(2)}m`}
                    </span>
                  </div>

                  <input
                    type="range"
                    min="-1.0"
                    max="1.0"
                    step="0.02"
                    value={charYOffset}
                    onChange={(e) => setCharYOffset(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-amber-400"
                  />
                  <div className="flex justify-between text-[10px] text-neutral-500">
                    <span>Tenggelam (-1m)</span>
                    <span>Tepat Pasir (0m)</span>
                    <span>Melayang (+1m)</span>
                  </div>
                </div>

                {/* 4. Rotasi Hadap Awal */}
                <div className="space-y-1.5 p-3 rounded-2xl bg-neutral-950/40 border border-white/5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-300 font-medium">Arah Hadap Model</span>
                    <span className="text-amber-300 font-mono text-xs font-semibold">
                      {charRotationY}°
                    </span>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="5"
                    value={charRotationY}
                    onChange={(e) => setCharRotationY(parseInt(e.target.value, 10))}
                    className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-amber-400"
                  />
                  <div className="flex justify-between text-[10px] text-neutral-500">
                    <span>0°</span>
                    <span>180° (Balik)</span>
                    <span>360°</span>
                  </div>
                </div>

                {/* 5. Kecepatan Berjalan */}
                <div className="space-y-1.5 p-3 rounded-2xl bg-neutral-950/40 border border-white/5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-300 font-medium">Kecepatan Gerak</span>
                    <span className="text-amber-300 font-mono text-xs font-semibold">
                      {charWalkSpeed.toFixed(1)} m/s
                    </span>
                  </div>

                  <input
                    type="range"
                    min="1.5"
                    max="6.0"
                    step="0.1"
                    value={charWalkSpeed}
                    onChange={(e) => setCharWalkSpeed(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-amber-400"
                  />
                  <div className="flex justify-between text-[10px] text-neutral-500">
                    <span>Santai (1.5 m/s)</span>
                    <span>Normal (2.8 m/s)</span>
                    <span>Cepat (6.0 m/s)</span>
                  </div>
                </div>

                {/* 6. Mode Kamera Awal */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-neutral-300">Mode Kamera Utama</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCharCameraMode('third_person')}
                      className={`py-2 px-3 rounded-xl border text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                        charCameraMode === 'third_person'
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200 shadow-sm'
                          : 'bg-neutral-950/50 border-white/10 text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>Third-Person (Tubuh)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCharCameraMode('first_person')}
                      className={`py-2 px-3 rounded-xl border text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                        charCameraMode === 'first_person'
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200 shadow-sm'
                          : 'bg-neutral-950/50 border-white/10 text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>First-Person (Mata)</span>
                    </button>
                  </div>
                </div>

                {/* 7. Pemilihan Animasi Idle, Walk, & Run */}
                {selectedChar.animationClips && selectedChar.animationClips.length > 0 && (
                  <div className="space-y-3 p-3.5 rounded-2xl bg-neutral-950/50 border border-amber-500/20 text-xs shadow-inner">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span className="text-neutral-200 font-semibold text-xs">Pemetaan Animasi GLB Otomatis</span>
                      </div>
                      <span className="text-[10px] text-amber-400/80 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
                        {selectedChar.animationClips.length} Klip Ditemukan
                      </span>
                    </div>

                    <p className="text-[11px] text-neutral-400 leading-relaxed">
                      Sistem otomatis memainkan klip saat diam (Idle), berjalan santai (Walk), dan berlari kencang (Run). Transisi berjalan mulus dan kecepatan langkah menyesuaikan kontrol.
                    </p>

                    <div className="space-y-2.5">
                      {/* 1. Idle Clip */}
                      <div className="p-2.5 rounded-xl bg-neutral-900/70 border border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-medium text-emerald-300 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            1. Klip Diam (Idle)
                          </label>
                          {selectedIdleClip && (
                            <button
                              type="button"
                              onClick={() => {
                                if (previewClipName === selectedIdleClip && isPlayingAnimation) {
                                  setIsPlayingAnimation(false);
                                } else {
                                  setPreviewClipName(selectedIdleClip);
                                  setIsPlayingAnimation(true);
                                }
                              }}
                              className={`text-[10px] px-2.5 py-1 rounded-lg border flex items-center gap-1 transition-all cursor-pointer ${
                                previewClipName === selectedIdleClip && isPlayingAnimation
                                  ? 'bg-emerald-500 text-neutral-950 font-bold border-emerald-400 ring-2 ring-emerald-400/40'
                                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30'
                              }`}
                              title="Klik untuk mengaktifkan/menjeda animasi Idle"
                            >
                              {previewClipName === selectedIdleClip && isPlayingAnimation ? (
                                <>
                                  <Pause className="w-2.5 h-2.5 fill-current" />
                                  <span>Jeda Animasi</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-2.5 h-2.5 fill-current" />
                                  <span>Aktifkan Idle</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                        <select
                          value={selectedIdleClip}
                          onChange={(e) => {
                            setSelectedIdleClip(e.target.value);
                            setPreviewClipName(e.target.value);
                          }}
                          className="w-full bg-neutral-950 border border-white/15 text-xs text-amber-200 rounded-lg p-2 focus:ring-1 focus:ring-amber-400 outline-none"
                        >
                          {selectedChar.animationClips.map((c) => (
                            <option key={`idle_${c}`} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 2. Walk Clip */}
                      <div className="p-2.5 rounded-xl bg-neutral-900/70 border border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-medium text-amber-300 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-400" />
                            2. Klip Berjalan (Walk)
                          </label>
                          {selectedWalkClip && (
                            <button
                              type="button"
                              onClick={() => {
                                if (previewClipName === selectedWalkClip && isPlayingAnimation) {
                                  setIsPlayingAnimation(false);
                                } else {
                                  setPreviewClipName(selectedWalkClip);
                                  setIsPlayingAnimation(true);
                                }
                              }}
                              className={`text-[10px] px-2.5 py-1 rounded-lg border flex items-center gap-1 transition-all cursor-pointer ${
                                previewClipName === selectedWalkClip && isPlayingAnimation
                                  ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400 ring-2 ring-amber-400/40'
                                  : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/30'
                              }`}
                              title="Klik untuk mengaktifkan/menjeda animasi Walk"
                            >
                              {previewClipName === selectedWalkClip && isPlayingAnimation ? (
                                <>
                                  <Pause className="w-2.5 h-2.5 fill-current" />
                                  <span>Jeda Animasi</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-2.5 h-2.5 fill-current" />
                                  <span>Aktifkan Walk</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                        <select
                          value={selectedWalkClip}
                          onChange={(e) => {
                            setSelectedWalkClip(e.target.value);
                            setPreviewClipName(e.target.value);
                          }}
                          className="w-full bg-neutral-950 border border-white/15 text-xs text-amber-200 rounded-lg p-2 focus:ring-1 focus:ring-amber-400 outline-none"
                        >
                          {selectedChar.animationClips.map((c) => (
                            <option key={`walk_${c}`} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 3. Run Clip */}
                      <div className="p-2.5 rounded-xl bg-neutral-900/70 border border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-medium text-cyan-300 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-cyan-400" />
                            3. Klip Berlari (Run)
                          </label>
                          {selectedRunClip && (
                            <button
                              type="button"
                              onClick={() => {
                                if (previewClipName === selectedRunClip && isPlayingAnimation) {
                                  setIsPlayingAnimation(false);
                                } else {
                                  setPreviewClipName(selectedRunClip);
                                  setIsPlayingAnimation(true);
                                }
                              }}
                              className={`text-[10px] px-2.5 py-1 rounded-lg border flex items-center gap-1 transition-all cursor-pointer ${
                                previewClipName === selectedRunClip && isPlayingAnimation
                                  ? 'bg-cyan-500 text-neutral-950 font-bold border-cyan-400 ring-2 ring-cyan-400/40'
                                  : 'bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border-cyan-500/30'
                              }`}
                              title="Klik untuk mengaktifkan/menjeda animasi Run"
                            >
                              {previewClipName === selectedRunClip && isPlayingAnimation ? (
                                <>
                                  <Pause className="w-2.5 h-2.5 fill-current" />
                                  <span>Jeda Animasi</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-2.5 h-2.5 fill-current" />
                                  <span>Aktifkan Run</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                        <select
                          value={selectedRunClip}
                          onChange={(e) => {
                            setSelectedRunClip(e.target.value);
                            setPreviewClipName(e.target.value);
                          }}
                          className="w-full bg-neutral-950 border border-white/15 text-xs text-amber-200 rounded-lg p-2 focus:ring-1 focus:ring-amber-400 outline-none"
                        >
                          {selectedChar.animationClips.map((c) => (
                            <option key={`run_${c}`} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 4. Kotak Pilihan Semua Animasi (On-Demand Activation) */}
                      <div className="pt-2.5 border-t border-white/10 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-amber-200 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                            Kotak Pilihan Animasi (Klik untuk Mengaktifkan):
                          </span>
                          {isPlayingAnimation ? (
                            <button
                              type="button"
                              onClick={() => setIsPlayingAnimation(false)}
                              className="text-[10px] px-2 py-0.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 flex items-center gap-1 transition-colors cursor-pointer"
                              title="Hentikan loop animasi karakter"
                            >
                              <Pause className="w-2.5 h-2.5" />
                              <span>Hentikan Animasi</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-neutral-400 bg-neutral-800/60 px-2 py-0.5 rounded-full border border-white/5">
                              Animasi Diam / Nonaktif
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-48 overflow-y-auto p-1.5 bg-neutral-950/70 rounded-xl border border-white/10">
                          {selectedChar.animationClips.map((clip) => {
                            const isCurrent = previewClipName === clip && isPlayingAnimation;
                            return (
                              <button
                                key={`box_clip_${clip}`}
                                type="button"
                                onClick={() => {
                                  if (isCurrent) {
                                    setIsPlayingAnimation(false);
                                  } else {
                                    setPreviewClipName(clip);
                                    setIsPlayingAnimation(true);
                                  }
                                }}
                                className={`text-[11px] px-2.5 py-2 rounded-lg border flex items-center justify-between gap-1.5 transition-all text-left cursor-pointer active:scale-95 ${
                                  isCurrent
                                    ? 'bg-amber-500 text-neutral-950 font-bold border-amber-300 ring-2 ring-amber-400/40 shadow-sm'
                                    : 'bg-neutral-900/80 hover:bg-neutral-800 text-neutral-300 hover:text-white border-white/10'
                                }`}
                              >
                                <span className="truncate max-w-[130px]">{clip}</span>
                                {isCurrent ? (
                                  <Pause className="w-3 h-3 shrink-0 fill-current" />
                                ) : (
                                  <Play className="w-3 h-3 shrink-0 text-amber-400" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-2 space-y-2">
                  <button
                    onClick={handleActivateCurrentCharacter}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 font-semibold text-xs sm:text-sm shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>{isCurrentActive ? 'Perbarui Karakter Aktif' : 'Aktifkan Sebagai Karakter Pemain'}</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={handleSaveCurrentSettings}
                      className="py-2 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-white/15 text-xs font-medium text-neutral-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5 text-amber-400" />
                      <span>Simpan Saja</span>
                    </button>

                    {!selectedChar.isDefault && !selectedChar.isBundled && (
                      <button
                        type="button"
                        onClick={() => requestDeleteCharacter(selectedChar)}
                        className="py-2 px-3 rounded-xl bg-red-950/40 hover:bg-red-900/60 border border-red-500/30 text-xs font-medium text-red-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus Model</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: UPLOAD GLB FILE */}
          {activeTab === 'upload' && (
            <div className="p-4 sm:p-8 max-w-2xl mx-auto space-y-6">
              <div className="text-center space-y-1">
                <h3 className="text-lg font-serif-display font-semibold text-amber-300">
                  Unggah File Karakter 3D (.GLB / .GLTF)
                </h3>
                <p className="text-xs text-neutral-400">
                  Gunakan model 3D custom dari Blender, Mixamo, ReadyPlayerMe, atau situs 3D favoritmu.
                </p>
              </div>

              {/* Drag and Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-4 ${
                  isDragging
                    ? 'border-amber-400 bg-amber-500/10 scale-[1.01]'
                    : 'border-white/20 bg-neutral-950/50 hover:border-amber-400/60 hover:bg-neutral-900'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".glb,.gltf"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileSelected(e.target.files[0]);
                    }
                  }}
                />

                <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
                  <Upload className="w-8 h-8" />
                </div>

                <div className="space-y-1">
                  <span className="text-sm font-semibold text-neutral-100 block">
                    Tarik & Lepas File .GLB Disini
                  </span>
                  <span className="text-xs text-neutral-400 block">
                    atau klik untuk memilih file dari komputer / penyimpanan smartphone
                  </span>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-800 text-[11px] text-amber-300/80 border border-white/10 font-mono">
                  Format: .GLB, .GLTF · Rekomendasi: &lt; 25MB
                </div>
              </div>

              {/* Upload Progress Bar */}
              {isParsingModel && (
                <div className="p-4 rounded-2xl bg-neutral-950/70 border border-amber-500/30 space-y-2 animate-in fade-in">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-amber-300 font-medium flex items-center gap-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Sedang memproses & memvalidasi model 3D...
                    </span>
                    <span className="font-mono text-neutral-300">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${uploadProgress}%` }}
                      className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-300"
                    />
                  </div>
                </div>
              )}

              {/* Error Message */}
              {uploadError && (
                <div className="p-3.5 rounded-2xl bg-red-950/50 border border-red-500/40 text-xs text-red-200 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-red-300">Gagal Memuat Model</div>
                    <p className="mt-0.5 leading-normal">{uploadError}</p>
                  </div>
                </div>
              )}

              {/* Helpful Tips Box */}
              <div className="p-4 rounded-2xl bg-neutral-950/40 border border-white/10 space-y-2 text-xs text-neutral-300">
                <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Tips Kompatibilitas Model 3D:</span>
                </div>
                <ul className="space-y-1.5 text-neutral-400 list-disc list-inside">
                  <li>
                    Model dengan animasi skelet (Idle & Walk) dari Mixamo atau ReadyPlayerMe akan langsung dideteksi secara otomatis.
                  </li>
                  <li>
                    Jika model Anda adalah patung statis tanpa animasi, sistem Sunset Beach VR akan otomatis memberikan simulasi bobbing langkah yang dinamis.
                  </li>
                  <li>
                    Semua tekstur material PBR (Albedo, Roughness, Metalness) akan dioptimalkan untuk suasana sunset sore hari.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 3: CHARACTER CATALOG */}
          {activeTab === 'catalog' && (
            <div className="p-4 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-neutral-100">Katalog Karakter Tersimpan</h3>
                  <p className="text-xs text-neutral-400">
                    Pilih karakter untuk diperiksa, disesuaikan pengaturannya, atau langsung diaktifkan.
                  </p>
                </div>

                <button
                  onClick={() => setActiveTab('upload')}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-semibold text-amber-300 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Unggah Karakter Baru</span>
                </button>
              </div>

              {/* Grid of Characters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {characters.map((char) => {
                  const isActive = char.id === activeCharacterId;
                  const isSelected = char.id === selectedChar.id;

                  return (
                    <div
                      key={char.id}
                      onClick={() => setSelectedChar(char)}
                      className={`p-4 rounded-2xl border transition-all text-left relative cursor-pointer flex flex-col justify-between gap-3 ${
                        isSelected
                          ? 'bg-amber-950/30 border-amber-400/60 shadow-lg shadow-amber-950/40'
                          : 'bg-neutral-950/50 border-white/10 hover:border-white/25 hover:bg-neutral-900/60'
                      }`}
                    >
                      {/* Top Badges */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
                            <User className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-xs font-semibold text-neutral-100 truncate max-w-[150px]">
                              {char.name}
                            </h4>
                            <span className="text-[10px] text-neutral-400">
                              {char.isDefault
                                ? 'Karakter Bawaan'
                                : char.isBundled
                                ? 'Karakter Tambahan (Offline)'
                                : char.fileName || 'Kustom GLB'}
                            </span>
                          </div>
                        </div>

                        {isActive && (
                          <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                            <Check className="w-3 h-3" />
                            <span>Aktif</span>
                          </span>
                        )}
                      </div>

                      {/* Info Spec */}
                      <div className="grid grid-cols-2 gap-1.5 py-1 text-[10px] text-neutral-400 bg-neutral-900/70 p-2 rounded-xl">
                        <div>
                          Skala:{' '}
                          <span className="text-neutral-200 font-mono font-medium">{char.scale.toFixed(2)}x</span>
                        </div>
                        <div>
                          Kamera:{' '}
                          <span className="text-neutral-200 font-medium">
                            {char.cameraMode === 'first_person' ? '1st Person' : '3rd Person'}
                          </span>
                        </div>
                        <div>
                          Animasi:{' '}
                          <span className="text-neutral-200 font-medium">
                            {char.animationClips && char.animationClips.length > 0
                              ? `${char.animationClips.length} Klip`
                              : 'Statis'}
                          </span>
                        </div>
                        <div>
                          Kecepatan:{' '}
                          <span className="text-neutral-200 font-mono font-medium">
                            {char.walkSpeed.toFixed(1)} m/s
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedChar(char);
                            setActiveTab('preview_config');
                          }}
                          className="flex-1 py-1.5 px-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-[11px] font-medium text-neutral-200 transition-colors text-center"
                        >
                          Lihat / Atur
                        </button>

                        {!isActive ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedChar(char);
                              onSelectActiveCharacter(char);
                              onNotification?.(`Karakter "${char.name}" telah diaktifkan!`);
                            }}
                            className="flex-1 py-1.5 px-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-[11px] font-semibold transition-colors text-center shadow-sm"
                          >
                            Gunakan
                          </button>
                        ) : (
                          <span className="flex-1 py-1.5 px-2 text-[11px] font-medium text-amber-300 text-center">
                            Sedang Dipakai
                          </span>
                        )}

                        {!char.isDefault && !char.isBundled && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              requestDeleteCharacter(char);
                            }}
                            className="p-1.5 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-500/20 transition-colors cursor-pointer"
                            title="Hapus Model"
                            aria-label={`Hapus ${char.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ================================================================== */}
        {/* BOTTOM GLOBAL ACTION BAR */}
        {/* ================================================================== */}
        <div className="px-4 sm:px-6 py-3 border-t border-white/10 bg-neutral-950/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Karakter Aktif di Pantai:</span>
            <span className="font-semibold text-amber-300">
              {characters.find((c) => c.id === activeCharacterId)?.name || 'Sunset Chibi Explorer'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-neutral-950 font-semibold text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Compass className="w-4 h-4" />
              <span>Kembali ke Permainan</span>
            </button>
          </div>
        </div>
      </div>

      {/* In-panel Delete Confirmation Modal (avoids sandbox-blocked window.confirm) */}
      {confirmDeleteChar && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => !isDeletingChar && setConfirmDeleteChar(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-neutral-900 border border-red-500/40 p-5 shadow-2xl space-y-4 text-neutral-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h4 className="text-sm font-semibold text-red-200">
                  Hapus Karakter 3D?
                </h4>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  Model <span className="font-semibold text-amber-300 break-words">"{confirmDeleteChar.name}"</span> akan dihapus permanen dari penyimpanan browser.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isDeletingChar}
                onClick={() => setConfirmDeleteChar(null)}
                className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-white/10 text-xs font-medium text-neutral-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeletingChar}
                onClick={confirmAndDeleteCharacter}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingChar ? 'Menghapus...' : 'Ya, Hapus'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
