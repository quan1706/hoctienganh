import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { EquippedItemsMap, PetMood, PetSocketId, PetType } from '../../types';
import { buildPetAccessory3D, type BuiltPetAccessory } from './PetItems';
import {
  getSharedHeartGeometry,
  moodToExpression,
  PetModel,
  type PetExpression,
} from './PetModel';

export type PetInteractionZone = 'head' | 'body';

interface HeartParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  velocity: THREE.Vector3;
  age: number;
  maxAge: number;
  spinSpeed: number;
  baseScale: number;
  swayPhase: number;
}

interface MountedAccessory {
  built: BuiltPetAccessory;
  popProgress: number; // 0 -> 1 pop-in scale animation
}

const DEFAULT_CAM_POS = new THREE.Vector3(0, 1.18, 3.25);
const WELCOME_CAM_POS = new THREE.Vector3(0.35, 1.48, 3.95);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.76, 0);

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(72, 48, 78, 0.34)');
    grad.addColorStop(0.55, 'rgba(72, 48, 78, 0.16)');
    grad.addColorStop(1, 'rgba(72, 48, 78, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export class PetController {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private resizeObserver: ResizeObserver;

  private petModel: PetModel;
  private currentPetType: PetType;
  private baseMood: PetMood = 'happy';

  // Mounted accessories by socket
  private mountedAccessories: Partial<Record<PetSocketId, MountedAccessory>> = {};

  // Stage props
  private shadowMesh: THREE.Mesh;
  private stageDisposables: Array<{ dispose: () => void }> = [];

  // Raycasting & pointer tracking
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2(0, 0);
  private hasPointerInside = false;
  private isOrbitDragging = false;
  private downPos = { x: 0, y: 0, time: 0 };

  // Procedural animation states
  private rafId: number | null = null;
  private lastTime = performance.now();
  private elapsed = 0;

  // Blinking state (every 2.5 - 5.0s)
  private nextBlinkAt = 2.6;
  private blinkTimer = -1;
  private readonly blinkDuration = 0.17;

  // Head look damping
  private headYaw = 0;
  private headPitch = 0;

  // Interaction reaction states
  private overrideExpression: PetExpression | null = null;
  private overrideExprTimer = 0;
  private patTimer = 0;
  private earPerk = 0;

  // Jump & squash spring physics
  private jumpY = 0;
  private jumpVel = 0;
  private squashAmount = 0; // >0 squash down, <0 stretch up

  // Camera reset & welcome choreography
  private resettingCamera = false;
  private welcomeCamActive = false;
  private welcomeCamTime = 0;
  private readonly welcomeCamDuration = 0.85;
  private lastCameraMoved = false;

  // Floating 3D heart particles
  private hearts: HeartParticle[] = [];

  private onInteract?: (zone: PetInteractionZone) => void;
  private onCameraMovedChange?: (moved: boolean) => void;

  constructor(
    container: HTMLElement,
    initialPetType: PetType,
    initialMood: PetMood,
    initialEquipped: EquippedItemsMap,
    onInteract?: (zone: PetInteractionZone) => void,
    onCameraMovedChange?: (moved: boolean) => void
  ) {
    this.container = container;
    this.currentPetType = initialPetType;
    this.baseMood = initialMood;
    this.onInteract = onInteract;
    this.onCameraMovedChange = onCameraMovedChange;

    // 1. Scene & Camera
    this.scene = new THREE.Scene();
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 30);
    this.camera.position.copy(DEFAULT_CAM_POS);

    // 2. Renderer optimized for iGPU / WebGL
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    container.appendChild(this.renderer.domElement);

    // 3. OrbitControls (360° horizontal, clamped polar so it never goes under floor)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(DEFAULT_TARGET);
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.rotateSpeed = 0.85;
    this.controls.zoomSpeed = 0.75;
    this.controls.minDistance = 2.45;
    this.controls.maxDistance = 4.4;
    this.controls.minPolarAngle = Math.PI * 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.update();

    // 4. Pastel Warm Lighting + Soft Rim Lights
    this.setupLighting();

    // 5. Cozy Pastel Rug Pedestal & Contact Shadow
    this.shadowMesh = this.buildCozyPedestal();

    // 6. Build PetModel & attach initial items
    this.petModel = new PetModel(initialPetType);
    this.petModel.setExpression(moodToExpression(initialMood));
    this.scene.add(this.petModel.petRoot);
    this.setEquippedItems(initialEquipped);

    // 7. Bind Pointer & Resize listeners
    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // 8. Start animation loop
    this.lastTime = performance.now();
    this.animate(this.lastTime);
  }

  private setupLighting() {
    // Soft warm pastel sky + lavender ground bounce
    const hemi = new THREE.HemisphereLight(0xfff9fc, 0xe9d5ff, 1.25);
    hemi.position.set(0, 5, 0);
    this.scene.add(hemi);

    // Warm key light
    const keyLight = new THREE.DirectionalLight(0xfff3e0, 1.05);
    keyLight.position.set(2.5, 4.2, 3.4);
    this.scene.add(keyLight);

    // Soft cyan & sakura rim lights behind Pet to separate silhouette
    const rimLeft = new THREE.DirectionalLight(0xa5f3fc, 0.68);
    rimLeft.position.set(-2.8, 2.2, -2.6);
    this.scene.add(rimLeft);

    const rimRight = new THREE.DirectionalLight(0xfbcfe8, 0.6);
    rimRight.position.set(2.6, 1.9, -2.8);
    this.scene.add(rimRight);
  }

  private buildCozyPedestal(): THREE.Mesh {
    const rugGeo = new THREE.CylinderGeometry(1.12, 1.18, 0.055, 44);
    const rugMat = new THREE.MeshStandardMaterial({
      color: 0xfff5f9,
      roughness: 0.92,
      metalness: 0.02,
    });
    const rug = new THREE.Mesh(rugGeo, rugMat);
    rug.position.y = -0.028;
    this.scene.add(rug);

    const trimGeo = new THREE.TorusGeometry(1.14, 0.028, 12, 48);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xfbcfe8,
      roughness: 0.85,
      metalness: 0.03,
    });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.rotation.x = Math.PI * 0.5;
    trim.position.y = -0.005;
    this.scene.add(trim);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.3, 1.3);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI * 0.5;
    shadow.position.y = 0.003;
    this.scene.add(shadow);

    this.stageDisposables.push(rugGeo, rugMat, trimGeo, trimMat, shadowTex, shadowGeo, shadowMat);
    return shadow;
  }

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.style.cursor = 'grab';

    this.controls.addEventListener('start', () => {
      this.isOrbitDragging = true;
      this.resettingCamera = false;
      this.welcomeCamActive = false;
    });
    this.controls.addEventListener('end', () => {
      this.isOrbitDragging = false;
      dom.style.cursor = 'grab';
    });

    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerleave', this.handlePointerLeave);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
  }

  private updatePointerNdc(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private raycastPetZone(): PetInteractionZone | null {
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.petModel.petRoot, true);
    for (const hit of hits) {
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        if (cur.userData?.hitZone === 'head') return 'head';
        if (cur.userData?.hitZone === 'body') return 'body';
        cur = cur.parent;
      }
    }
    return hits.length > 0 ? 'body' : null;
  }

  private handlePointerMove = (e: PointerEvent) => {
    this.hasPointerInside = true;
    this.updatePointerNdc(e.clientX, e.clientY);

    const movedDist = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
    if (this.isOrbitDragging && movedDist > 5) {
      this.renderer.domElement.style.cursor = 'grabbing';
      return;
    }

    const zone = this.raycastPetZone();
    this.renderer.domElement.style.cursor = zone ? 'pointer' : 'grab';
  };

  private handlePointerLeave = () => {
    this.hasPointerInside = false;
    this.renderer.domElement.style.cursor = 'grab';
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.downPos = { x: e.clientX, y: e.clientY, time: performance.now() };
    this.updatePointerNdc(e.clientX, e.clientY);
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
    const dt = performance.now() - this.downPos.time;
    if (dist > 7 || dt > 450) return;

    this.updatePointerNdc(e.clientX, e.clientY);
    const zone = this.raycastPetZone();
    if (!zone) return;

    if (zone === 'head') {
      this.triggerHeadPat();
      this.onInteract?.('head');
    } else {
      this.triggerBodyPoke();
      this.onInteract?.('body');
    }
  };

  public triggerHeadPat() {
    this.overrideExpression = 'happy';
    this.overrideExprTimer = 1.75;
    this.patTimer = 1.1;
    this.squashAmount = 0.14;
    this.petModel.setExpression('happy');
    this.spawnHearts(6);
  }

  public triggerBodyPoke() {
    this.overrideExpression = 'surprised';
    this.overrideExprTimer = 1.15;
    this.earPerk = 1.0;
    this.jumpVel = 2.85;
    this.squashAmount = -0.14;
    this.petModel.setExpression('surprised');
  }

  public triggerFeedCelebration() {
    this.overrideExpression = 'happy';
    this.overrideExprTimer = 2.0;
    this.jumpVel = 2.4;
    this.squashAmount = -0.1;
    this.petModel.setExpression('happy');
    this.spawnHearts(8);
  }

  public triggerWelcomeEntrance() {
    this.camera.position.copy(WELCOME_CAM_POS);
    this.controls.target.copy(DEFAULT_TARGET);
    this.controls.update();

    this.welcomeCamActive = true;
    this.welcomeCamTime = 0;
    this.resettingCamera = false;

    this.overrideExpression = 'happy';
    this.overrideExprTimer = 2.2;
    this.patTimer = 1.6;
    this.earPerk = 0.75;
    this.jumpVel = 2.45;
    this.squashAmount = -0.14;
    this.petModel.setExpression('happy');
    this.spawnHearts(6);
  }

  public resetCameraView() {
    this.resettingCamera = true;
  }

  private spawnHearts(count: number) {
    const geo = getSharedHeartGeometry();
    const colors = [0xff6b9d, 0xff8fab, 0xfb7185, 0xf472b6];

    const headWorldPos = new THREE.Vector3();
    this.petModel.headGroup.getWorldPosition(headWorldPos);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: colors[i % colors.length],
        roughness: 0.45,
        metalness: 0.05,
        emissive: colors[i % colors.length],
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const radius = 0.25 + Math.random() * 0.26;
      mesh.position.set(
        headWorldPos.x + Math.cos(angle) * radius,
        headWorldPos.y + 0.36 + Math.random() * 0.22,
        headWorldPos.z + Math.sin(angle) * radius * 0.7
      );
      const baseScale = 0.28 + Math.random() * 0.16;
      mesh.scale.setScalar(0.01);
      this.scene.add(mesh);

      this.hearts.push({
        mesh,
        mat,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.28,
          0.62 + Math.random() * 0.35,
          (Math.random() - 0.5) * 0.2
        ),
        age: 0,
        maxAge: 1.15 + Math.random() * 0.4,
        spinSpeed: (Math.random() - 0.5) * 2.8,
        baseScale,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  public setPetType(nextType: PetType, equipped: EquippedItemsMap) {
    if (nextType === this.currentPetType) return;
    this.currentPetType = nextType;

    // Detach and dispose current accessories & model
    this.clearAllAccessories();
    this.scene.remove(this.petModel.petRoot);
    this.petModel.dispose();

    this.petModel = new PetModel(nextType);
    this.petModel.setExpression(
      this.overrideExpression ?? moodToExpression(this.baseMood)
    );
    this.scene.add(this.petModel.petRoot);
    this.squashAmount = 0.12;
    this.setEquippedItems(equipped);
  }

  public setMood(mood: PetMood) {
    this.baseMood = mood;
    if (!this.overrideExpression) {
      this.petModel.setExpression(moodToExpression(mood));
    }
  }

  public setEquippedItems(equipped: EquippedItemsMap) {
    const sockets: PetSocketId[] = ['socketHeadTop', 'socketFace', 'socketNeck', 'socketBack'];
    for (const socketId of sockets) {
      const desiredId = equipped[socketId] || null;
      const existing = this.mountedAccessories[socketId];

      if (existing && existing.built.id === desiredId) {
        continue;
      }

      if (existing) {
        const socketObj = this.petModel.getSocket(socketId);
        socketObj.remove(existing.built.root);
        existing.built.dispose();
        delete this.mountedAccessories[socketId];
      }

      if (desiredId) {
        const built = buildPetAccessory3D(desiredId);
        if (built) {
          // Ensure raycasting on accessories still triggers head/body reactions cleanly
          const zone: PetInteractionZone =
            socketId === 'socketHeadTop' || socketId === 'socketFace' ? 'head' : 'body';
          built.root.traverse((o) => {
            o.userData.hitZone = zone;
          });
          built.root.scale.setScalar(0.01);
          this.petModel.getSocket(socketId).add(built.root);
          this.mountedAccessories[socketId] = { built, popProgress: 0 };
        }
      }
    }
  }

  private clearAllAccessories() {
    for (const socketId of Object.keys(this.mountedAccessories) as PetSocketId[]) {
      const entry = this.mountedAccessories[socketId];
      if (entry) {
        this.petModel.getSocket(socketId).remove(entry.built.root);
        entry.built.dispose();
      }
    }
    this.mountedAccessories = {};
  }

  private handleResize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private animate = (now: number) => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // 1. Welcome Dolly-In or Smooth Camera Reset if active
    if (this.welcomeCamActive) {
      this.welcomeCamTime += dt;
      const t = Math.min(1, this.welcomeCamTime / this.welcomeCamDuration);
      const eased = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(WELCOME_CAM_POS, DEFAULT_CAM_POS, eased);
      this.controls.target.copy(DEFAULT_TARGET);
      if (t >= 1) {
        this.camera.position.copy(DEFAULT_CAM_POS);
        this.welcomeCamActive = false;
      }
    } else if (this.resettingCamera) {
      const alpha = 1 - Math.exp(-8 * dt);
      this.camera.position.lerp(DEFAULT_CAM_POS, alpha);
      this.controls.target.lerp(DEFAULT_TARGET, alpha);
      if (this.camera.position.distanceTo(DEFAULT_CAM_POS) < 0.012) {
        this.camera.position.copy(DEFAULT_CAM_POS);
        this.controls.target.copy(DEFAULT_TARGET);
        this.resettingCamera = false;
        if (this.lastCameraMoved) {
          this.lastCameraMoved = false;
          this.onCameraMovedChange?.(false);
        }
      }
    }
    this.controls.update();

    if (!this.welcomeCamActive && !this.resettingCamera) {
      const moved = this.camera.position.distanceTo(DEFAULT_CAM_POS) > 0.14;
      if (moved !== this.lastCameraMoved) {
        this.lastCameraMoved = moved;
        this.onCameraMovedChange?.(moved);
      }
    }

    // 2. Expression Override Countdown
    if (this.overrideExpression) {
      this.overrideExprTimer -= dt;
      if (this.overrideExprTimer <= 0) {
        this.overrideExpression = null;
        this.petModel.setExpression(moodToExpression(this.baseMood));
      }
    }

    // 3. Random Natural Blinking every 2.5 - 5.0 seconds
    if (this.blinkTimer >= 0) {
      this.blinkTimer += dt;
      if (this.blinkTimer >= this.blinkDuration) {
        this.blinkTimer = -1;
        this.petModel.applyBlinkFactor(0);
        this.nextBlinkAt = this.elapsed + 2.5 + Math.random() * 2.5;
      } else {
        const phase = this.blinkTimer / this.blinkDuration;
        const blink01 = Math.sin(phase * Math.PI);
        this.petModel.applyBlinkFactor(blink01);
      }
    } else if (this.elapsed >= this.nextBlinkAt) {
      this.blinkTimer = 0;
    }

    // 4. Jump & Squash-Stretch Physics
    if (this.jumpY > 0 || this.jumpVel !== 0) {
      this.jumpY += this.jumpVel * dt;
      this.jumpVel -= 9.6 * dt;
      if (this.jumpY <= 0) {
        this.jumpY = 0;
        this.jumpVel = 0;
        this.squashAmount = 0.16; // Cute landing squish!
      }
    }
    this.squashAmount = THREE.MathUtils.lerp(this.squashAmount, 0, 1 - Math.exp(-10 * dt));
    if (this.patTimer > 0) this.patTimer = Math.max(0, this.patTimer - dt);
    if (this.earPerk > 0) this.earPerk = Math.max(0, this.earPerk - dt * 1.6);

    // 5. Idle Breathing, Tail Wag, Arm & Ear Motion
    const breath = Math.sin(this.elapsed * 2.4);
    const breathBob = breath * 0.018;
    this.petModel.bodyGroup.position.y = this.jumpY + Math.max(0, breathBob);

    const sy = 1 - this.squashAmount + breath * 0.012;
    const sxz = 1 + this.squashAmount * 0.65 - breath * 0.008;
    this.petModel.bodyGroup.scale.set(sxz, sy, sxz);

    // Subtle feet tilt during jump
    const footPitch = this.jumpY > 0.02 ? 0.35 : 0;
    this.petModel.leftLeg.rotation.x = THREE.MathUtils.lerp(
      this.petModel.leftLeg.rotation.x,
      footPitch,
      1 - Math.exp(-12 * dt)
    );
    this.petModel.rightLeg.rotation.x = this.petModel.leftLeg.rotation.x;

    // Arms gentle sway + happy wave during head pat
    const armFlap = this.patTimer > 0 ? Math.sin(this.elapsed * 16) * 0.22 : breath * 0.05;
    this.petModel.leftArm.rotation.z = 0.45 + armFlap;
    this.petModel.rightArm.rotation.z = -0.45 - armFlap;

    // Ears gentle twitch + perk up when poked
    const earFlutter = Math.sin(this.elapsed * 3.1) * 0.035;
    const perkOffset = this.earPerk * 0.26;
    this.petModel.leftEar.rotation.z =
      this.petModel.baseLeftEarRotZ + earFlutter - perkOffset;
    this.petModel.rightEar.rotation.z =
      this.petModel.baseRightEarRotZ - earFlutter + perkOffset;

    // Tail wagging (faster when happy / patted!)
    const wagFreq = this.overrideExpression === 'happy' ? 11.5 : 4.2;
    const wagAmp = this.overrideExpression === 'happy' ? 0.36 : 0.18;
    this.petModel.tailGroup.rotation.y = Math.sin(this.elapsed * wagFreq) * wagAmp;
    this.petModel.tailGroup.rotation.z = Math.cos(this.elapsed * wagFreq * 0.5) * 0.06;

    // 6. Follow Cursor on HeadGroup (smoothly damped)
    const targetYaw = this.hasPointerInside
      ? THREE.MathUtils.clamp(this.pointerNdc.x * 0.42, -0.46, 0.46)
      : Math.sin(this.elapsed * 0.7) * 0.06;
    const targetPitch = this.hasPointerInside
      ? THREE.MathUtils.clamp(-this.pointerNdc.y * 0.24, -0.25, 0.25)
      : Math.cos(this.elapsed * 0.9) * 0.03;

    const headDamp = 1 - Math.exp(-7.5 * dt);
    this.headYaw = THREE.MathUtils.lerp(this.headYaw, targetYaw, headDamp);
    this.headPitch = THREE.MathUtils.lerp(this.headPitch, targetPitch, headDamp);

    const nuzzleRoll = this.patTimer > 0 ? Math.sin(this.elapsed * 12) * 0.11 : 0;
    this.petModel.headGroup.rotation.y = this.headYaw;
    this.petModel.headGroup.rotation.x = this.headPitch;
    this.petModel.headGroup.rotation.z = nuzzleRoll;

    // 7. Dynamic Contact Shadow scaling with height
    const shadowScale = THREE.MathUtils.clamp(1 - this.jumpY * 0.42, 0.52, 1.05);
    this.shadowMesh.scale.set(shadowScale, shadowScale, 1);
    (this.shadowMesh.material as THREE.MeshBasicMaterial).opacity = shadowScale * 0.95;

    // 8. Update Mounted Accessories (pop-in spring + cape/wings/bell procedural motion)
    for (const socketId of Object.keys(this.mountedAccessories) as PetSocketId[]) {
      const entry = this.mountedAccessories[socketId];
      if (!entry) continue;
      if (entry.popProgress < 1) {
        entry.popProgress = Math.min(1, entry.popProgress + dt * 5.2);
        // Elastic pop overshoot curve
        const t = entry.popProgress;
        const s = t < 0.75 ? (t / 0.75) * 1.12 : 1.12 - ((t - 0.75) / 0.25) * 0.12;
        entry.built.root.scale.setScalar(Math.max(0.01, s));
      }
      entry.built.update?.(this.elapsed, this.jumpY);
    }

    // 9. Update Floating 3D Heart Particles
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.age += dt;
      if (h.age >= h.maxAge) {
        this.scene.remove(h.mesh);
        h.mat.dispose();
        this.hearts.splice(i, 1);
        continue;
      }
      const p = h.age / h.maxAge;
      h.mesh.position.x += (h.velocity.x + Math.sin(this.elapsed * 5 + h.swayPhase) * 0.16) * dt;
      h.mesh.position.y += h.velocity.y * dt;
      h.mesh.position.z += h.velocity.z * dt;
      h.mesh.rotation.y += h.spinSpeed * dt;

      const popScale = p < 0.2 ? (p / 0.2) * h.baseScale : h.baseScale * (1 - (p - 0.2) * 0.45);
      h.mesh.scale.setScalar(Math.max(0.001, popScale));
      h.mat.opacity = p > 0.6 ? 1 - (p - 0.6) / 0.4 : 1;
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerleave', this.handlePointerLeave);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);

    for (const h of this.hearts) {
      this.scene.remove(h.mesh);
      h.mat.dispose();
    }
    this.hearts = [];

    this.clearAllAccessories();
    this.petModel.dispose();
    for (const d of this.stageDisposables) d.dispose();
    this.stageDisposables = [];

    this.controls.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
