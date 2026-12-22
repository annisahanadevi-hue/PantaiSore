import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * SafeTextureLoader
 * A resilient Three.js texture loader specifically built to handle:
 * 1. Sandboxed / preview iframes where fetch() with credentials fails on blob: URLs.
 * 2. Missing CORS headers or crossOrigin rejections on blob: and data: URIs.
 * 3. Fallback neutral procedural texture when an embedded texture is corrupted or in an unsupported format,
 *    preventing GLTFLoader.parse() from rejecting and crashing the entire 3D model load.
 */
export class SafeTextureLoader extends THREE.Loader {
  private fallbackTexture: THREE.CanvasTexture | null = null;

  private getFallbackTexture(): THREE.CanvasTexture {
    if (this.fallbackTexture) return this.fallbackTexture;
    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 4;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#b8c0c8';
      ctx.fillRect(0, 0, 4, 4);
    }
    this.fallbackTexture = new THREE.CanvasTexture(canvas);
    this.fallbackTexture.colorSpace = THREE.SRGBColorSpace;
    this.fallbackTexture.needsUpdate = true;
    return this.fallbackTexture;
  }

  load(
    url: string,
    onLoad: (texture: THREE.Texture) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (err: unknown) => void
  ): void {
    if (!url) {
      onLoad(this.getFallbackTexture());
      return;
    }

    const img = new Image();

    // CRITICAL: Do NOT set crossOrigin on blob: or data: URIs!
    // In sandboxed iframes (e.g. AI Studio runtime), setting crossOrigin = 'anonymous'
    // on a blob: URI causes Chromium to reject the image load with a CORS failure!
    const isBlobOrData = url.startsWith('blob:') || url.startsWith('data:');
    if (!isBlobOrData) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        const texture = new THREE.Texture(img);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        this.manager.itemEnd(url);
        onLoad(texture);
      } catch (err) {
        console.warn('Gagal membungkus Image ke THREE.Texture, menggunakan fallback:', err);
        this.manager.itemEnd(url);
        onLoad(this.getFallbackTexture());
      }
    };

    img.onerror = (event) => {
      // Gracefully recover with a neutral fallback texture so GLTFLoader doesn't throw a fatal rejection
      console.warn(`Peringatan: Gagal memuat tekstur GLB (${url.substring(0, 60)}...). Menggunakan tekstur netral.`);
      this.manager.itemEnd(url);
      onLoad(this.getFallbackTexture());
    };

    this.manager.itemStart(url);
    img.src = url;
  }
}

interface SpecularGlossinessExtension {
  diffuseFactor?: [number, number, number, number];
  diffuseTexture?: { index: number; texCoord?: number };
  specularFactor?: [number, number, number];
  glossinessFactor?: number;
  specularGlossinessTexture?: { index: number; texCoord?: number };
}

interface GLTFMaterialDef {
  extensions?: {
    KHR_materials_pbrSpecularGlossiness?: SpecularGlossinessExtension;
  };
}

interface GLTFParserLike {
  json: {
    materials?: GLTFMaterialDef[];
  };
  assignTexture: (
    materialParams: Record<string, unknown>,
    mapName: string,
    mapDef: { index: number; texCoord?: number },
    colorSpace?: string
  ) => Promise<void>;
}

/**
 * Registers a lightweight KHR_materials_pbrSpecularGlossiness extension handler
 * for GLTFLoader (removed from core Three.js r150+).
 * Converts diffuse/specular/glossiness properties to MeshPhysicalMaterial so
 * Sketchfab assets like gubuk.glb and scifi_girl_v.01.glb retain full textures.
 */
function registerSpecularGlossinessPlugin(loader: GLTFLoader): void {
  loader.register((parser: unknown) => {
    const p = parser as GLTFParserLike;
    return {
      name: 'KHR_materials_pbrSpecularGlossiness',
      getMaterialType(materialIndex: number) {
        const matDef = p.json.materials?.[materialIndex];
        if (!matDef?.extensions?.KHR_materials_pbrSpecularGlossiness) return null;
        return THREE.MeshPhysicalMaterial;
      },
      extendMaterialParams(materialIndex: number, materialParams: Record<string, unknown>) {
        const matDef = p.json.materials?.[materialIndex];
        const ext = matDef?.extensions?.KHR_materials_pbrSpecularGlossiness;
        if (!ext) return Promise.resolve();

        const pending: Promise<void>[] = [];

        const color = new THREE.Color(1, 1, 1);
        let opacity = 1.0;
        if (Array.isArray(ext.diffuseFactor)) {
          color.setRGB(
            ext.diffuseFactor[0],
            ext.diffuseFactor[1],
            ext.diffuseFactor[2],
            THREE.LinearSRGBColorSpace
          );
          opacity = ext.diffuseFactor[3];
        }
        materialParams.color = color;
        materialParams.opacity = opacity;

        if (ext.diffuseTexture !== undefined) {
          pending.push(
            p.assignTexture(materialParams, 'map', ext.diffuseTexture, THREE.SRGBColorSpace)
          );
        }

        // Default metalness in GLTFLoader is 1.0 when pbrMetallicRoughness is omitted;
        // reset to 0.0 for specular-glossiness workflow so materials aren't rendered dark metallic.
        materialParams.metalness = 0.0;
        const glossiness = ext.glossinessFactor !== undefined ? ext.glossinessFactor : 0.4;
        materialParams.roughness = Math.max(0.08, Math.min(1.0, 1.0 - glossiness));

        if (Array.isArray(ext.specularFactor)) {
          const sf = ext.specularFactor;
          const specMax = Math.max(sf[0], sf[1], sf[2]);
          const specColor = new THREE.Color().setRGB(
            sf[0],
            sf[1],
            sf[2],
            THREE.LinearSRGBColorSpace
          );
          materialParams.specularColor = specColor;
          materialParams.specularIntensity = specMax > 0.001 ? Math.min(1.0, specMax) : 0.0;
        }

        if (ext.specularGlossinessTexture !== undefined) {
          pending.push(
            p.assignTexture(
              materialParams,
              'specularColorMap',
              ext.specularGlossinessTexture,
              THREE.SRGBColorSpace
            )
          );
        }

        return Promise.all(pending).then(() => undefined);
      },
    };
  });
}

/**
 * Creates a pre-configured GLTFLoader equipped with SafeTextureLoader
 * and KHR_materials_pbrSpecularGlossiness support for zero-crash GLB parsing.
 */
export function createSafeGLTFLoader(): GLTFLoader {
  const manager = new THREE.LoadingManager();
  const safeLoader = new SafeTextureLoader(manager);

  // Intercept all texture URLs (blob:, data:image, and image extensions)
  manager.addHandler(/^blob:/i, safeLoader);
  manager.addHandler(/^data:image/i, safeLoader);
  manager.addHandler(/\.(png|jpe?g|webp|bmp|gif|svg)(\?.*)?$/i, safeLoader);

  const loader = new GLTFLoader(manager);
  registerSpecularGlossinessPlugin(loader);
  return loader;
}
