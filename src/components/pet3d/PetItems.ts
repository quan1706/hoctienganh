import * as THREE from 'three';
import { getSharedClayMaterial, getSharedHeartGeometry } from './PetModel';

export interface BuiltPetAccessory {
  id: string;
  root: THREE.Group;
  update?: (elapsed: number, jumpOffset: number) => void;
  dispose: () => void;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function buildPetAccessory3D(itemId: string): BuiltPetAccessory | null {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const root = new THREE.Group();
  root.name = `item_${itemId}`;
  let updateFn: ((elapsed: number, jumpOffset: number) => void) | undefined;

  switch (itemId) {
    // =========================================================================
    // 1. HEAD & FACE
    // =========================================================================
    case 'mini_cap': {
      const blueMat = getSharedClayMaterial({ color: '#60A5FA', roughness: 0.78 });
      const navyMat = getSharedClayMaterial({ color: '#2563EB', roughness: 0.75 });
      const creamMat = getSharedClayMaterial({ color: '#FFFDF7', roughness: 0.85 });
      const yellowMat = getSharedClayMaterial({ color: '#FBBF24', roughness: 0.5, metalness: 0.2 });

      const capGroup = new THREE.Group();
      capGroup.position.set(0, -0.05, 0.02);
      capGroup.rotation.x = -0.14;

      // Dome crown
      const domeGeo = trackGeo(
        new THREE.SphereGeometry(0.36, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)
      );
      const dome = new THREE.Mesh(domeGeo, blueMat);
      dome.scale.set(1.06, 0.86, 1.04);
      capGroup.add(dome);

      // Sweatband rim
      const bandGeo = trackGeo(new THREE.TorusGeometry(0.36, 0.026, 10, 30));
      const band = new THREE.Mesh(bandGeo, navyMat);
      band.rotation.x = Math.PI * 0.5;
      band.scale.set(1.05, 1.02, 1);
      capGroup.add(band);

      // Curved front visor brim
      const visorShape = new THREE.Shape();
      visorShape.moveTo(-0.27, 0);
      visorShape.quadraticCurveTo(0, 0.34, 0.27, 0);
      visorShape.quadraticCurveTo(0, 0.07, -0.27, 0);
      const visorGeo = trackGeo(
        new THREE.ExtrudeGeometry(visorShape, {
          depth: 0.022,
          bevelEnabled: true,
          bevelThickness: 0.012,
          bevelSize: 0.012,
          bevelSegments: 3,
        })
      );
      const visor = new THREE.Mesh(visorGeo, navyMat);
      visor.rotation.x = Math.PI * 0.54;
      visor.position.set(0, 0.01, 0.31);
      capGroup.add(visor);

      // Cute front emblem badge
      const badgeGeo = trackGeo(new THREE.SphereGeometry(0.068, 14, 12));
      const badge = new THREE.Mesh(badgeGeo, creamMat);
      badge.position.set(0, 0.14, 0.33);
      badge.scale.set(1.3, 0.9, 0.35);
      capGroup.add(badge);

      // Top button pin
      const pinGeo = trackGeo(new THREE.SphereGeometry(0.042, 14, 12));
      const pin = new THREE.Mesh(pinGeo, yellowMat);
      pin.position.set(0, 0.31, 0);
      pin.scale.set(1, 0.65, 1);
      capGroup.add(pin);

      root.add(capGroup);
      break;
    }

    case 'crown': {
      const goldMat = getSharedClayMaterial({
        color: '#FBBF24',
        roughness: 0.28,
        metalness: 0.68,
      });
      const velvetMat = getSharedClayMaterial({ color: '#F43F5E', roughness: 0.85 });
      const gemColors = ['#FF4D8D', '#34D399', '#38BDF8', '#A78BFA', '#FB7185'];

      const crownGroup = new THREE.Group();
      crownGroup.position.set(0, 0.01, 0.01);
      crownGroup.rotation.z = -0.06;

      // Base cylinder band
      const baseGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.21, 0.11, 28, 1, true));
      const baseMesh = new THREE.Mesh(baseGeo, goldMat);
      baseMesh.material = getSharedClayMaterial({
        color: '#FBBF24',
        roughness: 0.28,
        metalness: 0.68,
        side: THREE.DoubleSide,
      });
      crownGroup.add(baseMesh);

      // Lower golden torus ring
      const ringGeo = trackGeo(new THREE.TorusGeometry(0.212, 0.025, 12, 28));
      const ring = new THREE.Mesh(ringGeo, goldMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = -0.055;
      crownGroup.add(ring);

      // Inner royal velvet cushion
      const cushionGeo = trackGeo(new THREE.SphereGeometry(0.195, 20, 14));
      const cushion = new THREE.Mesh(cushionGeo, velvetMat);
      cushion.position.y = -0.01;
      cushion.scale.set(1, 0.58, 1);
      crownGroup.add(cushion);

      // 5 Crown peaks + pearl tips + faceted gems
      const peakGeo = trackGeo(new THREE.ConeGeometry(0.068, 0.17, 12));
      const tipGeo = trackGeo(new THREE.SphereGeometry(0.028, 12, 10));
      const gemGeo = trackGeo(new THREE.OctahedronGeometry(0.036, 0));

      const count = 5;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.PI * 0.5;
        const rx = Math.cos(angle);
        const rz = Math.sin(angle);

        const peak = new THREE.Mesh(peakGeo, goldMat);
        peak.position.set(rx * 0.225, 0.125, rz * 0.225);
        crownGroup.add(peak);

        const tip = new THREE.Mesh(tipGeo, goldMat);
        tip.position.set(rx * 0.23, 0.215, rz * 0.23);
        crownGroup.add(tip);

        const gemMat = getSharedClayMaterial({
          color: gemColors[i % gemColors.length],
          roughness: 0.18,
          metalness: 0.25,
          emissive: gemColors[i % gemColors.length],
          emissiveIntensity: 0.18,
        });
        const gem = new THREE.Mesh(gemGeo, gemMat);
        gem.position.set(rx * 0.232, 0.0, rz * 0.232);
        crownGroup.add(gem);
      }

      root.add(crownGroup);
      break;
    }

    case 'bow': {
      const pinkMat = getSharedClayMaterial({ color: '#FF6B9D', roughness: 0.72 });
      const lightPinkMat = getSharedClayMaterial({ color: '#FFA6C9', roughness: 0.75 });
      const pearlMat = getSharedClayMaterial({
        color: '#FFFDF9',
        roughness: 0.22,
        metalness: 0.18,
      });

      const bowGroup = new THREE.Group();
      bowGroup.position.set(-0.33, -0.04, 0.2);
      bowGroup.rotation.set(0.12, -0.32, 0.34);

      const loopShape = new THREE.Shape();
      loopShape.moveTo(0, 0);
      loopShape.bezierCurveTo(0.08, 0.13, 0.22, 0.15, 0.23, 0.02);
      loopShape.bezierCurveTo(0.24, -0.11, 0.09, -0.12, 0, 0);

      const loopGeo = trackGeo(
        new THREE.ExtrudeGeometry(loopShape, {
          depth: 0.035,
          bevelEnabled: true,
          bevelThickness: 0.022,
          bevelSize: 0.018,
          bevelSegments: 4,
        })
      );
      loopGeo.translate(0, 0, -0.0175);

      const rightLoop = new THREE.Mesh(loopGeo, pinkMat);
      const leftLoop = new THREE.Mesh(loopGeo, pinkMat);
      leftLoop.scale.x = -1;
      bowGroup.add(leftLoop, rightLoop);

      // Trailing ribbon tails
      const tailGeo = trackGeo(new THREE.CapsuleGeometry(0.032, 0.12, 6, 10));
      [-1, 1].forEach((side) => {
        const tail = new THREE.Mesh(tailGeo, lightPinkMat);
        tail.position.set(side * 0.065, -0.11, -0.01);
        tail.rotation.z = side * 0.32;
        tail.scale.set(1.1, 1, 0.45);
        bowGroup.add(tail);
      });

      // Center knot + pearl stud
      const knotGeo = trackGeo(new THREE.SphereGeometry(0.062, 16, 14));
      const knot = new THREE.Mesh(knotGeo, lightPinkMat);
      knot.scale.set(0.92, 1.05, 0.8);
      bowGroup.add(knot);

      const pearlGeo = trackGeo(new THREE.SphereGeometry(0.026, 12, 10));
      const pearl = new THREE.Mesh(pearlGeo, pearlMat);
      pearl.position.z = 0.052;
      bowGroup.add(pearl);

      root.add(bowGroup);
      break;
    }

    case 'scholar_glasses': {
      const goldRimMat = getSharedClayMaterial({
        color: '#EAB308',
        roughness: 0.28,
        metalness: 0.72,
      });
      const lensMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xbae6fd,
          roughness: 0.12,
          metalness: 0.1,
          transparent: true,
          opacity: 0.38,
          depthWrite: false,
        })
      );

      const glasses = new THREE.Group();
      glasses.position.set(0, 0.012, 0.01);

      const rimGeo = trackGeo(new THREE.TorusGeometry(0.148, 0.015, 12, 32));
      const lensGeo = trackGeo(new THREE.CylinderGeometry(0.143, 0.143, 0.008, 26));
      const templeGeo = trackGeo(new THREE.CapsuleGeometry(0.012, 0.32, 6, 10));

      [-1, 1].forEach((side) => {
        const eyeUnit = new THREE.Group();
        eyeUnit.position.set(side * 0.245, 0, -0.02);
        eyeUnit.rotation.y = side * 0.18;

        const rim = new THREE.Mesh(rimGeo, goldRimMat);
        eyeUnit.add(rim);

        const lens = new THREE.Mesh(lensGeo, lensMat);
        lens.rotation.x = Math.PI * 0.5;
        eyeUnit.add(lens);

        glasses.add(eyeUnit);

        // Temple arm going back toward ear
        const temple = new THREE.Mesh(templeGeo, goldRimMat);
        temple.position.set(side * 0.41, 0.01, -0.18);
        temple.rotation.x = Math.PI * 0.5;
        temple.rotation.z = side * -0.12;
        glasses.add(temple);
      });

      // Nose bridge arc
      const bridgeGeo = trackGeo(new THREE.TorusGeometry(0.095, 0.014, 10, 18, Math.PI * 0.8));
      const bridge = new THREE.Mesh(bridgeGeo, goldRimMat);
      bridge.position.set(0, 0.01, 0.005);
      bridge.rotation.z = Math.PI * 0.1;
      glasses.add(bridge);

      root.add(glasses);
      break;
    }

    case 'shades': {
      const frameMat = getSharedClayMaterial({
        color: '#1E293B',
        roughness: 0.32,
        metalness: 0.22,
      });
      const goldAccentMat = getSharedClayMaterial({
        color: '#FBBF24',
        roughness: 0.3,
        metalness: 0.68,
      });
      const darkLensMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.1,
          metalness: 0.25,
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
        })
      );
      const shineMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.55,
        })
      );

      const shades = new THREE.Group();
      shades.position.set(0, 0.015, 0.015);

      // Frame with lens cutout hole
      const outerFrame = createRoundedRectShape(0.31, 0.21, 0.065);
      const innerHole = createRoundedRectShape(0.25, 0.155, 0.048);
      outerFrame.holes.push(innerHole);

      const frameGeo = trackGeo(
        new THREE.ExtrudeGeometry(outerFrame, {
          depth: 0.024,
          bevelEnabled: true,
          bevelThickness: 0.01,
          bevelSize: 0.008,
          bevelSegments: 3,
        })
      );
      const lensShape = createRoundedRectShape(0.255, 0.16, 0.048);
      const lensGeo = trackGeo(new THREE.ShapeGeometry(lensShape));
      const shineGeo = trackGeo(new THREE.CapsuleGeometry(0.01, 0.075, 4, 8));
      const templeGeo = trackGeo(new THREE.CapsuleGeometry(0.016, 0.32, 6, 10));

      [-1, 1].forEach((side) => {
        const unit = new THREE.Group();
        unit.position.set(side * 0.245, 0, -0.022);
        unit.rotation.y = side * 0.17;

        const frame = new THREE.Mesh(frameGeo, frameMat);
        frame.position.z = -0.012;
        unit.add(frame);

        const lens = new THREE.Mesh(lensGeo, darkLensMat);
        lens.position.z = 0.004;
        unit.add(lens);

        const shine = new THREE.Mesh(shineGeo, shineMat);
        shine.position.set(-0.055, 0.02, 0.015);
        shine.rotation.z = -0.55;
        unit.add(shine);

        shades.add(unit);

        const temple = new THREE.Mesh(templeGeo, frameMat);
        temple.position.set(side * 0.42, 0.015, -0.18);
        temple.rotation.x = Math.PI * 0.5;
        temple.rotation.z = side * -0.12;
        shades.add(temple);
      });

      // Sleek double bridge (dark bar + golden brow bar)
      const bridgeGeo = trackGeo(new THREE.CapsuleGeometry(0.016, 0.11, 6, 10));
      const bridge = new THREE.Mesh(bridgeGeo, frameMat);
      bridge.rotation.z = Math.PI * 0.5;
      bridge.position.set(0, 0.02, 0.005);
      shades.add(bridge);

      const goldBarGeo = trackGeo(new THREE.CapsuleGeometry(0.01, 0.15, 6, 10));
      const goldBar = new THREE.Mesh(goldBarGeo, goldAccentMat);
      goldBar.rotation.z = Math.PI * 0.5;
      goldBar.position.set(0, 0.072, 0.01);
      shades.add(goldBar);

      root.add(shades);
      break;
    }

    // =========================================================================
    // 2. NECK & SCARF
    // =========================================================================
    case 'bell_collar': {
      const strapMat = getSharedClayMaterial({ color: '#F43F5E', roughness: 0.72 });
      const ribbonMat = getSharedClayMaterial({ color: '#FDA4AF', roughness: 0.76 });
      const goldBellMat = getSharedClayMaterial({
        color: '#FBBF24',
        roughness: 0.25,
        metalness: 0.7,
      });
      const slitMat = getSharedClayMaterial({ color: '#451A03', roughness: 0.9 });

      const collar = new THREE.Group();
      collar.position.set(0, -0.05, 0);

      // Torus collar strap
      const torusGeo = trackGeo(new THREE.TorusGeometry(0.355, 0.036, 14, 34));
      const strap = new THREE.Mesh(torusGeo, strapMat);
      strap.rotation.x = Math.PI * 0.5;
      strap.scale.set(1.04, 0.96, 1);
      collar.add(strap);

      // Cute back ribbon tails
      const tailGeo = trackGeo(new THREE.CapsuleGeometry(0.028, 0.12, 6, 10));
      [-1, 1].forEach((side) => {
        const tail = new THREE.Mesh(tailGeo, ribbonMat);
        tail.position.set(side * 0.06, -0.05, -0.36);
        tail.rotation.z = side * 0.36;
        tail.rotation.x = -0.25;
        collar.add(tail);
      });

      // Bell pivot group at front chest
      const bellPivot = new THREE.Group();
      bellPivot.position.set(0, -0.02, 0.365);

      const jumpRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.03, 0.009, 8, 16)),
        goldBellMat
      );
      bellPivot.add(jumpRing);

      const bellSphere = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.088, 20, 16)),
        goldBellMat
      );
      bellSphere.position.set(0, -0.085, 0.01);
      bellPivot.add(bellSphere);

      const bellRim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.086, 0.013, 10, 22)),
        goldBellMat
      );
      bellRim.rotation.x = Math.PI * 0.5;
      bellRim.position.set(0, -0.082, 0.01);
      bellPivot.add(bellRim);

      // Bell dark slit + cross hole
      const slit = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.012, 0.065, 4, 8)),
        slitMat
      );
      slit.position.set(0, -0.13, 0.072);
      slit.rotation.x = 0.45;
      bellPivot.add(slit);

      collar.add(bellPivot);
      root.add(collar);

      updateFn = (elapsed, jumpOffset) => {
        bellPivot.rotation.z = Math.sin(elapsed * 4.2) * 0.09;
        bellPivot.rotation.x = -0.12 - Math.min(0.4, jumpOffset * 1.1);
      };
      break;
    }

    case 'winter_scarf': {
      const coralMat = getSharedClayMaterial({ color: '#FB7185', roughness: 0.92 });
      const creamMat = getSharedClayMaterial({ color: '#FFF1F2', roughness: 0.92 });

      const scarf = new THREE.Group();
      scarf.position.set(0, -0.05, 0);

      // Double chunky knitted wrap
      const lowerWrap = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.365, 0.062, 14, 32)),
        coralMat
      );
      lowerWrap.rotation.x = Math.PI * 0.52;
      lowerWrap.scale.set(1.05, 0.98, 1);
      scarf.add(lowerWrap);

      const upperWrap = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.352, 0.052, 14, 32)),
        creamMat
      );
      upperWrap.position.y = 0.052;
      upperWrap.rotation.x = Math.PI * 0.48;
      upperWrap.rotation.y = 0.08;
      upperWrap.scale.set(1.04, 0.97, 1);
      scarf.add(upperWrap);

      // Plump front knot
      const knot = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.095, 16, 14)),
        coralMat
      );
      knot.position.set(0.11, -0.02, 0.36);
      knot.scale.set(1.1, 0.95, 0.85);
      scarf.add(knot);

      // Two draped scarf tails hanging down chest
      const buildScarfTail = (len: number, mat: THREE.Material) => {
        const tailGroup = new THREE.Group();
        const rect = createRoundedRectShape(0.135, len, 0.032);
        const tailGeo = trackGeo(
          new THREE.ExtrudeGeometry(rect, {
            depth: 0.032,
            bevelEnabled: true,
            bevelThickness: 0.014,
            bevelSize: 0.012,
            bevelSegments: 3,
          })
        );
        tailGeo.translate(0, -len * 0.5, 0);
        const body = new THREE.Mesh(tailGeo, mat);
        tailGroup.add(body);

        // Cute accent stripe near bottom
        const stripeGeo = trackGeo(new THREE.BoxGeometry(0.145, 0.035, 0.052));
        const stripe = new THREE.Mesh(stripeGeo, mat === coralMat ? creamMat : coralMat);
        stripe.position.set(0, -len + 0.06, 0.015);
        tailGroup.add(stripe);

        // 3 little yarn tassels
        const tasselGeo = trackGeo(new THREE.CapsuleGeometry(0.014, 0.035, 4, 8));
        [-0.04, 0, 0.04].forEach((tx) => {
          const t = new THREE.Mesh(tasselGeo, creamMat);
          t.position.set(tx, -len - 0.025, 0.015);
          tailGroup.add(t);
        });

        return tailGroup;
      };

      const tailFront = buildScarfTail(0.32, coralMat);
      tailFront.position.set(0.1, -0.04, 0.39);
      tailFront.rotation.set(-0.18, 0.08, -0.08);

      const tailUnder = buildScarfTail(0.24, creamMat);
      tailUnder.position.set(0.18, -0.05, 0.355);
      tailUnder.rotation.set(-0.14, 0.14, 0.16);

      scarf.add(tailFront, tailUnder);
      root.add(scarf);

      updateFn = (elapsed, jumpOffset) => {
        tailFront.rotation.x = -0.18 - Math.sin(elapsed * 2.5) * 0.04 - jumpOffset * 0.45;
        tailUnder.rotation.x = -0.14 - Math.sin(elapsed * 2.5 + 0.6) * 0.04 - jumpOffset * 0.35;
      };
      break;
    }

    // =========================================================================
    // 3. OUTFITS & BACK ACCESSORIES
    // =========================================================================
    case 'cute_backpack': {
      const mintMat = getSharedClayMaterial({ color: '#34D399', roughness: 0.82 });
      const creamMat = getSharedClayMaterial({ color: '#FEF9C3', roughness: 0.84 });
      const strapMat = getSharedClayMaterial({ color: '#F59E0B', roughness: 0.78 });
      const goldMat = getSharedClayMaterial({
        color: '#FBBF24',
        roughness: 0.28,
        metalness: 0.68,
      });

      const pack = new THREE.Group();
      pack.position.set(0, -0.1, -0.02);
      pack.rotation.x = 0.08;

      // Main rounded pack body
      const bodyShape = createRoundedRectShape(0.42, 0.44, 0.1);
      const bodyGeo = trackGeo(
        new THREE.ExtrudeGeometry(bodyShape, {
          depth: 0.18,
          bevelEnabled: true,
          bevelThickness: 0.045,
          bevelSize: 0.04,
          bevelSegments: 4,
        })
      );
      bodyGeo.translate(0, 0, -0.18);
      const packBody = new THREE.Mesh(bodyGeo, mintMat);
      pack.add(packBody);

      // Top rounded flap
      const flapShape = createRoundedRectShape(0.44, 0.18, 0.08);
      const flapGeo = trackGeo(
        new THREE.ExtrudeGeometry(flapShape, {
          depth: 0.2,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.025,
          bevelSegments: 4,
        })
      );
      flapGeo.translate(0, 0, -0.2);
      const flap = new THREE.Mesh(flapGeo, creamMat);
      flap.position.set(0, 0.15, 0.01);
      pack.add(flap);

      // Front mini pocket
      const pocketShape = createRoundedRectShape(0.28, 0.17, 0.055);
      const pocketGeo = trackGeo(
        new THREE.ExtrudeGeometry(pocketShape, {
          depth: 0.06,
          bevelEnabled: true,
          bevelThickness: 0.02,
          bevelSize: 0.018,
          bevelSegments: 3,
        })
      );
      const pocket = new THREE.Mesh(pocketGeo, creamMat);
      pocket.position.set(0, -0.1, -0.26);
      pack.add(pocket);

      // Buckle strap & golden clasp
      const claspStrap = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.02, 0.11, 6, 10)),
        strapMat
      );
      claspStrap.position.set(0, 0.06, -0.23);
      pack.add(claspStrap);

      const buckle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.075, 0.065, 0.025)),
        goldMat
      );
      buckle.position.set(0, 0.03, -0.245);
      pack.add(buckle);

      // Top handle loop
      const handle = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.085, 0.018, 10, 20, Math.PI)),
        strapMat
      );
      handle.position.set(0, 0.25, -0.08);
      pack.add(handle);

      // Two shoulder straps hugging around torso
      const shoulderGeo = trackGeo(new THREE.TorusGeometry(0.23, 0.026, 10, 24, Math.PI * 1.15));
      [-1, 1].forEach((side) => {
        const s = new THREE.Mesh(shoulderGeo, strapMat);
        s.position.set(side * 0.22, 0.02, 0.18);
        s.rotation.y = Math.PI * 0.5 + side * -0.22;
        s.rotation.z = Math.PI * 0.35;
        pack.add(s);
      });

      root.add(pack);
      break;
    }

    case 'hero_cape': {
      const capeMat = getSharedClayMaterial({
        color: '#EF4444',
        roughness: 0.72,
        metalness: 0.06,
        side: THREE.DoubleSide,
      });
      const goldMat = getSharedClayMaterial({
        color: '#FBBF24',
        roughness: 0.26,
        metalness: 0.7,
      });

      const capeRoot = new THREE.Group();
      capeRoot.position.set(0, 0.12, 0.02);

      // Subdivided PlaneGeometry tapered & curved into a billowing hero cape
      const segX = 14;
      const segY = 14;
      const capeGeo = trackGeo(new THREE.PlaneGeometry(0.68, 0.68, segX, segY));
      const pos = capeGeo.attributes.position;
      const basePositions = new Float32Array(pos.count * 3);

      for (let i = 0; i < pos.count; i++) {
        const origX = pos.getX(i);
        const origY = pos.getY(i); // +0.34 top -> -0.34 bottom
        const v = (0.34 - origY) / 0.68; // 0 at shoulders -> 1 at bottom hem
        // Taper wider toward bottom hem & curve softly around back
        const widthFactor = 0.68 + v * 0.52;
        const x = origX * widthFactor;
        const y = -v * 0.66;
        const archZ = -Math.cos((origX / 0.34) * (Math.PI * 0.38)) * 0.08 - v * 0.16;

        pos.setXYZ(i, x, y, archZ);
        basePositions[i * 3] = x;
        basePositions[i * 3 + 1] = y;
        basePositions[i * 3 + 2] = archZ;
      }
      capeGeo.computeVertexNormals();

      const capeMesh = new THREE.Mesh(capeGeo, capeMat);
      capeMesh.position.set(0, 0, -0.02);
      capeRoot.add(capeMesh);

      // Golden shoulder clasps + front collar cord
      const claspGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.028, 16));
      [-1, 1].forEach((side) => {
        const clasp = new THREE.Mesh(claspGeo, goldMat);
        clasp.position.set(side * 0.23, 0.01, 0.12);
        clasp.rotation.x = Math.PI * 0.35;
        capeRoot.add(clasp);
      });

      const cord = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.32, 0.016, 8, 24, Math.PI * 1.15)),
        goldMat
      );
      cord.position.set(0, 0.01, 0.34);
      cord.rotation.x = Math.PI * 0.55;
      cord.rotation.z = -Math.PI * 0.075;
      capeRoot.add(cord);

      root.add(capeRoot);

      updateFn = (elapsed, jumpOffset) => {
        const waveAmp = 0.045 + Math.min(0.07, jumpOffset * 0.12);
        const speed = 3.2;
        for (let i = 0; i < pos.count; i++) {
          const bx = basePositions[i * 3];
          const by = basePositions[i * 3 + 1];
          const bz = basePositions[i * 3 + 2];
          const v = Math.min(1, Math.max(0, -by / 0.66));
          const flutter =
            Math.sin(elapsed * speed - v * 3.4 + bx * 2.2) * waveAmp * (v * v) -
            jumpOffset * 0.22 * v;
          pos.setZ(i, bz + flutter);
        }
        pos.needsUpdate = true;
        capeGeo.computeVertexNormals();
      };
      break;
    }

    case 'angel_wings': {
      const whiteFeatherMat = getSharedClayMaterial({ color: '#FFFFFF', roughness: 0.78 });
      const pinkFeatherMat = getSharedClayMaterial({ color: '#FCE7F3', roughness: 0.8 });
      const haloMat = getSharedClayMaterial({
        color: '#FDE047',
        roughness: 0.25,
        metalness: 0.55,
        emissive: '#FACC15',
        emissiveIntensity: 0.25,
      });

      const wingsRoot = new THREE.Group();
      wingsRoot.position.set(0, 0.02, -0.02);

      const leftPivot = new THREE.Group();
      leftPivot.position.set(-0.12, 0, 0);
      const rightPivot = new THREE.Group();
      rightPivot.position.set(0.12, 0, 0);

      // Build 3 layered sculpted feather blades per wing
      const buildFeatherBlade = (len: number, width: number) => {
        const s = new THREE.Shape();
        s.moveTo(0, 0);
        s.quadraticCurveTo(len * 0.45, width * 0.75, len, width * 0.22);
        s.quadraticCurveTo(len * 0.75, -width * 0.48, 0, -width * 0.25);
        s.closePath();
        return trackGeo(
          new THREE.ExtrudeGeometry(s, {
            depth: 0.026,
            bevelEnabled: true,
            bevelThickness: 0.018,
            bevelSize: 0.016,
            bevelSegments: 4,
          })
        );
      };

      const topGeo = buildFeatherBlade(0.46, 0.22);
      const midGeo = buildFeatherBlade(0.39, 0.19);
      const lowGeo = buildFeatherBlade(0.3, 0.16);

      const populateWing = (side: -1 | 1, pivot: THREE.Group) => {
        const holder = new THREE.Group();
        if (side === -1) holder.scale.x = -1;

        const f1 = new THREE.Mesh(topGeo, whiteFeatherMat);
        f1.rotation.z = 0.34;
        holder.add(f1);

        const f2 = new THREE.Mesh(midGeo, pinkFeatherMat);
        f2.position.set(0.02, -0.075, -0.012);
        f2.rotation.z = 0.06;
        holder.add(f2);

        const f3 = new THREE.Mesh(lowGeo, whiteFeatherMat);
        f3.position.set(0.01, -0.145, -0.022);
        f3.rotation.z = -0.22;
        holder.add(f3);

        pivot.add(holder);
        pivot.rotation.y = side * -0.35;
      };

      populateWing(-1, leftPivot);
      populateWing(1, rightPivot);
      wingsRoot.add(leftPivot, rightPivot);

      // Floating mini golden halo behind/above head
      const halo = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.22, 0.026, 12, 32)),
        haloMat
      );
      halo.position.set(0, 0.94, 0.34);
      halo.rotation.x = Math.PI * 0.46;
      wingsRoot.add(halo);

      root.add(wingsRoot);

      updateFn = (elapsed, jumpOffset) => {
        const freq = jumpOffset > 0.02 ? 11 : 4.2;
        const flap = Math.sin(elapsed * freq) * (jumpOffset > 0.02 ? 0.34 : 0.18);
        leftPivot.rotation.y = 0.36 + flap;
        rightPivot.rotation.y = -0.36 - flap;
        halo.position.y = 0.94 + Math.sin(elapsed * 2.6) * 0.035;
      };
      break;
    }

    case 'demon_wings': {
      const boneMat = getSharedClayMaterial({ color: '#581C87', roughness: 0.72 });
      const membraneMat = getSharedClayMaterial({
        color: '#A855F7',
        roughness: 0.8,
        side: THREE.DoubleSide,
      });
      const heartMat = getSharedClayMaterial({
        color: '#F43F5E',
        roughness: 0.45,
        emissive: '#FB7185',
        emissiveIntensity: 0.2,
      });

      const wingsRoot = new THREE.Group();
      wingsRoot.position.set(0, 0.03, -0.02);

      const leftPivot = new THREE.Group();
      leftPivot.position.set(-0.11, 0, 0);
      const rightPivot = new THREE.Group();
      rightPivot.position.set(0.11, 0, 0);

      // Scalloped bat wing membrane shape
      const batShape = new THREE.Shape();
      batShape.moveTo(0, 0);
      batShape.quadraticCurveTo(0.2, 0.24, 0.46, 0.18);
      batShape.quadraticCurveTo(0.37, 0.04, 0.41, -0.08);
      batShape.quadraticCurveTo(0.26, -0.04, 0.24, -0.18);
      batShape.quadraticCurveTo(0.11, -0.1, 0, -0.16);
      batShape.closePath();

      const batGeo = trackGeo(
        new THREE.ExtrudeGeometry(batShape, {
          depth: 0.016,
          bevelEnabled: true,
          bevelThickness: 0.01,
          bevelSize: 0.008,
          bevelSegments: 3,
        })
      );
      const strutGeo = trackGeo(new THREE.CapsuleGeometry(0.018, 0.44, 6, 10));
      const clawGeo = trackGeo(new THREE.ConeGeometry(0.028, 0.075, 8));

      const populateBatWing = (side: -1 | 1, pivot: THREE.Group) => {
        const holder = new THREE.Group();
        if (side === -1) holder.scale.x = -1;

        const membrane = new THREE.Mesh(batGeo, membraneMat);
        holder.add(membrane);

        // Top wing bone strut
        const strut = new THREE.Mesh(strutGeo, boneMat);
        strut.position.set(0.22, 0.12, 0.012);
        strut.rotation.z = -1.16;
        holder.add(strut);

        // Tiny cute wing claw at peak
        const claw = new THREE.Mesh(clawGeo, boneMat);
        claw.position.set(0.21, 0.21, 0.012);
        claw.rotation.z = -0.25;
        holder.add(claw);

        pivot.add(holder);
        pivot.rotation.y = side * -0.34;
      };

      populateBatWing(-1, leftPivot);
      populateBatWing(1, rightPivot);
      wingsRoot.add(leftPivot, rightPivot);

      // Cute mini heart emblem in center between wings
      const charm = new THREE.Mesh(getSharedHeartGeometry(), heartMat);
      charm.scale.setScalar(0.38);
      charm.position.set(0, -0.04, -0.025);
      wingsRoot.add(charm);

      root.add(wingsRoot);

      updateFn = (elapsed, jumpOffset) => {
        const freq = jumpOffset > 0.02 ? 12 : 4.8;
        const flap = Math.sin(elapsed * freq) * (jumpOffset > 0.02 ? 0.36 : 0.2);
        leftPivot.rotation.y = 0.35 + flap;
        rightPivot.rotation.y = -0.35 - flap;
      };
      break;
    }

    default:
      return null;
  }

  return {
    id: itemId,
    root,
    update: updateFn,
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
