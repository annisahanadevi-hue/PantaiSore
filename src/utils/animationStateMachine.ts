/**
 * Character Animation State Machine & Procedural Kinematics
 * Sunset Beach VR - Realistic Locomotion, Transitions, Emotes & Facial Expressions
 */
import * as THREE from 'three';

export type LocomotionState = 'idle' | 'walk' | 'run';
export type JumpState = 'grounded' | 'anticipation' | 'airborne' | 'landing';
export type GestureType =
  | 'none'
  | 'wave'
  | 'point'
  | 'thumbsup'
  | 'foldarms'
  | 'shrug'
  | 'cheer'
  | 'greet'
  | 'breeze';
export type FacialExpressionType =
  | 'neutral'
  | 'happy'
  | 'surprised'
  | 'sad'
  | 'pout'
  | 'smirk';
export type HeadGlanceDirection = 'center' | 'left' | 'right';

export interface AnimationStateMachineConfig {
  walkSpeedThreshold?: number;
  runSpeedThreshold?: number;
  walkStrideLength?: number;
  runStrideLength?: number;
}

export interface AnimationPoseOutput {
  // Spine & Hips
  hipsOffsetY: number;
  hipsRotationY: number;
  hipsRotationZ: number;
  torsoRotationX: number;
  torsoRotationY: number;
  torsoRotationZ: number;

  // Legs & Feet (Radians)
  leftLegX: number;
  leftLegZ: number;
  leftCalfX: number;
  leftFootX: number;
  rightLegX: number;
  rightLegZ: number;
  rightCalfX: number;
  rightFootX: number;

  // Arms & Hands (Radians)
  leftArmX: number;
  leftArmY: number;
  leftArmZ: number;
  leftForearmX: number;
  rightArmX: number;
  rightArmY: number;
  rightArmZ: number;
  rightForearmX: number;

  // Head look-at
  headRotationX: number;
  headRotationY: number;
  headRotationZ: number;

  // Secondary elements
  shoulderBagZ: number;
  hairBunBounceY: number;

  // Props
  isHoldingProp: boolean;
  propScale: number;
}

export class CharacterAnimationController {
  // Current states
  public locomotion: LocomotionState = 'idle';
  public jumpState: JumpState = 'grounded';
  public currentGesture: GestureType = 'none';
  public expression: FacialExpressionType = 'neutral';

  // Timers & progression
  public walkCycle: number = 0;
  private gestureTimer: number = 0;
  private gestureDuration: number = 0;
  private pickupTimer: number = 0;
  public pickupPhase: 'none' | 'reach' | 'lift' | 'inspect' | 'stow' = 'none';
  public heldItemType: string | null = null;
  public isHoldingProp: boolean = false;

  // Jump progression
  private jumpProgressTimer: number = 0;
  private landingCompression: number = 0;

  // Head glance direction (Q key on desktop: center -> left -> right)
  public headGlance: HeadGlanceDirection = 'center';

  // Head look-at tracking (target angles smoothed with damping)
  private currentHeadPitch: number = 0;
  private currentHeadYaw: number = 0;

  // Natural eye blinking
  private blinkTimer: number = 0;
  private nextBlinkInterval: number = 3.2;
  public isBlinking: boolean = false;

  // Configuration
  private readonly walkStride: number = 0.65;
  private readonly runStride: number = 1.05;

  constructor(config?: AnimationStateMachineConfig) {
    if (config?.walkStrideLength) this.walkStride = config.walkStrideLength;
    if (config?.runStrideLength) this.runStride = config.runStrideLength;
  }

  /**
   * Triggers an expressive hand gesture
   */
  public playGesture(gesture: GestureType, duration: number = 2.6) {
    this.currentGesture = gesture;
    this.gestureTimer = 0;
    this.gestureDuration = duration;

    // Harmonize facial expression with the gesture
    if (gesture === 'wave' || gesture === 'greet' || gesture === 'breeze' || gesture === 'thumbsup') {
      this.expression = 'happy';
    } else if (gesture === 'cheer') {
      this.expression = 'surprised';
    } else if (gesture === 'shrug') {
      this.expression = 'surprised';
    } else if (gesture === 'foldarms') {
      this.expression = 'neutral';
    }
  }

  /**
   * Cycles or toggles hand gestures (F key on desktop / Gestur button on smartphone)
   */
  public toggleGesture(): GestureType {
    const sequence: GestureType[] = ['wave', 'point', 'thumbsup', 'foldarms', 'shrug', 'cheer'];
    const currentIndex = sequence.indexOf(this.currentGesture);
    let nextGesture: GestureType;
    if (currentIndex === -1 || currentIndex === sequence.length - 1) {
      nextGesture = this.currentGesture === 'none' ? sequence[0] : 'none';
    } else {
      nextGesture = sequence[currentIndex + 1];
    }

    this.playGesture(nextGesture);
    return nextGesture;
  }

  /**
   * Cycles head glance direction (Q key on desktop)
   */
  public cycleHeadLook(): HeadGlanceDirection {
    if (this.headGlance === 'center') {
      this.headGlance = 'left';
    } else if (this.headGlance === 'left') {
      this.headGlance = 'right';
    } else {
      this.headGlance = 'center';
    }
    return this.headGlance;
  }

  /**
   * Sets facial expression
   */
  public setFacialExpression(expr: FacialExpressionType) {
    this.expression = expr;
  }

  /**
   * Triggers realistic item pick up from beach sand, inspection in hands, then stowing
   */
  public triggerPickup(itemType: string = 'shell') {
    this.heldItemType = itemType;
    this.pickupPhase = 'reach';
    this.pickupTimer = 0;
    this.expression = 'surprised';
  }

  /**
   * Main state machine update loop
   */
  public update(
    delta: number,
    groundSpeed: number,
    isGrounded: boolean,
    verticalVelocity: number,
    isSitting: boolean,
    sitProgress: number,
    camPitch: number,
    camYawOffset: number = 0,
    isSprinting?: boolean
  ): AnimationPoseOutput {
    // 1. Natural eye blinking state
    this.blinkTimer += delta;
    if (this.blinkTimer >= this.nextBlinkInterval) {
      this.isBlinking = true;
      if (this.blinkTimer >= this.nextBlinkInterval + 0.15) {
        this.isBlinking = false;
        this.blinkTimer = 0;
        this.nextBlinkInterval = 2.8 + Math.random() * 3.5;
      }
    } else {
      this.isBlinking = false;
    }

    // 2. Smooth Head Look-At & Directional Glance (clamped to realistic neck anatomical ranges)
    const glanceYawOffset = this.headGlance === 'left' ? 0.65 : this.headGlance === 'right' ? -0.65 : 0;
    const targetPitch = THREE.MathUtils.clamp(camPitch * 0.65, -0.7, 0.75);
    const targetYaw = THREE.MathUtils.clamp((camYawOffset + glanceYawOffset) * 0.75, -1.1, 1.1);
    this.currentHeadPitch = THREE.MathUtils.damp(this.currentHeadPitch, targetPitch, 8.0, delta);
    this.currentHeadYaw = THREE.MathUtils.damp(this.currentHeadYaw, targetYaw, 8.0, delta);

    // 3. Jump State Machine
    if (!isGrounded) {
      this.jumpState = 'airborne';
    } else if (this.jumpState === 'airborne') {
      // Just landed!
      this.jumpState = 'landing';
      this.landingCompression = 1.0;
    } else if (this.jumpState === 'landing') {
      this.landingCompression = THREE.MathUtils.damp(this.landingCompression, 0.0, 12.0, delta);
      if (this.landingCompression < 0.05) {
        this.jumpState = 'grounded';
        this.landingCompression = 0;
      }
    }

    // 4. Locomotion State Transition (Zero Foot-Sliding Stride Math)
    // Standing still = default upright idle; moving = walk; Shift held = run
    const isMoving = groundSpeed > 0.08 && isGrounded && !isSitting;
    const isRunning = isSprinting !== undefined ? (isSprinting && isMoving) : (groundSpeed > 3.4);

    if (!isMoving) {
      this.locomotion = 'idle';
      // Decay walk cycle gradually so feet return gently to rest
      this.walkCycle = THREE.MathUtils.damp(this.walkCycle, Math.round(this.walkCycle / Math.PI) * Math.PI, 6.0, delta);
    } else if (isRunning) {
      this.locomotion = 'run';
      // Stride frequency directly proportional to translation speed
      const strideFreq = (groundSpeed / this.runStride) * Math.PI;
      this.walkCycle += delta * strideFreq;
    } else {
      this.locomotion = 'walk';
      const strideFreq = (groundSpeed / this.walkStride) * Math.PI;
      this.walkCycle += delta * strideFreq;
    }

    // 5. Gestures Timer
    if (this.currentGesture !== 'none') {
      this.gestureTimer += delta;
      if (this.gestureTimer >= this.gestureDuration) {
        this.currentGesture = 'none';
        this.gestureTimer = 0;
        if (this.expression !== 'neutral') {
          this.expression = 'neutral';
        }
      }
    }

    // 6. Pickup & Inspect Item Sequence
    let pickupProgress = 0;
    let propScale = 0;
    if (this.pickupPhase !== 'none') {
      this.pickupTimer += delta;
      // Phase 1: Reach down (0.0s - 0.5s)
      if (this.pickupPhase === 'reach') {
        pickupProgress = Math.min(1.0, this.pickupTimer / 0.5);
        if (this.pickupTimer >= 0.5) {
          this.pickupPhase = 'lift';
          this.isHoldingProp = true;
          this.expression = 'happy';
        }
      }
      // Phase 2: Lift up and inspect (0.5s - 1.6s)
      else if (this.pickupPhase === 'lift' || this.pickupPhase === 'inspect') {
        this.isHoldingProp = true;
        propScale = 1.0;
        if (this.pickupTimer >= 1.6) {
          this.pickupPhase = 'stow';
        }
      }
      // Phase 3: Stow into shoulder bag (1.6s - 2.3s)
      else if (this.pickupPhase === 'stow') {
        this.isHoldingProp = true;
        const stowProgress = (this.pickupTimer - 1.6) / 0.7;
        propScale = Math.max(0.0, 1.0 - stowProgress);
        if (this.pickupTimer >= 2.3) {
          this.pickupPhase = 'none';
          this.isHoldingProp = false;
          this.heldItemType = null;
          this.expression = 'neutral';
        }
      }
    }

    // Default base pose
    const pose: AnimationPoseOutput = {
      hipsOffsetY: 0.68,
      hipsRotationY: 0,
      hipsRotationZ: 0,
      torsoRotationX: 0,
      torsoRotationY: 0,
      torsoRotationZ: 0,
      leftLegX: 0,
      leftLegZ: 0,
      leftCalfX: 0,
      leftFootX: 0,
      rightLegX: 0,
      rightLegZ: 0,
      rightCalfX: 0,
      rightFootX: 0,
      leftArmX: 0.08,
      leftArmY: 0,
      leftArmZ: 0,
      leftForearmX: 0.12,
      rightArmX: 0.08,
      rightArmY: 0,
      rightArmZ: 0,
      rightForearmX: 0.12,
      headRotationX: this.currentHeadPitch,
      headRotationY: this.currentHeadYaw,
      headRotationZ: 0,
      shoulderBagZ: 0,
      hairBunBounceY: 0,
      isHoldingProp: this.isHoldingProp,
      propScale,
    };

    // A. SITTING ON SAND
    if (isSitting || sitProgress > 0.01) {
      const p = sitProgress;
      pose.hipsOffsetY = THREE.MathUtils.lerp(0.68, 0.16, p);
      pose.torsoRotationX = THREE.MathUtils.lerp(0, 0.06, p);
      pose.leftLegX = THREE.MathUtils.lerp(0, -Math.PI / 2.2, p);
      pose.rightLegX = THREE.MathUtils.lerp(0, -Math.PI / 2.05, p);
      pose.leftLegZ = THREE.MathUtils.lerp(0, -0.22, p);
      pose.rightLegZ = THREE.MathUtils.lerp(0, 0.25, p);
      pose.leftCalfX = THREE.MathUtils.lerp(0, Math.PI / 2.6, p);
      pose.rightCalfX = THREE.MathUtils.lerp(0, Math.PI / 2.4, p);
      pose.leftArmX = THREE.MathUtils.lerp(0.08, 0.52, p);
      pose.rightArmX = THREE.MathUtils.lerp(0.08, 0.48, p);
      pose.leftArmZ = THREE.MathUtils.lerp(0, 0.16, p);
      pose.rightArmZ = THREE.MathUtils.lerp(0, -0.16, p);
      pose.leftForearmX = THREE.MathUtils.lerp(0.12, 0.65, p);
      pose.rightForearmX = THREE.MathUtils.lerp(0.12, 0.65, p);

      // Subtle resting breath
      const restBreath = Math.sin(performance.now() * 0.0016) * 0.012 * p;
      pose.hipsOffsetY += restBreath;
      return pose;
    }

    // B. PICKUP ANIMATION OVERRIDE
    if (this.pickupPhase !== 'none') {
      if (this.pickupPhase === 'reach') {
        const factor = Math.sin(pickupProgress * Math.PI * 0.5);
        pose.hipsOffsetY = THREE.MathUtils.lerp(0.68, 0.42, factor);
        pose.torsoRotationX = THREE.MathUtils.lerp(0, 0.85, factor);
        pose.headRotationX = THREE.MathUtils.lerp(this.currentHeadPitch, 0.45, factor);
        pose.rightArmX = THREE.MathUtils.lerp(0.08, 1.45, factor);
        pose.rightForearmX = THREE.MathUtils.lerp(0.12, 0.4, factor);
        pose.leftArmX = THREE.MathUtils.lerp(0.08, 0.35, factor);
        pose.leftLegX = -0.35 * factor;
        pose.rightLegX = -0.25 * factor;
        pose.leftCalfX = 0.5 * factor;
        pose.rightCalfX = 0.45 * factor;
      } else if (this.pickupPhase === 'lift' || this.pickupPhase === 'inspect') {
        // Holding item up to chest height and inspecting it
        pose.hipsOffsetY = 0.68;
        pose.torsoRotationX = 0.05;
        pose.headRotationX = 0.35; // looking down at hands
        pose.rightArmX = 0.95;
        pose.rightArmZ = -0.35;
        pose.rightForearmX = 0.95;
        pose.leftArmX = 0.85;
        pose.leftArmZ = 0.35;
        pose.leftForearmX = 0.95;
      } else if (this.pickupPhase === 'stow') {
        // Placing into shoulder bag on left side
        pose.rightArmX = 0.75;
        pose.rightArmZ = -0.65; // reaching across chest to bag
        pose.rightForearmX = 0.85;
        pose.leftArmX = 0.2;
        pose.headRotationX = 0.25;
      }
      return pose;
    }

    // C. JUMP AIRBORNE & LANDING
    if (this.jumpState === 'airborne') {
      const upward = verticalVelocity > 0;
      pose.hipsOffsetY = 0.68 + (upward ? 0.06 : -0.02);
      pose.torsoRotationX = upward ? -0.12 : 0.08;

      // Legs tucked up naturally
      pose.leftLegX = -0.45;
      pose.rightLegX = -0.32;
      pose.leftCalfX = 0.75;
      pose.rightCalfX = 0.65;

      // Arms raised outward for aerial balance
      pose.leftArmX = -0.35;
      pose.rightArmX = -0.35;
      pose.leftArmZ = 0.45;
      pose.rightArmZ = -0.45;
      pose.leftForearmX = 0.4;
      pose.rightForearmX = 0.4;

      pose.hairBunBounceY = upward ? -0.02 : 0.025;
      return pose;
    }

    // D. LANDING COMPRESSION (Soft absorption)
    if (this.landingCompression > 0.01) {
      const comp = this.landingCompression;
      pose.hipsOffsetY = 0.68 - comp * 0.14;
      pose.torsoRotationX = comp * 0.18;
      pose.leftLegX = -comp * 0.35;
      pose.rightLegX = -comp * 0.35;
      pose.leftCalfX = comp * 0.55;
      pose.rightCalfX = comp * 0.55;
      pose.leftArmX = comp * 0.25;
      pose.rightArmX = comp * 0.25;
      pose.leftArmZ = comp * 0.3;
      pose.rightArmZ = -comp * 0.3;
      pose.hairBunBounceY = -comp * 0.03;
    }

    // E. LOCOMOTION (WALK / RUN / IDLE)
    if (this.locomotion === 'idle') {
      // Natural upright standing pose ("berdiri tegak")
      const timeSec = performance.now() * 0.001;
      const breath = Math.sin(timeSec * 2.0) * 0.008;

      pose.hipsOffsetY = 0.68 + breath;
      pose.hipsRotationY = 0;
      pose.hipsRotationZ = 0;
      pose.torsoRotationX = 0; // Upright straight posture
      pose.torsoRotationY = 0;
      pose.torsoRotationZ = 0;

      // Legs straight upright firmly grounded on sand
      pose.leftLegX = 0;
      pose.leftLegZ = 0;
      pose.leftCalfX = 0;
      pose.leftFootX = 0;
      pose.rightLegX = 0;
      pose.rightLegZ = 0;
      pose.rightCalfX = 0;
      pose.rightFootX = 0;

      // Arms resting naturally upright by the torso sides
      pose.leftArmX = 0.06;
      pose.rightArmX = 0.06;
      pose.leftArmZ = 0.02;
      pose.rightArmZ = -0.02;
      pose.leftForearmX = 0.08;
      pose.rightForearmX = 0.08;
    } else {
      const isSprint = this.locomotion === 'run';
      const swingMag = isSprint ? 0.72 : 0.42;
      const armSwingMag = isSprint ? 0.85 : 0.48;

      const cycle = this.walkCycle;
      const swing = Math.sin(cycle);
      const cosSwing = Math.cos(cycle);

      // Torso dynamics
      pose.torsoRotationX = isSprint ? 0.18 : 0.06; // Lean forward into sprint
      pose.torsoRotationY = -swing * 0.08;
      pose.hipsRotationY = swing * 0.1;

      // Vertical bounce on each step (double frequency)
      const stepBounce = Math.abs(cosSwing) * (isSprint ? 0.045 : 0.022);
      pose.hipsOffsetY = 0.68 - stepBounce;

      // Leg stride kinematics
      pose.leftLegX = swing * swingMag;
      pose.rightLegX = -swing * swingMag;

      // Knee bend when leg sweeps backward/forward
      pose.leftCalfX = Math.max(0, -swing * (isSprint ? 1.15 : 0.85));
      pose.rightCalfX = Math.max(0, swing * (isSprint ? 1.15 : 0.85));

      // Dynamic ankle roll
      pose.leftFootX = swing > 0 ? 0.15 : -0.1;
      pose.rightFootX = swing < 0 ? 0.15 : -0.1;

      // Contra-lateral arm swing
      pose.leftArmX = -swing * armSwingMag;
      pose.rightArmX = swing * armSwingMag;
      pose.leftArmZ = isSprint ? 0.18 : 0.06;
      pose.rightArmZ = isSprint ? -0.18 : -0.06;
      pose.leftForearmX = 0.2 + Math.abs(swing) * (isSprint ? 0.45 : 0.22);
      pose.rightForearmX = 0.2 + Math.abs(swing) * (isSprint ? 0.45 : 0.22);

      // Bag and messy bun reactive sway
      pose.shoulderBagZ = cosSwing * (isSprint ? 0.16 : 0.07);
      pose.hairBunBounceY = -stepBounce * 0.7;
    }

    // F. UPPER-BODY GESTURE OVERRIDE (Upper Body Layer)
    if (this.currentGesture !== 'none') {
      const gProgress = this.gestureTimer / this.gestureDuration;
      const gFactor = Math.sin(Math.min(1.0, gProgress * 1.5) * Math.PI);

      if (this.currentGesture === 'wave') {
        // Cute anime friendly hand wave
        pose.rightArmX = THREE.MathUtils.lerp(pose.rightArmX, 1.45, gFactor);
        pose.rightArmZ = THREE.MathUtils.lerp(pose.rightArmZ, -0.45, gFactor);
        const waveFlutter = Math.sin(this.gestureTimer * 12.0) * 0.35;
        pose.rightForearmX = THREE.MathUtils.lerp(pose.rightForearmX, 0.95 + waveFlutter, gFactor);
      } else if (this.currentGesture === 'point') {
        // Pointing index hand towards sunset/horizon (Frame 2)
        pose.rightArmX = THREE.MathUtils.lerp(pose.rightArmX, 1.35, gFactor);
        pose.rightArmZ = THREE.MathUtils.lerp(pose.rightArmZ, -0.15, gFactor);
        pose.rightForearmX = THREE.MathUtils.lerp(pose.rightForearmX, 0.1, gFactor);
      } else if (this.currentGesture === 'thumbsup') {
        // Thumbs up gesture (Frame 3)
        pose.rightArmX = THREE.MathUtils.lerp(pose.rightArmX, 0.85, gFactor);
        pose.rightArmZ = THREE.MathUtils.lerp(pose.rightArmZ, -0.22, gFactor);
        pose.rightForearmX = THREE.MathUtils.lerp(pose.rightForearmX, 1.38, gFactor);
        pose.headRotationX = THREE.MathUtils.lerp(pose.headRotationX, -0.1, gFactor);
      } else if (this.currentGesture === 'foldarms') {
        // Folded arms across chest (Frame 4)
        pose.leftArmX = THREE.MathUtils.lerp(pose.leftArmX, 0.68, gFactor);
        pose.rightArmX = THREE.MathUtils.lerp(pose.rightArmX, 0.68, gFactor);
        pose.leftArmZ = THREE.MathUtils.lerp(pose.leftArmZ, 0.42, gFactor);
        pose.rightArmZ = THREE.MathUtils.lerp(pose.rightArmZ, -0.42, gFactor);
        pose.leftForearmX = THREE.MathUtils.lerp(pose.leftForearmX, 1.25, gFactor);
        pose.rightForearmX = THREE.MathUtils.lerp(pose.rightForearmX, 1.25, gFactor);
      } else if (this.currentGesture === 'shrug') {
        // Shrug hands open question/complain (Frame 5)
        pose.torsoRotationX = THREE.MathUtils.lerp(pose.torsoRotationX, -0.06, gFactor);
        pose.leftArmX = THREE.MathUtils.lerp(pose.leftArmX, 0.35, gFactor);
        pose.rightArmX = THREE.MathUtils.lerp(pose.rightArmX, 0.35, gFactor);
        pose.leftArmZ = THREE.MathUtils.lerp(pose.leftArmZ, 0.55, gFactor);
        pose.rightArmZ = THREE.MathUtils.lerp(pose.rightArmZ, -0.55, gFactor);
        pose.leftForearmX = THREE.MathUtils.lerp(pose.leftForearmX, 0.75, gFactor);
        pose.rightForearmX = THREE.MathUtils.lerp(pose.rightForearmX, 0.75, gFactor);
        pose.headRotationZ = THREE.MathUtils.lerp(0, 0.18, gFactor);
      } else if (this.currentGesture === 'cheer') {
        // Cheerful jump & clap celebration
        const cheerPump = Math.sin(this.gestureTimer * 9.0) * 0.25;
        pose.leftArmX = THREE.MathUtils.lerp(pose.leftArmX, 1.5 + cheerPump, gFactor);
        pose.rightArmX = THREE.MathUtils.lerp(pose.rightArmX, 1.5 + cheerPump, gFactor);
        pose.leftArmZ = THREE.MathUtils.lerp(pose.leftArmZ, 0.35, gFactor);
        pose.rightArmZ = THREE.MathUtils.lerp(pose.rightArmZ, -0.35, gFactor);
        pose.leftForearmX = 0.4;
        pose.rightForearmX = 0.4;
      } else if (this.currentGesture === 'greet') {
        // Polite greeting: right hand over heart and slight bow
        pose.torsoRotationX = THREE.MathUtils.lerp(pose.torsoRotationX, 0.28, gFactor);
        pose.rightArmX = THREE.MathUtils.lerp(pose.rightArmX, 0.65, gFactor);
        pose.rightArmZ = THREE.MathUtils.lerp(pose.rightArmZ, -0.45, gFactor);
        pose.rightForearmX = THREE.MathUtils.lerp(pose.rightForearmX, 1.15, gFactor);
      } else if (this.currentGesture === 'breeze') {
        // Feeling the coastal ocean breeze: both arms relaxed outward, head tilted up
        pose.headRotationX = THREE.MathUtils.lerp(pose.headRotationX, -0.35, gFactor);
        pose.leftArmX = THREE.MathUtils.lerp(pose.leftArmX, 0.25, gFactor);
        pose.rightArmX = THREE.MathUtils.lerp(pose.rightArmX, 0.25, gFactor);
        pose.leftArmZ = THREE.MathUtils.lerp(pose.leftArmZ, 0.85, gFactor);
        pose.rightArmZ = THREE.MathUtils.lerp(pose.rightArmZ, -0.85, gFactor);
        pose.leftForearmX = 0.15;
        pose.rightForearmX = 0.15;
      }
    }

    return pose;
  }
}
