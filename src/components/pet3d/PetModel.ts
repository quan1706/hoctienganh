import * as THREE from 'three';
import type { PetMood, PetSocketId, PetType } from '../../types';

export type PetExpression = 'idle' | 'happy' | 'blink' | 'sleepy' | 'surprised';

export interface ClayMaterialOptions {
  color: number | string;
  roughness?: number;
  metalness?: number;
  emissive?: number | string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
}

const materialCache = new Map<string, THREE.MeshStandardMaterial>();

export function getSharedClayMaterial(opts: ClayMaterialOptions): THREE.MeshStandardMaterial {
  const key = JSON.stringify(opts);
  const cached = materialCache.get(key);
  if (cached) return cached;

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(opts.color),
    roughness: opts.roughness ?? 0.85,
    metalness: opts.metalness ?? 0.04,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
  if (opts.emissive !== undefined) {
    mat.emissive = new THREE.Color(opts.emissive);
    mat.emissiveIntensity = opts.emissiveIntensity ?? 0.2;
  }
  materialCache.set(key, mat);
  return mat;
}

let cachedBlushTexture: THREE.CanvasTexture | null = null;
function getSoftBlushTexture(): THREE.CanvasTexture {
  if (cachedBlushTexture) return cachedBlushTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 118, 158, 0.82)');
    grad.addColorStop(0.55, 'rgba(255, 138, 172, 0.42)');
    grad.addColorStop(1, 'rgba(255, 158, 188, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  cachedBlushTexture = new THREE.CanvasTexture(canvas);
  cachedBlushTexture.needsUpdate = true;
  return cachedBlushTexture;
}

let cachedHeartGeometry: THREE.ExtrudeGeometry | null = null;
export function getSharedHeartGeometry(): THREE.ExtrudeGeometry {
  if (cachedHeartGeometry) return cachedHeartGeometry;
  const s = new THREE.Shape();
  s.moveTo(0, -0.12);
  s.bezierCurveTo(-0.02, -0.1, -0.16, -0.01, -0.16, 0.08);
  s.bezierCurveTo(-0.16, 0.16, -0.05, 0.19, 0, 0.11);
  s.bezierCurveTo(0.05, 0.19, 0.16, 0.16, 0.16, 0.08);
  s.bezierCurveTo(0.16, -0.01, 0.02, -0.1, 0, -0.12);

  cachedHeartGeometry = new THREE.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.025,
    bevelThickness: 0.025,
  });
  cachedHeartGeometry.center();
  return cachedHeartGeometry;
}

interface SpeciesPalette {
  body: string;
  belly: string;
  earInner: string;
  eye: string;
  nose: string;
  pawPad: string;
}

const SPECIES_PALETTES: Record<PetType, SpeciesPalette> = {
  mochi: {
    body: '#FFF7EC',
    belly: '#FFFFFF',
    earInner: '#FFAEC0',
    eye: '#3D2C38',
    nose: '#FF85A1',
    pawPad: '#FFA6BE',
  },
  corgi: {
    body: '#F6B26B',
    belly: '#FFFDF8',
    earInner: '#FFD6BA',
    eye: '#3B281E',
    nose: '#4A3224',
    pawPad: '#FF9EB5',
  },
  bunny: {
    body: '#FDE8F3',
    belly: '#FFFFFF',
    earInner: '#F9A8D4',
    eye: '#432C44',
    nose: '#FF7AA2',
    pawPad: '#F48FB1',
  },
};

export function moodToExpression(mood: PetMood): PetExpression {
  switch (mood) {
    case 'excited':
      return 'happy';
    case 'sleepy':
      return 'sleepy';
    case 'hungry':
    case 'thinking':
      return 'surprised';
    case 'happy':
    default:
      return 'idle';
  }
}

function tagHitZone(root: THREE.Object3D, zone: 'head' | 'body') {
  root.traverse((obj) => {
    obj.userData.hitZone = zone;
  });
}

function createRoundedEarGeometry(width: number, height: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  shape.moveTo(-hw, 0);
  shape.quadraticCurveTo(-hw * 0.85, height * 0.72, 0, height);
  shape.quadraticCurveTo(hw * 0.85, height * 0.72, hw, 0);
  shape.quadraticCurveTo(0, -height * 0.1, -hw, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.042,
    bevelSegments: 5,
    curveSegments: 16,
  });
  geo.translate(0, 0, -0.025);
  return geo;
}

export class PetModel {
  public readonly petType: PetType;
  public readonly petRoot = new THREE.Group();
  public readonly bodyGroup = new THREE.Group();
  public readonly headGroup = new THREE.Group();
  public readonly tailGroup = new THREE.Group();
  public readonly leftLeg = new THREE.Group();
  public readonly rightLeg = new THREE.Group();
  public readonly leftArm = new THREE.Group();
  public readonly rightArm = new THREE.Group();
  public readonly leftEar = new THREE.Group();
  public readonly rightEar = new THREE.Group();

  // Sockets for 3D shop accessories
  public readonly socketHeadTop = new THREE.Object3D();
  public readonly socketFace = new THREE.Object3D();
  public readonly socketNeck = new THREE.Object3D();
  public readonly socketBack = new THREE.Object3D();

  // Base rest transforms for procedural animation
  public baseLeftEarRotZ = 0.28;
  public baseRightEarRotZ = -0.28;

  // Facial parts
  private openEyeLeft = new THREE.Group();
  private openEyeRight = new THREE.Group();
  private arcEyeLeft!: THREE.Mesh;
  private arcEyeRight!: THREE.Mesh;
  private cheekLeft!: THREE.Mesh;
  private cheekRight!: THREE.Mesh;
  private mouthIdle = new THREE.Group();
  private mouthHappy = new THREE.Group();
  private mouthOval!: THREE.Mesh;

  private currentExpression: PetExpression = 'idle';
  private ownedGeometries: THREE.BufferGeometry[] = [];

  constructor(petType: PetType) {
    this.petType = petType;
    this.petRoot.name = 'petRoot';
    this.bodyGroup.name = 'bodyGroup';
    this.headGroup.name = 'headGroup';
    this.tailGroup.name = 'tailGroup';
    this.leftLeg.name = 'leftLeg';
    this.rightLeg.name = 'rightLeg';
    this.socketHeadTop.name = 'socketHeadTop';
    this.socketFace.name = 'socketFace';
    this.socketNeck.name = 'socketNeck';
    this.socketBack.name = 'socketBack';

    this.buildHierarchy();
    this.setExpression('idle');
  }

  public getSocket(socketId: PetSocketId): THREE.Object3D {
    switch (socketId) {
      case 'socketHeadTop':
        return this.socketHeadTop;
      case 'socketFace':
        return this.socketFace;
      case 'socketNeck':
        return this.socketNeck;
      case 'socketBack':
        return this.socketBack;
    }
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.ownedGeometries.push(geo);
    return geo;
  }

  private buildHierarchy() {
    const pal = SPECIES_PALETTES[this.petType];
    const bodyMat = getSharedClayMaterial({ color: pal.body, roughness: 0.86, metalness: 0.03 });
    const bellyMat = getSharedClayMaterial({ color: pal.belly, roughness: 0.88, metalness: 0.02 });
    const earInnerMat = getSharedClayMaterial({ color: pal.earInner, roughness: 0.84, metalness: 0.02 });
    const padMat = getSharedClayMaterial({ color: pal.pawPad, roughness: 0.75, metalness: 0.03 });

    this.petRoot.add(this.bodyGroup);

    // 1. Sculpted Pear/Mochi Torso via LatheGeometry
    const profilePoints: THREE.Vector2[] = [];
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps; // 0 bottom -> 1 neck
      const y = t * 0.78;
      // Plump pear curve
      const r =
        t < 0.14
          ? Math.sin((t / 0.14) * (Math.PI * 0.5)) * 0.44
          : t > 0.88
          ? Math.cos(((t - 0.88) / 0.12) * (Math.PI * 0.5)) * 0.34
          : 0.44 + Math.sin(t * Math.PI) * 0.07 - t * 0.1;
      profilePoints.push(new THREE.Vector2(Math.max(0.001, r), y));
    }
    const torsoGeo = this.trackGeo(new THREE.LatheGeometry(profilePoints, 32));
    const torsoMesh = new THREE.Mesh(torsoGeo, bodyMat);
    torsoMesh.position.y = 0.12;
    torsoMesh.scale.set(1.04, 1.0, 0.96);
    this.bodyGroup.add(torsoMesh);

    // Soft pastel tummy patch
    const tummyGeo = this.trackGeo(new THREE.SphereGeometry(0.32, 24, 20));
    const tummyMesh = new THREE.Mesh(tummyGeo, bellyMat);
    tummyMesh.position.set(0, 0.42, 0.21);
    tummyMesh.scale.set(0.95, 1.05, 0.66);
    this.bodyGroup.add(tummyMesh);

    // 2. Cute Chubby Legs with Pink Toe-Bean Pads
    const buildLeg = (side: -1 | 1, targetGroup: THREE.Group) => {
      targetGroup.position.set(side * 0.23, 0.16, 0.08);

      const thighGeo = this.trackGeo(new THREE.CapsuleGeometry(0.115, 0.12, 10, 16));
      const thigh = new THREE.Mesh(thighGeo, bodyMat);
      thigh.position.set(0, -0.04, 0);
      targetGroup.add(thigh);

      const footGeo = this.trackGeo(new THREE.SphereGeometry(0.13, 18, 14));
      const foot = new THREE.Mesh(footGeo, this.petType === 'corgi' ? bellyMat : bodyMat);
      foot.position.set(0, -0.11, 0.07);
      foot.scale.set(0.96, 0.68, 1.22);
      targetGroup.add(foot);

      // Main pink paw pad + 3 tiny toe beans on front-bottom tip
      const mainPadGeo = this.trackGeo(new THREE.SphereGeometry(0.042, 12, 10));
      const mainPad = new THREE.Mesh(mainPadGeo, padMat);
      mainPad.position.set(0, -0.12, 0.2);
      mainPad.scale.set(1.1, 0.85, 0.45);
      targetGroup.add(mainPad);

      const toeGeo = this.trackGeo(new THREE.SphereGeometry(0.02, 10, 8));
      [-0.036, 0, 0.036].forEach((tx, idx) => {
        const toe = new THREE.Mesh(toeGeo, padMat);
        toe.position.set(tx, -0.08 + (idx === 1 ? 0.01 : 0), 0.2);
        toe.scale.set(1, 1, 0.5);
        targetGroup.add(toe);
      });
    };
    buildLeg(-1, this.leftLeg);
    buildLeg(1, this.rightLeg);
    this.bodyGroup.add(this.leftLeg, this.rightLeg);

    // 3. Stubby Chibi Arms with tiny pink palm pads
    const buildArm = (side: -1 | 1, targetGroup: THREE.Group) => {
      targetGroup.position.set(side * 0.41, 0.62, 0.06);
      targetGroup.rotation.z = side * -0.45;
      targetGroup.rotation.x = 0.22;

      const armGeo = this.trackGeo(new THREE.CapsuleGeometry(0.095, 0.17, 10, 16));
      const arm = new THREE.Mesh(armGeo, bodyMat);
      arm.position.set(0, -0.1, 0);
      targetGroup.add(arm);

      const palmPadGeo = this.trackGeo(new THREE.SphereGeometry(0.034, 10, 8));
      const palmPad = new THREE.Mesh(palmPadGeo, padMat);
      palmPad.position.set(0, -0.17, 0.075);
      palmPad.scale.set(1, 0.9, 0.45);
      targetGroup.add(palmPad);
    };
    buildArm(-1, this.leftArm);
    buildArm(1, this.rightArm);
    this.bodyGroup.add(this.leftArm, this.rightArm);

    // 4. Species-Specific Tail (tailGroup)
    this.tailGroup.position.set(0, 0.27, -0.4);
    if (this.petType === 'mochi') {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0.12, -0.18),
        new THREE.Vector3(0.08, 0.34, -0.26),
        new THREE.Vector3(0.14, 0.48, -0.16),
      ]);
      const tailGeo = this.trackGeo(new THREE.TubeGeometry(curve, 20, 0.068, 12, false));
      const tailMesh = new THREE.Mesh(tailGeo, bodyMat);
      const tipGeo = this.trackGeo(new THREE.SphereGeometry(0.072, 14, 12));
      const tipMesh = new THREE.Mesh(tipGeo, bodyMat);
      tipMesh.position.set(0.14, 0.48, -0.16);
      this.tailGroup.add(tailMesh, tipMesh);
    } else if (this.petType === 'corgi') {
      const nubGeo = this.trackGeo(new THREE.CapsuleGeometry(0.095, 0.12, 10, 14));
      const nub = new THREE.Mesh(nubGeo, bodyMat);
      nub.rotation.x = -0.7;
      nub.position.set(0, 0.08, -0.08);
      const tipGeo = this.trackGeo(new THREE.SphereGeometry(0.085, 14, 12));
      const tip = new THREE.Mesh(tipGeo, bellyMat);
      tip.position.set(0, 0.14, -0.14);
      this.tailGroup.add(nub, tip);
    } else {
      // Fluffy bunny cotton puff tail
      const mainPuff = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.14, 18, 16)), bellyMat);
      mainPuff.position.set(0, 0.06, -0.08);
      this.tailGroup.add(mainPuff);
    }
    this.bodyGroup.add(this.tailGroup);

    // 5. Big Squishable Chibi Head (headGroup)
    this.headGroup.position.set(0, 0.88, 0.03);
    this.bodyGroup.add(this.headGroup);

    const headGeo = this.trackGeo(new THREE.SphereGeometry(0.62, 36, 28));
    const headMesh = new THREE.Mesh(headGeo, bodyMat);
    headMesh.scale.set(1.13, 0.96, 1.02);
    this.headGroup.add(headMesh);

    // Cheeks pouch fullness (extra lower-cheek softness)
    const jowlGeo = this.trackGeo(new THREE.SphereGeometry(0.35, 20, 16));
    [-1, 1].forEach((side) => {
      const jowl = new THREE.Mesh(jowlGeo, bodyMat);
      jowl.position.set(side * 0.34, -0.14, 0.15);
      jowl.scale.set(1.05, 0.78, 0.92);
      this.headGroup.add(jowl);
    });

    if (this.petType === 'corgi') {
      // Corgi white blaze & muzzle patch
      const muzzlePatch = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.25, 22, 18)),
        bellyMat
      );
      muzzlePatch.position.set(0, -0.12, 0.5);
      muzzlePatch.scale.set(1.12, 0.82, 0.62);
      this.headGroup.add(muzzlePatch);

      const blazePatch = new THREE.Mesh(
        this.trackGeo(new THREE.CapsuleGeometry(0.085, 0.28, 8, 14)),
        bellyMat
      );
      blazePatch.position.set(0, 0.12, 0.55);
      blazePatch.scale.set(1, 1, 0.35);
      this.headGroup.add(blazePatch);
    }

    // 6. Species-Specific Rounded Ears
    this.buildEars(bodyMat, earInnerMat);
    this.headGroup.add(this.leftEar, this.rightEar);

    // 7. Expressive Face (Eyes, Catchlights, Cheeks, Nose, Mouths)
    this.buildFace(pal);

    // 8. Named Accessory Sockets
    this.socketHeadTop.position.set(0, 0.58, 0.02);
    this.socketFace.position.set(0, -0.02, 0.635);
    this.headGroup.add(this.socketHeadTop, this.socketFace);

    this.socketNeck.position.set(0, 0.79, 0.03);
    this.socketBack.position.set(0, 0.62, -0.34);
    this.bodyGroup.add(this.socketNeck, this.socketBack);

    // Tag raycast hit zones (body first, then override head subtree with 'head')
    tagHitZone(this.bodyGroup, 'body');
    tagHitZone(this.headGroup, 'head');
  }

  private buildEars(bodyMat: THREE.Material, earInnerMat: THREE.Material) {
    if (this.petType === 'bunny') {
      this.baseLeftEarRotZ = 0.16;
      this.baseRightEarRotZ = -0.16;

      const outerGeo = this.trackGeo(new THREE.CapsuleGeometry(0.145, 0.54, 12, 18));
      const innerGeo = this.trackGeo(new THREE.CapsuleGeometry(0.082, 0.42, 10, 14));

      const setupBunnyEar = (side: -1 | 1, earGroup: THREE.Group) => {
        earGroup.position.set(side * 0.27, 0.5, -0.02);
        earGroup.rotation.z = side === -1 ? this.baseLeftEarRotZ : this.baseRightEarRotZ;

        const outer = new THREE.Mesh(outerGeo, bodyMat);
        outer.position.y = 0.34;
        outer.scale.set(1, 1, 0.58);
        earGroup.add(outer);

        const inner = new THREE.Mesh(innerGeo, earInnerMat);
        inner.position.set(0, 0.33, 0.055);
        inner.scale.set(1, 1, 0.35);
        earGroup.add(inner);
      };

      setupBunnyEar(-1, this.leftEar);
      setupBunnyEar(1, this.rightEar);
      return;
    }

    const isCorgi = this.petType === 'corgi';
    const earW = isCorgi ? 0.38 : 0.34;
    const earH = isCorgi ? 0.46 : 0.36;
    this.baseLeftEarRotZ = isCorgi ? 0.38 : 0.42;
    this.baseRightEarRotZ = isCorgi ? -0.38 : -0.42;

    const outerGeo = this.trackGeo(createRoundedEarGeometry(earW, earH));
    const innerGeo = this.trackGeo(createRoundedEarGeometry(earW * 0.58, earH * 0.62));

    const setupTriEar = (side: -1 | 1, earGroup: THREE.Group) => {
      earGroup.position.set(side * 0.42, 0.42, 0.02);
      earGroup.rotation.z = side === -1 ? this.baseLeftEarRotZ : this.baseRightEarRotZ;
      earGroup.rotation.x = 0.08;

      const outer = new THREE.Mesh(outerGeo, bodyMat);
      earGroup.add(outer);

      const inner = new THREE.Mesh(innerGeo, earInnerMat);
      inner.position.set(0, 0.03, 0.042);
      inner.scale.set(1, 1, 0.45);
      earGroup.add(inner);
    };

    setupTriEar(-1, this.leftEar);
    setupTriEar(1, this.rightEar);
  }

  private buildFace(pal: SpeciesPalette) {
    const eyeMat = getSharedClayMaterial({
      color: pal.eye,
      roughness: 0.16,
      metalness: 0.08,
    });
    const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const noseMat = getSharedClayMaterial({ color: pal.nose, roughness: 0.45, metalness: 0.05 });
    const mouthLineMat = getSharedClayMaterial({ color: pal.eye, roughness: 0.6 });
    const tongueMat = getSharedClayMaterial({ color: '#FF7597', roughness: 0.55 });

    // Glossy oval eyes + dual catchlights
    const eyeSphereGeo = this.trackGeo(new THREE.SphereGeometry(0.095, 22, 18));
    const bigSparkleGeo = this.trackGeo(new THREE.SphereGeometry(0.032, 12, 10));
    const smallSparkleGeo = this.trackGeo(new THREE.SphereGeometry(0.016, 10, 8));

    const buildOpenEye = (side: -1 | 1, group: THREE.Group) => {
      group.position.set(side * 0.25, -0.01, 0.585);
      group.rotation.y = side * 0.22;

      const eyeball = new THREE.Mesh(eyeSphereGeo, eyeMat);
      eyeball.scale.set(0.95, 1.08, 0.48);
      group.add(eyeball);

      const catchBig = new THREE.Mesh(bigSparkleGeo, sparkleMat);
      catchBig.position.set(-0.028, 0.034, 0.042);
      catchBig.scale.set(1, 1, 0.4);
      group.add(catchBig);

      const catchSmall = new THREE.Mesh(smallSparkleGeo, sparkleMat);
      catchSmall.position.set(0.03, -0.032, 0.042);
      catchSmall.scale.set(1, 1, 0.4);
      group.add(catchSmall);
    };

    buildOpenEye(-1, this.openEyeLeft);
    buildOpenEye(1, this.openEyeRight);
    this.headGroup.add(this.openEyeLeft, this.openEyeRight);

    // Curved 3D Arc Eyes (for 'happy' ^ ^ and 'sleepy' u u)
    const arcGeo = this.trackGeo(new THREE.TorusGeometry(0.078, 0.021, 10, 20, Math.PI * 0.85));
    this.arcEyeLeft = new THREE.Mesh(arcGeo, mouthLineMat);
    this.arcEyeLeft.position.set(-0.25, -0.02, 0.605);
    this.arcEyeLeft.rotation.y = -0.22;
    this.arcEyeLeft.rotation.z = Math.PI * 0.075;

    this.arcEyeRight = new THREE.Mesh(arcGeo, mouthLineMat);
    this.arcEyeRight.position.set(0.25, -0.02, 0.605);
    this.arcEyeRight.rotation.y = 0.22;
    this.arcEyeRight.rotation.z = Math.PI * 0.075;
    this.headGroup.add(this.arcEyeLeft, this.arcEyeRight);

    // Soft feathered Rosy Cheeks
    const cheekGeo = this.trackGeo(new THREE.PlaneGeometry(0.22, 0.14));
    const cheekMat = new THREE.MeshBasicMaterial({
      map: getSoftBlushTexture(),
      transparent: true,
      depthWrite: false,
    });
    this.cheekLeft = new THREE.Mesh(cheekGeo, cheekMat);
    this.cheekLeft.position.set(-0.4, -0.11, 0.56);
    this.cheekLeft.rotation.y = -0.42;

    this.cheekRight = new THREE.Mesh(cheekGeo, cheekMat);
    this.cheekRight.position.set(0.4, -0.11, 0.56);
    this.cheekRight.rotation.y = 0.42;
    this.headGroup.add(this.cheekLeft, this.cheekRight);

    // Cute 3D Nose
    const noseMesh = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.042, 14, 12)), noseMat);
    noseMesh.position.set(0, -0.085, 0.645);
    noseMesh.scale.set(1.25, 0.88, 0.72);
    this.headGroup.add(noseMesh);

    // Whiskers for Mochi Cat
    if (this.petType === 'mochi') {
      const whiskerGeo = this.trackGeo(new THREE.CapsuleGeometry(0.008, 0.13, 4, 8));
      [-1, 1].forEach((side) => {
        [-0.04, 0.02].forEach((dy, idx) => {
          const w = new THREE.Mesh(whiskerGeo, mouthLineMat);
          w.position.set(side * 0.54, -0.09 + dy, 0.45);
          w.rotation.z = Math.PI * 0.5 + side * (idx === 0 ? 0.18 : -0.08);
          w.rotation.y = side * -0.45;
          this.headGroup.add(w);
        });
      });
    }

    // Mouth 1: Idle 'w' cute twin smile
    const halfSmileGeo = this.trackGeo(new THREE.TorusGeometry(0.042, 0.013, 8, 16, Math.PI * 0.92));
    const smileL = new THREE.Mesh(halfSmileGeo, mouthLineMat);
    smileL.position.set(-0.041, -0.13, 0.632);
    smileL.rotation.z = Math.PI * 1.04;
    const smileR = new THREE.Mesh(halfSmileGeo, mouthLineMat);
    smileR.position.set(0.041, -0.13, 0.632);
    smileR.rotation.z = Math.PI * 1.04;
    this.mouthIdle.add(smileL, smileR);
    this.headGroup.add(this.mouthIdle);

    // Mouth 2: Happy open smile
    const happyMouthGeo = this.trackGeo(new THREE.SphereGeometry(0.075, 16, 14));
    const happyBase = new THREE.Mesh(happyMouthGeo, tongueMat);
    happyBase.position.set(0, -0.155, 0.618);
    happyBase.scale.set(1.15, 0.95, 0.35);
    this.mouthHappy.add(happyBase);
    this.headGroup.add(this.mouthHappy);

    // Mouth 3: Surprised / Sleepy 'o' oval
    this.mouthOval = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(0.048, 14, 12)),
      tongueMat
    );
    this.mouthOval.position.set(0, -0.155, 0.625);
    this.mouthOval.scale.set(0.9, 1.15, 0.35);
    this.headGroup.add(this.mouthOval);
  }

  public setExpression(expr: PetExpression) {
    this.currentExpression = expr;

    const showOpenEyes = expr === 'idle' || expr === 'surprised' || expr === 'blink';
    this.openEyeLeft.visible = showOpenEyes;
    this.openEyeRight.visible = showOpenEyes;
    this.arcEyeLeft.visible = !showOpenEyes;
    this.arcEyeRight.visible = !showOpenEyes;

    if (expr === 'happy') {
      // Joyful upward ^ ^ arcs
      this.arcEyeLeft.rotation.z = Math.PI * 0.075;
      this.arcEyeRight.rotation.z = Math.PI * 0.075;
      this.arcEyeLeft.position.y = -0.03;
      this.arcEyeRight.position.y = -0.03;
      this.cheekLeft.scale.set(1.22, 1.22, 1);
      this.cheekRight.scale.set(1.22, 1.22, 1);
    } else if (expr === 'sleepy') {
      // Droopy downward u u arcs
      this.arcEyeLeft.rotation.z = Math.PI * 1.075;
      this.arcEyeRight.rotation.z = Math.PI * 1.075;
      this.arcEyeLeft.position.y = 0.01;
      this.arcEyeRight.position.y = 0.01;
      this.cheekLeft.scale.set(0.95, 0.95, 1);
      this.cheekRight.scale.set(0.95, 0.95, 1);
    } else {
      this.cheekLeft.scale.set(1, 1, 1);
      this.cheekRight.scale.set(1, 1, 1);
    }

    if (expr === 'blink') {
      this.openEyeLeft.scale.set(1.06, 0.1, 1);
      this.openEyeRight.scale.set(1.06, 0.1, 1);
    } else if (expr === 'surprised') {
      this.openEyeLeft.scale.set(1.14, 1.16, 1);
      this.openEyeRight.scale.set(1.14, 1.16, 1);
    } else {
      this.openEyeLeft.scale.set(1, 1, 1);
      this.openEyeRight.scale.set(1, 1, 1);
    }

    this.mouthIdle.visible = expr === 'idle' || expr === 'blink';
    this.mouthHappy.visible = expr === 'happy';
    this.mouthOval.visible = expr === 'surprised' || expr === 'sleepy';
    if (expr === 'surprised') {
      this.mouthOval.scale.set(1.05, 1.28, 0.4);
    } else if (expr === 'sleepy') {
      this.mouthOval.scale.set(0.65, 0.72, 0.35);
    }
  }

  public getExpression(): PetExpression {
    return this.currentExpression;
  }

  /**
   * Smoothly animates natural blinking during idle/surprised states (0 = open, 1 = closed)
   */
  public applyBlinkFactor(blink01: number) {
    if (this.currentExpression !== 'idle' && this.currentExpression !== 'surprised') return;
    const baseScale = this.currentExpression === 'surprised' ? 1.15 : 1.0;
    const sy = THREE.MathUtils.lerp(baseScale, 0.08, blink01);
    const sx = THREE.MathUtils.lerp(baseScale, baseScale * 1.08, blink01);
    this.openEyeLeft.scale.set(sx, sy, 1);
    this.openEyeRight.scale.set(sx, sy, 1);
  }

  public dispose() {
    for (const geo of this.ownedGeometries) {
      geo.dispose();
    }
    this.ownedGeometries = [];
  }
}
