/**
 * VR & First-Person / Third-Person Controls for Sunset Beach Exploration
 * Supports:
 * - Seamless First-Person View (FPV) & Third-Person View (TPV) switching (hotkeys V, C, or UI)
 * - Smooth sitting / standing animations on beach sand (gradual transition)
 * - Strict input-driven movement: Character only moves when user gives input (zero drift/auto-walk)
 * - Deadzone 0.18 on touch joystick & VR controller thumbsticks
 * - Zero residual velocity when keys/joystick are released
 */
import * as THREE from 'three';
import { beachAudio } from './audioEngine';
import { globalCollisionSystem } from './collisionSystem';

export interface PlayerState {
  position: THREE.Vector3;
  rotation: THREE.Euler;
  isMoving: boolean;
  surface: 'dry_sand' | 'wet_sand' | 'water';
  isSitting: boolean;
  sitProgress: number;
  isThirdPerson: boolean;
  sittingTarget: string | null;
  footprintEmitter: ((pos: THREE.Vector3, rotY: number, isRight: boolean) => void) | null;
}

export class BeachVRControls {
  public camera: THREE.PerspectiveCamera;
  public domElement: HTMLElement;
  public isLocked: boolean = false;

  // Player position & physics (Initial velocity is strictly zero)
  public position: THREE.Vector3 = new THREE.Vector3(0, 1.32, 8);
  private velocity: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
  public euler: THREE.Euler = new THREE.Euler(0, 0, 0, 'YXZ');
  private minPolarAngle: number = -Math.PI / 2.2; // look up
  private maxPolarAngle: number = Math.PI / 2.2; // look down

  // Keys state
  private moveForward: boolean = false;
  private moveBackward: boolean = false;
  private moveLeft: boolean = false;
  private moveRight: boolean = false;
  public isRunning: boolean = false;

  // Jump physics
  public isGrounded: boolean = true;
  public verticalVelocity: number = 0;
  public jumpElevation: number = 0;

  // Head bobbing & footsteps
  private bobTimer: number = 0;
  private eyeHeight: number = 1.32;
  private walkStepDist: number = 0;
  private isRightFoot: boolean = false;

  // Third-person perspective state & orbit controls
  public isThirdPerson: boolean = true;
  public tpYaw: number = 0.15; // Camera orbit azimuth angle around character (behind character looking towards sunset)
  public tpPitch: number = 0.16; // Camera orbit elevation angle (radians)
  public tpDistance: number = 2.5; // Current camera distance
  public targetTpDistance: number = 2.5; // Target distance for smooth zoom
  public tpTargetHeight: number = 1.15; // Focal height on character
  public characterHeading: number = 0.15 + Math.PI; // World orientation angle the character faces
  private currentCamPos: THREE.Vector3 = new THREE.Vector3();
  private isMouseDown: boolean = false;
  private lastMousePos: { x: number; y: number } = { x: 0, y: 0 };
  private touchPinchDist: number | null = null;

  // Sitting state with smooth transition
  public isSitting: boolean = false;
  public sitProgress: number = 0.0; // 0.0 = standing, 1.0 = seated
  public sittingLogPos: THREE.Vector3 | null = null;

  // Touch controls with deadzone & multi-touch look tracking
  public touchMoveVector: { x: number; y: number } = { x: 0, y: 0 };
  public lookSensitivity: number = 1.0;
  private touchLookId: number | null = null;
  private touchLookPrevPos: { x: number; y: number } | null = null;
  private readonly JOYSTICK_DEADZONE: number = 0.18;

  // Gyroscope mode for mobile 360
  public gyroActive: boolean = false;

  // Running & input states
  public shiftHeld: boolean = false;
  public mobileSprintEnabled: boolean = false;

  // Obstacle collision list (rocks, palms, driftwood)
  public obstacles: { position: THREE.Vector3; radius: number }[] = [];

  // Callbacks
  public onNotification: ((text: string) => void) | null = null;
  public onFootprint: ((pos: THREE.Vector3, rotY: number, isRight: boolean) => void) | null = null;
  public onPerspectiveChange: ((isThirdPerson: boolean) => void) | null = null;
  public onToggleSitRequest: (() => void) | null = null;
  public onToggleGestureRequest: (() => void) | null = null;
  public onCycleHeadLookRequest: (() => void) | null = null;
  public customWalkSpeed: number = 2.8;

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.camera.position.copy(this.position);
    this.currentCamPos.copy(this.position);

    // Face sunset (looking towards negative Z and slight west X)
    this.euler.y = 0.15;
    this.camera.quaternion.setFromEuler(this.euler);

    // Initial velocity must strictly be 0
    this.velocity.set(0, 0, 0);

    this.bindEvents();
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.resetMovementInput);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
    this.domElement.addEventListener('mousemove', this.onMouseMove);
    this.domElement.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    this.domElement.addEventListener('wheel', this.onWheel, { passive: false });

    this.domElement.addEventListener('touchstart', this.onTouchStart, { passive: false });
    this.domElement.addEventListener('touchmove', this.onTouchMove, { passive: false });
    this.domElement.addEventListener('touchend', this.onTouchEnd);
    this.domElement.addEventListener('touchcancel', this.onTouchEnd);
  }

  public resetMovementInput = () => {
    this.moveForward = false;
    this.moveBackward = false;
    this.moveLeft = false;
    this.moveRight = false;
    this.shiftHeld = false;
    this.isRunning = false;
    this.isMouseDown = false;
    this.touchPinchDist = null;
    this.touchMoveVector = { x: 0, y: 0 };
    this.velocity.set(0, 0, 0);
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.resetMovementInput();
    }
  };

  public lockPointer() {
    if (typeof document === 'undefined' || !this.domElement?.isConnected) return;
    if (document.pointerLockElement === this.domElement) return;
    if (typeof this.domElement.requestPointerLock !== 'function') return;

    // Require an active transient user gesture to avoid Chromium NotAllowedError
    const userActivation = (navigator as Navigator & { userActivation?: { isActive: boolean } })
      .userActivation;
    if (userActivation && !userActivation.isActive) return;

    try {
      const result = this.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          this.isLocked = false;
        });
      }
    } catch {
      this.isLocked = false;
    }
  }

  public unlockPointer() {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      this.isLocked = false;
    }
  }

  private onPointerLockChange = () => {
    this.isLocked = document.pointerLockElement === this.domElement;
  };

  private onPointerLockError = () => {
    this.isLocked = false;
  };

  private onMouseDown = (event: MouseEvent) => {
    // Left or right click begins drag rotation for camera
    if (event.button === 0 || event.button === 2) {
      this.isMouseDown = true;
      this.lastMousePos = { x: event.clientX, y: event.clientY };
    }
  };

  private onMouseUp = () => {
    this.isMouseDown = false;
  };

  private onWheel = (event: WheelEvent) => {
    if (this.isThirdPerson) {
      event.preventDefault();
      const deltaZoom = Math.sign(event.deltaY) * 0.35;
      this.targetTpDistance = THREE.MathUtils.clamp(this.targetTpDistance + deltaZoom, 1.4, 6.2);
    }
  };

  private onMouseMove = (event: MouseEvent) => {
    const isInteracting = this.isLocked || this.isMouseDown;
    if (!isInteracting) return;

    let movementX = event.movementX || 0;
    let movementY = event.movementY || 0;

    if (!this.isLocked && this.isMouseDown) {
      movementX = event.clientX - this.lastMousePos.x;
      movementY = event.clientY - this.lastMousePos.y;
      this.lastMousePos = { x: event.clientX, y: event.clientY };
    }

    if (this.isThirdPerson) {
      // Third Person: Orbit camera freely around the character
      const sens = 0.0032 * this.lookSensitivity;
      this.tpYaw -= movementX * sens;
      this.tpPitch += movementY * sens;
      this.tpPitch = THREE.MathUtils.clamp(this.tpPitch, -0.3, 1.15);
    } else {
      // First Person: Rotate view
      const sens = 0.0022 * this.lookSensitivity;
      this.euler.y -= movementX * sens;
      this.euler.x -= movementY * sens;
      this.euler.x = Math.max(this.minPolarAngle, Math.min(this.maxPolarAngle, this.euler.x));
      this.camera.quaternion.setFromEuler(this.euler);
    }
  };

  public togglePerspective() {
    this.isThirdPerson = !this.isThirdPerson;
    if (this.isThirdPerson) {
      this.tpYaw = this.euler.y;
      this.tpPitch = 0.22;
      this.characterHeading = this.euler.y + Math.PI;
    } else {
      this.euler.y = this.tpYaw;
      this.euler.x = 0;
      this.camera.quaternion.setFromEuler(this.euler);
    }
    this.onPerspectiveChange?.(this.isThirdPerson);
    this.onNotification?.(
      this.isThirdPerson
        ? 'Mode Orang Ketiga: Geser mouse/layar untuk memutar kamera 360°, Scroll mouse untuk Zoom.'
        : 'Mode Orang Pertama (First-Person View).'
    );
  }

  public lookAtCharacterFace() {
    this.isThirdPerson = true;
    this.tpYaw = this.characterHeading + Math.PI;
    this.tpPitch = 0.08;
    this.targetTpDistance = 1.6;
    this.onPerspectiveChange?.(true);
    this.onNotification?.('Kamera berputar ke depan wajah karakter.');
  }

  private onKeyDown = (event: KeyboardEvent) => {
    switch (event.code) {
      case 'ArrowUp':
      case 'KeyW':
        this.moveForward = true;
        this.standUpIfNeeded();
        break;
      case 'ArrowLeft':
      case 'KeyA':
        this.moveLeft = true;
        this.standUpIfNeeded();
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.moveBackward = true;
        this.standUpIfNeeded();
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.moveRight = true;
        this.standUpIfNeeded();
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.shiftHeld = true;
        break;
      case 'Space':
        event.preventDefault();
        this.jump();
        break;
      case 'KeyC':
        this.toggleSitStand();
        this.onToggleSitRequest?.();
        break;
      case 'KeyV':
        this.togglePerspective();
        break;
      case 'KeyF':
        this.onToggleGestureRequest?.();
        break;
      case 'KeyQ':
        this.onCycleHeadLookRequest?.();
        break;
    }
  };

  private onKeyUp = (event: KeyboardEvent) => {
    switch (event.code) {
      case 'ArrowUp':
      case 'KeyW':
        this.moveForward = false;
        break;
      case 'ArrowLeft':
      case 'KeyA':
        this.moveLeft = false;
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.moveBackward = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.moveRight = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.shiftHeld = false;
        this.isRunning = false;
        break;
    }
  };

  private onTouchStart = (e: TouchEvent) => {
    if (e.touches.length === 2 && this.isThirdPerson) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      this.touchPinchDist = Math.hypot(dx, dy);
      return;
    }

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      // Capture touch for looking if on the right 65% of screen and no look touch is currently active
      if (this.touchLookId === null && touch.clientX > window.innerWidth * 0.35) {
        this.touchLookId = touch.identifier;
        this.touchLookPrevPos = { x: touch.clientX, y: touch.clientY };
      }
    }
  };

  private onTouchMove = (e: TouchEvent) => {
    // 2-finger pinch zoom in third person
    if (e.touches.length === 2 && this.isThirdPerson && this.touchPinchDist !== null) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const currentDist = Math.hypot(dx, dy);
      const pinchDelta = (this.touchPinchDist - currentDist) * 0.012;
      this.touchPinchDist = currentDist;
      this.targetTpDistance = THREE.MathUtils.clamp(this.targetTpDistance + pinchDelta, 1.4, 6.2);
      return;
    }

    if (this.touchLookId === null || !this.touchLookPrevPos) return;

    for (let i = 0; i < e.touches.length; i++) {
      const touch = e.touches[i];
      if (touch.identifier === this.touchLookId) {
        const dx = touch.clientX - this.touchLookPrevPos.x;
        const dy = touch.clientY - this.touchLookPrevPos.y;
        this.touchLookPrevPos = { x: touch.clientX, y: touch.clientY };

        const sens = 0.0035 * this.lookSensitivity;
        if (this.isThirdPerson) {
          this.tpYaw -= dx * sens;
          this.tpPitch += dy * sens;
          this.tpPitch = THREE.MathUtils.clamp(this.tpPitch, -0.3, 1.15);
        } else {
          this.euler.y -= dx * sens;
          this.euler.x -= dy * sens;
          this.euler.x = Math.max(this.minPolarAngle, Math.min(this.maxPolarAngle, this.euler.x));
          this.camera.quaternion.setFromEuler(this.euler);
        }
        break;
      }
    }
  };

  private onTouchEnd = (e: TouchEvent) => {
    if (e.touches.length < 2) {
      this.touchPinchDist = null;
    }
    if (this.touchLookId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.touchLookId) {
        this.touchLookId = null;
        this.touchLookPrevPos = null;
        break;
      }
    }
  };

  public enableGyroscope() {
    if (typeof (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission === 'function') {
      (DeviceOrientationEvent as unknown as { requestPermission: () => Promise<string> }).requestPermission()
        .then((resp) => {
          if (resp === 'granted') {
            this.bindGyroListener();
          }
        })
        .catch(console.error);
    } else {
      this.bindGyroListener();
    }
  }

  private bindGyroListener() {
    this.gyroActive = true;
    window.addEventListener('deviceorientation', (e) => {
      if (!this.gyroActive || e.alpha === null || e.beta === null || e.gamma === null) return;
      const alpha = THREE.MathUtils.degToRad(e.alpha);
      const beta = THREE.MathUtils.degToRad(e.beta - 90);
      const gamma = THREE.MathUtils.degToRad(-e.gamma);

      this.camera.quaternion.setFromEuler(new THREE.Euler(beta, alpha, gamma, 'YXZ'));
    });
  }

  public sitDown(pos?: THREE.Vector3) {
    this.isSitting = true;
    if (pos) {
      this.sittingLogPos = pos.clone();
      this.position.set(pos.x, pos.y + 0.45, pos.z + 0.3);
    }
    this.velocity.set(0, 0, 0);
    this.onNotification?.(
      'Duduk santai di pasir pantai menatap sunset. Tekan V untuk melihat karaktermu, atau W/A/S/D untuk berdiri.'
    );
  }

  public standUpIfNeeded() {
    if (this.isSitting) {
      this.isSitting = false;
      this.sittingLogPos = null;
      this.velocity.set(0, 0, 0);
      this.onNotification?.('Berdiri kembali menjelajahi pantai.');
    }
  }

  public toggleSitStand() {
    if (this.isSitting) {
      this.standUpIfNeeded();
    } else {
      this.sitDown();
    }
  }

  public setObstacles(obs: { position: THREE.Vector3; radius: number }[]) {
    this.obstacles = obs;
  }

  public jump(): boolean {
    if (!this.isGrounded || this.isSitting) {
      if (this.isSitting) this.standUpIfNeeded();
      return false;
    }
    this.isGrounded = false;
    this.verticalVelocity = 4.8; // jump impulse
    this.jumpElevation = 0.03;
    beachAudio.playFootstep('dry_sand');
    return true;
  }

  public setRunning(run: boolean) {
    this.mobileSprintEnabled = run;
    this.isRunning = run;
  }

  public toggleRunning() {
    this.mobileSprintEnabled = !this.mobileSprintEnabled;
    this.isRunning = this.mobileSprintEnabled;
    this.onNotification?.(this.mobileSprintEnabled ? 'Mode Berlari (Sprint) aktif.' : 'Mode Berjalan santai.');
  }

  public teleportTo(x: number, z: number, lookAngleY: number = 0, message?: string) {
    this.standUpIfNeeded();
    this.position.set(x, this.eyeHeight, z);
    this.velocity.set(0, 0, 0);
    this.euler.y = lookAngleY;
    this.euler.x = 0;
    this.camera.quaternion.setFromEuler(this.euler);
    if (message) {
      this.onNotification?.(message);
    }
  }

  /**
   * Main per-frame update loop
   */
  public update(delta: number, xrSessionActive: boolean = false) {
    // Smooth sitting progress interpolation
    const sitSpeed = 2.4; // completes transition in ~0.5s
    if (this.isSitting && this.sitProgress < 1.0) {
      this.sitProgress = Math.min(1.0, this.sitProgress + delta * sitSpeed);
    } else if (!this.isSitting && this.sitProgress > 0.0) {
      this.sitProgress = Math.max(0.0, this.sitProgress - delta * sitSpeed);
    }

    // Seated eye height vs standing eye height
    const targetEyeHeight = THREE.MathUtils.lerp(1.32, 0.58, this.sitProgress);
    this.eyeHeight = THREE.MathUtils.lerp(this.eyeHeight, targetEyeHeight, 0.15);

    // 1. Keyboard Inputs
    let forwardInput = 0;
    let rightInput = 0;

    if (!this.isSitting) {
      if (this.moveForward) forwardInput += 1;
      if (this.moveBackward) forwardInput -= 1;
      if (this.moveRight) rightInput += 1;
      if (this.moveLeft) rightInput -= 1;

      // 2. Touch Joystick Input with strict deadzone (0.18)
      const touchMag = Math.hypot(this.touchMoveVector.x, this.touchMoveVector.y);
      if (touchMag >= this.JOYSTICK_DEADZONE) {
        const scale = (Math.min(1.0, touchMag) - this.JOYSTICK_DEADZONE) / (1.0 - this.JOYSTICK_DEADZONE);
        const normX = this.touchMoveVector.x / touchMag;
        const normY = this.touchMoveVector.y / touchMag;
        rightInput += normX * scale;
        forwardInput += normY * scale;
      }

      // 3. WebXR Controller Thumbstick with strict deadzone
      if (xrSessionActive && typeof navigator !== 'undefined' && navigator.getGamepads) {
        const gamepads = navigator.getGamepads();
        for (let i = 0; i < gamepads.length; i++) {
          const gp = gamepads[i];
          if (!gp || !gp.axes || gp.axes.length < 2) continue;

          let ax = 0;
          let ay = 0;
          if (gp.axes.length >= 4 && (Math.abs(gp.axes[2]) > 0.05 || Math.abs(gp.axes[3]) > 0.05)) {
            ax = gp.axes[2];
            ay = gp.axes[3];
          } else {
            ax = gp.axes[0];
            ay = gp.axes[1];
          }

          const vrMag = Math.hypot(ax, ay);
          if (vrMag >= this.JOYSTICK_DEADZONE) {
            const scale = (Math.min(1.0, vrMag) - this.JOYSTICK_DEADZONE) / (1.0 - this.JOYSTICK_DEADZONE);
            rightInput += (ax / vrMag) * scale;
            forwardInput -= (ay / vrMag) * scale;
          }
        }
      }
    }

    const totalInputMag = Math.hypot(forwardInput, rightInput);
    const hasInput = totalInputMag > 0.05 && !this.isSitting;

    // Running condition: Shift held while moving in any direction, or mobile sprint toggle enabled
    const isSprintActive = (this.shiftHeld || this.mobileSprintEnabled) && hasInput;
    this.isRunning = isSprintActive;

    if (!hasInput) {
      this.velocity.set(0, 0, 0);
      this.walkStepDist = 0;
      this.bobTimer = 0;
    } else {
      const walkSpeed = this.customWalkSpeed || 2.8;
      const baseSpeed = this.isRunning ? walkSpeed * 1.75 : walkSpeed;
      const effectiveCamYaw = this.isThirdPerson ? this.tpYaw : this.euler.y;
      const fwd = new THREE.Vector3(-Math.sin(effectiveCamYaw), 0, -Math.cos(effectiveCamYaw));
      const rgt = new THREE.Vector3(Math.cos(effectiveCamYaw), 0, -Math.sin(effectiveCamYaw));

      const moveDir = new THREE.Vector3();
      moveDir.addScaledVector(fwd, forwardInput);
      moveDir.addScaledVector(rgt, rightInput);
      if (moveDir.lengthSq() > 1.0) moveDir.normalize();

      if (this.isThirdPerson && moveDir.lengthSq() > 0.001) {
        // Character turns smoothly to face movement direction in world space
        const targetHeading = Math.atan2(moveDir.x, moveDir.z) + Math.PI;
        let diff = targetHeading - this.characterHeading;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        this.characterHeading += diff * Math.min(1.0, delta * 14.0);
      }

      this.velocity.x = moveDir.x * baseSpeed;
      this.velocity.z = moveDir.z * baseSpeed;

      const stepMove = this.velocity.clone().multiplyScalar(delta);
      this.position.add(stepMove);

      // Environmental Obstacle Physical Collision & Sliding Resolution
      // Seamless solid barrier against all 26 palms, 22 coastal rocks, driftwood logs, and custom GLBs
      const resolved = globalCollisionSystem.resolvePlayerPosition(
        this.position.x,
        this.position.z,
        this.sittingLogPos
      );
      this.position.x = resolved.x;
      this.position.z = resolved.z;
    }

    // Ensure player cannot clip inside obstacles even when static or after jump/teleport
    const staticResolved = globalCollisionSystem.resolvePlayerPosition(
      this.position.x,
      this.position.z,
      this.sittingLogPos
    );
    this.position.x = staticResolved.x;
    this.position.z = staticResolved.z;

    // Coastal boundaries & physical terrain barrier:
    // Character cannot penetrate the towering back sand dunes (z > 32.5), the outer rocky cliffs, or the deep ocean.
    if (this.position.z > 32.5) {
      this.position.z = 32.5;
      if (this.velocity.z > 0) this.velocity.z = 0;
    }
    if (this.position.z < -65.0) {
      this.position.z = -65.0;
      if (this.velocity.z < 0) this.velocity.z = 0;
    }
    if (this.position.x < -180.0) {
      this.position.x = -180.0;
      if (this.velocity.x < 0) this.velocity.x = 0;
    }
    if (this.position.x > 180.0) {
      this.position.x = 180.0;
      if (this.velocity.x > 0) this.velocity.x = 0;
    }

    // Authoritative ground height calculation (supports structures and 3D sand terrain with zero clipping)
    const platformY = globalCollisionSystem.getWalkablePlatformHeight(this.position.x, this.position.z);
    const groundY = globalCollisionSystem.getGroundHeight(this.position.x, this.position.z);

    let currentSurface: 'dry_sand' | 'wet_sand' | 'water' = 'dry_sand';
    if (platformY !== null) {
      currentSurface = 'dry_sand';
    } else {
      const shoreCurve = Math.sin(this.position.x * 0.015) * 3.5 + Math.cos(this.position.x * 0.008) * 2.0;
      const effZ = this.position.z - shoreCurve;
      if (effZ < -14.2) {
        currentSurface = 'water';
      } else if (effZ <= -11.0) {
        currentSurface = 'wet_sand';
      } else {
        currentSurface = 'dry_sand';
      }
    }

    // Jump & gravity physics
    if (!this.isGrounded) {
      const gravity = 15.0; // m/s^2 natural beach gravity
      this.verticalVelocity -= gravity * delta;
      this.jumpElevation += this.verticalVelocity * delta;

      if (this.jumpElevation <= 0) {
        this.jumpElevation = 0;
        this.verticalVelocity = 0;
        this.isGrounded = true;
        beachAudio.playFootstep(currentSurface);
      }
    }

    // Head bobbing & footsteps strictly only when actively moving on ground
    if (hasInput && !xrSessionActive && this.isGrounded) {
      const stepDist = this.velocity.length() * delta;
      this.walkStepDist += stepDist;
      this.bobTimer += delta * (this.isRunning ? 14 : 9.5);

      if (this.walkStepDist >= 1.5) {
        this.walkStepDist = 0;
        this.isRightFoot = !this.isRightFoot;

        beachAudio.playFootstep(currentSurface);

        if (currentSurface !== 'water' && this.onFootprint) {
          const footOffset = this.isRightFoot ? 0.16 : -0.16;
          const currentYaw = this.isThirdPerson ? this.characterHeading : this.euler.y;
          const footPos = new THREE.Vector3(
            this.position.x + Math.cos(currentYaw) * footOffset,
            groundY + 0.02,
            this.position.z - Math.sin(currentYaw) * footOffset
          );
          this.onFootprint(footPos, currentYaw, this.isRightFoot);
        }
      }

      const bobAmount = Math.sin(this.bobTimer) * (this.isRunning ? 0.055 : 0.035);
      this.position.y = groundY + this.eyeHeight + bobAmount;
    } else {
      this.position.y = groundY + this.eyeHeight + this.jumpElevation;
    }

    // Camera Placement: First-Person vs Third-Person
    if (this.isThirdPerson) {
      // Third-Person View: Camera orbits smoothly around the character with full 360 control
      this.tpDistance = THREE.MathUtils.damp(this.tpDistance, this.targetTpDistance, 9.0, delta);

      const targetLookAt = new THREE.Vector3(
        this.position.x,
        groundY + this.jumpElevation + this.tpTargetHeight * (1.0 - this.sitProgress * 0.45),
        this.position.z
      );

      const dist = this.tpDistance;
      const cosP = Math.cos(this.tpPitch);
      const sinP = Math.sin(this.tpPitch);

      const offsetX = Math.sin(this.tpYaw) * dist * cosP;
      const offsetZ = Math.cos(this.tpYaw) * dist * cosP;
      const offsetY = THREE.MathUtils.lerp(0.35, 0.15, this.sitProgress) + sinP * dist;

      const desiredCamPos = new THREE.Vector3(
        this.position.x + offsetX,
        Math.max(groundY + 0.35, targetLookAt.y + offsetY),
        this.position.z + offsetZ
      );
      // Ensure third-person camera eye never penetrates the sand dunes behind the player
      const camTerrainY = globalCollisionSystem.getGroundHeight(desiredCamPos.x, desiredCamPos.z);
      desiredCamPos.y = Math.max(camTerrainY + 0.35, desiredCamPos.y);

      // Smooth camera interpolation
      this.currentCamPos.lerp(desiredCamPos, 0.22);
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(targetLookAt);
    } else {
      // First-Person View: Camera is at player eye position
      const desiredFpvPos = this.position.clone();
      this.currentCamPos.lerp(desiredFpvPos, 0.3);
      this.camera.position.copy(this.currentCamPos);
      this.camera.quaternion.setFromEuler(this.euler);
    }

    // Update audio listener position
    beachAudio.updateSpatialListener(this.position.x, this.position.y, this.position.z);
  }

  public destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.resetMovementInput);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
    this.domElement.removeEventListener('mousemove', this.onMouseMove);
    this.domElement.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.domElement.removeEventListener('wheel', this.onWheel);
    this.domElement.removeEventListener('touchstart', this.onTouchStart);
    this.domElement.removeEventListener('touchmove', this.onTouchMove);
    this.domElement.removeEventListener('touchend', this.onTouchEnd);
    this.domElement.removeEventListener('touchcancel', this.onTouchEnd);
  }
}
