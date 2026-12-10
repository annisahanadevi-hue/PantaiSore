/**
 * Procedural Canvas Texture, Shaders & Enhanced Meshes for Sunset Beach VR
 * High-fidelity realistic water, lush coconut palms, varied seashells, and beach assets.
 */
import * as THREE from 'three';

/**
 * Procedural Sand Ripple & Grain Texture
 */
export function createSandTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Warm golden sand base
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#f2ca99');
  grad.addColorStop(0.5, '#e9be88');
  grad.addColorStop(1, '#dfb17a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal wind ripples in the sand
  ctx.fillStyle = 'rgba(195, 145, 90, 0.14)';
  for (let y = 0; y < 512; y += 10) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 25) {
      const wave = Math.sin(x * 0.05 + y * 0.1) * 3 + Math.sin(x * 0.02) * 2;
      ctx.lineTo(x, y + wave);
    }
    ctx.lineTo(512, y + 5);
    ctx.lineTo(0, y + 5);
    ctx.closePath();
    ctx.fill();
  }

  // Micro sand grains
  const imgData = ctx.getImageData(0, 0, 512, 512);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const grain = (Math.random() - 0.5) * 24;
    data[i] = Math.min(255, Math.max(0, data[i] + grain));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + grain * 0.9));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + grain * 0.7));
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(24, 24);
  return texture;
}

/**
 * Procedural Wet Sand Normal Map
 */
export function createSandNormalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const imgData = ctx.createImageData(256, 256);
  const data = imgData.data;
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const idx = (y * 256 + x) * 4;
      const nx = 128 + Math.sin(x * 0.1) * 18 + (Math.random() - 0.5) * 12;
      const ny = 128 + Math.cos(y * 0.1) * 18 + (Math.random() - 0.5) * 12;
      const nz = 245;
      data[idx] = nx;
      data[idx + 1] = ny;
      data[idx + 2] = nz;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(24, 24);
  return texture;
}

/**
 * Procedural Rock Granite / Basalt Texture
 */
export function createRockTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#655a53';
  ctx.fillRect(0, 0, 256, 256);

  // Rock striations and strata
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(75, 65, 60, 0.4)' : 'rgba(120, 105, 95, 0.35)';
    ctx.fillRect(0, i * 6.5, 256, 3 + Math.random() * 3);
  }

  const imgData = ctx.getImageData(0, 0, 256, 256);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (Math.random() - 0.5) * 35;
    data[i] = Math.min(255, Math.max(0, data[i] + n));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + n * 0.95));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + n * 0.9));
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

/**
 * Procedural Palm Bark Texture
 * Deep weathered brown/gray-brown tone with prominent horizontal leaf-scar rings,
 * raised growth ridges, fibrous vertical grain, and warm golden undertones.
 */
let cachedPalmBarkTexture: THREE.CanvasTexture | null = null;
export function createPalmBarkTexture(): THREE.CanvasTexture {
  if (cachedPalmBarkTexture) return cachedPalmBarkTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Deep organic weathered coconut bark base
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 1024);
  baseGrad.addColorStop(0, '#3e3025');
  baseGrad.addColorStop(0.3, '#4a3b2e');
  baseGrad.addColorStop(0.7, '#433428');
  baseGrad.addColorStop(1, '#32261d');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 1024);

  // Micro vertical fibrous striations (fibrous coir grain)
  for (let x = 0; x < 512; x += 2) {
    const tone = Math.random() * 32;
    const alpha = 0.14 + Math.random() * 0.16;
    ctx.fillStyle = `rgba(${75 + tone}, ${58 + tone * 0.8}, ${44 + tone * 0.6}, ${alpha})`;
    ctx.fillRect(x, 0, 1.5, 1024);
  }

  // Weathered gray-green lichen and salt air patina spots
  for (let i = 0; i < 70; i++) {
    const lx = Math.random() * 512;
    const ly = Math.random() * 1024;
    const lr = 8 + Math.random() * 22;
    const patGrad = ctx.createRadialGradient(lx, ly, 2, lx, ly, lr);
    patGrad.addColorStop(0, 'rgba(110, 105, 85, 0.22)');
    patGrad.addColorStop(0.6, 'rgba(85, 75, 60, 0.12)');
    patGrad.addColorStop(1, 'rgba(60, 50, 40, 0.0)');
    ctx.fillStyle = patGrad;
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Prominent horizontal leaf-scar growth rings (cincin bekas pelepah kelapa)
  const ringStep = 32;
  for (let y = 0; y < 1024; y += ringStep) {
    const jitterY = y + Math.sin(y * 0.08) * 3 + Math.cos(y * 0.04) * 2;

    // Deep recessed crease / dark horizontal groove
    ctx.fillStyle = '#1e140d';
    ctx.fillRect(0, jitterY, 512, 5.5);

    // Dark shadow falloff below groove
    ctx.fillStyle = 'rgba(20, 14, 10, 0.45)';
    ctx.fillRect(0, jitterY + 5.5, 512, 4);

    // Highlighted upper ridge rim (sun-catching edge of leaf scar)
    ctx.fillStyle = 'rgba(145, 120, 95, 0.85)';
    ctx.fillRect(0, jitterY - 3.5, 512, 3.5);

    // Warm specular rim line
    ctx.fillStyle = 'rgba(185, 155, 125, 0.35)';
    ctx.fillRect(0, jitterY - 4.5, 512, 1.2);

    // Fibrous husk remnants & vertical fissures between rings
    for (let x = 0; x < 512; x += 14) {
      const hx = x + (Math.random() - 0.5) * 4;
      const hw = 4 + Math.random() * 6;
      ctx.fillStyle = 'rgba(32, 22, 16, 0.32)';
      ctx.fillRect(hx, jitterY + 7, hw, ringStep - 12);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 6);
  cachedPalmBarkTexture = texture;
  return texture;
}

/**
 * Procedural Lush Pinnate Coconut Palm Frond Texture
 * Central midrib (rachis) with 140+ individual feathery lanceolate leaflets (pinnae)
 * extending out on both sides with transparent alpha spacing, translucent veins,
 * and sunlit golden-green edges.
 */
let cachedPalmFrondTexture: THREE.CanvasTexture | null = null;
export function createPalmFrondTexture(): THREE.CanvasTexture {
  if (cachedPalmFrondTexture) return cachedPalmFrondTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 1024, 2048);
  const centerX = 512;

  // Draw 140 pairs of Feathery Pinnate Leaflets (Anak Daun)
  const leafletCount = 140;
  for (let i = 0; i < leafletCount; i++) {
    const t = i / leafletCount; // 0 near tip (top), 1 near base (bottom)
    const yBase = 220 + t * 1750;

    // Natural curved frond envelope (slender base, broad middle, tapering to fine tip)
    let maxBladeWidth = 0;
    if (t < 0.12) {
      maxBladeWidth = 110 + (t / 0.12) * 260;
    } else if (t < 0.72) {
      maxBladeWidth = 370 + Math.sin(((t - 0.12) / 0.6) * Math.PI) * 115;
    } else {
      const taper = Math.max(0.0, Math.min(1.0, (t - 0.72) / 0.28));
      maxBladeWidth = 485 * Math.pow(Math.max(0.0, 1.0 - taper), 0.7);
    }

    // Leaflet forward angle towards tip (rises as it extends outwards)
    const riseY = 65 + (1.0 - t) * 85;

    // Tropical green hues: emerald core with golden-lime sunlit highlights
    const greenH = 86 + Math.random() * 16;
    const greenS = 64 + Math.random() * 18;
    const greenL = 33 + (1.0 - t) * 15 + (Math.random() - 0.5) * 6;

    // Left Leaflet (blade curve)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(centerX - 6, yBase);
    const leftTipX = centerX - maxBladeWidth;
    const leftTipY = yBase - riseY;
    ctx.quadraticCurveTo(
      centerX - maxBladeWidth * 0.52,
      yBase - riseY * 0.42,
      leftTipX,
      leftTipY
    );
    ctx.quadraticCurveTo(
      centerX - maxBladeWidth * 0.48,
      yBase + 9 - riseY * 0.35,
      centerX - 6,
      yBase + 8.5
    );
    ctx.closePath();

    // Leaflet gradient: slightly deeper green at base, sunlit golden-green at tip
    const leftGrad = ctx.createLinearGradient(centerX - 6, yBase, leftTipX, leftTipY);
    leftGrad.addColorStop(0, `hsl(${greenH - 4}, ${greenS}%, ${greenL - 4}%)`);
    leftGrad.addColorStop(0.7, `hsl(${greenH}, ${greenS}%, ${greenL}%)`);
    leftGrad.addColorStop(1, `hsl(${greenH + 10}, ${greenS + 6}%, ${greenL + 8}%)`);
    ctx.fillStyle = leftGrad;
    ctx.fill();

    // Central vein on leaflet
    ctx.strokeStyle = `hsla(${greenH + 8}, ${greenS - 12}%, ${greenL + 14}%, 0.75)`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(centerX - 6, yBase + 4);
    ctx.lineTo(leftTipX, leftTipY);
    ctx.stroke();
    ctx.restore();

    // Right Leaflet
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(centerX + 6, yBase);
    const rightTipX = centerX + maxBladeWidth;
    const rightTipY = yBase - riseY + (Math.random() - 0.5) * 6;
    ctx.quadraticCurveTo(
      centerX + maxBladeWidth * 0.52,
      yBase - riseY * 0.42,
      rightTipX,
      rightTipY
    );
    ctx.quadraticCurveTo(
      centerX + maxBladeWidth * 0.48,
      yBase + 9 - riseY * 0.35,
      centerX + 6,
      yBase + 8.5
    );
    ctx.closePath();

    const rightGrad = ctx.createLinearGradient(centerX + 6, yBase, rightTipX, rightTipY);
    rightGrad.addColorStop(0, `hsl(${greenH - 4}, ${greenS}%, ${greenL - 4}%)`);
    rightGrad.addColorStop(0.7, `hsl(${greenH}, ${greenS}%, ${greenL}%)`);
    rightGrad.addColorStop(1, `hsl(${greenH + 10}, ${greenS + 6}%, ${greenL + 8}%)`);
    ctx.fillStyle = rightGrad;
    ctx.fill();

    ctx.strokeStyle = `hsla(${greenH + 8}, ${greenS - 12}%, ${greenL + 14}%, 0.75)`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(centerX + 6, yBase + 4);
    ctx.lineTo(rightTipX, rightTipY);
    ctx.stroke();
    ctx.restore();
  }

  // Central Rachis (Batang Pelepah / Midrib)
  const rachisGrad = ctx.createLinearGradient(0, 2048, 0, 120);
  rachisGrad.addColorStop(0, '#86a838');
  rachisGrad.addColorStop(0.4, '#5b8a2a');
  rachisGrad.addColorStop(0.85, '#42681c');
  rachisGrad.addColorStop(1, '#2f4d14');

  ctx.beginPath();
  ctx.moveTo(centerX - 13, 2048);
  ctx.lineTo(centerX - 3, 120);
  ctx.lineTo(centerX + 3, 120);
  ctx.lineTo(centerX + 13, 2048);
  ctx.closePath();
  ctx.fillStyle = rachisGrad;
  ctx.fill();

  // Central highlight line on rachis
  ctx.strokeStyle = 'rgba(235, 255, 165, 0.65)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(centerX, 2048);
  ctx.lineTo(centerX, 120);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  cachedPalmFrondTexture = texture;
  return texture;
}

/**
 * Procedural Senescent / Dry Lower Coconut Palm Frond Texture
 * Lower hanging fronds with golden-amber, olive, and weathered brown tones.
 */
let cachedDryPalmFrondTexture: THREE.CanvasTexture | null = null;
export function createDryPalmFrondTexture(): THREE.CanvasTexture {
  if (cachedDryPalmFrondTexture) return cachedDryPalmFrondTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 1024, 2048);
  const centerX = 512;

  const leafletCount = 130;
  for (let i = 0; i < leafletCount; i++) {
    const t = i / leafletCount;
    const yBase = 220 + t * 1750;

    let maxBladeWidth = 0;
    if (t < 0.12) {
      maxBladeWidth = 100 + (t / 0.12) * 240;
    } else if (t < 0.72) {
      maxBladeWidth = 340 + Math.sin(((t - 0.12) / 0.6) * Math.PI) * 95;
    } else {
      const taper = Math.max(0.0, Math.min(1.0, (t - 0.72) / 0.28));
      maxBladeWidth = 435 * Math.pow(Math.max(0.0, 1.0 - taper), 0.7);
    }

    const riseY = 55 + (1.0 - t) * 75;

    // Golden-amber, olive and dry brown tones
    const hue = 40 + Math.random() * 25; // 40-65 (golden brown to olive)
    const sat = 45 + Math.random() * 20;
    const lit = 28 + (1.0 - t) * 12 + (Math.random() - 0.5) * 6;

    // Left Leaflet
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(centerX - 6, yBase);
    const leftTipX = centerX - maxBladeWidth;
    const leftTipY = yBase - riseY;
    ctx.quadraticCurveTo(centerX - maxBladeWidth * 0.52, yBase - riseY * 0.42, leftTipX, leftTipY);
    ctx.quadraticCurveTo(centerX - maxBladeWidth * 0.48, yBase + 9 - riseY * 0.35, centerX - 6, yBase + 8.5);
    ctx.closePath();
    ctx.fillStyle = `hsl(${hue}, ${sat}%, ${lit}%)`;
    ctx.fill();
    ctx.restore();

    // Right Leaflet
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(centerX + 6, yBase);
    const rightTipX = centerX + maxBladeWidth;
    const rightTipY = yBase - riseY;
    ctx.quadraticCurveTo(centerX + maxBladeWidth * 0.52, yBase - riseY * 0.42, rightTipX, rightTipY);
    ctx.quadraticCurveTo(centerX + maxBladeWidth * 0.48, yBase + 9 - riseY * 0.35, centerX + 6, yBase + 8.5);
    ctx.closePath();
    ctx.fillStyle = `hsl(${hue}, ${sat}%, ${lit}%)`;
    ctx.fill();
    ctx.restore();
  }

  // Central Woody Rachis
  const rachisGrad = ctx.createLinearGradient(0, 2048, 0, 120);
  rachisGrad.addColorStop(0, '#785b30');
  rachisGrad.addColorStop(0.5, '#5e4321');
  rachisGrad.addColorStop(1, '#453017');

  ctx.beginPath();
  ctx.moveTo(centerX - 12, 2048);
  ctx.lineTo(centerX - 3, 120);
  ctx.lineTo(centerX + 3, 120);
  ctx.lineTo(centerX + 12, 2048);
  ctx.closePath();
  ctx.fillStyle = rachisGrad;
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  cachedDryPalmFrondTexture = texture;
  return texture;
}

/**
 * Procedural Young Green Coconut Texture
 */
let cachedCoconutTexture: THREE.CanvasTexture | null = null;
export function createCoconutTexture(): THREE.CanvasTexture {
  if (cachedCoconutTexture) return cachedCoconutTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Gradient of fresh tropical green coconut skin
  const grad = ctx.createRadialGradient(96, 96, 12, 128, 128, 120);
  grad.addColorStop(0, '#8ed046'); // sunlit lime-green highlight
  grad.addColorStop(0.45, '#5fa42e');
  grad.addColorStop(0.8, '#417a20');
  grad.addColorStop(1, '#2c5214'); // dark shaded underside
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle longitudinal shell facets
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    ctx.strokeStyle = 'rgba(160, 215, 80, 0.25)';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(angle) * 110, 128 + Math.sin(angle) * 110);
    ctx.lineTo(128, 128);
    ctx.stroke();
  }

  // Calyx cap at top (where coconut connects to stalk)
  ctx.fillStyle = '#223612';
  ctx.beginPath();
  ctx.arc(128, 36, 24, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  cachedCoconutTexture = texture;
  return texture;
}

/**
 * Procedural Mature Golden-Amber Coconut Texture
 */
let cachedMatureCoconutTexture: THREE.CanvasTexture | null = null;
export function createMatureCoconutTexture(): THREE.CanvasTexture {
  if (cachedMatureCoconutTexture) return cachedMatureCoconutTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createRadialGradient(96, 96, 12, 128, 128, 120);
  grad.addColorStop(0, '#cda142'); // warm golden-amber highlight
  grad.addColorStop(0.45, '#9d7426');
  grad.addColorStop(0.8, '#6c4b17');
  grad.addColorStop(1, '#442d0c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#2a1a09';
  ctx.beginPath();
  ctx.arc(128, 36, 24, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  cachedMatureCoconutTexture = texture;
  return texture;
}

/**
 * Procedural Footprint Stamp Texture
 */
export function createFootprintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 64, 128);

  ctx.fillStyle = 'rgba(125, 80, 40, 0.85)';
  ctx.beginPath();
  ctx.ellipse(32, 95, 13, 19, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(32, 52, 17, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  const toeOffsets = [
    { x: 38, y: 16, r: 5.2 },
    { x: 31, y: 15, r: 4.3 },
    { x: 24, y: 17, r: 3.8 },
    { x: 18, y: 21, r: 3.3 },
    { x: 13, y: 26, r: 2.8 },
  ];
  toeOffsets.forEach((toe) => {
    ctx.beginPath();
    ctx.arc(toe.x, toe.y, toe.r, 0, Math.PI * 2);
    ctx.fill();
  });

  return new THREE.CanvasTexture(canvas);
}

/**
 * Realistic Sunset Sky Dome Shader Material
 */
export function createSunsetSkyShader(): THREE.ShaderMaterial {
  const vertexShader = `
    varying vec3 vWorldPosition;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `;

  const fragmentShader = `
    uniform vec3 sunPosition;
    uniform float time;
    varying vec3 vWorldPosition;
    varying vec2 vUv;

    void main() {
      vec3 dir = normalize(vWorldPosition);
      vec3 sunDir = normalize(sunPosition);

      float y = max(0.0, dir.y);

      // Sunset gradient: golden-orange horizon -> peach-pink -> twilight indigo
      vec3 horizonColor = vec3(1.0, 0.52, 0.20);
      vec3 midColor = vec3(0.95, 0.38, 0.36);
      vec3 zenithColor = vec3(0.16, 0.14, 0.36);

      vec3 sky = mix(horizonColor, midColor, smoothstep(0.0, 0.28, y));
      sky = mix(sky, zenithColor, smoothstep(0.24, 0.85, y));

      // Sun halo and corona
      float cosTheta = dot(dir, sunDir);
      float sunGlow = max(0.0, cosTheta);
      
      vec3 sunColor = vec3(1.0, 0.86, 0.52);
      sky += sunColor * pow(sunGlow, 8.0) * 0.95;
      sky += vec3(1.0, 0.96, 0.8) * pow(sunGlow, 180.0) * 2.2;

      // Soft evening cloud wisps near horizon
      float cloudWave = sin(dir.x * 6.0 + time * 0.02) * cos(dir.z * 5.0) * 0.5 + 0.5;
      float cloudMask = smoothstep(0.04, 0.18, y) * (1.0 - smoothstep(0.18, 0.45, y));
      vec3 cloudLit = vec3(1.0, 0.65, 0.42);
      sky = mix(sky, cloudLit, cloudMask * cloudWave * 0.35);

      if (dir.y < 0.0) {
        sky = mix(horizonColor * 0.85, vec3(0.12, 0.18, 0.26), clamp(-dir.y * 3.0, 0.0, 1.0));
      }

      gl_FragColor = vec4(sky, 1.0);
    }
  `;

  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      sunPosition: { value: new THREE.Vector3(-45, 12, -75) },
      time: { value: 0 },
    },
    side: THREE.BackSide,
    depthWrite: false,
  });
}

/**
 * HIGH-REALISM Dynamic Ocean Water Shader
 * Features:
 * - Natural multi-harmonic Gerstner waves rolling from deep sea towards shore
 * - Analytical shoreline terrain height clamping: wave displacement smoothly attenuates
 *   at the breaker bar so NO wave ever emerges or bursts out of the sand
 * - Realistic coastal swash run-up / surf wash: active thin water sheet that rolls up
 *   the wet sand slope during surge and gracefully retreats, never exceeding dry sand
 * - Reticulated cellular sea foam, crest whitecaps, and creamy surf wash
 * - Sunset sky Fresnel mirror reflection and radiant golden sun specular glint
 */
export function createRealisticOceanShader(): THREE.ShaderMaterial {
  const vertexShader = `
    uniform float time;
    varying vec3 vWorldPosition;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying float vWaveHeight;
    varying float vEffZ;
    varying float vSwashReach;
    varying float vSandY;
    varying float vSurgeProgress;

    // Gerstner wave function moving towards shoreline (+Z direction)
    vec3 gerstnerWave(vec2 p, vec2 dir, float steepness, float wavelength, float speed) {
      float k = 6.2831853 / wavelength;
      float f = k * (dot(dir, p) - speed * time);
      float a = steepness / k;

      return vec3(
        dir.x * (a * cos(f)),
        a * sin(f),
        dir.y * (a * cos(f))
      );
    }

    // Exact sand elevation formula matching BeachScene 400m terrain
    float getSandY(float x, float zEff) {
      if (zEff < -12.0) {
        return max(-3.0, (zEff + 12.0) * 0.16);
      }
      float t = (zEff + 12.0) / 50.0;
      float y = pow(t, 1.45) * 2.8;
      y += sin(x * 0.06) * cos(zEff * 0.12) * 0.45;
      y += sin(x * 0.15 + zEff * 0.15) * 0.1;
      return y;
    }

    void main() {
      vUv = uv;
      vec3 pos = position;
      vec4 worldPos = modelMatrix * vec4(pos, 1.0);

      // Natural gentle curving bay along the 400-meter coastline
      float shoreCurve = sin(worldPos.x * 0.015) * 3.5 + cos(worldPos.x * 0.008) * 2.0;
      float effZ = worldPos.z - shoreCurve;

      // 4 Harmonious Gerstner Wave trains with gentle, calm amplitude
      vec3 w1 = gerstnerWave(worldPos.xz, normalize(vec2(0.06, 0.998)), 0.024, 16.0, 1.05);
      vec3 w2 = gerstnerWave(worldPos.xz, normalize(vec2(-0.16, 0.987)), 0.018, 8.5, 1.45);
      vec3 w3 = gerstnerWave(worldPos.xz, normalize(vec2(0.22, 0.975)), 0.010, 4.2, 1.95);
      vec3 w4 = gerstnerWave(worldPos.xz, normalize(vec2(-0.06, 0.998)), 0.006, 2.0, 2.45);

      vec3 totalWave = w1 + w2 + w3 + w4;

      // In deep water (effZ < -24.0), gentle open-ocean waves roll naturally.
      // As waves near the shore bar, cyclic open-ocean displacement attenuates smoothly.
      float oceanWaveFade = smoothstep(-14.0, -17.5, effZ);
      vec3 oceanWave = totalWave * oceanWaveFade;

      // Base sea level rests at half the height of the bridge/pier pillars (y = -0.38)
      // Pier walkway is at y = 0.6, pilings extend down to y = -1.5 (center y = -0.4).
      // At y = -0.38, water covers half the height of the pilings, with half exposed above water.
      float seaLevel = -0.38;

      // Natural rhythmic ocean wave swell surge (7.8s cycle)
      float swellPeriod = time * 0.65 - worldPos.x * 0.032;
      float surge1 = sin(swellPeriod);
      float surge2 = sin(swellPeriod * 0.45 + 1.3) * 0.35;
      float swellCycle = (surge1 + surge2) / 1.35;
      float surgeProgress = smoothstep(-0.4, 0.75, swellCycle);

      // Swash forward reach on sand slope:
      // Minimum reach (low tide retreat) is effZ = -15.4
      // Maximum surge reach is effZ = -12.2 (on wet shoreline sand, never reaching dry dunes)
      float swashReach = -15.4 + surgeProgress * 3.2;

      float sandElevation = getSandY(worldPos.x, effZ);
      float waterY = seaLevel + oceanWave.y;

      // Swash Zone (effZ > -16.5): active water sheet on wet sand
      if (effZ > -16.5) {
        if (effZ <= swashReach) {
          float distToFront = max(0.0, swashReach - effZ);
          // Very thin water film (0.6cm - 1.6cm) that hugs the wet sand gently without protruding
          float film = smoothstep(0.0, 0.55, distToFront) * (0.006 + 0.010 * surgeProgress);
          film = min(film, 0.016);
          float swashWaterY = sandElevation + film;

          float blend = smoothstep(-16.5, -14.2, effZ);
          waterY = mix(seaLevel + oceanWave.y, swashWaterY, blend);
          // STRICT SAFETY CLAMP: Water height can NEVER exceed sand + film
          waterY = min(waterY, sandElevation + film);
        } else {
          // Past the current swash reach (dry sand): water is strictly recessed beneath the sand
          waterY = sandElevation - 0.25;
        }
      }

      pos.y = waterY;
      pos.x += oceanWave.x * 0.25;
      pos.z += oceanWave.z * 0.25;

      vWaveHeight = totalWave.y;
      vEffZ = effZ;
      vSwashReach = swashReach;
      vSandY = sandElevation;
      vSurgeProgress = surgeProgress;

      // Normal computation with wave slope & shore gradient
      vec3 d1 = vec3(1.0, oceanWave.y * 1.8, 0.0);
      vec3 d2 = vec3(0.0, oceanWave.y * 1.8, 1.0);
      vNormal = normalize(cross(d2, d1));

      vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `;

  const fragmentShader = `
    uniform vec3 sunPosition;
    uniform vec3 eyePosition;
    uniform float time;
    varying vec3 vWorldPosition;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying float vWaveHeight;
    varying float vEffZ;
    varying float vSwashReach;
    varying float vSandY;
    varying float vSurgeProgress;

    void main() {
      // 1. ABSOLUTE ZERO CLIPPING GUARANTEE:
      // Discard any water pixel that is past the swash surge line!
      // This guarantees that absolutely NO water ever pops up, clips, or emerges from dry sand.
      if (vEffZ >= vSwashReach) {
        discard;
      }

      vec3 viewDir = normalize(eyePosition - vWorldPosition);
      vec3 sunDir = normalize(sunPosition - vWorldPosition);

      // Micro ripples animated on water surface
      vec2 rippleCoord = vWorldPosition.xz * 1.5 + vec2(sin(time * 0.85), cos(time * 0.65)) * 0.28;
      float ripple = (sin(rippleCoord.x * 5.5 + time * 2.4) * cos(rippleCoord.y * 5.5 + time * 1.9)) * 0.045;
      vec3 norm = normalize(vNormal + vec3(ripple * 0.8, 0.0, ripple));

      // Realistic Fresnel reflectance (Schlick approximation)
      float fresnel = pow(1.0 - max(0.0, dot(viewDir, norm)), 3.5);

      // Realistic Oceanic Palette:
      // Deep ocean: rich sapphire / marine teal
      vec3 deepOcean = vec3(0.02, 0.14, 0.24);
      // Mid ocean: translucent tropical turquoise
      vec3 midOcean = vec3(0.05, 0.38, 0.44);
      // Shallow shore water: crystal golden-tinted clear aqua
      vec3 shallowWater = vec3(0.20, 0.54, 0.56);
      // Wet sand wash film: warm luminous water taking on wet sand color
      vec3 swashWater = vec3(0.55, 0.46, 0.34);

      // Color transition from deep sea to shore
      float depthGradient = clamp((vWorldPosition.z + 45.0) / 34.0, 0.0, 1.0);
      vec3 waterBody = mix(deepOcean, midOcean, depthGradient);
      waterBody = mix(waterBody, shallowWater, smoothstep(-19.0, -14.5, vEffZ));
      waterBody = mix(waterBody, swashWater, smoothstep(-15.0, -12.2, vEffZ) * 0.65);

      // Sunset Sky Golden Reflection on water surface
      vec3 sunsetSkyReflect = vec3(1.0, 0.58, 0.26);
      vec3 finalWater = mix(waterBody, sunsetSkyReflect, fresnel * 0.78);

      // Radiant Golden Sun Specular Corridor
      vec3 halfVec = normalize(sunDir + viewDir);
      float spec = pow(max(0.0, dot(norm, halfVec)), 95.0);
      vec3 sunSpecular = vec3(1.0, 0.92, 0.68) * spec * 3.6;

      // 1. Gentle Ocean Crest Foam (Whitecaps on wave crests)
      float crestFoam = smoothstep(0.045, 0.085, vWaveHeight) * 0.45;

      // 2. Shoreline Swash Foam Line & Bubbles (Buih Ombak Tepi Pantai)
      float distToFront = max(0.0, vSwashReach - vEffZ);
      
      // Crisp leading edge foam crest
      float edgeFoam = (1.0 - smoothstep(0.0, 0.55, distToFront)) * 1.6;
      
      // Reticulated cellular bubble web behind the wave front
      float foamCells = sin(vWorldPosition.x * 4.2 + time * 1.2) * cos(vWorldPosition.z * 4.6 - time * 0.9) * 0.5 + 0.5;
      foamCells += sin(vWorldPosition.x * 9.5) * cos(vWorldPosition.z * 9.0) * 0.25;
      foamCells = smoothstep(0.35, 0.85, foamCells);
      
      float trailFoam = smoothstep(0.1, 1.8, distToFront) * (1.0 - smoothstep(1.8, 3.8, distToFront)) * foamCells * 0.9;
      float totalFoam = clamp(crestFoam + edgeFoam + trailFoam, 0.0, 1.0);

      vec3 foamColor = vec3(0.98, 0.96, 0.92); // Warm creamy white foam
      finalWater = mix(finalWater, foamColor, totalFoam * 0.95);
      finalWater += sunSpecular;

      // Depth transparency: very transparent at the leading edge to blend invisibly with wet sand
      float edgeFade = smoothstep(0.0, 0.35, distToFront);
      float alpha = clamp(0.65 + (1.0 - smoothstep(-15.5, -12.0, vEffZ)) * 0.32, 0.45, 0.96);
      alpha *= edgeFade;

      gl_FragColor = vec4(finalWater, alpha);
    }
  `;

  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      sunPosition: { value: new THREE.Vector3(-45, 12, -75) },
      eyePosition: { value: new THREE.Vector3(0, 1.6, 10) },
      time: { value: 0 },
    },
    transparent: true,
    depthWrite: true,
  });
}

// Keep createOceanShader alias for backward compatibility
export const createOceanShader = createRealisticOceanShader;

/**
 * Creates a high-realism curved coconut palm trunk geometry along a 3D Catmull-Rom curve
 * with physical leaf-scar rings, bulbous root flare base, organic cross-section,
 * continuous smooth Frenet normals, and vertical UV tiling for horizontal trunk ring scars.
 */
function createTaperedTrunkGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number = 48,
  radialSegments: number = 16,
  radiusBase: number = 0.38,
  radiusTop: number = 0.16
): THREE.BufferGeometry {
  const points = curve.getPoints(tubularSegments);
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const vertices: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const pt = points[i];
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Smooth botanical taper from base to crown
    let r = THREE.MathUtils.lerp(radiusBase, radiusTop, t);

    // Bulbous Root Flare (Bole) at bottom (t < 0.16) anchoring into beach sand
    if (t < 0.16) {
      const flare = Math.pow(Math.max(0.0, 1.0 - t / 0.16), 2.2) * 0.16;
      r += flare;
    }

    // Physical 3D horizontal leaf-scar growth rings (cincin bekas pelepah)
    // Creates authentic geometric ridges along the trunk that catch sunlight and cast shadows
    const ringBump = Math.sin(t * Math.PI * 34.0) * (0.014 * (1.0 - t * 0.35));
    r += ringBump;

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = Math.cos(theta);

      // Subtle organic cross-section irregularity (not a dead-perfect plastic cylinder)
      const organicRadius = r * (1.0 + Math.sin(theta * 3.0 + t * 4.0) * 0.025);

      const nx = cos * (N?.x || 0) + sin * (B?.x || 0);
      const ny = cos * (N?.y || 0) + sin * (B?.y || 0);
      const nz = cos * (N?.z || 0) + sin * (B?.z || 0);

      const vx = Number.isFinite(pt.x + nx * organicRadius) ? pt.x + nx * organicRadius : pt.x;
      const vy = Number.isFinite(pt.y + ny * organicRadius) ? pt.y + ny * organicRadius : pt.y;
      const vz = Number.isFinite(pt.z + nz * organicRadius) ? pt.z + nz * organicRadius : pt.z;

      vertices.push(vx, vy, vz);
      normals.push(Number.isFinite(nx) ? nx : 0, Number.isFinite(ny) ? ny : 1, Number.isFinite(nz) ? nz : 0);
      // U wraps around (0-1), V tiles 16 times vertically for horizontal leaf-scar rings
      uvs.push(u, t * 16);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + (j + 1);
      const d = i * (radialSegments + 1) + (j + 1);

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setIndex(indices);
  geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeBoundingSphere();
  return geom;
}

/**
 * Creates a single 3D Pinnate Palm Frond with arched spine, V-groove leaflets,
 * helical droop torsion under gravity, and central physical rachis midrib tube.
 */
function createPinnateFrondMesh(
  frondLength: number,
  droopAngle: number,
  tier: number, // 0 = emerging/upright, 1 = mid spreading, 2 = cascading drooping, 3 = dry skirt
  frondMat: THREE.Material
): THREE.Group {
  const frondGroup = new THREE.Group();

  // 18 longitudinal ribbon segments along length
  const segments = 18;
  const vertices: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Width envelope of frond: slender at base, widest at ~45% length, tapering to a sharp tip
  const maxWidth = 0.92 * (frondLength / 4.4);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments; // 0 at base, 1 at tip

    // Curvature along length: arch up gracefully at crown, then droop down naturally towards ground
    const archFactor = tier === 0 ? 0.35 : tier === 1 ? 0.25 : tier === 2 ? 0.15 : 0.08;
    const droopFactor = tier === 0 ? 0.55 : tier === 1 ? 0.75 : tier === 2 ? 0.95 : 1.15;

    const spineY =
      Math.sin(t * Math.PI * 0.68) * (archFactor * frondLength) -
      Math.pow(Math.max(0.0, t), 2.2) * (droopFactor * frondLength);
    const spineZ = t * frondLength;

    // Width envelope
    let w = 0.06;
    if (t < 0.12) {
      w = 0.18 + (t / 0.12) * (maxWidth - 0.18);
    } else {
      const taperProgress = Math.max(0.0, Math.min(1.0, (t - 0.12) / 0.88));
      w = maxWidth * Math.pow(Math.max(0.0, 1.0 - taperProgress), 0.68);
    }
    w = Math.max(0.005, Number.isFinite(w) ? w : 0.005);

    // Deep Inverted-V profile: center spine is highest, left/right wing tips dip downward
    const dip = w * 0.22;

    // Helical torsion: as frond extends and droops, leaflets gently rotate under gravity
    const twistAngle = t * 0.25;
    const cosT = Math.cos(twistAngle);
    const sinT = Math.sin(twistAngle);

    const safeSpineY = Number.isFinite(spineY) ? spineY : 0;
    const safeSpineZ = Number.isFinite(spineZ) ? spineZ : 0;
    const safeDip = Number.isFinite(dip) ? dip : 0;
    const halfW = w * 0.5;

    // Vertex 0: Left wing tip (U = 0.0)
    const lx = -halfW * cosT;
    const ly = safeSpineY - safeDip + (-halfW * sinT * 0.4);
    vertices.push(lx, ly, safeSpineZ);
    normals.push(-0.35, 0.9, -0.15);
    uvs.push(0.0, 1.0 - t);

    // Vertex 1: Center spine (U = 0.5)
    vertices.push(0.0, safeSpineY, safeSpineZ);
    normals.push(0.0, 1.0, 0.0);
    uvs.push(0.5, 1.0 - t);

    // Vertex 2: Right wing tip (U = 1.0)
    const rx = halfW * cosT;
    const ry = safeSpineY - safeDip - (halfW * sinT * 0.4);
    vertices.push(rx, ry, safeSpineZ);
    normals.push(0.35, 0.9, -0.15);
    uvs.push(1.0, 1.0 - t);
  }

  for (let i = 0; i < segments; i++) {
    const rowA = i * 3;
    const rowB = (i + 1) * 3;

    // Left quad
    indices.push(rowA, rowB, rowA + 1);
    indices.push(rowA + 1, rowB, rowB + 1);

    // Right quad
    indices.push(rowA + 1, rowB + 1, rowA + 2);
    indices.push(rowA + 2, rowB + 1, rowB + 2);
  }

  const ribbonGeom = new THREE.BufferGeometry();
  ribbonGeom.setIndex(indices);
  ribbonGeom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  ribbonGeom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  ribbonGeom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  ribbonGeom.computeBoundingSphere();

  const ribbonMesh = new THREE.Mesh(ribbonGeom, frondMat);
  ribbonMesh.castShadow = true;
  ribbonMesh.receiveShadow = true;
  frondGroup.add(ribbonMesh);

  // Central physical 3D rachis (stem) tube along spine
  const spineCurvePoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const archFactor = tier === 0 ? 0.35 : tier === 1 ? 0.25 : tier === 2 ? 0.15 : 0.08;
    const droopFactor = tier === 0 ? 0.55 : tier === 1 ? 0.75 : tier === 2 ? 0.95 : 1.15;
    const y =
      Math.sin(t * Math.PI * 0.68) * (archFactor * frondLength) -
      Math.pow(Math.max(0.0, t), 2.2) * (droopFactor * frondLength);
    const z = t * frondLength;
    spineCurvePoints.push(new THREE.Vector3(0, Number.isFinite(y) ? y : 0, z));
  }
  const spineCurve = new THREE.CatmullRomCurve3(spineCurvePoints);
  const spineGeom = new THREE.TubeGeometry(spineCurve, 14, 0.024, 6, false);
  const spineColor =
    tier === 0
      ? 0x6e9a34 // vibrant fresh green
      : tier === 1
      ? 0x547c28 // rich mature green
      : tier === 2
      ? 0x486420 // olive green
      : 0x6e522a; // dried golden brown
  const spineMat = new THREE.MeshStandardMaterial({
    color: spineColor,
    roughness: 0.68,
  });
  const spineMesh = new THREE.Mesh(spineGeom, spineMat);
  spineMesh.castShadow = true;
  frondGroup.add(spineMesh);

  frondGroup.rotation.order = 'YXZ';
  frondGroup.userData.baseDroop = droopAngle;
  frondGroup.userData.baseRoll = 0;
  frondGroup.userData.tier = tier;

  return frondGroup;
}

/**
 * HIGH-REALISM Coconut Palm Tree (Cocos nucifera)
 * Accurately models a wild tropical coastal coconut palm:
 * - Graceful curved trunk with physical leaf-scar rings & flared bulbous root base
 * - Weathered brown bark with highlighted ring rims and fibrous grain
 * - Multi-tier lush 360-degree crown of 32 pinnate fronds across 4 organic tiers:
 *   (Emerging Spear, Upper Canopy, Cascading Droop, and Senescent Dried Skirt)
 * - Two distinct bunches of young green & mature golden-amber coconuts on branching stalks
 * - Inflorescence spathes (mayang kelapa) peeking between leaf axils
 * - Crownshaft fibrous husk collar (sabut kelapa)
 * - Grounded root flare anchored into the sand dune contour
 * - Natural oceanic breeze wind animation
 */
export function createRealisticPalmTree(
  heightScale: number = 1.0,
  leanAmount: number = 2.0,
  leanAngleRad: number = 0.0
): THREE.Group {
  const treeGroup = new THREE.Group();
  treeGroup.name = 'RealisticPalmTree';

  // 1. Curved Tapering Trunk (Catmull-Rom Curve with natural graceful arch)
  const baseHeight = 8.6 * heightScale;
  const curvePoints: THREE.Vector3[] = [];

  // P0: Base anchored firmly at sand
  curvePoints.push(new THREE.Vector3(0, 0, 0));

  // P1: Lower trunk rising with gentle lean
  const p1x = Math.cos(leanAngleRad) * (leanAmount * 0.28);
  const p1z = Math.sin(leanAngleRad) * (leanAmount * 0.28);
  curvePoints.push(new THREE.Vector3(p1x, baseHeight * 0.28, p1z));

  // P2: Mid trunk gracefully arching outwards towards light/sea
  const p2x = Math.cos(leanAngleRad) * (leanAmount * 0.78);
  const p2z = Math.sin(leanAngleRad) * (leanAmount * 0.78);
  curvePoints.push(new THREE.Vector3(p2x, baseHeight * 0.65, p2z));

  // P3: Upper neck curving slightly back towards vertical for a balanced crown
  const p3x = Math.cos(leanAngleRad) * leanAmount;
  const p3z = Math.sin(leanAngleRad) * leanAmount;
  curvePoints.push(new THREE.Vector3(p3x, baseHeight, p3z));

  const trunkCurve = new THREE.CatmullRomCurve3(curvePoints);
  const trunkGeom = createTaperedTrunkGeometry(
    trunkCurve,
    48,
    16,
    0.38 * heightScale,
    0.17 * heightScale
  );

  const barkTex = createPalmBarkTexture();
  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    color: 0x625244,
    roughness: 0.86,
    metalness: 0.04,
    bumpMap: barkTex,
    bumpScale: 0.05,
  });

  const trunkMesh = new THREE.Mesh(trunkGeom, trunkMat);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  treeGroup.add(trunkMesh);

  // 2. Crown & Feathery Pinnate Palm Fronds (32 Fronds across 4 Tiers)
  const crownPos = curvePoints[curvePoints.length - 1];
  const crownGroup = new THREE.Group();
  crownGroup.position.copy(crownPos);
  treeGroup.add(crownGroup);

  const frondTex = createPalmFrondTexture();
  const dryFrondTex = createDryPalmFrondTexture();

  const frondMat = new THREE.MeshStandardMaterial({
    map: frondTex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.50,
    metalness: 0.05,
    shadowSide: THREE.DoubleSide,
  });

  const dryFrondMat = new THREE.MeshStandardMaterial({
    map: dryFrondTex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.04,
    shadowSide: THREE.DoubleSide,
  });

  const frondList: THREE.Group[] = [];

  // Multi-tier arrangement of 32 fronds drooping gracefully downwards in all 360 degrees:
  // Tier 0: 7 emerging canopy fronds (arches high, gentle natural droop)
  // Tier 1: 11 mature spreading fronds (broad outward canopy reach, cascading tips)
  // Tier 2: 9 cascading drooping fronds (droops down naturally around trunk)
  // Tier 3: 5 hanging dry skirt fronds (hangs downward around lower trunk)
  const tierConfigs = [
    { count: 7,  pitchBase: -0.15, lengthMult: 0.88, tierId: 0, mat: frondMat },
    { count: 11, pitchBase:  0.05, lengthMult: 1.08, tierId: 1, mat: frondMat },
    { count: 9,  pitchBase:  0.22, lengthMult: 1.00, tierId: 2, mat: frondMat },
    { count: 5,  pitchBase:  0.38, lengthMult: 0.90, tierId: 3, mat: dryFrondMat },
  ];

  let frondIndex = 0;
  tierConfigs.forEach((cfg) => {
    for (let i = 0; i < cfg.count; i++) {
      const angle =
        (i / cfg.count) * Math.PI * 2 +
        (cfg.tierId * 0.42) +
        (Math.random() - 0.5) * 0.18;
      const droop = cfg.pitchBase + (Math.random() - 0.5) * 0.12;
      const length = 4.4 * heightScale * cfg.lengthMult;

      const frond = createPinnateFrondMesh(length, droop, cfg.tierId, cfg.mat);
      frond.rotation.order = 'YXZ';
      frond.rotation.y = angle;
      frond.rotation.x = droop;

      crownGroup.add(frond);
      frondList.push(frond);
      frondIndex++;
    }
  });

  // Crownshaft fibrous husk collar at base of crown (fibrous leaf bases / sabut)
  const huskGeom = new THREE.CylinderGeometry(0.18 * heightScale, 0.24 * heightScale, 0.42 * heightScale, 14);
  const huskMat = new THREE.MeshStandardMaterial({
    color: 0x3e2c1e,
    roughness: 0.95,
  });
  const huskMesh = new THREE.Mesh(huskGeom, huskMat);
  huskMesh.position.y = -0.18 * heightScale;
  huskMesh.castShadow = true;
  crownGroup.add(huskMesh);

  // 3. Realistic Coconuts & Woody Stalk Clusters (Mayang & Tandan Buah Kelapa)
  const coconutsGroup = new THREE.Group();
  crownGroup.add(coconutsGroup);

  const greenCoconutTex = createCoconutTexture();
  const matureCoconutTex = createMatureCoconutTexture();

  const greenMat = new THREE.MeshStandardMaterial({
    map: greenCoconutTex,
    roughness: 0.38,
    metalness: 0.08,
  });

  const matureMat = new THREE.MeshStandardMaterial({
    map: matureCoconutTex,
    roughness: 0.45,
    metalness: 0.06,
  });

  const calyxMat = new THREE.MeshStandardMaterial({
    color: 0x263814,
    roughness: 0.85,
  });

  const stalkMat = new THREE.MeshStandardMaterial({
    color: 0x4d3822,
    roughness: 0.88,
  });

  // Botanical slightly-triangular ovoid coconut shape
  const coconutBaseGeom = new THREE.SphereGeometry(0.18 * heightScale, 14, 12);
  coconutBaseGeom.scale(1.0, 1.28, 0.94);
  const cPos = coconutBaseGeom.attributes.position;
  for (let cp = 0; cp < cPos.count; cp++) {
    const cy = cPos.getY(cp);
    if (cy < 0) {
      const taper = 1.0 + cy * 0.34;
      cPos.setX(cp, cPos.getX(cp) * taper);
      cPos.setZ(cp, cPos.getZ(cp) * taper);
    }
  }
  coconutBaseGeom.computeVertexNormals();

  const calyxGeom = new THREE.ConeGeometry(0.065 * heightScale, 0.035 * heightScale, 6);
  calyxGeom.rotateX(Math.PI);

  // Two distinct bunches (young green bunch + mature amber bunch)
  const bunches = [
    { count: 6, angleBase: 0.4,  mat: greenMat,  dist: 0.22, yOff: -0.12 },
    { count: 5, angleBase: 3.5,  mat: matureMat, dist: 0.24, yOff: -0.16 },
  ];

  bunches.forEach((bunch) => {
    // Woody cluster stalk (tangkai mayang)
    const stalkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.05, 0),
      new THREE.Vector3(Math.cos(bunch.angleBase) * 0.14, bunch.yOff + 0.05, Math.sin(bunch.angleBase) * 0.14),
      new THREE.Vector3(Math.cos(bunch.angleBase) * bunch.dist, bunch.yOff, Math.sin(bunch.angleBase) * bunch.dist),
    ]);
    const stalkGeom = new THREE.TubeGeometry(stalkCurve, 8, 0.02 * heightScale, 6, false);
    const stalkMesh = new THREE.Mesh(stalkGeom, stalkMat);
    stalkMesh.castShadow = true;
    coconutsGroup.add(stalkMesh);

    for (let i = 0; i < bunch.count; i++) {
      const nutItem = new THREE.Group();
      const clusterAngle = bunch.angleBase + (i - (bunch.count - 1) / 2) * 0.38 + (Math.random() - 0.5) * 0.15;
      const nutDist = bunch.dist + (Math.random() - 0.5) * 0.08;
      const nutY = bunch.yOff - (i % 3) * 0.09;

      nutItem.position.set(
        Math.cos(clusterAngle) * nutDist,
        nutY,
        Math.sin(clusterAngle) * nutDist
      );

      nutItem.rotation.set(
        0.45 + (Math.random() - 0.5) * 0.3,
        clusterAngle + Math.PI,
        (Math.random() - 0.5) * 0.4
      );

      const nutScale = 0.94 + Math.random() * 0.20;
      nutItem.scale.set(nutScale, nutScale, nutScale);

      const nutMesh = new THREE.Mesh(coconutBaseGeom, bunch.mat);
      nutMesh.castShadow = true;
      nutMesh.receiveShadow = true;
      nutItem.add(nutMesh);

      const calyxMesh = new THREE.Mesh(calyxGeom, calyxMat);
      calyxMesh.position.y = 0.22 * heightScale;
      nutItem.add(calyxMesh);

      coconutsGroup.add(nutItem);
    }
  });

  // Emerging floral spathes (mayang kelapa) nestled in crown
  for (let s = 0; s < 2; s++) {
    const spatheAngle = 1.8 + s * 3.1;
    const spatheGeom = new THREE.ConeGeometry(0.045 * heightScale, 0.45 * heightScale, 6);
    spatheGeom.scale(1.0, 1.0, 0.45);
    const spatheMat = new THREE.MeshStandardMaterial({
      color: 0x8a703b,
      roughness: 0.85,
    });
    const spatheMesh = new THREE.Mesh(spatheGeom, spatheMat);
    spatheMesh.position.set(
      Math.cos(spatheAngle) * 0.18,
      -0.08,
      Math.sin(spatheAngle) * 0.18
    );
    spatheMesh.rotation.set(0.65, spatheAngle, 0.2);
    crownGroup.add(spatheMesh);
  }

  // 4. Natural Flared Root Bole Anchoring into Sand
  const sandTex = createSandTexture();
  const sandMoundMat = new THREE.MeshStandardMaterial({
    map: sandTex,
    roughness: 0.82,
    metalness: 0.04,
  });

  const moundGeom = new THREE.CylinderGeometry(
    0.45 * heightScale,
    1.45 * heightScale,
    0.20 * heightScale,
    16
  );
  const moundMesh = new THREE.Mesh(moundGeom, sandMoundMat);
  moundMesh.position.y = 0.06 * heightScale;
  moundMesh.receiveShadow = true;
  treeGroup.add(moundMesh);

  // 5. Physics-Based Wind Animation Rig
  treeGroup.userData.crown = crownGroup;
  treeGroup.userData.fronds = frondList;
  treeGroup.userData.trunk = trunkMesh;
  treeGroup.userData.updateWind = (time: number, windStrength: number = 1.0) => {
    // Gentle natural trunk sway with high inertia
    const swayTrunk = Math.sin(time * 0.95 + leanAngleRad) * 0.016 * windStrength;
    trunkMesh.rotation.z = swayTrunk;

    // Crown rotation in ocean breeze
    crownGroup.rotation.z =
      Math.sin(time * 1.25 + leanAngleRad * 1.4) * 0.028 * windStrength;
    crownGroup.rotation.x =
      Math.cos(time * 1.05 + leanAngleRad) * 0.020 * windStrength;

    // Tier-dependent frond oscillation
    frondList.forEach((frond, idx) => {
      const tier = frond.userData.tier || 0;
      const speed = tier === 0 ? 2.6 : tier === 1 ? 1.8 : 1.3;
      const amp = tier === 0 ? 0.045 : tier === 1 ? 0.038 : 0.025;

      const flutter = Math.sin(time * speed + idx * 0.52) * amp * windStrength;
      const droopWave = Math.cos(time * (speed * 0.75) + idx * 0.70) * (amp * 0.7) * windStrength;

      frond.rotation.x = frond.userData.baseDroop + droopWave;
      frond.rotation.z = frond.userData.baseRoll + flutter;
    });
  };

  return treeGroup;
}

// Keep createPalmTree alias for backward compatibility
export const createPalmTree = () =>
  createRealisticPalmTree(1.0, 2.0, Math.random() * Math.PI * 2);

/**
 * ========================================================================
 * 20 DISTINCT PROCEDURAL SEASHELL 3D MODELS
 * Each species has custom geometries, curves, materials, and textures
 * ========================================================================
 */

// 1. Kerang Putih (White Clam / Remis Pesisir)
export function createWhiteClamMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.SphereGeometry(0.12 * scale, 20, 16);
  geom.scale(1.25, 0.42, 0.95);
  // Flatten back hinge
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    if (z < 0) pos.setZ(i, z * 0.7);
  }
  geom.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.38,
    metalness: 0.05,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}

// 2. Kerang Spiral (Turritella / Long Tower Spiral Shell)
export function createLongSpiralShellMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const whorlCount = 7;
  for (let i = 0; i < whorlCount; i++) {
    const t = i / whorlCount;
    const r = (0.09 - t * 0.075) * scale;
    const h = (0.05 - t * 0.02) * scale;
    const geom = new THREE.CylinderGeometry(r * 0.7, r, h, 14);
    const mat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0xd7ccc8 : 0xbcaaa4,
      roughness: 0.45,
    });
    const whorl = new THREE.Mesh(geom, mat);
    whorl.position.y = (i * 0.038) * scale;
    whorl.rotation.y = i * 0.8;
    whorl.castShadow = true;
    group.add(whorl);
  }
  group.rotation.z = Math.PI / 2.3;
  return group;
}

// 3. Kerang Cokelat (Brown Cockle / Thick Ribbed Clam)
export function createBrownCockleMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.SphereGeometry(0.13 * scale, 24, 18);
  geom.scale(1.1, 0.65, 0.9);
  // Add pronounced radial ribs
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(x, z);
    const rib = Math.sin(angle * 14.0) * 0.012 * scale;
    pos.setX(i, x + rib * Math.cos(angle));
    pos.setZ(i, z + rib * Math.sin(angle));
  }
  geom.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0x8d6e63,
    roughness: 0.55,
    metalness: 0.08,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);
  return group;
}

// 4. Kerang Bergaris (Banded Sunset Clam)
export function createBandedClamMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.CylinderGeometry(0.12 * scale, 0.04 * scale, 0.04 * scale, 20);
  geom.scale(1.2, 1.0, 0.85);

  // Concentric ridges
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const r = Math.hypot(pos.getX(i), pos.getZ(i));
    const ridge = Math.sin(r * 50.0) * 0.006 * scale;
    pos.setY(i, y + ridge);
  }
  geom.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xbcaaa4,
    roughness: 0.42,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);
  return group;
}

// 5. Kerang Merah Muda (Pink Tellin / Rose Petal Shell)
export function createPinkTellinMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.SphereGeometry(0.13 * scale, 18, 14);
  geom.scale(1.4, 0.28, 0.8);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf48fb1,
    roughness: 0.28,
    metalness: 0.12,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);
  return group;
}

// 6. Kerang Kipas (Fan Scallop / Pecten)
export function createScallopShellMesh(scale: number = 1.0, colorHex: number = 0xff9800): THREE.Group {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  const segments = 20;
  const radius = 0.14 * scale;

  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 0.75 + Math.PI * 0.125;
    const r = radius * (1.0 + Math.sin(theta * 8.0) * 0.14);
    const x = Math.cos(theta) * r;
    const y = Math.sin(theta) * r;
    shape.lineTo(x, y);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024 * scale,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.012 * scale,
    bevelThickness: 0.018 * scale,
  });
  geom.rotateX(Math.PI / 2);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.35,
    metalness: 0.1,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);

  // Left & right hinge ears
  const earGeom = new THREE.BoxGeometry(0.04 * scale, 0.015 * scale, 0.05 * scale);
  const earLeft = new THREE.Mesh(earGeom, mat);
  earLeft.position.set(-0.06 * scale, 0.01 * scale, -0.02 * scale);
  const earRight = new THREE.Mesh(earGeom, mat);
  earRight.position.set(0.06 * scale, 0.01 * scale, -0.02 * scale);
  group.add(earLeft, earRight);

  return group;
}

// 7. Kerang Mutiara (Pearl Oyster with iridescent nacre & pearl)
export function createPearlOysterMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();

  // Bottom Shell
  const bGeom = new THREE.SphereGeometry(0.13 * scale, 18, 14);
  bGeom.scale(1.2, 0.35, 1.0);
  const bMat = new THREE.MeshStandardMaterial({
    color: 0x90a4ae,
    roughness: 0.65,
  });
  const bMesh = new THREE.Mesh(bGeom, bMat);
  bMesh.castShadow = true;
  group.add(bMesh);

  // Iridescent Nacre Lining
  const nacreGeom = new THREE.SphereGeometry(0.122 * scale, 16, 12);
  nacreGeom.scale(1.15, 0.28, 0.95);
  const nacreMat = new THREE.MeshPhysicalMaterial({
    color: 0xe1bee7,
    roughness: 0.15,
    metalness: 0.25,
    transmission: 0.2,
    ior: 1.45,
  });
  const nacreMesh = new THREE.Mesh(nacreGeom, nacreMat);
  nacreMesh.position.y = 0.01 * scale;
  group.add(nacreMesh);

  // Glistening White Pearl
  const pearlGeom = new THREE.SphereGeometry(0.038 * scale, 18, 18);
  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.1,
    metalness: 0.3,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });
  const pearlMesh = new THREE.Mesh(pearlGeom, pearlMat);
  pearlMesh.position.set(0, 0.045 * scale, 0.01 * scale);
  pearlMesh.castShadow = true;
  group.add(pearlMesh);

  // Partially Open Top Shell
  const tMesh = new THREE.Mesh(bGeom, bMat);
  tMesh.position.set(0, 0.035 * scale, -0.02 * scale);
  tMesh.rotation.x = -Math.PI * 0.15;
  tMesh.castShadow = true;
  group.add(tMesh);

  return group;
}

// 8. Kerang Loreng (Tiger Cone Shell)
export function createTigerConeMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const coneGeom = new THREE.ConeGeometry(0.08 * scale, 0.24 * scale, 16);
  coneGeom.rotateX(Math.PI / 2);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xe0a96d,
    roughness: 0.25,
    metalness: 0.1,
  });
  const mesh = new THREE.Mesh(coneGeom, mat);
  mesh.castShadow = true;
  group.add(mesh);

  // Distinct stripes / banding
  for (let s = 0; s < 4; s++) {
    const bandGeom = new THREE.TorusGeometry((0.075 - s * 0.016) * scale, 0.008 * scale, 8, 16);
    bandGeom.rotateX(Math.PI / 2);
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.3 });
    const band = new THREE.Mesh(bandGeom, bandMat);
    band.position.z = (-0.08 + s * 0.05) * scale;
    group.add(band);
  }
  return group;
}

// 9. Kerang Kuning (Canary Yellow Cockle)
export function createYellowCockleMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.SphereGeometry(0.12 * scale, 18, 14);
  geom.scale(1.15, 0.55, 0.95);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffee58,
    roughness: 0.32,
    metalness: 0.15,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);
  return group;
}

// 10. Kerang Ungu (Violet Snail / Janthina Dome)
export function createPurpleVioletShellMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.SphereGeometry(0.12 * scale, 18, 16);
  geom.scale(1.1, 0.9, 1.0);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xab47bc,
    roughness: 0.3,
    metalness: 0.18,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);

  // Aperture lip
  const lipGeom = new THREE.TorusGeometry(0.06 * scale, 0.015 * scale, 8, 16);
  const lipMat = new THREE.MeshStandardMaterial({ color: 0x7b1fa2, roughness: 0.2 });
  const lip = new THREE.Mesh(lipGeom, lipMat);
  lip.position.set(0.04 * scale, -0.05 * scale, 0.05 * scale);
  group.add(lip);

  return group;
}

// 11. Kerang Bintik (Spotted Cowrie / Polka Dot)
export function createPolkaCowrieMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.SphereGeometry(0.115 * scale, 18, 14);
  geom.scale(1.35, 0.65, 0.9);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xfef9e7,
    roughness: 0.12,
    metalness: 0.12,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);

  // Spot dots
  const spotMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.2 });
  const spotGeom = new THREE.SphereGeometry(0.014 * scale, 6, 6);
  for (let i = 0; i < 14; i++) {
    const spot = new THREE.Mesh(spotGeom, spotMat);
    const u = (Math.random() - 0.5) * 0.18 * scale;
    const v = 0.06 * scale + Math.random() * 0.02 * scale;
    const w = (Math.random() - 0.5) * 0.12 * scale;
    spot.position.set(u, v, w);
    group.add(spot);
  }
  return group;
}

// 12. Kerang Panjang (Razor Clam / Kerang Bambu)
export function createRazorClamMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.CylinderGeometry(0.032 * scale, 0.038 * scale, 0.36 * scale, 16);
  geom.scale(1.4, 1.0, 0.65);
  geom.rotateZ(Math.PI / 2);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xa1887f,
    roughness: 0.22,
    metalness: 0.15,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);

  // Golden margin rim
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd7ccc8, roughness: 0.3 });
  const rimGeom = new THREE.CylinderGeometry(0.035 * scale, 0.039 * scale, 0.02 * scale, 16);
  rimGeom.rotateZ(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeom, rimMat);
  rim.position.x = 0.18 * scale;
  group.add(rim);

  return group;
}

// 13. Kerang Bulat (Moon Snail / Natica)
export function createMoonSnailMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.SphereGeometry(0.125 * scale, 22, 18);
  geom.scale(1.05, 0.95, 1.0);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xcfd8dc,
    roughness: 0.38,
    metalness: 0.08,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);

  // Spiral umbilicus swirl
  const umbGeom = new THREE.TorusGeometry(0.04 * scale, 0.018 * scale, 10, 18);
  const umbMat = new THREE.MeshStandardMaterial({ color: 0x90a4ae, roughness: 0.4 });
  const umb = new THREE.Mesh(umbGeom, umbMat);
  umb.position.set(0.06 * scale, 0.02 * scale, 0);
  umb.rotation.y = Math.PI / 2;
  group.add(umb);

  return group;
}

// 14. Kerang Berduri (Spiny Murex with sharp protruding radial spines)
export function createSpinyMurexMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();

  // Central Body
  const bodyGeom = new THREE.SphereGeometry(0.1 * scale, 16, 14);
  bodyGeom.scale(1.2, 0.8, 0.9);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffb74d,
    roughness: 0.42,
    metalness: 0.05,
  });
  const body = new THREE.Mesh(bodyGeom, mat);
  body.castShadow = true;
  group.add(body);

  // Protruding spines
  const spineGeom = new THREE.ConeGeometry(0.016 * scale, 0.1 * scale, 6);
  const spineCount = 8;
  for (let s = 0; s < spineCount; s++) {
    const angle = (s / spineCount) * Math.PI * 2;
    const spine = new THREE.Mesh(spineGeom, mat);
    spine.position.set(Math.cos(angle) * 0.11 * scale, 0.02 * scale, Math.sin(angle) * 0.09 * scale);
    spine.rotation.z = Math.cos(angle) * -0.9;
    spine.rotation.x = Math.sin(angle) * 0.9;
    spine.castShadow = true;
    group.add(spine);
  }
  return group;
}

// 15. Kerang Mungil (Petite Olive / Dwarf Cowrie)
export function createMiniOliveShellMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.SphereGeometry(0.065 * scale, 14, 12);
  geom.scale(1.5, 0.55, 0.65);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffe082,
    roughness: 0.18,
    metalness: 0.2,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);
  return group;
}

// 16. Kerang Besar (Giant Queen Conch)
export function createGiantConchMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const s = scale * 1.55;

  const coneGeom = new THREE.ConeGeometry(0.11 * s, 0.34 * s, 16);
  coneGeom.rotateZ(-Math.PI / 5);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffccbc,
    roughness: 0.38,
    metalness: 0.05,
  });
  const cone = new THREE.Mesh(coneGeom, mat);
  cone.castShadow = true;
  group.add(cone);

  // Flaring wide pink lip
  const lipGeom = new THREE.SphereGeometry(0.13 * s, 16, 12);
  lipGeom.scale(1.4, 0.6, 1.1);
  const lipMat = new THREE.MeshStandardMaterial({
    color: 0xff8a65,
    roughness: 0.25,
  });
  const lip = new THREE.Mesh(lipGeom, lipMat);
  lip.position.set(0.08 * s, -0.05 * s, 0.03 * s);
  lip.castShadow = true;
  group.add(lip);

  return group;
}

// 17. Kerang Laut Dalam (Abyssal Bioluminescent Vent Shell)
export function createDeepSeaVentShellMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.DodecahedronGeometry(0.12 * scale, 1);
  geom.scale(1.2, 0.7, 0.9);

  // Obsidian dark shell
  const mat = new THREE.MeshStandardMaterial({
    color: 0x1a2327,
    roughness: 0.65,
    metalness: 0.4,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);

  // Bioluminescent glowing cyan core & veins
  const glowGeom = new THREE.SphereGeometry(0.08 * scale, 12, 10);
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
  });
  const glow = new THREE.Mesh(glowGeom, glowMat);
  glow.position.set(0.02 * scale, 0.02 * scale, 0.02 * scale);
  group.add(glow);

  return group;
}

// 18. Kerang Emas (Gilded Imperial Nautilus)
export function createGoldenImperialMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const outerGeom = new THREE.TorusGeometry(0.15 * scale, 0.075 * scale, 16, 28, Math.PI * 1.55);
  outerGeom.rotateY(Math.PI / 2);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    roughness: 0.18,
    metalness: 0.88,
  });
  const outer = new THREE.Mesh(outerGeom, mat);
  outer.castShadow = true;
  group.add(outer);

  const flareGeom = new THREE.ConeGeometry(0.11 * scale, 0.18 * scale, 18);
  flareGeom.rotateX(Math.PI / 2);
  const flare = new THREE.Mesh(flareGeom, mat);
  flare.position.set(0, 0.07 * scale, 0.11 * scale);
  flare.castShadow = true;
  group.add(flare);

  return group;
}

// 19. Kerang Pelangi (Rainbow Iridescent Abalone / Paua Shell)
export function createRainbowAbaloneMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.SphereGeometry(0.14 * scale, 22, 16);
  geom.scale(1.35, 0.35, 0.95);

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x26c6da,
    roughness: 0.14,
    metalness: 0.35,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    transmission: 0.15,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);

  // Respiratory pores along the curved rim
  const poreGeom = new THREE.CylinderGeometry(0.008 * scale, 0.008 * scale, 0.05 * scale, 6);
  const poreMat = new THREE.MeshStandardMaterial({ color: 0x004d40, roughness: 0.5 });
  for (let p = 0; p < 5; p++) {
    const pore = new THREE.Mesh(poreGeom, poreMat);
    pore.position.set((-0.08 + p * 0.04) * scale, 0.04 * scale, (0.05 + p * 0.015) * scale);
    group.add(pore);
  }
  return group;
}

// 20. Kerang Langka Sunset (Sunset Ombre Rare Conch)
export function createSunsetOmbreShellMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const coneGeom = new THREE.ConeGeometry(0.09 * scale, 0.28 * scale, 16);
  coneGeom.rotateZ(-Math.PI / 6);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xff5722,
    roughness: 0.25,
    metalness: 0.2,
  });
  const cone = new THREE.Mesh(coneGeom, mat);
  cone.castShadow = true;
  group.add(cone);

  const flareGeom = new THREE.SphereGeometry(0.095 * scale, 14, 14);
  flareGeom.scale(1.3, 0.75, 0.95);
  const flareMat = new THREE.MeshStandardMaterial({
    color: 0xba68c8,
    roughness: 0.2,
    metalness: 0.15,
  });
  const flare = new THREE.Mesh(flareGeom, flareMat);
  flare.position.set(0.06 * scale, -0.04 * scale, 0.02 * scale);
  flare.castShadow = true;
  group.add(flare);

  return group;
}

/**
 * ========================================================================
 * 5 DISTINCT PROCEDURAL RARE BEACH STONE 3D MODELS
 * Distinct from common environmental rocks (crystal facets, amber, red coral,
 * green velvet moss, and sunset agate)
 * ========================================================================
 */

// 21. Batu Kristal Biru (Blue Crystal - Faceted Hexagonal Prisms)
export function createBlueCrystalStoneMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x00b0ff,
    roughness: 0.08,
    metalness: 0.1,
    transmission: 0.78,
    thickness: 0.6,
    ior: 1.55,
    transparent: true,
    opacity: 0.92,
  });

  // Main central crystal tower
  const geom1 = new THREE.CylinderGeometry(0.04 * scale, 0.06 * scale, 0.22 * scale, 6);
  const mesh1 = new THREE.Mesh(geom1, crystalMat);
  mesh1.castShadow = true;
  group.add(mesh1);

  // Side crystal cluster shards
  const geom2 = new THREE.CylinderGeometry(0.025 * scale, 0.045 * scale, 0.14 * scale, 6);
  const mesh2 = new THREE.Mesh(geom2, crystalMat);
  mesh2.position.set(0.05 * scale, -0.03 * scale, 0.03 * scale);
  mesh2.rotation.z = -0.35;
  mesh2.castShadow = true;
  group.add(mesh2);

  const mesh3 = new THREE.Mesh(geom2, crystalMat);
  mesh3.position.set(-0.04 * scale, -0.04 * scale, -0.02 * scale);
  mesh3.rotation.x = 0.32;
  mesh3.castShadow = true;
  group.add(mesh3);

  return group;
}

// 22. Batu Amber (Golden Amber - Translucent rounded fossil resin)
export function createGoldenAmberStoneMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.DodecahedronGeometry(0.11 * scale, 1);
  geom.scale(1.15, 0.85, 0.95);

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffa000,
    roughness: 0.12,
    metalness: 0.05,
    transmission: 0.82,
    thickness: 0.7,
    transparent: true,
    opacity: 0.9,
    ior: 1.54,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);

  // Micro amber internal inclusion
  const incGeom = new THREE.SphereGeometry(0.02 * scale, 6, 6);
  const incMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.7 });
  const inc = new THREE.Mesh(incGeom, incMat);
  inc.position.set(0.01 * scale, 0, 0.01 * scale);
  group.add(inc);

  return group;
}

// 23. Batu Karang Merah (Red Coral Stone - Rough porous red branching)
export function createRedCoralStoneMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xe53935,
    roughness: 0.82,
    metalness: 0.08,
  });

  const baseGeom = new THREE.DodecahedronGeometry(0.09 * scale, 1);
  const base = new THREE.Mesh(baseGeom, mat);
  base.castShadow = true;
  group.add(base);

  // Porous coral branches
  for (let b = 0; b < 6; b++) {
    const bGeom = new THREE.CylinderGeometry(0.018 * scale, 0.028 * scale, 0.1 * scale, 7);
    const branch = new THREE.Mesh(bGeom, mat);
    const ang = (b / 6) * Math.PI * 2;
    branch.position.set(Math.cos(ang) * 0.06 * scale, 0.05 * scale, Math.sin(ang) * 0.06 * scale);
    branch.rotation.z = Math.cos(ang) * 0.5;
    branch.rotation.x = Math.sin(ang) * 0.5;
    branch.castShadow = true;
    group.add(branch);
  }
  return group;
}

// 24. Batu Lumut Hijau (Green Moss Stone - River rock with lush velvet moss patches)
export function createGreenMossStoneMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();

  // Dark river pebble base
  const stoneGeom = new THREE.DodecahedronGeometry(0.12 * scale, 1);
  stoneGeom.scale(1.2, 0.65, 0.95);
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x424242,
    roughness: 0.88,
  });
  const stoneMesh = new THREE.Mesh(stoneGeom, stoneMat);
  stoneMesh.castShadow = true;
  group.add(stoneMesh);

  // Lush green moss mounds on top
  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x43a047,
    roughness: 0.95,
  });
  for (let m = 0; m < 5; m++) {
    const mossGeom = new THREE.SphereGeometry(0.045 * scale, 8, 8);
    mossGeom.scale(1.2, 0.4, 1.0);
    const moss = new THREE.Mesh(mossGeom, mossMat);
    moss.position.set((m * 0.035 - 0.07) * scale, 0.045 * scale, ((m % 2) * 0.04 - 0.02) * scale);
    group.add(moss);
  }
  return group;
}

// 25. Batu Sunset (Sunset Tri-Tone Agate Gem)
export function createSunsetGemStoneMesh(scale: number = 1.0): THREE.Group {
  const group = new THREE.Group();
  const geom = new THREE.DodecahedronGeometry(0.12 * scale, 1);
  geom.scale(1.1, 0.8, 1.0);

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xf06292,
    roughness: 0.15,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  group.add(mesh);

  // Warm orange sunset streak
  const streakGeom = new THREE.TorusGeometry(0.09 * scale, 0.015 * scale, 8, 16);
  streakGeom.rotateX(Math.PI / 3);
  const streakMat = new THREE.MeshStandardMaterial({
    color: 0xff9800,
    roughness: 0.2,
  });
  const streak = new THREE.Mesh(streakGeom, streakMat);
  group.add(streak);

  return group;
}

/**
 * UNIFIED DISPATCHER: Create any of the 25 collectible 3D models by subType or id
 */
export function createCollectible3DObject(subType: string, scale: number = 1.0): THREE.Object3D {
  switch (subType) {
    case 'white_clam':
    case 'shell_putih':
      return createWhiteClamMesh(scale);
    case 'turritella_spiral':
    case 'shell_spiral':
      return createLongSpiralShellMesh(scale);
    case 'brown_cockle':
    case 'shell_cokelat':
      return createBrownCockleMesh(scale);
    case 'banded_clam':
    case 'shell_bergaris':
      return createBandedClamMesh(scale);
    case 'pink_tellin':
    case 'shell_merah_muda':
      return createPinkTellinMesh(scale);
    case 'fan_scallop':
    case 'shell_kipas':
      return createScallopShellMesh(scale, 0xff9800);
    case 'pearl_oyster':
    case 'shell_mutiara':
      return createPearlOysterMesh(scale);
    case 'tiger_cone':
    case 'shell_loreng':
      return createTigerConeMesh(scale);
    case 'yellow_cockle':
    case 'shell_kuning':
      return createYellowCockleMesh(scale);
    case 'violet_snail':
    case 'shell_ungu':
      return createPurpleVioletShellMesh(scale);
    case 'spotted_cowrie':
    case 'shell_bintik':
      return createPolkaCowrieMesh(scale);
    case 'razor_clam':
    case 'shell_panjang':
      return createRazorClamMesh(scale);
    case 'moon_snail':
    case 'shell_bulat':
      return createMoonSnailMesh(scale);
    case 'spiny_murex':
    case 'shell_berduri':
      return createSpinyMurexMesh(scale);
    case 'mini_olive':
    case 'shell_mungil':
      return createMiniOliveShellMesh(scale);
    case 'giant_conch':
    case 'shell_besar':
      return createGiantConchMesh(scale);
    case 'abyssal_biolum':
    case 'shell_laut_dalam':
      return createDeepSeaVentShellMesh(scale);
    case 'gilded_nautilus':
    case 'shell_emas':
      return createGoldenImperialMesh(scale);
    case 'rainbow_abalone':
    case 'shell_pelangi':
      return createRainbowAbaloneMesh(scale);
    case 'sunset_ombre_conch':
    case 'shell_langka_sunset':
      return createSunsetOmbreShellMesh(scale);
    // Rare Stones
    case 'blue_crystal':
    case 'stone_kristal_biru':
      return createBlueCrystalStoneMesh(scale);
    case 'golden_amber':
    case 'stone_amber':
      return createGoldenAmberStoneMesh(scale);
    case 'red_coral_stone':
    case 'stone_karang_merah':
      return createRedCoralStoneMesh(scale);
    case 'green_moss_stone':
    case 'stone_lumut_hijau':
      return createGreenMossStoneMesh(scale);
    case 'sunset_tri_gem':
    case 'stone_sunset':
      return createSunsetGemStoneMesh(scale);
    default:
      return createScallopShellMesh(scale);
  }
}

// Backward compatibility aliases
export const createConchShellMesh = (scale: number = 1.0, colorHex: number = 0xfdebd0) =>
  createSunsetOmbreShellMesh(scale);
export const createClamShellMesh = (scale: number = 1.0, colorHex: number = 0xfcf3cf) =>
  createWhiteClamMesh(scale);
export const createCowrieShellMesh = (scale: number = 1.0, colorHex: number = 0xfef9e7) =>
  createPolkaCowrieMesh(scale);
export const createNautilusShellMesh = (scale: number = 1.0, colorHex: number = 0xf5b041) =>
  createGoldenImperialMesh(scale);
export const createSeaGlassMesh = (colorHex: number = 0x38ef7d, scale: number = 1.0) =>
  createBlueCrystalStoneMesh(scale);


/**
 * Create Coastal Rock / Boulder Mesh
 */
export function createCoastalRock(scale: number = 1.0, isWetBase: boolean = false): THREE.Mesh {
  const geom = new THREE.DodecahedronGeometry(1.0, 2);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);

    const noise = (Math.sin(vx * 3.5) * Math.cos(vz * 3.5) + Math.sin(vy * 4.0)) * 0.18;
    pos.setXYZ(i, vx * (1.0 + noise), vy * (0.85 + noise * 0.5), vz * (1.0 + noise));
  }
  geom.computeVertexNormals();

  const rockTex = createRockTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: isWetBase ? 0x483e38 : 0x7a6c62,
    roughness: isWetBase ? 0.25 : 0.85,
    metalness: 0.1,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.scale.set(scale, scale * (0.75 + Math.random() * 0.4), scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * ========================================================================
 * REALISTIC 3D COASTAL BEACH GRASS (Ammophila arenaria / Rumput Pantai 3D)
 * Built to strictly match the reference sheet:
 * - Full 3D curved geometry with inverted-V keel folded blades (not 2D planes)
 * - Multi-tier fountain clump: inner tall core, spreading mid-tier, drooping outer skirt
 * - Basal dry straw-colored leaf sheaths & root collar anchored into sand
 * - PBR procedural textures (Albedo with dry sheath base & pale midrib, Normal with V-keel, Roughness)
 * - GPU vertex shader wind animation: base 100% anchored, progressive curvature to tips,
 *   spatial wind waves across 400m dunes, and independent blade flutter
 * - High-performance: 1 consolidated draw-call per clump for 60+ FPS VR & mobile
 * ========================================================================
 */

let cachedBeachGrassAlbedoTexture: THREE.CanvasTexture | null = null;
export function createBeachGrassAlbedoTexture(): THREE.CanvasTexture {
  if (cachedBeachGrassAlbedoTexture) return cachedBeachGrassAlbedoTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // 1. Base vibrant olive/spring coastal grass green
  ctx.fillStyle = '#6f972b';
  ctx.fillRect(0, 0, 256, 512);

  // 2. Basal dry straw-colored sheath gradient (y: 380 to 512)
  const baseGrad = ctx.createLinearGradient(0, 512, 0, 360);
  baseGrad.addColorStop(0.0, '#92774a'); // deep weathered root sheath
  baseGrad.addColorStop(0.35, '#b9a06b'); // dry straw tan
  baseGrad.addColorStop(0.7, '#8aa83b'); // yellow-green transition
  baseGrad.addColorStop(1.0, 'rgba(111, 151, 43, 0.0)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 350, 256, 162);

  // 3. Fine longitudinal parallel veins (micro-stripes along blade length)
  for (let x = 0; x < 256; x += 3) {
    const isLight = (x / 3) % 2 === 0;
    ctx.fillStyle = isLight
      ? 'rgba(148, 198, 56, 0.26)'
      : 'rgba(82, 118, 28, 0.28)';
    ctx.fillRect(x, 0, 2, 512);
  }

  // 4. Central Pale Keel Midrib Vein (Tulang Daun Tengah)
  const midX = 128;
  const midribGrad = ctx.createLinearGradient(0, 512, 0, 0);
  midribGrad.addColorStop(0.0, '#c7b27a');
  midribGrad.addColorStop(0.2, '#cce074');
  midribGrad.addColorStop(0.8, '#b8d65a');
  midribGrad.addColorStop(1.0, '#a5c448');

  ctx.fillStyle = midribGrad;
  ctx.fillRect(midX - 4, 0, 8, 512);

  ctx.strokeStyle = 'rgba(235, 252, 165, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(midX, 512);
  ctx.lineTo(midX, 0);
  ctx.stroke();

  // 5. Margin highlights on blade edges
  ctx.fillStyle = 'rgba(175, 215, 75, 0.3)';
  ctx.fillRect(0, 0, 10, 512);
  ctx.fillRect(246, 0, 10, 512);

  // 6. Occasional golden sun-dried blade tips (y < 45)
  const tipGrad = ctx.createLinearGradient(0, 45, 0, 0);
  tipGrad.addColorStop(0, 'rgba(202, 180, 88, 0.0)');
  tipGrad.addColorStop(1, 'rgba(206, 182, 92, 0.65)');
  ctx.fillStyle = tipGrad;
  ctx.fillRect(0, 0, 256, 45);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  cachedBeachGrassAlbedoTexture = texture;
  return texture;
}

let cachedBeachGrassNormalTexture: THREE.CanvasTexture | null = null;
export function createBeachGrassNormalTexture(): THREE.CanvasTexture {
  if (cachedBeachGrassNormalTexture) return cachedBeachGrassNormalTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Neutral normal base (0.5, 0.5, 1.0) -> RGB(128, 128, 255)
  ctx.fillStyle = '#8080ff';
  ctx.fillRect(0, 0, 256, 512);

  // Inverted V-keel fold: left slope tilts right (R > 128), right slope tilts left (R < 128)
  const imgData = ctx.getImageData(0, 0, 256, 512);
  const data = imgData.data;

  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 256; x++) {
      const idx = (y * 256 + x) * 4;
      const distFromCenter = (x - 128) / 128; // -1 to +1

      // Keel slope normal perturbation
      const slope = -distFromCenter * 0.22;
      // Micro longitudinal vein noise
      const vein = Math.sin(x * 0.65) * 0.08;

      const nx = slope + vein;
      const ny = 0.0;
      const nz = Math.sqrt(Math.max(0.01, 1.0 - nx * nx));

      data[idx] = Math.min(255, Math.max(0, Math.round((nx * 0.5 + 0.5) * 255)));
      data[idx + 1] = Math.min(255, Math.max(0, Math.round((ny * 0.5 + 0.5) * 255)));
      data[idx + 2] = Math.min(255, Math.max(0, Math.round((nz * 0.5 + 0.5) * 255)));
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  cachedBeachGrassNormalTexture = texture;
  return texture;
}

/**
 * Global wind uniforms shared across all beach grass clumps for zero-CPU GPU wind animation
 */
export const beachGrassWindUniforms = {
  uTime: { value: 0 },
  uWindDir: { value: new THREE.Vector2(0.82, -0.57).normalize() },
};

let sharedBeachGrassMaterial: THREE.MeshStandardMaterial | null = null;
let sharedBeachGrassDepthMaterial: THREE.MeshDepthMaterial | null = null;

function getSharedBeachGrassMaterial(): THREE.MeshStandardMaterial {
  if (sharedBeachGrassMaterial) return sharedBeachGrassMaterial;

  const albedo = createBeachGrassAlbedoTexture();
  const normal = createBeachGrassNormalTexture();

  const mat = new THREE.MeshStandardMaterial({
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.52,
    metalness: 0.02,
    side: THREE.DoubleSide,
    shadowSide: THREE.DoubleSide,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = beachGrassWindUniforms.uTime;
    shader.uniforms.uWindDir = beachGrassWindUniforms.uWindDir;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      attribute float windWeight;
      attribute float bladePhase;
      uniform float uTime;
      uniform vec2 uWindDir;
      `
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec4 worldOrigin = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);

      // Spatial wind wave across 400m dunes
      float spatialWave = sin(uTime * 1.7 + worldOrigin.x * 0.065 + worldOrigin.z * 0.045);
      // Ocean gust swells
      float gust = sin(uTime * 0.85 + worldOrigin.x * 0.02) * 0.5 + 0.5;
      // Individual blade flutter & breathing
      float bladeFlutter = sin(uTime * 3.4 + bladePhase * 6.28) * 0.15;

      // Progressive bend: strictly 0 at base, max at tips
      float totalBend = (spatialWave * 0.65 + gust * 0.45 + bladeFlutter) * windWeight;

      transformed.x += uWindDir.x * totalBend * 0.32;
      transformed.z += uWindDir.y * totalBend * 0.32;

      // Gravitational arching as blade bends in wind
      transformed.y -= abs(totalBend) * windWeight * 0.14;
      `
    );
  };

  sharedBeachGrassMaterial = mat;
  return mat;
}

function getSharedBeachGrassDepthMaterial(): THREE.MeshDepthMaterial {
  if (sharedBeachGrassDepthMaterial) return sharedBeachGrassDepthMaterial;

  const depthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
  });

  depthMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = beachGrassWindUniforms.uTime;
    shader.uniforms.uWindDir = beachGrassWindUniforms.uWindDir;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      attribute float windWeight;
      attribute float bladePhase;
      uniform float uTime;
      uniform vec2 uWindDir;
      `
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec4 worldOrigin = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float spatialWave = sin(uTime * 1.7 + worldOrigin.x * 0.065 + worldOrigin.z * 0.045);
      float gust = sin(uTime * 0.85 + worldOrigin.x * 0.02) * 0.5 + 0.5;
      float bladeFlutter = sin(uTime * 3.4 + bladePhase * 6.28) * 0.15;
      float totalBend = (spatialWave * 0.65 + gust * 0.45 + bladeFlutter) * windWeight;

      transformed.x += uWindDir.x * totalBend * 0.32;
      transformed.z += uWindDir.y * totalBend * 0.32;
      transformed.y -= abs(totalBend) * windWeight * 0.14;
      `
    );
  };

  sharedBeachGrassDepthMaterial = depthMat;
  return depthMat;
}

interface ClumpBuffers {
  positions: number[];
  normals: number[];
  uvs: number[];
  windWeights: number[];
  bladePhases: number[];
  indices: number[];
}

/**
 * Appends a realistic 3D folded V-keel grass blade to the clump geometry buffer
 */
function appendBladeToClump(
  buf: ClumpBuffers,
  azimuthAngle: number,
  pitchAngle: number,
  bladeLength: number,
  maxWidth: number,
  archFactor: number,
  droopFactor: number,
  curl: number,
  radialOffset: number
) {
  const segments = 7;
  const baseVertexIndex = buf.positions.length / 3;
  const phase = Math.random();

  const cosA = Math.cos(azimuthAngle);
  const sinA = Math.sin(azimuthAngle);
  const cosP = Math.cos(pitchAngle);
  const sinP = Math.sin(pitchAngle);

  const radX = Math.sin(azimuthAngle) * radialOffset;
  const radZ = Math.cos(azimuthAngle) * radialOffset;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;

    // Spine trajectory along blade length: rises upright from sand (Y > 0), spreads in radial direction
    const H = t * bladeLength;
    const droop = Math.pow(Math.max(0.0, t), 2.4) * (droopFactor * bladeLength * 0.35);
    const arch = Math.sin(t * Math.PI * 0.5) * (archFactor * bladeLength * 0.25);

    // Pitch inclination: cosP keeps it upright (Y > 0), sinP spreads outward in radial Z
    const pitchY = Math.max(0.0, H * cosP - droop);
    const pitchZ = H * sinP + arch;
    const xSpine = Math.sin(t * Math.PI) * curl;

    // Blade width envelope (narrow at base, widest at t ~0.18, tapering to sharp tip)
    let w = 0.016;
    if (t < 0.18) {
      w = 0.016 + (t / 0.18) * (maxWidth - 0.016);
    } else {
      const taperProgress = Math.max(0.0, Math.min(1.0, (t - 0.18) / 0.82));
      w = maxWidth * Math.pow(Math.max(0.0, 1.0 - taperProgress), 0.75);
    }
    w = Math.max(0.003, Number.isFinite(w) ? w : 0.003);

    // Inverted-V folded keel crease depth
    const crease = w * 0.24;

    const safePitchY = Number.isFinite(pitchY) ? pitchY : 0;
    const safePitchZ = Number.isFinite(pitchZ) ? pitchZ : 0;
    const safeCrease = Number.isFinite(crease) ? crease : 0;
    const safeXSpine = Number.isFinite(xSpine) ? xSpine : 0;
    const halfW = w * 0.5;

    // 3 cross-section points: Left Wing, Keel Spine, Right Wing
    // Spine at apex, wings tilted slightly down to create the inverted-V keel
    const pts = [
      { x: safeXSpine - halfW, y: Math.max(0.0, safePitchY - safeCrease), z: safePitchZ, u: 0.0, nx: -0.38 },
      { x: safeXSpine,         y: safePitchY,                            z: safePitchZ, u: 0.5, nx: 0.0   },
      { x: safeXSpine + halfW, y: Math.max(0.0, safePitchY - safeCrease), z: safePitchZ, u: 1.0, nx: 0.38  },
    ];

    const windWeight = Math.pow(Math.max(0.0, t), 1.85);

    pts.forEach((pt) => {
      // Rotate by azimuth and translate by radial clump offset
      const wx = pt.x * cosA + pt.z * sinA + radX;
      const wy = pt.y;
      const wz = -pt.x * sinA + pt.z * cosA + radZ;

      buf.positions.push(
        Number.isFinite(wx) ? wx : 0,
        Number.isFinite(wy) ? wy : 0,
        Number.isFinite(wz) ? wz : 0
      );

      // Normal rotation
      const wnx = pt.nx * cosA + 0.15 * sinA;
      const wny = 0.92;
      const wnz = -pt.nx * sinA + 0.15 * cosA;
      const len = Math.hypot(wnx, wny, wnz) || 1.0;
      buf.normals.push(wnx / len, wny / len, wnz / len);

      buf.uvs.push(pt.u, t);
      buf.windWeights.push(Number.isFinite(windWeight) ? windWeight : 0);
      buf.bladePhases.push(phase);
    });
  }

  // Connect triangle strip quads along segments
  for (let i = 0; i < segments; i++) {
    const rowA = baseVertexIndex + i * 3;
    const rowB = baseVertexIndex + (i + 1) * 3;

    // Left quad
    buf.indices.push(rowA, rowB, rowA + 1);
    buf.indices.push(rowA + 1, rowB, rowB + 1);

    // Right quad
    buf.indices.push(rowA + 1, rowB + 1, rowA + 2);
    buf.indices.push(rowA + 2, rowB + 1, rowB + 2);
  }
}

/**
 * Creates a high-fidelity 3D Coastal Beach Grass Clump (Rumpun Rumput Pantai)
 * Accurately matching the reference sheet:
 * - 64 blades across 4 natural tiers (inner core, mid spreading, outer drooping, basal sheaths)
 * - Consolidated into 1 single BufferGeometry for optimal VR & mobile performance
 * - Casts and receives soft shadows
 */
export function createRealisticBeachGrassClump(scale: number = 1.0): THREE.Group {
  const clumpGroup = new THREE.Group();
  clumpGroup.name = 'RealisticBeachGrassClump';

  const buf: ClumpBuffers = {
    positions: [],
    normals: [],
    uvs: [],
    windWeights: [],
    bladePhases: [],
    indices: [],
  };

  // 1. Inner Core Layer (14 blades): Tallest, stands more upright, arching at top
  const innerCount = 14;
  for (let i = 0; i < innerCount; i++) {
    const az = (i / innerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    const pitch = 0.24 + Math.random() * 0.16; // 14 to 23 deg
    const len = (0.78 + Math.random() * 0.18) * scale;
    const width = 0.032 * scale;
    const arch = 0.32 + Math.random() * 0.08;
    const droop = 0.42 + Math.random() * 0.12;
    const curl = (Math.random() - 0.5) * 0.06;
    const rOffset = 0.02 + Math.random() * 0.035;

    appendBladeToClump(buf, az, pitch, len, width, arch, droop, curl, rOffset);
  }

  // 2. Middle Layer (22 blades): Medium height, arching outward in 360-degree fountain
  const midCount = 22;
  for (let i = 0; i < midCount; i++) {
    const az = (i / midCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const pitch = 0.55 + Math.random() * 0.28; // 31 to 47 deg
    const len = (0.68 + Math.random() * 0.16) * scale;
    const width = 0.036 * scale;
    const arch = 0.24 + Math.random() * 0.08;
    const droop = 0.72 + Math.random() * 0.18;
    const curl = (Math.random() - 0.5) * 0.08;
    const rOffset = 0.045 + Math.random() * 0.045;

    appendBladeToClump(buf, az, pitch, len, width, arch, droop, curl, rOffset);
  }

  // 3. Outer Skirt Layer (16 blades): Cascading wide, tips gracefully drooping to sand
  const outerCount = 16;
  for (let i = 0; i < outerCount; i++) {
    const az = (i / outerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const pitch = 0.95 + Math.random() * 0.32; // 54 to 72 deg
    const len = (0.48 + Math.random() * 0.18) * scale;
    const width = 0.034 * scale;
    const arch = 0.16 + Math.random() * 0.06;
    const droop = 1.05 + Math.random() * 0.25;
    const curl = (Math.random() - 0.5) * 0.10;
    const rOffset = 0.075 + Math.random() * 0.045;

    appendBladeToClump(buf, az, pitch, len, width, arch, droop, curl, rOffset);
  }

  // 4. Basal Dried Sheaths / Rhizome Collar (12 blades): Short dry stubble anchoring into sand
  const sheathCount = 12;
  for (let i = 0; i < sheathCount; i++) {
    const az = (i / sheathCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
    const pitch = 0.45 + Math.random() * 0.45;
    const len = (0.12 + Math.random() * 0.08) * scale;
    const width = 0.024 * scale;
    const arch = 0.12;
    const droop = 0.25;
    const curl = (Math.random() - 0.5) * 0.04;
    const rOffset = 0.04 + Math.random() * 0.05;

    appendBladeToClump(buf, az, pitch, len, width, arch, droop, curl, rOffset);
  }

  // Build merged geometry
  const geom = new THREE.BufferGeometry();
  geom.setIndex(buf.indices);
  geom.setAttribute('position', new THREE.Float32BufferAttribute(buf.positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(buf.normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uvs, 2));
  geom.setAttribute('windWeight', new THREE.Float32BufferAttribute(buf.windWeights, 1));
  geom.setAttribute('bladePhase', new THREE.Float32BufferAttribute(buf.bladePhases, 1));
  geom.computeBoundingSphere();

  const mat = getSharedBeachGrassMaterial();
  const grassMesh = new THREE.Mesh(geom, mat);
  grassMesh.castShadow = true;
  grassMesh.receiveShadow = true;
  grassMesh.customDepthMaterial = getSharedBeachGrassDepthMaterial();
  clumpGroup.add(grassMesh);

  // Basal root sand collar to anchor smoothly into beach dunes
  const sandCollarGeom = new THREE.CylinderGeometry(0.12 * scale, 0.28 * scale, 0.06 * scale, 12);
  const sandCollarMat = new THREE.MeshStandardMaterial({
    color: 0x857152,
    roughness: 0.88,
  });
  const sandCollarMesh = new THREE.Mesh(sandCollarGeom, sandCollarMat);
  sandCollarMesh.position.y = 0.015 * scale;
  sandCollarMesh.receiveShadow = true;
  clumpGroup.add(sandCollarMesh);

  // Wind update hook compatible with BeachScene animation loop
  clumpGroup.userData.updateWind = (time: number) => {
    beachGrassWindUniforms.uTime.value = time;
  };

  return clumpGroup;
}

/**
 * Backward-compatible alias for existing scenes
 */
export const createGrassTuft = (scale: number = 1.0) =>
  createRealisticBeachGrassClump(scale);

/**
 * Create Driftwood Log
 */
export function createDriftwoodLog(): THREE.Group {
  const group = new THREE.Group();

  const logGeom = new THREE.CylinderGeometry(0.24, 0.28, 3.2, 12);
  logGeom.rotateZ(Math.PI / 2);
  const logMat = new THREE.MeshStandardMaterial({
    color: 0x82776c,
    roughness: 0.85,
    metalness: 0.05,
  });
  const log = new THREE.Mesh(logGeom, logMat);
  log.castShadow = true;
  log.receiveShadow = true;
  group.add(log);

  const branchGeom = new THREE.CylinderGeometry(0.08, 0.12, 0.8, 8);
  const branch = new THREE.Mesh(branchGeom, logMat);
  branch.position.set(0.6, 0.22, 0.15);
  branch.rotation.x = Math.PI / 4;
  branch.castShadow = true;
  group.add(branch);

  return group;
}
