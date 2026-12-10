/**
 * 3D Realistic Female Character Model & Rig for Sunset Beach VR
 * - Realistic anatomical female proportions (7.5-head ratio, ~1.68m height)
 * - Refined facial features with detailed PBR skin, realistic hazel eyes, delicate eyelashes & natural lips
 * - Dimensional warm brunette hair with stylish high messy bun, feathered curtain bangs & beach breeze tendrils
 * - Relaxed cream summer cotton t-shirt with drop-shoulder fit & subtle beach graphic
 * - High-waisted wide-leg washed light blue denim jeans with authentic twill weave & tobacco stitching
 * - Chic caramel pebble-grain leather baguette shoulder bag with gold hardware
 * - Modern chunky platform sneakers with white leather upper and tan gum rubber sole
 * - Fully rigged for: Idle breathing, Walk, Run sprint, Sit on sand/logs, Jump, Wave, Point, and Shell pickup
 * - Dual FPV (realistic hands/arms when looking down) & TPV (complete 3D realistic character model)
 */
import * as THREE from 'three';
import {
  CharacterAnimationController,
  FacialExpressionType,
  GestureType,
  HeadGlanceDirection,
} from './animationStateMachine';

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  fpvArmsGroup: THREE.Group;
  headGroup: THREE.Group;
  torsoGroup: THREE.Group;
  hipsGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftCalf: THREE.Group;
  rightCalf: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  shoulderBag: THREE.Group;
  update: (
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
    isRunning?: boolean
  ) => void;
  setThirdPerson: (tp: boolean) => void;
  triggerPickupAnimation: (itemType?: string) => void;
  playGesture: (gesture: GestureType) => void;
  toggleGesture?: () => GestureType;
  cycleHeadLook?: () => HeadGlanceDirection;
  setExpression: (expr: FacialExpressionType) => void;
  getExpression: () => FacialExpressionType;
  getCurrentGesture: () => GestureType;
  playClip?: (clipName: string) => void;
  stopClip?: () => void;
  getActiveClipName?: () => string | null;
  animationController?: CharacterAnimationController;
}

/**
 * Dynamic Procedural Realistic Face Renderer
 * Renders high-fidelity human facial features, realistic hazel-brown eyes,
 * soft eyelashes, natural eyebrows, nose shading, and rosy lips onto a 1024x1024 Canvas.
 */
export class ChibiDynamicFace {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public texture: THREE.CanvasTexture;
  private currentExpression: FacialExpressionType = 'neutral';
  private currentBlink: boolean = false;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024;
    this.canvas.height = 1024;
    this.ctx = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.draw('neutral', false);
  }

  public update(expr: FacialExpressionType, isBlinking: boolean) {
    if (this.currentExpression === expr && this.currentBlink === isBlinking) return;
    this.currentExpression = expr;
    this.currentBlink = isBlinking;
    this.draw(expr, isBlinking);
    this.texture.needsUpdate = true;
  }

  public draw(expr: FacialExpressionType, isBlinking: boolean) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, 1024, 1024);

    // 1. Natural warm sun-kissed beach skin tone with soft feathered edge
    const skinGrad = ctx.createRadialGradient(512, 540, 100, 512, 540, 470);
    skinGrad.addColorStop(0, '#f8ebdf');
    skinGrad.addColorStop(0.65, '#f4e0d2');
    skinGrad.addColorStop(0.85, 'rgba(236, 205, 189, 0.85)');
    skinGrad.addColorStop(1, 'rgba(236, 205, 189, 0)');
    ctx.fillStyle = skinGrad;
    ctx.fillRect(0, 0, 1024, 1024);

    // 2. Realistic Sun-Kissed Beach Cheek & Nose Blush
    const drawBlush = (cx: number, cy: number, rx: number, ry: number, opacity: number) => {
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      grad.addColorStop(0, `rgba(235, 125, 115, ${opacity})`);
      grad.addColorStop(0.45, `rgba(240, 155, 140, ${opacity * 0.55})`);
      grad.addColorStop(1, 'rgba(245, 200, 190, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    const blushOp = expr === 'happy' ? 0.42 : expr === 'pout' ? 0.36 : 0.28;
    drawBlush(340, 600, 110, 75, blushOp); // Left cheekbone
    drawBlush(684, 600, 110, 75, blushOp); // Right cheekbone
    drawBlush(512, 580, 70, 40, blushOp * 0.65); // Bridge of nose beach flush

    // 3. Realistic Nose Shading & Contours
    ctx.save();
    // Soft nasal bridge shadow
    ctx.strokeStyle = 'rgba(195, 140, 120, 0.28)';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(492, 490);
    ctx.quadraticCurveTo(490, 560, 480, 600);
    ctx.stroke();

    // Nose tip soft contour
    ctx.fillStyle = 'rgba(215, 145, 130, 0.35)';
    ctx.beginPath();
    ctx.ellipse(512, 608, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft realistic nostrils
    ctx.fillStyle = 'rgba(145, 80, 65, 0.55)';
    ctx.beginPath();
    ctx.ellipse(488, 616, 8, 4, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(536, 616, 8, 4, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Subtle nose tip highlight (sun reflecting on skin)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.beginPath();
    ctx.ellipse(512, 602, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. Realistic Feathered Eyebrows
    const drawEyebrow = (startX: number, peakX: number, endX: number, yBase: number, isLeft: boolean) => {
      ctx.save();
      const browColor = '#4a2f20';

      // Soft base brow shape fill
      ctx.strokeStyle = 'rgba(74, 47, 32, 0.25)';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, yBase + 4);
      ctx.quadraticCurveTo(peakX, yBase - 14, endX, yBase + 8);
      ctx.stroke();

      // Fine individual hair strokes
      ctx.strokeStyle = browColor;
      ctx.lineWidth = 2.2;
      const steps = 24;
      for (let s = 0; s < steps; s++) {
        const t = s / (steps - 1);
        const bx = startX + (endX - startX) * t;
        const by = (1 - t) * (1 - t) * (yBase + 4) + 2 * (1 - t) * t * (yBase - 14) + t * t * (yBase + 8);
        const slant = (isLeft ? 1 : -1) * (12 - t * 8);

        ctx.beginPath();
        ctx.moveTo(bx, by + 4);
        ctx.lineTo(bx + slant, by - 8);
        ctx.stroke();
      }
      ctx.restore();
    };

    const browYOffset = expr === 'surprised' ? -24 : expr === 'sad' ? 8 : expr === 'pout' ? 12 : 0;
    drawEyebrow(350, 410, 480, 440 + browYOffset, true);
    drawEyebrow(674, 614, 544, 440 + browYOffset, false);

    // 5. Realistic Eyes (Almond shape, Hazel-Brown Iris, Limbal Ring, Cornea Specular)
    const drawRealisticEye = (cx: number, cy: number, isLeft: boolean) => {
      ctx.save();

      // Eyelid crease (double lid fold)
      ctx.strokeStyle = 'rgba(165, 110, 95, 0.42)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy - 28, 54, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();

      if (isBlinking) {
        // Closed eyelid lash line
        ctx.strokeStyle = '#221510';
        ctx.lineWidth = 6.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 48, Math.PI * 0.12, Math.PI * 0.88);
        ctx.stroke();

        // Individual closed lashes
        ctx.lineWidth = 2.0;
        for (let l = 0; l < 9; l++) {
          const la = Math.PI * 0.2 + l * 0.08;
          const lx = cx + Math.cos(la) * 48;
          const ly = cy + 4 + Math.sin(la) * 48;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + (isLeft ? -4 : 4), ly + 10);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      // Almond eye contour clipping path
      ctx.beginPath();
      const eyeR = 52;
      const innerX = isLeft ? cx + eyeR : cx - eyeR;
      const outerX = isLeft ? cx - eyeR : cx + eyeR;
      ctx.moveTo(innerX, cy + 2);
      ctx.quadraticCurveTo(cx, cy - 36, outerX, cy);
      ctx.quadraticCurveTo(cx, cy + 32, innerX, cy + 2);
      ctx.closePath();

      // Sclera fill (Ivory soft white with subtle corner shadow)
      const scleraGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, eyeR);
      scleraGrad.addColorStop(0, '#ffffff');
      scleraGrad.addColorStop(0.7, '#f7f4ed');
      scleraGrad.addColorStop(1, '#e8ded2');
      ctx.fillStyle = scleraGrad;
      ctx.fill();

      // Inner corner tear duct (caruncle)
      ctx.fillStyle = 'rgba(215, 125, 115, 0.45)';
      ctx.beginPath();
      ctx.arc(innerX, cy + 1, 6, 0, Math.PI * 2);
      ctx.fill();

      // Clip iris inside eye opening
      ctx.save();
      ctx.clip();

      // Iris Base (Warm Hazel Amber with dark limbal ring)
      const irisRadius = 31;
      const irisGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, irisRadius);
      irisGrad.addColorStop(0, '#754b2d'); // warm golden amber core
      irisGrad.addColorStop(0.55, '#56351e'); // warm chestnut brown
      irisGrad.addColorStop(0.85, '#2e1c10'); // deep espresso
      irisGrad.addColorStop(1.0, '#140c07'); // dark sharp limbal ring
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, irisRadius, 0, Math.PI * 2);
      ctx.fill();

      // Radial iris striae (fine muscle fibers)
      ctx.strokeStyle = 'rgba(185, 135, 75, 0.35)';
      ctx.lineWidth = 1.2;
      for (let f = 0; f < 28; f++) {
        const fa = (f / 28) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(fa) * 10, cy + Math.sin(fa) * 10);
        ctx.lineTo(cx + Math.cos(fa) * (irisRadius - 3), cy + Math.sin(fa) * (irisRadius - 3));
        ctx.stroke();
      }

      // Pupil (Deep black center)
      ctx.fillStyle = '#0b0604';
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fill();

      // Upper eyelid shadow cast across top of iris
      ctx.fillStyle = 'rgba(20, 10, 5, 0.28)';
      ctx.beginPath();
      ctx.rect(cx - eyeR, cy - 40, eyeR * 2, 22);
      ctx.fill();

      // Main crisp specular catchlight (glint of sunset sky)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx - (isLeft ? 8 : 6), cy - 9, 6.5, 8.5, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Secondary soft fill specular
      ctx.fillStyle = 'rgba(255, 230, 200, 0.65)';
      ctx.beginPath();
      ctx.arc(cx + (isLeft ? 9 : 7), cy + 8, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore(); // Exit iris clip

      // Upper Eyelash Line (Eyeliner contour)
      ctx.strokeStyle = '#180e0a';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(innerX, cy + 2);
      ctx.quadraticCurveTo(cx, cy - 36, outerX, cy);
      ctx.stroke();

      // Individual delicate feathered upper lashes
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#180e0a';
      for (let ul = 0; ul < 11; ul++) {
        const ut = ul / 10;
        const ux = innerX + (outerX - innerX) * ut;
        const uy = (1 - ut) * (1 - ut) * (cy + 2) + 2 * (1 - ut) * ut * (cy - 36) + ut * ut * cy;
        const lashLen = 6 + Math.sin(ut * Math.PI) * 7;
        const lashAngle = (isLeft ? 1 : -1) * (ut * 0.6 - 0.3) - Math.PI / 2;

        ctx.beginPath();
        ctx.moveTo(ux, uy);
        ctx.lineTo(ux + Math.cos(lashAngle) * lashLen, uy + Math.sin(lashAngle) * lashLen);
        ctx.stroke();
      }

      // Lower delicate lash line
      ctx.strokeStyle = 'rgba(65, 40, 30, 0.45)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(innerX + 6, cy + 4);
      ctx.quadraticCurveTo(cx, cy + 30, outerX - 4, cy + 2);
      ctx.stroke();

      ctx.restore();
    };

    drawRealisticEye(392, 510, true);
    drawRealisticEye(632, 510, false);

    // 6. Realistic Lips & Mouth
    ctx.save();
    const mouthX = 512;
    const mouthY = 708;

    if (expr === 'happy') {
      // Natural warm smile with white teeth peek
      ctx.fillStyle = '#b84d46';
      ctx.beginPath();
      ctx.moveTo(448, mouthY - 4);
      ctx.quadraticCurveTo(mouthX, mouthY + 36, 576, mouthY - 4);
      ctx.quadraticCurveTo(mouthX, mouthY + 12, 448, mouthY - 4);
      ctx.fill();

      // Teeth
      ctx.fillStyle = '#f8f8f6';
      ctx.beginPath();
      ctx.rect(476, mouthY, 72, 8);
      ctx.fill();
    }

    // Upper Lip (Distinct cupid's bow and natural contour)
    const upperLipGrad = ctx.createLinearGradient(mouthX, mouthY - 18, mouthX, mouthY + 4);
    upperLipGrad.addColorStop(0, '#c86860');
    upperLipGrad.addColorStop(1, '#a84c44');
    ctx.fillStyle = upperLipGrad;

    ctx.beginPath();
    ctx.moveTo(452, mouthY);
    ctx.quadraticCurveTo(484, mouthY - 14, 502, mouthY - 10);
    ctx.quadraticCurveTo(512, mouthY - 6, 522, mouthY - 10);
    ctx.quadraticCurveTo(540, mouthY - 14, 572, mouthY);
    ctx.quadraticCurveTo(mouthX, mouthY + 4, 452, mouthY);
    ctx.fill();

    // Lower Lip (Full natural curve with glossy central highlight)
    const lowerLipGrad = ctx.createLinearGradient(mouthX, mouthY, mouthX, mouthY + 28);
    lowerLipGrad.addColorStop(0, '#cf6f67');
    lowerLipGrad.addColorStop(0.5, '#da7a72');
    lowerLipGrad.addColorStop(1, '#bf5b53');
    ctx.fillStyle = lowerLipGrad;

    ctx.beginPath();
    ctx.moveTo(452, mouthY);
    ctx.quadraticCurveTo(mouthX, mouthY + 28, 572, mouthY);
    ctx.quadraticCurveTo(mouthX, mouthY + 4, 452, mouthY);
    ctx.fill();

    // Subtle moist lip highlight
    ctx.fillStyle = 'rgba(255, 240, 235, 0.42)';
    ctx.beginPath();
    ctx.ellipse(mouthX, mouthY + 14, 28, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Philtrum indentation above cupid's bow
    ctx.strokeStyle = 'rgba(195, 140, 125, 0.25)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(505, 626);
    ctx.lineTo(507, 694);
    ctx.moveTo(519, 626);
    ctx.lineTo(517, 694);
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Procedural Vintage Beach Summer Cotton T-Shirt Texture
 * Off-white/cream textured fabric with subtle weave and stylish vintage typography
 */
function createRealisticTShirtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Relaxed cream / off-white fabric base
  ctx.fillStyle = '#f6f3ec';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle woven cotton slub micro-texture
  ctx.fillStyle = 'rgba(0, 0, 0, 0.02)';
  for (let i = 0; i < 18000; i++) {
    const rx = Math.random() * 1024;
    const ry = Math.random() * 1024;
    ctx.fillRect(rx, ry, 1.5, 1.5);
  }

  // Soft fabric drape wrinkle shadows around waist and chest
  ctx.strokeStyle = 'rgba(180, 170, 155, 0.14)';
  ctx.lineWidth = 8;
  for (let w = 0; w < 6; w++) {
    ctx.beginPath();
    ctx.moveTo(200, 620 + w * 45);
    ctx.quadraticCurveTo(512, 640 + w * 45, 824, 620 + w * 45);
    ctx.stroke();
  }

  // Vintage collegiate typography: "NEW YORK / SUNSET COAST"
  ctx.save();
  ctx.font = 'bold 54px "Playfair Display", "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const text = 'NEW YORK';
  const radius = 420;
  const centerX = 512;
  const centerY = 590;
  const totalAngle = Math.PI * 0.36;
  const startAngle = -Math.PI / 2 - totalAngle / 2;
  const step = totalAngle / (text.length - 1);

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const angle = startAngle + i * step;
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);

    // Deep coastal navy text with crisp golden-hour shadow
    ctx.fillStyle = '#1c2d44';
    ctx.fillText(char, 0, 0);
    ctx.restore();
  }

  // Subtitle: "COASTAL EXPLORATION"
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.letterSpacing = '6px';
  ctx.fillStyle = '#7a6b5c';
  ctx.fillText('SUNSET BEACH • 1988', 512, 340);
  ctx.restore();

  // Finely ribbed neckline seam
  ctx.fillStyle = '#eae4d8';
  ctx.fillRect(0, 0, 1024, 40);
  ctx.strokeStyle = '#ded5c5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 40);
  ctx.lineTo(1024, 40);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Procedural Washed Light Blue Denim Texture with Authentic Twill Weave & Seams
 */
function createRealisticDenimTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Washed vintage light blue indigo gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, '#82a5c4');
  grad.addColorStop(0.35, '#97b8d4');
  grad.addColorStop(0.7, '#88abc9');
  grad.addColorStop(1, '#789bb9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Diagonal twill weave pattern (3/1 right-hand twill)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.4;
  for (let i = -1024; i < 2048; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 1024, 1024);
    ctx.stroke();
  }

  // Subtle faded knee whisker lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  for (let w = 0; w < 8; w++) {
    ctx.beginPath();
    ctx.ellipse(320, 480 + w * 25, 140, 10, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(704, 480 + w * 25, 140, 10, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Realistic tobacco-gold double stitching seams
  const drawDoubleStitch = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.save();
    ctx.strokeStyle = '#d4a359'; // tobacco gold thread
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x1 + 4, y1);
    ctx.lineTo(x2 + 4, y2);
    ctx.stroke();
    ctx.restore();
  };

  // Back pocket outlines
  const drawPocket = (px: number, py: number) => {
    ctx.save();
    ctx.strokeStyle = '#d4a359';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);

    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 140, py);
    ctx.lineTo(px + 140, py + 150);
    ctx.lineTo(px + 70, py + 195);
    ctx.lineTo(px, py + 150);
    ctx.closePath();
    ctx.stroke();

    // Decorative inner curved arc
    ctx.beginPath();
    ctx.moveTo(px + 20, py + 80);
    ctx.quadraticCurveTo(px + 70, py + 120, px + 120, py + 80);
    ctx.stroke();
    ctx.restore();
  };

  drawPocket(140, 160);
  drawPocket(744, 160);
  drawDoubleStitch(512, 0, 512, 1024); // Center back rise seam

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Procedural Chunky Platform Sneaker Texture
 */
function createRealisticSneakerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Clean off-white leather upper
  ctx.fillStyle = '#f8f6f0';
  ctx.fillRect(0, 0, 512, 512);

  // Tan natural rubber platform sole band
  ctx.fillStyle = '#d9cbbe';
  ctx.fillRect(0, 360, 512, 152);

  // Gum rubber tread lugs
  ctx.fillStyle = '#c7b4a2';
  for (let x = 15; x < 512; x += 36) {
    ctx.fillRect(x, 430, 18, 80);
  }

  // Crisp cotton laces pattern
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (let y = 80; y < 290; y += 45) {
    ctx.beginPath();
    ctx.moveTo(180, y);
    ctx.lineTo(332, y);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates the complete 3D Realistic Female Character Rig
 */
export function createFemaleCharacter(): CharacterRig {
  const root = new THREE.Group();
  root.name = 'RealisticFemaleCharacterRoot';

  // 1. Realistic PBR Materials
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf5e2d5,
    roughness: 0.55,
    metalness: 0.02,
  });

  // Dimensional warm brunette hair (rich warm chestnut brown)
  const hairColorHex = 0x4a3020;
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColorHex,
    roughness: 0.72,
    metalness: 0.04,
  });

  const dynamicFace = new ChibiDynamicFace();

  const tShirtTexture = createRealisticTShirtTexture();
  const tShirtMat = new THREE.MeshStandardMaterial({
    map: tShirtTexture,
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.02,
  });

  const denimTexture = createRealisticDenimTexture();
  const denimMat = new THREE.MeshStandardMaterial({
    map: denimTexture,
    roughness: 0.78,
    metalness: 0.03,
  });

  const sneakerTexture = createRealisticSneakerTexture();
  const sneakerMat = new THREE.MeshStandardMaterial({
    map: sneakerTexture,
    roughness: 0.68,
    metalness: 0.05,
  });

  // Rich caramel/saddle-tan pebble leather baguette shoulder bag
  const bagMat = new THREE.MeshStandardMaterial({
    color: 0xa86c38,
    roughness: 0.42,
    metalness: 0.12,
  });

  // Polished gold jewelry & hardware
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c95c,
    roughness: 0.22,
    metalness: 0.88,
  });

  // Body container (full character for TPV and lower body for FPV)
  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'BodyGroup';
  root.add(bodyGroup);

  // ==========================================
  // HIPS & PELVIS (Natural adult female center ~ y = 0.86m)
  // Total standing character height is ~1.68m
  // ==========================================
  const hipsGroup = new THREE.Group();
  hipsGroup.position.y = 0.86;
  bodyGroup.add(hipsGroup);

  // High-waisted jeans pelvis with natural feminine contour
  const hipsGeom = new THREE.CylinderGeometry(0.145, 0.162, 0.22, 20);
  hipsGeom.scale(1.14, 1.0, 0.94);
  const hipsMesh = new THREE.Mesh(hipsGeom, denimMat);
  hipsMesh.castShadow = true;
  hipsMesh.receiveShadow = true;
  hipsGroup.add(hipsMesh);

  // ==========================================
  // TORSO & RELAXED SUMMER TEE
  // Natural feminine torso silhouette (~0.38m length)
  // ==========================================
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.14;
  hipsGroup.add(torsoGroup);

  // Relaxed boxy summer cotton tee body
  const teeGeom = new THREE.CylinderGeometry(0.155, 0.168, 0.36, 20);
  teeGeom.scale(1.12, 1.0, 0.90);
  teeGeom.rotateZ(-0.02);
  const teeMesh = new THREE.Mesh(teeGeom, tShirtMat);
  teeMesh.position.y = 0.18;
  teeMesh.castShadow = true;
  teeMesh.receiveShadow = true;
  torsoGroup.add(teeMesh);

  // Elegant scoop neckline showing collarbones
  const collarGeom = new THREE.TorusGeometry(0.082, 0.012, 8, 22);
  collarGeom.rotateX(Math.PI / 2);
  collarGeom.rotateZ(0.06);
  const collarMesh = new THREE.Mesh(collarGeom, tShirtMat);
  collarMesh.position.set(0.01, 0.35, 0.01);
  torsoGroup.add(collarMesh);

  // Dainty gold chain necklace with round shell medallion pendant
  const chainGeom = new THREE.TorusGeometry(0.065, 0.0035, 8, 20);
  chainGeom.rotateX(Math.PI / 2);
  const chainMesh = new THREE.Mesh(chainGeom, goldMat);
  chainMesh.position.set(0.01, 0.33, 0.025);
  torsoGroup.add(chainMesh);

  const pendantGeom = new THREE.CylinderGeometry(0.014, 0.014, 0.003, 12);
  pendantGeom.rotateX(Math.PI / 2);
  const pendantMesh = new THREE.Mesh(pendantGeom, goldMat);
  pendantMesh.position.set(0.01, 0.26, 0.088);
  torsoGroup.add(pendantMesh);

  // Small caramel leather shoulder baguette bag under left arm
  const shoulderBag = new THREE.Group();
  shoulderBag.position.set(-0.18, 0.18, 0.02);
  torsoGroup.add(shoulderBag);

  const bagGeom = new THREE.BoxGeometry(0.065, 0.11, 0.16);
  const bagMesh = new THREE.Mesh(bagGeom, bagMat);
  bagMesh.rotation.z = 0.08;
  bagMesh.castShadow = true;
  shoulderBag.add(bagMesh);

  // Gold zipper trim
  const zipGeom = new THREE.BoxGeometry(0.012, 0.012, 0.14);
  const zipMesh = new THREE.Mesh(zipGeom, goldMat);
  zipMesh.position.set(0.035, 0.055, 0);
  shoulderBag.add(zipMesh);

  // Bag strap arching over left shoulder
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.015, 0.05, 0.07),
    new THREE.Vector3(-0.01, 0.17, 0.04),
    new THREE.Vector3(0.04, 0.23, 0.0),
    new THREE.Vector3(0.03, 0.15, -0.04),
    new THREE.Vector3(-0.015, 0.05, -0.07),
  ]);
  const strapGeom = new THREE.TubeGeometry(strapCurve, 16, 0.007, 6, false);
  const strapMesh = new THREE.Mesh(strapGeom, bagMat);
  shoulderBag.add(strapMesh);

  // ==========================================
  // NECK & REALISTIC ANATOMICAL HEAD
  // Classical human female head proportions
  // ==========================================
  const neckGroup = new THREE.Group();
  neckGroup.position.y = 0.36;
  torsoGroup.add(neckGroup);

  const neckGeom = new THREE.CylinderGeometry(0.038, 0.046, 0.11, 16);
  const neckMesh = new THREE.Mesh(neckGeom, skinMat);
  neckMesh.position.y = 0.055;
  neckMesh.castShadow = true;
  neckGroup.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.11;
  neckGroup.add(headGroup);

  // 1. Realistic Base Head Mesh (Skin material, refined cranial oval with feminine jawline)
  const headGeom = new THREE.SphereGeometry(0.125, 32, 28);
  headGeom.scale(0.94, 1.18, 1.02);
  const headMesh = new THREE.Mesh(headGeom, skinMat);
  headMesh.position.set(0, 0.14, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // 2. High-Definition Realistic Front Face Decal (Hazel eyes, lashes, brows, blush, glossy lips)
  const faceGeom = new THREE.PlaneGeometry(0.19, 0.20, 16, 16);
  const facePos = faceGeom.attributes.position;
  for (let i = 0; i < facePos.count; i++) {
    const px = facePos.getX(i);
    const py = facePos.getY(i);
    // Cylindrical contour wrapping gently over the front cheekbones and jaw
    const pz = - (px * px) * 2.8 - (py > 0 ? (py * py) * 1.0 : (py * py) * 0.4);
    facePos.setZ(i, pz);
  }
  faceGeom.computeVertexNormals();

  const faceMat = new THREE.MeshStandardMaterial({
    map: dynamicFace.texture,
    transparent: true,
    roughness: 0.52,
    metalness: 0.02,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  const faceMesh = new THREE.Mesh(faceGeom, faceMat);
  faceMesh.position.set(0, 0.138, 0.124);
  headGroup.add(faceMesh);

  // 3. 3D Sculpted Nose Bridge & Tip (Adds realistic depth from side profiles)
  const noseBridgeGeom = new THREE.CylinderGeometry(0.006, 0.009, 0.038, 8);
  noseBridgeGeom.rotateX(0.16);
  const noseBridge = new THREE.Mesh(noseBridgeGeom, skinMat);
  noseBridge.position.set(0, 0.142, 0.126);
  headGroup.add(noseBridge);

  const noseTipGeom = new THREE.SphereGeometry(0.008, 8, 8);
  noseTipGeom.scale(1.05, 0.85, 0.95);
  const noseTip = new THREE.Mesh(noseTipGeom, skinMat);
  noseTip.position.set(0, 0.126, 0.130);
  headGroup.add(noseTip);

  // 4. Realistic Anatomical Ears with Gold Huggie Hoops
  const earGeom = new THREE.SphereGeometry(0.026, 14, 12);
  earGeom.scale(0.5, 1.0, 0.65);
  const leftEar = new THREE.Mesh(earGeom, skinMat);
  leftEar.position.set(-0.118, 0.14, -0.01);
  headGroup.add(leftEar);

  const rightEar = new THREE.Mesh(earGeom, skinMat);
  rightEar.position.set(0.118, 0.14, -0.01);
  headGroup.add(rightEar);

  const hoopGeom = new THREE.TorusGeometry(0.009, 0.0025, 8, 14);
  hoopGeom.rotateY(Math.PI / 2);
  const leftHoop = new THREE.Mesh(hoopGeom, goldMat);
  leftHoop.position.set(-0.126, 0.122, -0.01);
  headGroup.add(leftHoop);

  const rightHoop = new THREE.Mesh(hoopGeom, goldMat);
  rightHoop.position.set(0.126, 0.122, -0.01);
  headGroup.add(rightHoop);

  // 5. Warm Brunette Hair Base Wrapping Top and Back of Skull (leaves face completely open)
  const hairCapGeom = new THREE.SphereGeometry(0.128, 26, 22);
  hairCapGeom.scale(0.98, 1.14, 0.86);
  const hairCapMesh = new THREE.Mesh(hairCapGeom, hairMat);
  hairCapMesh.position.set(0, 0.155, -0.045);
  hairCapMesh.castShadow = true;
  headGroup.add(hairCapMesh);

  // Side temple hair volumes framing the ears
  const templeGeom = new THREE.SphereGeometry(0.044, 12, 10);
  templeGeom.scale(0.65, 1.25, 0.9);
  const leftTemple = new THREE.Mesh(templeGeom, hairMat);
  leftTemple.position.set(-0.098, 0.16, 0.012);
  headGroup.add(leftTemple);

  const rightTemple = new THREE.Mesh(templeGeom, hairMat);
  rightTemple.position.set(0.098, 0.16, 0.012);
  headGroup.add(rightTemple);

  // 6. Chic High Messy Bun (Topknot / Beach Bun)
  const bunGroup = new THREE.Group();
  bunGroup.position.set(0, 0.32, -0.04);
  headGroup.add(bunGroup);

  const bunMainGeom = new THREE.SphereGeometry(0.075, 18, 16);
  bunMainGeom.scale(1.15, 0.95, 1.05);
  const bunMain = new THREE.Mesh(bunMainGeom, hairMat);
  bunMain.castShadow = true;
  bunGroup.add(bunMain);

  const bunSwirlGeom = new THREE.TorusGeometry(0.052, 0.024, 10, 20);
  bunSwirlGeom.rotateX(Math.PI / 2);
  const bunSwirl = new THREE.Mesh(bunSwirlGeom, hairMat);
  bunSwirl.position.y = -0.025;
  bunGroup.add(bunSwirl);

  // Loose strand wisps on the bun
  for (let b = 0; b < 5; b++) {
    const wispGeom = new THREE.CylinderGeometry(0.008, 0.003, 0.07, 6);
    const wisp = new THREE.Mesh(wispGeom, hairMat);
    wisp.position.set(
      Math.sin((b * Math.PI * 2) / 5) * 0.065,
      0.04,
      Math.cos((b * Math.PI * 2) / 5) * 0.065
    );
    wisp.rotation.set((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7);
    bunGroup.add(wisp);
  }

  // 7. Feathered Curtain Bangs (Center parted, framing upper forehead)
  const bangsGroup = new THREE.Group();
  bangsGroup.position.set(0, 0.235, 0.095);
  headGroup.add(bangsGroup);

  const bangGeomL = new THREE.ConeGeometry(0.038, 0.10, 10);
  bangGeomL.rotateZ(0.28);
  bangGeomL.rotateX(-0.20);
  const bangL = new THREE.Mesh(bangGeomL, hairMat);
  bangL.position.set(-0.045, -0.015, 0.012);
  bangsGroup.add(bangL);

  const bangGeomR = new THREE.ConeGeometry(0.038, 0.10, 10);
  bangGeomR.rotateZ(-0.28);
  bangGeomR.rotateX(-0.20);
  const bangR = new THREE.Mesh(bangGeomR, hairMat);
  bangR.position.set(0.045, -0.015, 0.012);
  bangsGroup.add(bangR);

  // 8. Face-Framing Side Tendrils & Nape Strands
  const sideLockGeom = new THREE.CylinderGeometry(0.014, 0.004, 0.18, 8);
  sideLockGeom.rotateZ(0.12);
  const leftSideLock = new THREE.Mesh(sideLockGeom, hairMat);
  leftSideLock.position.set(-0.11, 0.11, 0.03);
  headGroup.add(leftSideLock);

  const rightSideLock = new THREE.Mesh(sideLockGeom, hairMat);
  rightSideLock.rotation.z = -0.12;
  rightSideLock.position.set(0.11, 0.11, 0.03);
  headGroup.add(rightSideLock);

  const napeLockGeom = new THREE.CylinderGeometry(0.012, 0.005, 0.10, 6);
  const napeLock = new THREE.Mesh(napeLockGeom, hairMat);
  napeLock.position.set(0, 0.04, -0.12);
  headGroup.add(napeLock);

  // ==========================================
  // ARMS & HANDS (Realistic proportions ~0.64m total)
  // ==========================================
  // Left Arm (near shoulder bag)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.19, 0.32, 0.0);
  torsoGroup.add(leftArm);

  const sleeveGeom = new THREE.CylinderGeometry(0.058, 0.054, 0.12, 14);
  const leftSleeve = new THREE.Mesh(sleeveGeom, tShirtMat);
  leftSleeve.position.y = -0.05;
  leftSleeve.castShadow = true;
  leftArm.add(leftSleeve);

  const upperArmGeom = new THREE.CylinderGeometry(0.034, 0.030, 0.26, 12);
  const leftUpperArm = new THREE.Mesh(upperArmGeom, skinMat);
  leftUpperArm.position.y = -0.16;
  leftUpperArm.castShadow = true;
  leftArm.add(leftUpperArm);

  const leftForearm = new THREE.Group();
  leftForearm.position.y = -0.28;
  leftArm.add(leftForearm);

  const forearmGeom = new THREE.CylinderGeometry(0.029, 0.024, 0.24, 12);
  const leftForearmMesh = new THREE.Mesh(forearmGeom, skinMat);
  leftForearmMesh.position.y = -0.12;
  leftForearmMesh.castShadow = true;
  leftForearm.add(leftForearmMesh);

  // Feminine sculpted hand with thumb & fingers
  const leftHandGroup = new THREE.Group();
  leftHandGroup.position.y = -0.25;
  leftForearm.add(leftHandGroup);

  const palmGeom = new THREE.BoxGeometry(0.034, 0.052, 0.018);
  const leftPalmMesh = new THREE.Mesh(palmGeom, skinMat);
  leftPalmMesh.castShadow = true;
  leftHandGroup.add(leftPalmMesh);

  // Thumb
  const thumbGeom = new THREE.CylinderGeometry(0.007, 0.006, 0.032, 8);
  thumbGeom.rotateZ(0.4);
  const leftThumb = new THREE.Mesh(thumbGeom, skinMat);
  leftThumb.position.set(0.02, 0.01, 0.008);
  leftHandGroup.add(leftThumb);

  // Right Arm
  const rightArm = new THREE.Group();
  rightArm.position.set(0.19, 0.32, 0.0);
  torsoGroup.add(rightArm);

  const rightSleeve = new THREE.Mesh(sleeveGeom, tShirtMat);
  rightSleeve.position.y = -0.05;
  rightSleeve.castShadow = true;
  rightArm.add(rightSleeve);

  const rightUpperArm = new THREE.Mesh(upperArmGeom, skinMat);
  rightUpperArm.position.y = -0.16;
  rightUpperArm.castShadow = true;
  rightArm.add(rightUpperArm);

  const rightForearm = new THREE.Group();
  rightForearm.position.y = -0.28;
  rightArm.add(rightForearm);

  const rightForearmMesh = new THREE.Mesh(forearmGeom, skinMat);
  rightForearmMesh.position.y = -0.12;
  rightForearmMesh.castShadow = true;
  rightForearm.add(rightForearmMesh);

  // Dainty gold bracelet on right wrist
  const braceletGeom = new THREE.TorusGeometry(0.028, 0.003, 8, 16);
  braceletGeom.rotateX(Math.PI / 2);
  const braceletMesh = new THREE.Mesh(braceletGeom, goldMat);
  braceletMesh.position.y = -0.22;
  rightForearm.add(braceletMesh);

  const rightHandGroup = new THREE.Group();
  rightHandGroup.position.y = -0.25;
  rightForearm.add(rightHandGroup);

  const rightPalmMesh = new THREE.Mesh(palmGeom, skinMat);
  rightPalmMesh.castShadow = true;
  rightHandGroup.add(rightPalmMesh);

  const rightThumb = new THREE.Mesh(thumbGeom, skinMat);
  rightThumb.position.set(-0.02, 0.01, 0.008);
  rightHandGroup.add(rightThumb);

  // 3D Held Prop in right hand (Seashell & Rare Gem Stone)
  const heldPropGroup = new THREE.Group();
  heldPropGroup.position.set(0, -0.04, 0.035);
  heldPropGroup.visible = false;
  rightHandGroup.add(heldPropGroup);

  const shellPropGeom = new THREE.ConeGeometry(0.038, 0.07, 12);
  shellPropGeom.rotateX(Math.PI / 4);
  const shellPropMat = new THREE.MeshStandardMaterial({
    color: 0xfdebd0,
    roughness: 0.35,
    metalness: 0.15,
  });
  const shellPropMesh = new THREE.Mesh(shellPropGeom, shellPropMat);
  heldPropGroup.add(shellPropMesh);

  const stonePropGeom = new THREE.DodecahedronGeometry(0.032, 1);
  stonePropGeom.scale(1.2, 0.8, 1.0);
  const stonePropMat = new THREE.MeshStandardMaterial({
    color: 0x48cae4,
    roughness: 0.25,
    metalness: 0.35,
    emissive: 0x0077b6,
    emissiveIntensity: 0.45,
  });
  const stonePropMesh = new THREE.Mesh(stonePropGeom, stonePropMat);
  heldPropGroup.add(stonePropMesh);

  // ==========================================
  // REALISTIC LEGS & SNEAKERS (~0.86m total leg length)
  // Wide-leg washed denim jeans & chunky platform sneakers
  // ==========================================
  // Left Leg
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.09, -0.04, 0.0);
  hipsGroup.add(leftLeg);

  const jeanThighGeom = new THREE.CylinderGeometry(0.088, 0.094, 0.42, 16);
  const leftJeanThigh = new THREE.Mesh(jeanThighGeom, denimMat);
  leftJeanThigh.position.y = -0.21;
  leftJeanThigh.castShadow = true;
  leftJeanThigh.receiveShadow = true;
  leftLeg.add(leftJeanThigh);

  const leftCalf = new THREE.Group();
  leftCalf.position.y = -0.42;
  leftLeg.add(leftCalf);

  const jeanCalfGeom = new THREE.CylinderGeometry(0.096, 0.116, 0.40, 16);
  const leftJeanCalf = new THREE.Mesh(jeanCalfGeom, denimMat);
  leftJeanCalf.position.y = -0.20;
  leftJeanCalf.castShadow = true;
  leftJeanCalf.receiveShadow = true;
  leftCalf.add(leftJeanCalf);

  const hemRingGeom = new THREE.TorusGeometry(0.114, 0.016, 8, 16);
  hemRingGeom.rotateX(Math.PI / 2);
  const leftHem = new THREE.Mesh(hemRingGeom, denimMat);
  leftHem.position.y = -0.39;
  leftCalf.add(leftHem);

  // Left Platform Sneaker
  const leftFoot = new THREE.Group();
  leftFoot.position.y = -0.40;
  leftCalf.add(leftFoot);

  const shoeGeom = new THREE.BoxGeometry(0.088, 0.065, 0.22);
  shoeGeom.translate(0, 0.01, 0.035);
  const leftShoeMesh = new THREE.Mesh(shoeGeom, sneakerMat);
  leftShoeMesh.castShadow = true;
  leftShoeMesh.receiveShadow = true;
  leftFoot.add(leftShoeMesh);

  const soleGeom = new THREE.BoxGeometry(0.094, 0.035, 0.23);
  soleGeom.translate(0, -0.038, 0.035);
  const leftSoleMesh = new THREE.Mesh(soleGeom, sneakerMat);
  leftSoleMesh.castShadow = true;
  leftSoleMesh.receiveShadow = true;
  leftFoot.add(leftSoleMesh);

  // Right Leg
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.09, -0.04, 0.0);
  hipsGroup.add(rightLeg);

  const rightJeanThigh = new THREE.Mesh(jeanThighGeom, denimMat);
  rightJeanThigh.position.y = -0.21;
  rightJeanThigh.castShadow = true;
  rightJeanThigh.receiveShadow = true;
  rightLeg.add(rightJeanThigh);

  const rightCalf = new THREE.Group();
  rightCalf.position.y = -0.42;
  rightLeg.add(rightCalf);

  const rightJeanCalf = new THREE.Mesh(jeanCalfGeom, denimMat);
  rightJeanCalf.position.y = -0.20;
  rightJeanCalf.castShadow = true;
  rightJeanCalf.receiveShadow = true;
  rightCalf.add(rightJeanCalf);

  const rightHem = new THREE.Mesh(hemRingGeom, denimMat);
  rightHem.position.y = -0.39;
  rightCalf.add(rightHem);

  // Right Platform Sneaker
  const rightFoot = new THREE.Group();
  rightFoot.position.y = -0.40;
  rightCalf.add(rightFoot);

  const rightShoeMesh = new THREE.Mesh(shoeGeom, sneakerMat);
  rightShoeMesh.castShadow = true;
  rightShoeMesh.receiveShadow = true;
  rightFoot.add(rightShoeMesh);

  const rightSoleMesh = new THREE.Mesh(soleGeom, sneakerMat);
  rightSoleMesh.castShadow = true;
  rightSoleMesh.receiveShadow = true;
  rightFoot.add(rightSoleMesh);

  // ==========================================
  // FIRST-PERSON VIEW (FPV) DEDICATED ARMS & HANDS
  // Attached directly to character root
  // Perfectly mirrors the realistic tee & skin tone
  // ==========================================
  const fpvArmsGroup = new THREE.Group();
  fpvArmsGroup.name = 'RealisticFPVArms';
  root.add(fpvArmsGroup);

  // Left FPV Arm
  const fpvLeftArm = new THREE.Group();
  fpvLeftArm.position.set(-0.20, 1.25, -0.12);
  fpvArmsGroup.add(fpvLeftArm);

  const fpvSleeveGeom = new THREE.CylinderGeometry(0.062, 0.058, 0.16, 14);
  const fpvLeftSleeve = new THREE.Mesh(fpvSleeveGeom, tShirtMat);
  fpvLeftSleeve.rotation.x = Math.PI / 4;
  fpvLeftArm.add(fpvLeftSleeve);

  const fpvArmGeom = new THREE.CylinderGeometry(0.034, 0.028, 0.26, 12);
  const fpvLeftForearm = new THREE.Mesh(fpvArmGeom, skinMat);
  fpvLeftForearm.position.set(0.03, -0.14, 0.16);
  fpvLeftForearm.rotation.x = Math.PI / 3;
  fpvLeftArm.add(fpvLeftForearm);

  const fpvHandGeom = new THREE.BoxGeometry(0.045, 0.026, 0.08);
  const fpvLeftHand = new THREE.Mesh(fpvHandGeom, skinMat);
  fpvLeftHand.position.set(0.04, -0.24, 0.28);
  fpvLeftArm.add(fpvLeftHand);

  // Right FPV Arm
  const fpvRightArm = new THREE.Group();
  fpvRightArm.position.set(0.20, 1.25, -0.12);
  fpvArmsGroup.add(fpvRightArm);

  const fpvRightSleeve = new THREE.Mesh(fpvSleeveGeom, tShirtMat);
  fpvRightSleeve.rotation.x = Math.PI / 4;
  fpvRightArm.add(fpvRightSleeve);

  const fpvRightForearm = new THREE.Mesh(fpvArmGeom, skinMat);
  fpvRightForearm.position.set(-0.03, -0.14, 0.16);
  fpvRightForearm.rotation.x = Math.PI / 3;
  fpvRightArm.add(fpvRightForearm);

  const fpvRightHand = new THREE.Mesh(fpvHandGeom, skinMat);
  fpvRightHand.position.set(-0.04, -0.24, 0.28);
  fpvRightArm.add(fpvRightHand);

  // 3D Held Prop for First-Person View (FPV)
  const fpvHeldPropGroup = new THREE.Group();
  fpvHeldPropGroup.position.set(0, -0.04, 0.08);
  fpvHeldPropGroup.visible = false;
  fpvRightHand.add(fpvHeldPropGroup);

  const fpvShellMesh = new THREE.Mesh(shellPropGeom, shellPropMat);
  fpvHeldPropGroup.add(fpvShellMesh);

  const fpvStoneMesh = new THREE.Mesh(stonePropGeom, stonePropMat);
  fpvHeldPropGroup.add(fpvStoneMesh);

  // ==========================================
  // ANIMATION STATES & RIG UPDATE
  // ==========================================
  const animationController = new CharacterAnimationController();
  let isThirdPersonView = false;

  const setThirdPerson = (tp: boolean) => {
    isThirdPersonView = tp;
    headGroup.visible = tp; // In FPV, hide head so camera does not clip head mesh
    fpvArmsGroup.visible = !tp; // In FPV, show dedicated FPV hands
  };

  setThirdPerson(false);

  const triggerPickupAnimation = (itemType: string = 'shell') => {
    animationController.triggerPickup(itemType);
  };

  const playGesture = (gesture: GestureType) => {
    animationController.playGesture(gesture);
  };

  const setExpression = (expr: FacialExpressionType) => {
    animationController.setFacialExpression(expr);
  };

  const getExpression = () => animationController.expression;
  const getCurrentGesture = () => animationController.currentGesture;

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
    isRunning?: boolean
  ) => {
    if (isThirdPerson !== isThirdPersonView) {
      setThirdPerson(isThirdPerson);
    }

    if (isBending && animationController.jumpState === 'grounded') {
      animationController.triggerPickup('shell');
    }

    // 1. Advance the Animation State Machine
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
      isRunning
    );

    // 2. Apply Pelvis & Torso Pose scaled to realistic adult height (~0.86m hip base)
    hipsGroup.position.y = (pose.hipsOffsetY / 0.68) * 0.86;
    hipsGroup.rotation.y = pose.hipsRotationY;
    hipsGroup.rotation.z = pose.hipsRotationZ;

    torsoGroup.rotation.x = pose.torsoRotationX;
    torsoGroup.rotation.y = pose.torsoRotationY;
    torsoGroup.rotation.z = pose.torsoRotationZ;

    // 3. Head Look-At & Directional Tracking
    headGroup.rotation.x = pose.headRotationX;
    headGroup.rotation.y = pose.headRotationY;
    headGroup.rotation.z = pose.headRotationZ;

    // Messy hair bun secondary physics
    bunGroup.position.y = 0.32 + pose.hairBunBounceY;

    // 4. Legs, Knees & Feet Kinematics
    leftLeg.rotation.x = pose.leftLegX;
    leftLeg.rotation.z = pose.leftLegZ;
    leftCalf.rotation.x = pose.leftCalfX;
    leftFoot.rotation.x = pose.leftFootX;

    rightLeg.rotation.x = pose.rightLegX;
    rightLeg.rotation.z = pose.rightLegZ;
    rightCalf.rotation.x = pose.rightCalfX;
    rightFoot.rotation.x = pose.rightFootX;

    // 5. Arms, Forearms & Hands Kinematics
    leftArm.rotation.x = pose.leftArmX;
    leftArm.rotation.y = pose.leftArmY;
    leftArm.rotation.z = pose.leftArmZ;
    leftForearm.rotation.x = pose.leftForearmX;

    rightArm.rotation.x = pose.rightArmX;
    rightArm.rotation.y = pose.rightArmY;
    rightArm.rotation.z = pose.rightArmZ;
    rightForearm.rotation.x = pose.rightForearmX;

    // Shoulder Bag reactive sway
    shoulderBag.rotation.z = pose.shoulderBagZ;

    // 6. Facial Expression & Natural Blinking Update
    dynamicFace.update(animationController.expression, animationController.isBlinking);

    // 7. Hand Prop (Shell / Rare Stone) Inspection & Stowing
    const isStone = animationController.heldItemType?.startsWith('stone');
    shellPropMesh.visible = !isStone;
    stonePropMesh.visible = !!isStone;
    fpvShellMesh.visible = !isStone;
    fpvStoneMesh.visible = !!isStone;

    heldPropGroup.visible = pose.isHoldingProp;
    heldPropGroup.scale.setScalar(pose.propScale);
    fpvHeldPropGroup.visible = pose.isHoldingProp;
    fpvHeldPropGroup.scale.setScalar(pose.propScale);

    // 8. First-Person View (FPV) Arms Coordination
    if (!isThirdPerson) {
      if (animationController.jumpState === 'airborne') {
        fpvArmsGroup.position.y = THREE.MathUtils.lerp(fpvArmsGroup.position.y, 0.14, 0.2);
        fpvLeftArm.position.y = 1.25 + 0.08;
        fpvRightArm.position.y = 1.25 + 0.08;
      } else if (pose.isHoldingProp) {
        fpvArmsGroup.position.y = THREE.MathUtils.lerp(fpvArmsGroup.position.y, -0.15, 0.25);
        fpvRightArm.position.z = THREE.MathUtils.lerp(fpvRightArm.position.z, 0.16, 0.25);
        fpvRightArm.position.x = THREE.MathUtils.lerp(fpvRightArm.position.x, 0.12, 0.25);
      } else if (animationController.currentGesture === 'wave') {
        fpvRightArm.position.y = 1.25 + 0.18;
        fpvRightArm.position.z = -0.12 + 0.16;
      } else if (animationController.currentGesture === 'point') {
        fpvRightArm.position.y = 1.25 + 0.12;
        fpvRightArm.position.z = -0.12 + 0.24;
      } else if (isMoving) {
        const cycle = (animationController as unknown as { walkCycle: number }).walkCycle || 0;
        const fpvBobY = Math.sin(cycle * 2) * (speed > 3.4 ? 0.045 : 0.028);
        const fpvSwayX = Math.cos(cycle) * 0.022;
        fpvLeftArm.position.y = 1.25 + fpvBobY;
        fpvRightArm.position.y = 1.25 + fpvBobY;
        fpvLeftArm.position.x = -0.20 + fpvSwayX;
        fpvRightArm.position.x = 0.20 + fpvSwayX;
        fpvRightArm.position.z = -0.12;
      } else {
        const breath = Math.sin(performance.now() * 0.0016) * 0.012;
        const pitchRaise = Math.max(0, camPitch) * 0.18;
        fpvLeftArm.position.y = 1.25 + breath + pitchRaise;
        fpvRightArm.position.y = 1.25 + breath + pitchRaise;
        fpvLeftArm.position.x = -0.20;
        fpvRightArm.position.x = 0.20;
        fpvRightArm.position.z = -0.12;
      }
    }
  };

  return {
    root,
    bodyGroup,
    fpvArmsGroup,
    headGroup,
    torsoGroup,
    hipsGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftForearm,
    rightForearm,
    leftCalf,
    rightCalf,
    leftFoot,
    rightFoot,
    shoulderBag,
    update,
    setThirdPerson,
    triggerPickupAnimation,
    playGesture,
    toggleGesture: () => animationController.toggleGesture(),
    cycleHeadLook: () => animationController.cycleHeadLook(),
    setExpression,
    getExpression,
    getCurrentGesture,
    playClip: () => {},
    stopClip: () => {},
    getActiveClipName: () => null,
    animationController,
  };
}
