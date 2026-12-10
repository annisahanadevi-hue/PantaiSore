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

/**
 * Creates a pre-configured GLTFLoader equipped with SafeTextureLoader
 * for zero-crash GLB parsing in web and iframe environments.
 */
export function createSafeGLTFLoader(): GLTFLoader {
  const manager = new THREE.LoadingManager();
  const safeLoader = new SafeTextureLoader(manager);

  // Intercept all texture URLs (blob:, data:image, and image extensions)
  manager.addHandler(/^blob:/i, safeLoader);
  manager.addHandler(/^data:image/i, safeLoader);
  manager.addHandler(/\.(png|jpe?g|webp|bmp|gif|svg)(\?.*)?$/i, safeLoader);

  const loader = new GLTFLoader(manager);
  return loader;
}
