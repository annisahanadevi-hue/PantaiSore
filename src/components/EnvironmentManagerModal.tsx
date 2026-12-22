/**
 * EnvironmentManagerModal.tsx
 * Comprehensive Admin and Creator Panel for Sunset Beach VR.
 * Upload, preview in 3D, position, scale, configure and replace environment scenes and props (.GLB).
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import {
  EnvironmentObjectData,
  EnvironmentSettings,
  saveEnvironmentObjectToDB,
  deleteEnvironmentObjectFromDB,
  saveStoredEnvironmentSettings,
} from '../utils/environmentStorage';
import {
  parseEnvironmentGlb,
  parseEnvironmentGlbFromUrl,
  ParsedEnvironmentModel,
  ENVIRONMENT_PRESETS,
  createPresetEnvironmentScene,
} from '../utils/environmentGlbLoader';
import { getBeachTerrainElevation } from '../utils/collisionSystem';
import {
  Upload,
  Layers,
  Sliders,
  Sparkles,
  Trash2,
  Eye,
  EyeOff,
  Check,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  X,
  Compass,
  AlertCircle,
  HelpCircle,
  Info,
  MapPin,
  Sun,
  Palette,
  CheckCircle2,
  Plus,
  Edit3,
  Save,
  Move,
} from 'lucide-react';

interface EnvironmentManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  environmentObjects: EnvironmentObjectData[];
  environmentSettings: EnvironmentSettings;
  onSaveObject: (obj: EnvironmentObjectData) => void;
  onDeleteObject: (id: string) => void;
  onUpdateSettings: (settings: EnvironmentSettings) => void;
  onTeleportTo?: (pos: { x: number; y: number; z: number }) => void;
  onNotification?: (msg: string) => void;
  onOpenCharacterAdmin?: () => void;
}

export const EnvironmentManagerModal: React.FC<EnvironmentManagerModalProps> = ({
  isOpen,
  onClose,
  environmentObjects,
  environmentSettings,
  onSaveObject,
  onDeleteObject,
  onUpdateSettings,
  onTeleportTo,
  onNotification,
  onOpenCharacterAdmin,
}) => {
  // Tabs: 'upload' | 'active_list' | 'base_world' | 'presets'
  const [activeTab, setActiveTab] = useState<'upload' | 'active_list' | 'base_world' | 'presets'>('upload');

  // Upload & Inspect State
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [parsedModel, setParsedModel] = useState<ParsedEnvironmentModel | null>(null);
  const [tempGlbBuffer, setTempGlbBuffer] = useState<ArrayBuffer | null>(null);
  const [tempFileName, setTempFileName] = useState('');
  const [tempFileSize, setTempFileSize] = useState(0);

  // Form Fields for new or selected model
  const [modelName, setModelName] = useState('Objek Pantai Baru');
  const [modelType, setModelType] = useState<'object' | 'world'>('object');
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0.5);
  const [posZ, setPosZ] = useState(6);
  const [rotX, setRotX] = useState(0);
  const [rotY, setRotY] = useState(0);
  const [rotZ, setRotZ] = useState(0);
  const [modelScale, setModelScale] = useState(1.0);
  const [castShadow, setCastShadow] = useState(true);
  const [receiveShadow, setReceiveShadow] = useState(true);

  // Editing existing object in Studio or Inline
  const [editingId, setEditingId] = useState<string | null>(null);
  const [currentPresetKey, setCurrentPresetKey] = useState<string | null>(null);
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [inlineEditData, setInlineEditData] = useState<EnvironmentObjectData | null>(null);

  // 3D Preview References
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewSceneRef = useRef<THREE.Scene | null>(null);
  const previewCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const previewRendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const previewGroupRef = useRef<THREE.Group | null>(null);
  const previewMixerRef = useRef<THREE.AnimationMixer | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Preview Orbit camera
  const [camYaw, setCamYaw] = useState(0.4);
  const [camPitch, setCamPitch] = useState(0.25);
  const [camDist, setCamDist] = useState(5.0);

  // Calculate Sand Elevation helper to snap objects naturally to terrain
  const getSandElevationAt = getBeachTerrainElevation;

  const handleSnapToSand = () => {
    const ground = getSandElevationAt(posX, posZ);
    setPosY(Math.round((ground + 0.05) * 100) / 100);
    onNotification?.(`Ketinggian otomatis disesuaikan ke permukaan pasir: ${Math.round((ground + 0.05) * 100) / 100}m`);
  };

  // Quick Location Presets
  const applyLocationPreset = (presetName: string) => {
    let nx = 0, nz = 6;
    if (presetName === 'center_beach') {
      nx = 0; nz = 6;
    } else if (presetName === 'shoreline') {
      nx = -15; nz = -6;
    } else if (presetName === 'sand_dunes') {
      nx = 10; nz = 24;
    } else if (presetName === 'west_cape') {
      nx = -110; nz = 12;
    } else if (presetName === 'east_cove') {
      nx = 95; nz = 10;
    }
    setPosX(nx);
    setPosZ(nz);
    const ground = getSandElevationAt(nx, nz);
    setPosY(Math.round((ground + 0.05) * 100) / 100);
  };

  // Initialize Three.js 3D Preview
  useEffect(() => {
    if (!isOpen || activeTab !== 'upload' || !previewCanvasRef.current) return;

    const canvas = previewCanvasRef.current;
    const width = canvas.clientWidth || 380;
    const height = canvas.clientHeight || 280;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x18151f);
    previewSceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    previewCameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    previewRendererRef.current = renderer;

    // Lights
    const hemiLight = new THREE.HemisphereLight(0xffeedd, 0x443344, 1.2);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffb566, 2.5);
    dirLight.position.set(5, 10, 7);
    dirLight.castShadow = true;
    scene.add(dirLight);

    // Grid Floor
    const grid = new THREE.GridHelper(20, 20, 0xf59e0b, 0x334155);
    grid.position.y = 0;
    scene.add(grid);

    // Group for previewed model
    const group = new THREE.Group();
    scene.add(group);
    previewGroupRef.current = group;

    let animId: number;
    let clock = new THREE.Clock();

    const render = () => {
      animId = requestAnimationFrame(render);
      const delta = clock.getDelta();

      if (previewMixerRef.current) {
        previewMixerRef.current.update(delta);
      }

      // Position camera based on spherical coords
      const x = camDist * Math.cos(camPitch) * Math.sin(camYaw);
      const y = camDist * Math.sin(camPitch);
      const z = camDist * Math.cos(camPitch) * Math.cos(camYaw);
      camera.position.set(x, Math.max(0.5, y), z);
      camera.lookAt(0, 0.8, 0);

      renderer.render(scene, camera);
    };

    render();

    const handleResize = () => {
      if (!canvas || !renderer || !camera) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      previewSceneRef.current = null;
      previewRendererRef.current = null;
    };
  }, [isOpen, activeTab, camDist, camPitch, camYaw]);

  // Update Model in 3D Preview when parsedModel or transform changes
  useEffect(() => {
    if (!previewGroupRef.current || !parsedModel) return;
    const group = previewGroupRef.current;

    // Clear existing
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }

    // Clone model scene
    const cloned = parsedModel.scene.clone(true);
    cloned.scale.setScalar(modelScale);
    cloned.rotation.set(
      (rotX * Math.PI) / 180,
      (rotY * Math.PI) / 180,
      (rotZ * Math.PI) / 180
    );

    // Center bottom on grid
    const box = new THREE.Box3().setFromObject(cloned);
    const center = new THREE.Vector3();
    box.getCenter(center);
    cloned.position.set(-center.x, -box.min.y, -center.z);

    group.add(cloned);

    // Update camera distance based on model size
    const maxDim = Math.max(parsedModel.dimensions.width, parsedModel.dimensions.height, parsedModel.dimensions.depth) * modelScale;
    setCamDist(Math.max(2.5, Math.min(60, maxDim * 2.2)));
  }, [parsedModel, modelScale, rotX, rotY, rotZ]);

  // Handle Drag & Drop / File Input
  const processGlbFile = async (file: File) => {
    setUploadError(null);
    setIsParsing(true);

    if (!file.name.toLowerCase().endsWith('.glb') && !file.name.toLowerCase().endsWith('.gltf')) {
      setUploadError('Hanya file berformat .glb atau .gltf yang didukung.');
      setIsParsing(false);
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const parsed = await parseEnvironmentGlb(buffer, { isWorld: modelType === 'world' });

      setTempGlbBuffer(buffer);
      setTempFileName(file.name);
      setTempFileSize(file.size);
      setParsedModel(parsed);

      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setModelName(baseName.charAt(0).toUpperCase() + baseName.slice(1));
      setModelScale(parsed.suggestedScale || 1.0);

      // Auto-snap initial height
      const initGround = getSandElevationAt(posX, posZ);
      setPosY(Math.round((initGround + 0.05) * 100) / 100);

      onNotification?.(`File ${file.name} berhasil dimuat ke pratinjau!`);
    } catch (err: any) {
      console.error('Error loading environment GLB:', err);
      setUploadError(`Gagal membaca model 3D: ${err?.message || 'File tidak valid atau rusak'}`);
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processGlbFile(e.dataTransfer.files[0]);
    }
  };

  // Save new or updated environment object
  const handleSaveCurrentObject = async () => {
    if (!parsedModel && !tempGlbBuffer && !editingId) {
      setUploadError('Silakan pilih atau unggah file .glb terlebih dahulu.');
      return;
    }

    const existing = editingId ? environmentObjects.find((o) => o.id === editingId) : undefined;

    const newObj: EnvironmentObjectData = {
      id: editingId || `env_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: modelName.trim() || existing?.name || 'Objek Pantai Baru',
      fileName: tempFileName || existing?.fileName || 'model.glb',
      fileSize: tempFileSize || existing?.fileSize || 0,
      isBundled: existing?.isBundled,
      assetUrl: existing?.assetUrl,
      glbData: tempGlbBuffer || existing?.glbData || undefined,
      type: modelType,
      enabled: existing ? existing.enabled : true,
      position: { x: posX, y: posY, z: posZ },
      rotation: { x: rotX, y: rotY, z: rotZ },
      scale: modelScale,
      castShadow,
      receiveShadow,
      autoScaleApplied: parsedModel?.suggestedScale || existing?.autoScaleApplied,
      dimensions: parsedModel?.dimensions || existing?.dimensions,
      isPreset: currentPresetKey ? true : (existing?.isPreset || false),
      presetKey: currentPresetKey || existing?.presetKey,
      createdAt: existing?.createdAt || Date.now(),
    };

    try {
      await saveEnvironmentObjectToDB(newObj);
      onSaveObject(newObj);
      onNotification?.(
        editingId
          ? `Perubahan model "${newObj.name}" berhasil disimpan!`
          : `Model "${newObj.name}" berhasil disimpan dan ditampilkan di pantai!`
      );

      // Reset form
      setEditingId(null);
      setCurrentPresetKey(null);
      setParsedModel(null);
      setTempGlbBuffer(null);
      setTempFileName('');
      setTempFileSize(0);
      setActiveTab('active_list');
    } catch (err) {
      console.error('Failed to save to IndexedDB:', err);
      setUploadError('Gagal menyimpan file ke database lokal.');
    }
  };

  // Start editing existing object in full 3D Studio Preview
  const startStudioEdit = async (item: EnvironmentObjectData) => {
    setEditingId(item.id);
    setModelName(item.name);
    setModelType(item.type);
    setPosX(item.position.x);
    setPosY(item.position.y);
    setPosZ(item.position.z);
    setRotX(item.rotation?.x || 0);
    setRotY(item.rotation?.y || 0);
    setRotZ(item.rotation?.z || 0);
    setModelScale(item.scale);
    setCastShadow(item.castShadow !== false);
    setReceiveShadow(item.receiveShadow !== false);
    setTempFileName(item.fileName || 'model.glb');
    setTempFileSize(item.fileSize || 0);
    setCurrentPresetKey(item.presetKey || null);

    if (item.isPreset && item.presetKey) {
      try {
        const presetScene = createPresetEnvironmentScene(item.presetKey);
        setParsedModel({
          scene: presetScene,
          animations: [],
          dimensions: item.dimensions || { width: 4, height: 3, depth: 4 },
          center: new THREE.Vector3(),
          suggestedScale: 1.0,
          vertexCount: 1500,
          meshCount: 10,
        });
      } catch (e) {
        console.warn('Could not build preset preview scene:', e);
      }
    } else if (item.assetUrl) {
      try {
        const parsed = await parseEnvironmentGlbFromUrl(item.assetUrl, {
          isWorld: item.type === 'world',
          groundAtBase: true,
        });
        setParsedModel(parsed);
      } catch (e) {
        console.warn('Could not load bundled GLB asset for preview:', e);
      }
    } else if (item.glbData) {
      setTempGlbBuffer(item.glbData);
      try {
        const parsed = await parseEnvironmentGlb(item.glbData, { isWorld: item.type === 'world' });
        setParsedModel(parsed);
      } catch (e) {
        console.warn('Could not parse GLB buffer for preview:', e);
      }
    }

    setActiveTab('upload');
    onNotification?.(`Mode Edit Studio 3D aktif untuk "${item.name}".`);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setCurrentPresetKey(null);
    setModelName('Objek Pantai Baru');
    setParsedModel(null);
    setTempGlbBuffer(null);
    setTempFileName('');
    setTempFileSize(0);
    setPosX(0);
    setPosY(0.5);
    setPosZ(6);
    setRotX(0);
    setRotY(0);
    setRotZ(0);
    setModelScale(1.0);
    setUploadError(null);
  };

  // Start editing from a Preset in 3D Studio before placing
  const startStudioEditFromPreset = (preset: typeof ENVIRONMENT_PRESETS[0]) => {
    setEditingId(null);
    setCurrentPresetKey(preset.key);
    setModelName(preset.name);
    setModelType('object');
    setPosX(preset.defaultPos.x);
    setPosY(preset.defaultPos.y);
    setPosZ(preset.defaultPos.z);
    setRotX(0);
    setRotY(0);
    setRotZ(0);
    setModelScale(preset.defaultScale);
    setCastShadow(true);
    setReceiveShadow(true);
    setTempFileName(`${preset.key}.glb`);
    setTempFileSize(45000);

    try {
      const presetScene = createPresetEnvironmentScene(preset.key);
      setParsedModel({
        scene: presetScene,
        animations: [],
        dimensions: { width: 4, height: 3, depth: 4 },
        center: new THREE.Vector3(),
        suggestedScale: 1.0,
        vertexCount: 1500,
        meshCount: 10,
      });
    } catch (e) {
      console.warn('Could not build preset preview scene:', e);
    }

    setActiveTab('upload');
    onNotification?.(`Preset "${preset.name}" dimuat ke Studio 3D. Atur rotasi & posisinya sebelum dipasang.`);
  };

  // Toggle inline editing for an object in the active list
  const startInlineEdit = (item: EnvironmentObjectData) => {
    if (inlineEditingId === item.id) {
      setInlineEditingId(null);
      setInlineEditData(null);
    } else {
      setInlineEditingId(item.id);
      setInlineEditData({
        ...item,
        position: { ...item.position },
        rotation: {
          x: item.rotation?.x || 0,
          y: item.rotation?.y || 0,
          z: item.rotation?.z || 0,
        },
      });
    }
  };

  // Save inline edit
  const handleSaveInlineEdit = async () => {
    if (!inlineEditData) return;
    try {
      await saveEnvironmentObjectToDB(inlineEditData);
      onSaveObject(inlineEditData);
      onNotification?.(`Perubahan pada "${inlineEditData.name}" berhasil disimpan!`);
      setInlineEditingId(null);
      setInlineEditData(null);
    } catch (err) {
      console.error('Failed to save inline edit:', err);
      onNotification?.('Gagal menyimpan perubahan objek.');
    }
  };

  const handleCancelInlineEdit = () => {
    setInlineEditingId(null);
    setInlineEditData(null);
  };

  // Spawn a Preset into the Scene
  const handleAddPreset = async (preset: typeof ENVIRONMENT_PRESETS[0]) => {
    const newObj: EnvironmentObjectData = {
      id: `preset_${preset.key}_${Date.now()}`,
      name: preset.name,
      fileName: `${preset.key}.glb`,
      fileSize: 45000,
      type: 'object',
      enabled: true,
      position: { ...preset.defaultPos },
      rotation: { x: 0, y: 0, z: 0 },
      scale: preset.defaultScale,
      castShadow: true,
      receiveShadow: true,
      isPreset: true,
      presetKey: preset.key,
      createdAt: Date.now(),
    };

    try {
      await saveEnvironmentObjectToDB(newObj);
      onSaveObject(newObj);
      onNotification?.(`Preset "${preset.name}" berhasil ditambahkan ke pantai!`);
      setActiveTab('active_list');
    } catch (err) {
      console.error('Failed to save preset:', err);
    }
  };

  // Orbit controls handlers for canvas preview
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const startX = e.clientX;
    const startY = e.clientY;
    const initYaw = camYaw;
    const initPitch = camPitch;

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      setCamYaw(initYaw + dx * 0.012);
      setCamPitch(Math.max(-0.2, Math.min(1.4, initPitch + dy * 0.012)));
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-neutral-900 border border-amber-500/30 rounded-2xl w-full max-w-5xl h-[92vh] max-h-[850px] flex flex-col shadow-2xl overflow-hidden text-neutral-100">
        
        {/* HEADER */}
        <header className="px-5 py-3.5 bg-neutral-950/80 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-amber-200">
                  Studio Pengelola Environment & Objek 3D (.GLB)
                </h2>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  400m Coastline
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Upload model 3D .glb untuk menambahkan gazebo, pondok, dermaga, atau mengganti base environment dunia.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenCharacterAdmin && (
              <button
                onClick={() => {
                  onClose();
                  onOpenCharacterAdmin();
                }}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-medium border border-white/10 transition-colors"
                title="Buka Panel Karakter Pemain"
              >
                <span>👤 Admin Karakter</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* TABS NAVIGATION */}
        <nav className="flex items-center px-4 bg-neutral-950/40 border-b border-white/10 overflow-x-auto shrink-0 gap-1">
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'upload'
                ? 'border-amber-400 text-amber-300 bg-amber-500/10'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            {editingId ? <Edit3 className="w-4 h-4 text-amber-400" /> : <Upload className="w-4 h-4" />}
            <span>{editingId ? 'Edit Objek di Studio 3D' : 'Upload & Studio 3D (.GLB)'}</span>
            {editingId && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('active_list')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'active_list'
                ? 'border-amber-400 text-amber-300 bg-amber-500/10'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Objek Pantai Aktif ({environmentObjects.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('presets')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'presets'
                ? 'border-amber-400 text-amber-300 bg-amber-500/10'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Preset Cepat (5 Model)</span>
          </button>

          <button
            onClick={() => setActiveTab('base_world')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'base_world'
                ? 'border-amber-400 text-amber-300 bg-amber-500/10'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Opsi Base Environment & Pantai</span>
          </button>
        </nav>

        {/* TAB CONTENTS */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          
          {/* TAB 1: UPLOAD & 3D PREVIEW */}
          {activeTab === 'upload' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
              
              {/* Left Column: File Dropzone & Configuration Fields */}
              <div className="lg:col-span-6 space-y-4 flex flex-col">
                
                {/* Drag and Drop Zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-2xl p-5 text-center transition-all ${
                    isDragging
                      ? 'border-amber-400 bg-amber-500/20 scale-[1.01]'
                      : 'border-neutral-700 bg-neutral-950/50 hover:border-amber-500/50'
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".glb,.gltf"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        processGlbFile(e.target.files[0]);
                      }
                    }}
                  />

                  <div className="flex flex-col items-center gap-2">
                    <div className="p-3 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30">
                      <Upload className="w-6 h-6 animate-pulse" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-neutral-200">
                        Seret & Lepas file <span className="text-amber-300 font-mono">.glb / .gltf</span> ke sini
                      </p>
                      <p className="text-xs text-neutral-400 mt-0.5">
                        Mendukung bangunan, gazebo, perahu, pepohonan, atau seluruh pulau 3D
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isParsing}
                      className="mt-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 font-bold text-xs shadow-lg shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isParsing ? 'Memproses Model 3D...' : 'Pilih File .GLB dari Komputer / HP'}
                    </button>
                  </div>

                  {uploadError && (
                    <div className="mt-3 p-2.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                      <span>{uploadError}</span>
                    </div>
                  )}

                  {tempFileName && (
                    <div className="mt-3 p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs flex items-center justify-between">
                      <div className="flex items-center gap-2 truncate">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="font-medium truncate">{tempFileName}</span>
                        <span className="text-emerald-400/70 text-[11px]">
                          ({(tempFileSize / (1024 * 1024)).toFixed(2)} MB)
                        </span>
                      </div>
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                        Siap Pasang
                      </span>
                    </div>
                  )}
                </div>

                {/* Edit Mode Notification Banner */}
                {editingId && (
                  <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-500/20 to-amber-600/10 border border-amber-500/40 flex items-center justify-between shadow-lg">
                    <div className="flex items-center gap-2.5 truncate">
                      <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300 shrink-0">
                        <Edit3 className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-bold text-amber-200 truncate">
                          Mode Edit: <span className="text-white">{modelName}</span>
                        </div>
                        <div className="text-[11px] text-neutral-400 font-mono">
                          ID: {editingId}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="text-xs px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-white/10 shrink-0 font-medium transition-colors"
                    >
                      Batal Edit / Objek Baru
                    </button>
                  </div>
                )}

                {/* Model Configuration Form */}
                <div className="bg-neutral-950/60 border border-white/10 rounded-2xl p-4 space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-xs font-semibold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5" />
                      Konfigurasi Model, Posisi & Rotasi 3D
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setModelType('object')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                          modelType === 'object'
                            ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                            : 'text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        🏠 Objek Tambahan
                      </button>
                      <button
                        type="button"
                        onClick={() => setModelType('world')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                          modelType === 'world'
                            ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                            : 'text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        🌍 Ganti Base Dunia
                      </button>
                    </div>
                  </div>

                  {/* Name Input */}
                  <div>
                    <label className="block text-xs text-neutral-400 mb-1">Nama Model / Bangunan</label>
                    <input
                      type="text"
                      value={modelName}
                      onChange={(e) => setModelName(e.target.value)}
                      placeholder="Contoh: Gazebo Sunset Kayu"
                      className="w-full px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-700 text-xs text-neutral-200 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  {/* Location Presets & Coordinates */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs text-neutral-400 flex items-center gap-1">
                        <Move className="w-3 h-3 text-amber-400" />
                        <span>Penempatan Koordinat di Pantai 400m:</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleSnapToSand}
                        className="text-[11px] text-amber-300 hover:text-amber-200 font-semibold flex items-center gap-1 underline underline-offset-2"
                      >
                        <MapPin className="w-3 h-3" />
                        Snap ke Pasir
                      </button>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                      {[
                        { key: 'center_beach', label: 'Tengah' },
                        { key: 'shoreline', label: 'Bibir Ombak' },
                        { key: 'sand_dunes', label: 'Bukit Pasir' },
                        { key: 'west_cape', label: 'Barat (-110m)' },
                        { key: 'east_cove', label: 'Timur (+95m)' },
                      ].map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => applyLocationPreset(item.key)}
                          className="px-2 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-[11px] text-neutral-300 transition-colors"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    {/* Numeric coordinate sliders */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div>
                        <div className="flex justify-between text-[11px] text-neutral-400 mb-0.5">
                          <span>Posisi X:</span>
                          <span className="font-mono text-amber-300 font-semibold">{posX}m</span>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={posX}
                          onChange={(e) => setPosX(Number(e.target.value))}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] text-neutral-400 mb-0.5">
                          <span>Tinggi Y:</span>
                          <span className="font-mono text-amber-300 font-semibold">{posY}m</span>
                        </div>
                        <input
                          type="range"
                          min={-2}
                          max={25}
                          step={0.1}
                          value={posY}
                          onChange={(e) => setPosY(Number(e.target.value))}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] text-neutral-400 mb-0.5">
                          <span>Kedalaman Z:</span>
                          <span className="font-mono text-amber-300 font-semibold">{posZ}m</span>
                        </div>
                        <input
                          type="range"
                          min={-30}
                          max={35}
                          step={1}
                          value={posZ}
                          onChange={(e) => setPosZ(Number(e.target.value))}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Full 3-Axis 3D Rotation Controls */}
                  <div className="space-y-3 pt-2 border-t border-white/5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                        <RotateCw className="w-3.5 h-3.5" />
                        Rotasi Objek 3D (3 Sumbu: Y, X, Z)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setRotX(0);
                          setRotY(0);
                          setRotZ(0);
                        }}
                        className="text-[11px] text-neutral-400 hover:text-amber-300 flex items-center gap-1 transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset Rotasi (0°, 0°, 0°)
                      </button>
                    </div>

                    {/* Axis Y - Horizontal Yaw */}
                    <div className="p-2.5 rounded-xl bg-neutral-900/60 border border-neutral-800 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-neutral-300 font-medium">Putar Hadap Horizontal (Sumbu Y / Yaw):</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={-180}
                            max={180}
                            value={rotY}
                            onChange={(e) => setRotY(Number(e.target.value))}
                            className="w-14 px-1.5 py-0.5 rounded bg-neutral-950 border border-neutral-700 text-amber-300 font-mono text-center text-xs"
                          />
                          <span className="text-neutral-400 text-xs">°</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={1}
                        value={rotY}
                        onChange={(e) => setRotY(Number(e.target.value))}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                      <div className="flex items-center gap-1 pt-0.5 overflow-x-auto text-[10px]">
                        {[
                          { label: 'Depan 0°', val: 0 },
                          { label: 'Kanan 90°', val: 90 },
                          { label: 'Belakang 180°', val: 180 },
                          { label: 'Kiri -90°', val: -90 },
                          { label: '-45°', val: (rotY - 45 + 540) % 360 - 180 },
                          { label: '+45°', val: (rotY + 45 + 540) % 360 - 180 },
                        ].map((btn, bidx) => (
                          <button
                            key={bidx}
                            type="button"
                            onClick={() => setRotY(btn.val)}
                            className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 whitespace-nowrap"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Axis X (Pitch) & Axis Z (Roll) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {/* Sumbu X - Pitch */}
                      <div className="p-2.5 rounded-xl bg-neutral-900/60 border border-neutral-800 space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-neutral-300 font-medium">Kemiringan Depan/Belakang (X):</span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={-180}
                              max={180}
                              value={rotX}
                              onChange={(e) => setRotX(Number(e.target.value))}
                              className="w-14 px-1.5 py-0.5 rounded bg-neutral-950 border border-neutral-700 text-amber-300 font-mono text-center text-xs"
                            />
                            <span className="text-neutral-400 text-xs">°</span>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={rotX}
                          onChange={(e) => setRotX(Number(e.target.value))}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                        <div className="flex items-center gap-1 pt-0.5 text-[10px]">
                          {[
                            { label: '0° Datar', val: 0 },
                            { label: '-15°', val: -15 },
                            { label: '+15°', val: 15 },
                            { label: '90° Tegak', val: 90 },
                          ].map((btn, bidx) => (
                            <button
                              key={bidx}
                              type="button"
                              onClick={() => setRotX(btn.val)}
                              className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 whitespace-nowrap"
                            >
                              {btn.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Sumbu Z - Roll */}
                      <div className="p-2.5 rounded-xl bg-neutral-900/60 border border-neutral-800 space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-neutral-300 font-medium">Kemiringan Samping (Z):</span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={-180}
                              max={180}
                              value={rotZ}
                              onChange={(e) => setRotZ(Number(e.target.value))}
                              className="w-14 px-1.5 py-0.5 rounded bg-neutral-950 border border-neutral-700 text-amber-300 font-mono text-center text-xs"
                            />
                            <span className="text-neutral-400 text-xs">°</span>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={rotZ}
                          onChange={(e) => setRotZ(Number(e.target.value))}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                        <div className="flex items-center gap-1 pt-0.5 text-[10px]">
                          {[
                            { label: '0° Tegak', val: 0 },
                            { label: '-15°', val: -15 },
                            { label: '+15°', val: 15 },
                            { label: '90° Rebahan', val: 90 },
                          ].map((btn, bidx) => (
                            <button
                              key={bidx}
                              type="button"
                              onClick={() => setRotZ(btn.val)}
                              className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 whitespace-nowrap"
                            >
                              {btn.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Scale & Shadows */}
                  <div className="space-y-3 pt-2 border-t border-white/5">
                    <div>
                      <div className="flex justify-between text-xs text-neutral-300 mb-1">
                        <span>Skala Ukuran Model:</span>
                        <span className="text-amber-300 font-mono font-semibold">{modelScale.toFixed(2)}x</span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={15}
                        step={0.05}
                        value={modelScale}
                        onChange={(e) => setModelScale(Number(e.target.value))}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                      <div className="flex items-center gap-1.5 pt-1 text-[11px]">
                        {[0.5, 0.8, 1.0, 1.5, 2.0, 3.0].map((sc) => (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => setModelScale(sc)}
                            className="px-2 py-0.5 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-700"
                          >
                            {sc}x
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Shadow toggles */}
                    <div className="flex items-center justify-between text-xs text-neutral-300 pt-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={castShadow}
                          onChange={(e) => setCastShadow(e.target.checked)}
                          className="rounded accent-amber-400"
                        />
                        <span>Efek Bayangan (Cast Shadow)</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setModelScale(1.0);
                          setRotX(0); setRotY(0); setRotZ(0);
                          setPosX(0); setPosZ(6); setPosY(0.5);
                        }}
                        className="text-[11px] text-neutral-400 hover:text-white flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset Default
                      </button>
                    </div>
                  </div>
                </div>

                {/* Save button */}
                <button
                  type="button"
                  onClick={handleSaveCurrentObject}
                  disabled={!parsedModel && !tempGlbBuffer && !editingId}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 font-bold text-sm shadow-xl shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                >
                  {editingId ? <Save className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                  <span>{editingId ? 'Simpan Perubahan Objek di Pantai' : 'Simpan & Tampilkan Model di Sunset Beach'}</span>
                </button>
              </div>

              {/* Right Column: Three.js Interactive 3D Preview Canvas */}
              <div className="lg:col-span-6 flex flex-col bg-neutral-950/80 border border-neutral-800 rounded-2xl overflow-hidden relative min-h-[320px]">
                
                {/* 3D Canvas Header Overlay */}
                <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
                  <div className="px-3 py-1 rounded-lg bg-neutral-900/80 backdrop-blur-md border border-white/10 text-[11px] text-amber-300 font-semibold pointer-events-auto flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Pratinjau 3D (Klik & Putar 360°)</span>
                  </div>

                  {parsedModel && (
                    <div className="px-2.5 py-1 rounded-lg bg-neutral-900/80 backdrop-blur-md border border-white/10 text-[10px] text-neutral-300 font-mono pointer-events-auto">
                      {parsedModel.dimensions.width}m × {parsedModel.dimensions.height}m × {parsedModel.dimensions.depth}m
                    </div>
                  )}
                </div>

                {/* Canvas */}
                <canvas
                  ref={previewCanvasRef}
                  onMouseDown={handleMouseDown}
                  className="w-full h-full flex-1 cursor-grab active:cursor-grabbing bg-neutral-950"
                />

                {/* Empty State Overlay */}
                {!parsedModel && !isParsing && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center pointer-events-none bg-neutral-950/60 backdrop-blur-[2px]">
                    <div className="p-4 rounded-2xl bg-neutral-900/80 border border-amber-500/20 text-neutral-400 mb-3">
                      <Layers className="w-8 h-8 text-amber-400/80 animate-bounce" />
                    </div>
                    <p className="text-sm font-semibold text-neutral-200">
                      Belum Ada Model 3D yang Dipilih
                    </p>
                    <p className="text-xs text-neutral-400 max-w-xs mt-1">
                      Unggah file <code className="text-amber-300 font-mono">.glb</code> di samping atau coba tab <span className="text-amber-300 font-medium">Preset Cepat</span> untuk langsung melihat struktur 3D di pantai!
                    </p>
                  </div>
                )}

                {/* Loading State Overlay */}
                {isParsing && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950/80 backdrop-blur-md z-20">
                    <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin mb-2" />
                    <span className="text-xs text-amber-300 font-medium">Memproses geometri & tekstur GLB...</span>
                  </div>
                )}

                {/* Controls Bar at bottom of 3D canvas */}
                <div className="p-2.5 bg-neutral-950 border-t border-white/10 flex items-center justify-between text-xs text-neutral-400">
                  <span className="text-[11px] truncate">
                    {parsedModel
                      ? `${parsedModel.meshCount} Mesh · ${parsedModel.vertexCount.toLocaleString()} Vertex`
                      : 'Three.js GLTF Engine'}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCamDist((prev) => Math.max(1.5, prev * 0.8))}
                      className="p-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-700"
                      title="Perbesar (Zoom In)"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCamDist((prev) => Math.min(80, prev * 1.2))}
                      className="p-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-700"
                      title="Perkecil (Zoom Out)"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCamYaw(0.4);
                        setCamPitch(0.25);
                        setCamDist(5.0);
                      }}
                      className="p-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-700"
                      title="Reset Kamera"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 2: ACTIVE OBJECTS LIST */}
          {activeTab === 'active_list' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div>
                  <h3 className="text-sm font-bold text-amber-200">
                    Daftar Model & Struktur 3D yang Terpasang di Pantai
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Kamu dapat menghidupkan/mematikan, mengubah koordinat, atau mengunjungi langsung lokasinya di dunia VR.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('upload')}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Model Baru</span>
                </button>
              </div>

              {environmentObjects.length === 0 ? (
                <div className="py-16 text-center flex flex-col items-center justify-center bg-neutral-950/40 rounded-2xl border border-dashed border-neutral-800">
                  <div className="p-4 rounded-full bg-neutral-900 text-amber-400 mb-3">
                    <Layers className="w-8 h-8 opacity-60" />
                  </div>
                  <h4 className="text-sm font-semibold text-neutral-200">
                    Belum Ada Objek Tambahan di Pantai
                  </h4>
                  <p className="text-xs text-neutral-400 max-w-sm mt-1 mb-4">
                    Pantai saat ini masih menggunakan lanskap alami 400m standar. Kamu bisa mengunggah file .glb atau menggunakan preset cepat di bawah.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('presets')}
                    className="px-4 py-2 rounded-xl bg-amber-500 text-neutral-950 font-bold text-xs hover:bg-amber-400 transition-colors"
                  >
                    ✨ Pasang Preset Cepat (Gazebo / Pondok / Dermaga)
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {environmentObjects.map((item) => (
                    <div
                      key={item.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        item.enabled
                          ? 'bg-neutral-950/70 border-amber-500/30 shadow-md'
                          : 'bg-neutral-950/30 border-neutral-800 opacity-60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 truncate">
                          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-lg shrink-0">
                            {item.isPreset ? '✨' : item.type === 'world' ? '🌍' : '🏠'}
                          </div>
                          <div className="truncate">
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-neutral-100 truncate">{item.name}</h4>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-amber-400 font-mono">
                                {item.isBundled
                                  ? 'Aset Offline'
                                  : item.isPreset
                                  ? 'Preset'
                                  : item.type === 'world'
                                  ? 'World'
                                  : 'Prop'}
                              </span>
                            </div>
                            <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
                              Posisi: X:{item.position.x} Y:{item.position.y} Z:{item.position.z} · {item.scale}x
                            </p>
                            <p className="text-[11px] text-amber-300/80 font-mono">
                              Rotasi: Y:{item.rotation?.y || 0}° · X:{item.rotation?.x || 0}° · Z:{item.rotation?.z || 0}°
                            </p>
                          </div>
                        </div>

                        {/* Visibility Toggle */}
                        <button
                          type="button"
                          onClick={() => {
                            const updated = { ...item, enabled: !item.enabled };
                            saveEnvironmentObjectToDB(updated);
                            onSaveObject(updated);
                            onNotification?.(
                              updated.enabled ? `"${item.name}" ditampilkan.` : `"${item.name}" disembunyikan.`
                            );
                          }}
                          className={`p-2 rounded-xl border transition-colors ${
                            item.enabled
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                          }`}
                          title={item.enabled ? 'Sembunyikan dari Pantai' : 'Tampilkan di Pantai'}
                        >
                          {item.enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </button>
                      </div>

                      {/* Controls and Actions */}
                      <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {/* Studio 3D Edit Button */}
                          <button
                            type="button"
                            onClick={() => startStudioEdit(item)}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 text-xs font-semibold flex items-center gap-1 transition-colors"
                            title="Edit posisi, skala, dan rotasi 3D di Canvas Interaktif"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Studio 3D</span>
                          </button>

                          {/* Quick Inline Edit Toggle */}
                          <button
                            type="button"
                            onClick={() => startInlineEdit(item)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 border transition-colors ${
                              inlineEditingId === item.id
                                ? 'bg-amber-500 text-neutral-950 border-amber-400 font-bold'
                                : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border-neutral-700'
                            }`}
                            title="Edit cepat koordinat dan rotasi langsung di kartu ini"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                            <span>{inlineEditingId === item.id ? 'Tutup Edit' : 'Edit Cepat'}</span>
                          </button>

                          {onTeleportTo && (
                            <button
                              type="button"
                              onClick={() => {
                                onTeleportTo({
                                  x: item.position.x,
                                  y: item.position.y + 0.5,
                                  z: item.position.z + 2.5,
                                });
                                onClose();
                                onNotification?.(`Teleportasi ke dekat "${item.name}"!`);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-700 text-xs font-medium flex items-center gap-1 transition-colors"
                            >
                              <MapPin className="w-3.5 h-3.5 text-amber-400" />
                              <span>Lokasi</span>
                            </button>
                          )}
                        </div>

                        {!item.isBundled && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (window.confirm(`Hapus "${item.name}" dari pantai?`)) {
                                await deleteEnvironmentObjectFromDB(item.id);
                                onDeleteObject(item.id);
                                onNotification?.(`"${item.name}" telah dihapus.`);
                              }
                            }}
                            className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            title="Hapus Model"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* INLINE EDIT DRAWER */}
                      {inlineEditingId === item.id && inlineEditData && (
                        <div className="mt-3 pt-3 border-t border-amber-500/20 bg-neutral-900/80 rounded-xl p-3 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                              <Sliders className="w-3.5 h-3.5" />
                              Editor Cepat Objek
                            </span>
                            <span className="text-[10px] text-neutral-400 font-mono">ID: {item.id.slice(0, 10)}</span>
                          </div>

                          {/* Name Input */}
                          <div>
                            <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block mb-1">
                              Nama Objek
                            </label>
                            <input
                              type="text"
                              value={inlineEditData.name}
                              onChange={(e) =>
                                setInlineEditData({ ...inlineEditData, name: e.target.value })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-700 text-xs text-white focus:outline-none focus:border-amber-400"
                            />
                          </div>

                          {/* Position Coordinates */}
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                                Posisi Koordinat (X, Y, Z)
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  const sandY = getSandElevationAt(inlineEditData.position.x, inlineEditData.position.z);
                                  setInlineEditData({
                                    ...inlineEditData,
                                    position: {
                                      ...inlineEditData.position,
                                      y: Math.round((sandY + 0.05) * 100) / 100,
                                    },
                                  });
                                }}
                                className="text-[10px] text-amber-400 hover:underline flex items-center gap-1"
                              >
                                <Compass className="w-3 h-3" />
                                Ratakan Pasir
                              </button>
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <span className="text-[10px] text-neutral-400 block mb-0.5">X:</span>
                                <input
                                  type="number"
                                  value={inlineEditData.position.x}
                                  onChange={(e) =>
                                    setInlineEditData({
                                      ...inlineEditData,
                                      position: { ...inlineEditData.position, x: Number(e.target.value) },
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded bg-neutral-950 border border-neutral-700 text-xs text-white font-mono"
                                />
                              </div>
                              <div>
                                <span className="text-[10px] text-neutral-400 block mb-0.5">Y (Tinggi):</span>
                                <input
                                  type="number"
                                  step="0.1"
                                  value={inlineEditData.position.y}
                                  onChange={(e) =>
                                    setInlineEditData({
                                      ...inlineEditData,
                                      position: { ...inlineEditData.position, y: Number(e.target.value) },
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded bg-neutral-950 border border-neutral-700 text-xs text-white font-mono"
                                />
                              </div>
                              <div>
                                <span className="text-[10px] text-neutral-400 block mb-0.5">Z:</span>
                                <input
                                  type="number"
                                  value={inlineEditData.position.z}
                                  onChange={(e) =>
                                    setInlineEditData({
                                      ...inlineEditData,
                                      position: { ...inlineEditData.position, z: Number(e.target.value) },
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded bg-neutral-950 border border-neutral-700 text-xs text-white font-mono"
                                />
                              </div>
                            </div>
                          </div>

                          {/* 3-Axis Rotation Controls */}
                          <div className="space-y-2 pt-1 border-t border-white/5">
                            <span className="text-[10px] font-semibold text-amber-300 uppercase tracking-wider flex items-center gap-1">
                              <RotateCw className="w-3 h-3" />
                              Rotasi Sudut Objek (3 Sumbu)
                            </span>

                            {/* Rotation Sumbu Y (Yaw) */}
                            <div>
                              <div className="flex items-center justify-between text-[11px] text-neutral-300 mb-0.5">
                                <span>Sumbu Y (Hadap / Yaw):</span>
                                <span className="font-mono text-amber-300 font-semibold">{inlineEditData.rotation?.y || 0}°</span>
                              </div>
                              <input
                                type="range"
                                min={-180}
                                max={180}
                                step={5}
                                value={inlineEditData.rotation?.y || 0}
                                onChange={(e) =>
                                  setInlineEditData({
                                    ...inlineEditData,
                                    rotation: {
                                      ...inlineEditData.rotation,
                                      y: Number(e.target.value),
                                    },
                                  })
                                }
                                className="w-full accent-amber-400 cursor-pointer h-1.5"
                              />
                              <div className="flex gap-1 mt-1">
                                {[-90, 0, 90, 180].map((deg) => (
                                  <button
                                    key={deg}
                                    type="button"
                                    onClick={() =>
                                      setInlineEditData({
                                        ...inlineEditData,
                                        rotation: { ...inlineEditData.rotation, y: deg },
                                      })
                                    }
                                    className={`px-1.5 py-0.5 text-[9px] rounded font-mono ${
                                      (inlineEditData.rotation?.y || 0) === deg
                                        ? 'bg-amber-400 text-neutral-950 font-bold'
                                        : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                                    }`}
                                  >
                                    {deg}°
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Rotation Sumbu X & Z */}
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <div>
                                <div className="flex items-center justify-between text-[10px] text-neutral-300 mb-0.5">
                                  <span>X (Pitch):</span>
                                  <span className="font-mono text-amber-300">{inlineEditData.rotation?.x || 0}°</span>
                                </div>
                                <input
                                  type="range"
                                  min={-180}
                                  max={180}
                                  step={5}
                                  value={inlineEditData.rotation?.x || 0}
                                  onChange={(e) =>
                                    setInlineEditData({
                                      ...inlineEditData,
                                      rotation: {
                                        ...inlineEditData.rotation,
                                        x: Number(e.target.value),
                                      },
                                    })
                                  }
                                  className="w-full accent-amber-400 cursor-pointer h-1.5"
                                />
                                <div className="flex gap-1 mt-0.5">
                                  {[0, 45, 90].map((deg) => (
                                    <button
                                      key={deg}
                                      type="button"
                                      onClick={() =>
                                        setInlineEditData({
                                          ...inlineEditData,
                                          rotation: { ...inlineEditData.rotation, x: deg },
                                        })
                                      }
                                      className="px-1 py-0.5 text-[9px] rounded bg-neutral-800 text-neutral-300 hover:bg-neutral-700 font-mono"
                                    >
                                      {deg}°
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <div className="flex items-center justify-between text-[10px] text-neutral-300 mb-0.5">
                                  <span>Z (Roll):</span>
                                  <span className="font-mono text-amber-300">{inlineEditData.rotation?.z || 0}°</span>
                                </div>
                                <input
                                  type="range"
                                  min={-180}
                                  max={180}
                                  step={5}
                                  value={inlineEditData.rotation?.z || 0}
                                  onChange={(e) =>
                                    setInlineEditData({
                                      ...inlineEditData,
                                      rotation: {
                                        ...inlineEditData.rotation,
                                        z: Number(e.target.value),
                                      },
                                    })
                                  }
                                  className="w-full accent-amber-400 cursor-pointer h-1.5"
                                />
                                <div className="flex gap-1 mt-0.5">
                                  {[0, 45, 90].map((deg) => (
                                    <button
                                      key={deg}
                                      type="button"
                                      onClick={() =>
                                        setInlineEditData({
                                          ...inlineEditData,
                                          rotation: { ...inlineEditData.rotation, z: deg },
                                        })
                                      }
                                      className="px-1 py-0.5 text-[9px] rounded bg-neutral-800 text-neutral-300 hover:bg-neutral-700 font-mono"
                                    >
                                      {deg}°
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Scale and Shadow */}
                          <div className="pt-1 border-t border-white/5 space-y-2">
                            <div>
                              <div className="flex items-center justify-between text-[11px] text-neutral-300 mb-0.5">
                                <span>Skala Model:</span>
                                <span className="font-mono text-amber-300 font-semibold">{inlineEditData.scale}x</span>
                              </div>
                              <input
                                type="range"
                                min={0.1}
                                max={5.0}
                                step={0.05}
                                value={inlineEditData.scale}
                                onChange={(e) =>
                                  setInlineEditData({
                                    ...inlineEditData,
                                    scale: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-amber-400 cursor-pointer h-1.5"
                              />
                            </div>

                            <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={inlineEditData.castShadow !== false}
                                onChange={(e) =>
                                  setInlineEditData({
                                    ...inlineEditData,
                                    castShadow: e.target.checked,
                                  })
                                }
                                className="rounded accent-amber-400"
                              />
                              <span>Aktifkan Efek Bayangan (Cast Shadow)</span>
                            </label>
                          </div>

                          {/* Save & Cancel */}
                          <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                            <button
                              type="button"
                              onClick={handleSaveInlineEdit}
                              className="flex-1 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>Simpan Perubahan</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelInlineEdit}
                              className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PRESETS QUICK SPAWN */}
          {activeTab === 'presets' && (
            <div className="space-y-4">
              <div className="pb-2 border-b border-white/10">
                <h3 className="text-sm font-bold text-amber-200">
                  Preset Cepat Lingkungan Pantai Sunset
                </h3>
                <p className="text-xs text-neutral-400">
                  Pasang struktur pantai 3D siap pakai hanya dengan satu klik, atau atur rotasi dan posisinya di Studio 3D sebelum dipasang.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {ENVIRONMENT_PRESETS.map((preset) => (
                  <div
                    key={preset.key}
                    className="p-5 rounded-2xl bg-neutral-950/60 border border-neutral-800 hover:border-amber-500/40 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-3xl mb-2">{preset.icon}</div>
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-sm font-bold text-neutral-100">{preset.name}</h4>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-800 text-amber-300">
                          {preset.category}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-400 leading-relaxed mb-4">
                        {preset.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/5 flex items-center justify-between flex-wrap gap-2">
                      <span className="text-[11px] text-neutral-400 font-mono">
                        X: {preset.defaultPos.x}, Z: {preset.defaultPos.z}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startStudioEditFromPreset(preset)}
                          className="px-2.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1 transition-colors"
                          title="Buka di Studio 3D untuk memutar dan memposisikan objek sebelum dipasang"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Atur & Rotasi</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddPreset(preset)}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs shadow-md transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Pasang</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: BASE WORLD & ENVIRONMENT SETTINGS */}
          {activeTab === 'base_world' && (
            <div className="space-y-6 max-w-2xl">
              <div className="pb-2 border-b border-white/10">
                <h3 className="text-sm font-bold text-amber-200">
                  Pengaturan Elemen Alami & Pencahayaan Pantai
                </h3>
                <p className="text-xs text-neutral-400">
                  Atur atau sembunyikan bebatuan, pohon kelapa, rotasi sudut matahari senja, dan intensitas sunset untuk menyesuaikan dunia pantai.
                </p>
              </div>

              {/* Toggles for Default Elements */}
              <div className="bg-neutral-950/60 border border-neutral-800 rounded-2xl p-5 space-y-4">
                <h4 className="text-xs font-semibold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  Visibilitas Elemen Bawaan 400m
                </h4>

                <div className="space-y-3">
                  <label className="flex items-center justify-between cursor-pointer p-2.5 rounded-xl bg-neutral-900/60 border border-neutral-800 hover:border-neutral-700">
                    <div>
                      <span className="text-xs font-medium text-neutral-200 block">Sembunyikan Bebatuan Tebing Pantai</span>
                      <span className="text-[11px] text-neutral-400">Berguna jika kamu ingin garis pantai lebih lapang atau memakai model tebing kustom</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={environmentSettings.hideDefaultRocks}
                      onChange={(e) => {
                        const updated = { ...environmentSettings, hideDefaultRocks: e.target.checked };
                        saveStoredEnvironmentSettings(updated);
                        onUpdateSettings(updated);
                      }}
                      className="rounded accent-amber-400 w-4 h-4 cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer p-2.5 rounded-xl bg-neutral-900/60 border border-neutral-800 hover:border-neutral-700">
                    <div>
                      <span className="text-xs font-medium text-neutral-200 block">Sembunyikan Rimbun Pohon Kelapa</span>
                      <span className="text-[11px] text-neutral-400">Sembunyikan deretan pohon kelapa prosedural</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={environmentSettings.hideDefaultPalms}
                      onChange={(e) => {
                        const updated = { ...environmentSettings, hideDefaultPalms: e.target.checked };
                        saveStoredEnvironmentSettings(updated);
                        onUpdateSettings(updated);
                      }}
                      className="rounded accent-amber-400 w-4 h-4 cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer p-2.5 rounded-xl bg-neutral-900/60 border border-neutral-800 hover:border-neutral-700">
                    <div>
                      <span className="text-xs font-medium text-neutral-200 block">Sembunyikan Pasir Pantai Bawaan</span>
                      <span className="text-[11px] text-neutral-400">Aktifkan hanya jika kamu mengunggah model pulau/dunia utuh (.glb) yang memiliki daratan sendiri</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={environmentSettings.hideDefaultTerrain}
                      onChange={(e) => {
                        const updated = { ...environmentSettings, hideDefaultTerrain: e.target.checked };
                        saveStoredEnvironmentSettings(updated);
                        onUpdateSettings(updated);
                      }}
                      className="rounded accent-amber-400 w-4 h-4 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              {/* Sun Rotation & Direction Controls */}
              <div className="bg-neutral-950/60 border border-neutral-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" />
                    Rotasi Sudut Arah Matahari Senja (Sun Direction)
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...environmentSettings, sunAzimuth: 225, sunElevation: 10 };
                      saveStoredEnvironmentSettings(updated);
                      onUpdateSettings(updated);
                    }}
                    className="text-[11px] text-neutral-400 hover:text-white flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset Senja
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Azimuth / Horizontal Angle */}
                  <div>
                    <div className="flex justify-between text-xs text-neutral-300 mb-1">
                      <span>Arah Horisontal Matahari (Azimuth):</span>
                      <span className="text-amber-300 font-mono font-semibold">
                        {environmentSettings.sunAzimuth ?? 225}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={160}
                      max={300}
                      step={1}
                      value={environmentSettings.sunAzimuth ?? 225}
                      onChange={(e) => {
                        const updated = { ...environmentSettings, sunAzimuth: Number(e.target.value) };
                        saveStoredEnvironmentSettings(updated);
                        onUpdateSettings(updated);
                      }}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex items-center justify-between mt-1.5 text-[10px] text-neutral-400">
                      <span>Selatan (180°)</span>
                      <div className="flex gap-1.5">
                        {[
                          { label: 'Selatan', deg: 180 },
                          { label: 'Barat Daya (Default)', deg: 225 },
                          { label: 'Barat Murni', deg: 270 },
                        ].map((btn) => (
                          <button
                            key={btn.deg}
                            type="button"
                            onClick={() => {
                              const updated = { ...environmentSettings, sunAzimuth: btn.deg };
                              saveStoredEnvironmentSettings(updated);
                              onUpdateSettings(updated);
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] ${
                              (environmentSettings.sunAzimuth ?? 225) === btn.deg
                                ? 'bg-amber-400 text-neutral-950 font-bold'
                                : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                            }`}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                      <span>Barat Laut (300°)</span>
                    </div>
                  </div>

                  {/* Elevation / Height above horizon */}
                  <div>
                    <div className="flex justify-between text-xs text-neutral-300 mb-1">
                      <span>Ketinggian Matahari di Horizon (Elevation):</span>
                      <span className="text-amber-300 font-mono font-semibold">
                        {environmentSettings.sunElevation ?? 10}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={35}
                      step={1}
                      value={environmentSettings.sunElevation ?? 10}
                      onChange={(e) => {
                        const updated = { ...environmentSettings, sunElevation: Number(e.target.value) };
                        saveStoredEnvironmentSettings(updated);
                        onUpdateSettings(updated);
                      }}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex items-center justify-between mt-1.5 text-[10px] text-neutral-400">
                      <span>Golden Hour Dekat Laut (2°)</span>
                      <div className="flex gap-1.5">
                        {[
                          { label: 'Sunset Rendah (5°)', deg: 5 },
                          { label: 'Senja Standar (10°)', deg: 10 },
                          { label: 'Sore Terang (20°)', deg: 20 },
                        ].map((btn) => (
                          <button
                            key={btn.deg}
                            type="button"
                            onClick={() => {
                              const updated = { ...environmentSettings, sunElevation: btn.deg };
                              saveStoredEnvironmentSettings(updated);
                              onUpdateSettings(updated);
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] ${
                              (environmentSettings.sunElevation ?? 10) === btn.deg
                                ? 'bg-amber-400 text-neutral-950 font-bold'
                                : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                            }`}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                      <span>Sore Tinggi (35°)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lighting Sliders */}
              <div className="bg-neutral-950/60 border border-neutral-800 rounded-2xl p-5 space-y-4">
                <h4 className="text-xs font-semibold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5" />
                  Intensitas Cahaya Sunset
                </h4>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs text-neutral-300 mb-1">
                      <span>Cahaya Matahari Senja (Directional Light):</span>
                      <span className="text-amber-300 font-mono font-semibold">{environmentSettings.sunLightIntensity.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={4.5}
                      step={0.1}
                      value={environmentSettings.sunLightIntensity}
                      onChange={(e) => {
                        const updated = { ...environmentSettings, sunLightIntensity: Number(e.target.value) };
                        saveStoredEnvironmentSettings(updated);
                        onUpdateSettings(updated);
                      }}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-neutral-300 mb-1">
                      <span>Cahaya Sekitar (Ambient Ambiance):</span>
                      <span className="text-amber-300 font-mono font-semibold">{environmentSettings.ambientLightIntensity.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2.0}
                      step={0.05}
                      value={environmentSettings.ambientLightIntensity}
                      onChange={(e) => {
                        const updated = { ...environmentSettings, ambientLightIntensity: Number(e.target.value) };
                        saveStoredEnvironmentSettings(updated);
                        onUpdateSettings(updated);
                      }}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
