import gsap from 'gsap';
import * as THREE from 'three';
import type { DishProduct, StageKey } from '../data/products';
import { ZONE_X, type AinushaStage } from './AinushaStage';

export interface DirectorCallbacks {
  onStageChange: (stage: StageKey) => void;
  onProgress: (progress01: number, phaseText: string) => void;
  onComplete: () => void;
}

interface TargetLayout {
  x: number;
  y: number;
  z: number;
  ry: number;
  rx?: number;
  rz?: number;
  scale?: number;
}

const CAMERA_VANTAGES: Record<
  StageKey,
  { posX: number; posY: number; posZ: number; targetX: number; targetY: number; targetZ: number }
> = {
  pack: {
    posX: ZONE_X.pack + 0.08,
    posY: 1.54,
    posZ: 4.88,
    targetX: ZONE_X.pack,
    targetY: 1.06,
    targetZ: 0.0,
  },
  cook: {
    posX: ZONE_X.stove + 0.18,
    posY: 2.12,
    posZ: 4.35,
    targetX: ZONE_X.stove,
    targetY: 0.78,
    targetZ: 0.0,
  },
  plated: {
    posX: ZONE_X.table - 0.08,
    posY: 2.16,
    posZ: 3.72,
    targetX: ZONE_X.table + 0.06,
    targetY: 0.36,
    targetZ: -0.02,
  },
};

function getCookTargets(dish: DishProduct): TargetLayout[] {
  const n = dish.pieceCount;
  const targets: TargetLayout[] = [];
  const baseY =
    dish.cookMethod === 'boil'
      ? 1.06
      : dish.cookMethod === 'steam'
        ? 1.24
        : dish.cookMethod === 'skillet'
          ? 0.26
          : dish.cookMethod === 'hearth'
            ? 0.36
            : 0.72; // kazan

  for (let i = 0; i < n; i++) {
    if (dish.cookMethod === 'kazan') {
      const ang = (i / n) * Math.PI * 2 + 0.4;
      const rad = i === 0 ? 0.08 : 0.42;
      targets.push({
        x: ZONE_X.stove + Math.cos(ang) * rad,
        y: baseY + (i === 0 ? 0.06 : 0.0),
        z: Math.sin(ang) * rad,
        ry: ang,
        scale: 1.15,
      });
    } else if (dish.cookMethod === 'steam') {
      // Neat concentric Kazakh manty ring on perforated steamer tray
      const isCenter = i === 0;
      const ang = ((i - 1) / Math.max(1, n - 1)) * Math.PI * 2;
      const rad = isCenter ? 0.0 : 0.68;
      targets.push({
        x: ZONE_X.stove + Math.cos(ang) * rad,
        y: baseY,
        z: Math.sin(ang) * rad,
        ry: ang + Math.PI * 0.5,
        scale: 0.98,
      });
    } else if (dish.cookMethod === 'skillet' || dish.cookMethod === 'hearth') {
      const isCenter = i === 0;
      const ang = ((i - 1) / Math.max(1, n - 1)) * Math.PI * 2 + 0.35;
      const rad = isCenter ? 0.0 : 0.66;
      targets.push({
        x: ZONE_X.stove + Math.cos(ang) * rad,
        y: baseY,
        z: Math.sin(ang) * rad * (dish.cookMethod === 'hearth' ? 0.85 : 1.0),
        ry: ang * 0.7 + 0.5,
        scale: dish.cookMethod === 'hearth' ? 0.92 : 1.02,
      });
    } else {
      // Pelmeni / Vareniki bubbling in stockpot
      const ring = i < 3 ? 0 : 1;
      const idxInRing = ring === 0 ? i : i - 3;
      const ringLen = ring === 0 ? 3 : n - 3;
      const ang = (idxInRing / ringLen) * Math.PI * 2 + ring * 0.6;
      const rad = ring === 0 ? 0.24 : 0.62;
      targets.push({
        x: ZONE_X.stove + Math.cos(ang) * rad,
        y: baseY + (i % 2) * 0.05,
        z: Math.sin(ang) * rad,
        ry: ang + 1.1,
        scale: 1.06,
      });
    }
  }
  return targets;
}

function getPlatedTargets(dish: DishProduct): TargetLayout[] {
  const n = dish.pieceCount;
  const targets: TargetLayout[] = [];
  const cx = ZONE_X.table;

  for (let i = 0; i < n; i++) {
    if (dish.id === 'pelmeni' || dish.id === 'vareniki') {
      // Mound warmly inside the deep stoneware bowl
      const layer = i < 6 ? 0 : i < 10 ? 1 : 2;
      const ang = i * 2.39996;
      const rad = layer === 0 ? 0.44 : layer === 1 ? 0.24 : 0.04;
      const y = layer === 0 ? 0.20 : layer === 1 ? 0.37 : 0.51;
      targets.push({
        x: cx + Math.cos(ang) * rad,
        y,
        z: Math.sin(ang) * rad,
        ry: ang + 0.8,
        rx: (i % 3 - 1) * 0.18,
        rz: (i % 2 - 0.5) * 0.16,
        scale: 1.12,
      });
    } else if (dish.id === 'manty') {
      // Dastarhan dark gold-rimmed flat plate: 5 outer crown + 1 hero center
      const isCenter = i === 0;
      const ang = ((i - 1) / Math.max(1, n - 1)) * Math.PI * 2;
      const rad = isCenter ? 0.0 : 0.66;
      targets.push({
        x: cx + Math.cos(ang) * rad,
        y: isCenter ? 0.15 : 0.12,
        z: Math.sin(ang) * rad,
        ry: ang + Math.PI / 2,
        scale: 1.02,
      });
    } else if (dish.id === 'syrniki') {
      // Chef-plated stacked editorial arrangement on charcoal gold-rimmed plate!
      const spots: Array<[number, number, number, number]> = [
        [-0.36, 0.11, 0.18, 0.2],
        [0.36, 0.11, 0.14, 1.1],
        [0.02, 0.11, -0.34, 2.2],
        [-0.14, 0.36, 0.04, 0.7],
        [0.22, 0.36, -0.08, 1.9],
      ];
      const sp = spots[i % spots.length];
      targets.push({
        x: cx + sp[0],
        y: sp[1],
        z: sp[2],
        ry: sp[3],
        rx: i >= 3 ? 0.08 : 0,
        scale: 1.05,
      });
    } else if (dish.id === 'samsa') {
      // Artfully fanned golden flaky samsa on warm oak paddle board
      const spots: Array<[number, number, number, number]> = [
        [-0.58, 0.16, -0.22, 0.25],
        [0.02, 0.16, -0.24, -0.15],
        [0.58, 0.16, -0.18, 0.65],
        [-0.30, 0.16, 0.36, -0.45],
        [0.34, 0.16, 0.34, 0.35],
      ];
      const sp = spots[i % spots.length];
      targets.push({
        x: cx + sp[0],
        y: sp[1],
        z: sp[2],
        ry: sp[3],
        scale: 0.96,
      });
    } else {
      // Lagman: generous glossy mound of pulled noodles in deep ceramic bowl
      const ang = (i / n) * Math.PI * 2;
      const rad = i === 0 ? 0.04 : 0.26;
      targets.push({
        x: cx + Math.cos(ang) * rad,
        y: i === 0 ? 0.34 : 0.22,
        z: Math.sin(ang) * rad,
        ry: ang * 1.3,
        scale: 1.24,
      });
    }
  }
  return targets;
}

/**
 * GSAP Master Choreography Engine obeying Mind Motion Doctrine:
 * - One continuous camera across Countertop -> Stove -> Oak Table (zero cuts/crossfades!)
 * - Causal motion: squash -> tear strip peel -> frost burst -> parabolic food flight -> splash/sizzle -> cook -> 0.45s stillness -> plate -> garnish
 * - Full prefers-reduced-motion instant state jumping
 */
export class CookingDirector {
  private readonly stage: AinushaStage;
  private readonly callbacks: DirectorCallbacks;
  private activeTl: gsap.core.Timeline | null = null;
  private currentDish: DishProduct | null = null;
  reducedMotion = false;

  constructor(stage: AinushaStage, callbacks: DirectorCallbacks) {
    this.stage = stage;
    this.callbacks = callbacks;
  }

  private killActive() {
    if (this.activeTl) {
      this.activeTl.kill();
      this.activeTl = null;
    }
    gsap.killTweensOf(this.stage.camState);
  }

  private setCookUniform(value: number) {
    for (const h of this.stage.rig.cookUniforms) {
      h.uCook.value = value;
    }
  }

  /**
   * Immediately snaps the entire 3D world to a clean deterministic stage state (for initial load,
   * reduced motion, scrubbing, or direct deep-link screenshots).
   */
  jumpToStage(dish: DishProduct, stageKey: StageKey) {
    this.killActive();
    if (this.currentDish?.id !== dish.id) {
      this.stage.equipDish(dish);
      this.currentDish = dish;
    }
    const r = this.stage.rig;
    this.stage.resetDragSpring();

    // Reset pouch
    r.pouchGroup.position.set(ZONE_X.pack, 0, 0);
    r.pouchGroup.rotation.set(0, 0, 0);
    r.pouchGroup.scale.set(1, 1, 1);
    r.pouchTearStrip.position.copy(r.pouchTearRestPos);
    r.pouchTearStrip.rotation.set(0, 0, 0);
    r.pouchTearStrip.visible = stageKey === 'pack';

    // Reset lids & cookware effects (parked cleanly behind-right of stove so Hero frame stays pure!)
    r.potLid.position.set(1.25, 0.02, -1.55);
    r.potLid.rotation.set(0, 0, 0);
    r.steamerLid.position.set(1.30, 0.02, -1.55);
    r.steamerLid.rotation.set(0, 0, 0);

    r.flameUniforms.uHeat.value = stageKey === 'cook' && dish.cookMethod !== 'hearth' ? 0.95 : 0;
    r.hearthUniforms.uHeat.value = stageKey === 'cook' && dish.cookMethod === 'hearth' ? 1.0 : 0;
    r.waterUniforms.uBoil.value = stageKey === 'cook' && (dish.cookMethod === 'boil' || dish.cookMethod === 'kazan') ? 0.92 : 0;
    r.waterUniforms.uSplash.value = 0;
    r.stoveSteam.intensity =
      stageKey === 'cook'
        ? dish.cookMethod === 'skillet' || dish.cookMethod === 'hearth'
          ? 0.42
          : 0.78
        : 0;
    r.tableSteam.intensity = stageKey === 'plated' ? 0.48 : 0;

    r.skilletButterCube.visible = false;
    r.skilletButterPool.visible = stageKey === 'cook' && dish.cookMethod === 'skillet';
    r.skilletButterPool.scale.setScalar(1);

    // Hide/show garnishes based on stage
    this.configureGarnishes(dish, stageKey === 'plated');

    // Place food pieces cleanly for the target stage
    if (stageKey === 'pack') {
      this.setCookUniform(0);
      r.foodPieces.forEach((p) => {
        p.visible = false;
        p.position.set(ZONE_X.pack, 1.32, 0);
        p.rotation.set(0, 0, 0);
        p.scale.setScalar(0.85);
      });
    } else if (stageKey === 'cook') {
      this.setCookUniform(0.88);
      const targets = getCookTargets(dish);
      r.foodPieces.forEach((p, idx) => {
        const t = targets[idx] ?? targets[0];
        p.visible = true;
        p.position.set(t.x, t.y, t.z);
        p.rotation.set(t.rx ?? 0, t.ry, t.rz ?? 0);
        p.scale.setScalar(t.scale ?? 1);
      });
    } else {
      this.setCookUniform(1.0);
      const targets = getPlatedTargets(dish);
      r.foodPieces.forEach((p, idx) => {
        const t = targets[idx] ?? targets[0];
        p.visible = true;
        p.position.set(t.x, t.y, t.z);
        p.rotation.set(t.rx ?? 0, t.ry, t.rz ?? 0);
        p.scale.setScalar(t.scale ?? 1);
      });
    }

    const v = CAMERA_VANTAGES[stageKey];
    Object.assign(this.stage.camState, v);

    this.stage.setActiveStageMeta(stageKey, true);
    this.callbacks.onStageChange(stageKey);
    this.callbacks.onProgress(
      stageKey === 'pack' ? 0 : stageKey === 'cook' ? 0.55 : 1,
      stageKey === 'pack' ? 'Упаковка Ainusha' : stageKey === 'cook' ? dish.cookMethodLabel : 'Подача на стол',
    );
  }

  /**
   * Smoothly transitions camera to a chosen stage (or instantly under reducedMotion).
   */
  focusStage(dish: DishProduct, stageKey: StageKey) {
    if (this.reducedMotion) {
      this.jumpToStage(dish, stageKey);
      return;
    }
    if (stageKey === 'cook') {
      this.playFullCookingFilm(dish);
      return;
    }
    this.jumpToStage(dish, stageKey);
    // Subtle arrival camera glide (exponential ease-out, zero bounce!)
    const target = CAMERA_VANTAGES[stageKey];
    const startX = target.posX + (stageKey === 'pack' ? -0.35 : 0.35);
    this.stage.camState.posX = startX;
    gsap.to(this.stage.camState, {
      posX: target.posX,
      duration: 0.72,
      ease: 'expo.out',
    });
  }

  /**
   * Plays the complete mind-blowing causal cooking film for the selected dish:
   * Act 1: Craft pouch squash & tilt -> tear strip rips cleanly off -> frost puff -> pieces burst on ballistic arcs!
   * Act 2: Continuous camera sweeps to stove -> vessel-specific cooking (splash/boil, steamer lid/steam, skillet butter/flip/sear, hearth puff, kazan broth)
   * Beat: 0.42s stillness before climax
   * Act 3: Continuous camera sweeps to warm oak table -> appetizing plating -> garnish drop -> ready to order!
   */
  playFullCookingFilm(dish: DishProduct) {
    this.killActive();
    if (this.reducedMotion) {
      this.jumpToStage(dish, 'plated');
      this.callbacks.onComplete();
      return;
    }

    if (this.currentDish?.id !== dish.id) {
      this.stage.equipDish(dish);
      this.currentDish = dish;
    }

    const r = this.stage.rig;
    this.stage.resetDragSpring();
    this.configureGarnishes(dish, false);
    this.setCookUniform(0);

    // Initial Act 1 rest setup
    r.pouchGroup.position.set(ZONE_X.pack, 0, 0);
    r.pouchGroup.rotation.set(0, 0, 0);
    r.pouchGroup.scale.set(1, 1, 1);
    r.pouchTearStrip.position.copy(r.pouchTearRestPos);
    r.pouchTearStrip.rotation.set(0, 0, 0);
    r.pouchTearStrip.visible = true;

    r.potLid.position.set(1.25, 0.02, -1.55);
    r.steamerLid.position.set(1.30, 0.02, -1.55);
    r.steamerLid.rotation.set(0, 0, 0);

    r.flameUniforms.uHeat.value = 0;
    r.hearthUniforms.uHeat.value = 0;
    r.waterUniforms.uBoil.value = 0;
    r.waterUniforms.uSplash.value = 0;
    r.stoveSteam.intensity = 0;
    r.tableSteam.intensity = 0;
    r.skilletButterCube.visible = false;
    r.skilletButterPool.visible = false;

    const cookTargets = getCookTargets(dish);
    const platedTargets = getPlatedTargets(dish);
    const cookProxy = { value: 0 };

    // Park pieces inside pouch mouth
    r.foodPieces.forEach((p, idx) => {
      p.visible = false;
      p.position.set(ZONE_X.pack + (idx % 3 - 1) * 0.14, 1.35, (idx % 2 - 0.5) * 0.12);
      p.rotation.set(0, idx * 0.7, 0);
      p.scale.setScalar(0.45);
    });

    const tl = gsap.timeline({
      onUpdate: () => {
        const total = tl.duration() || 1;
        const p = tl.time() / total;
        const phaseText =
          p < 0.24
            ? 'Вскрытие крафт-пакета'
            : p < 0.68
              ? `${dish.cookMethodLabel} · ${dish.cookTemp}`
              : 'Сервировка на стол';
        this.callbacks.onProgress(p, phaseText);
      },
      onComplete: () => {
        this.stage.setActiveStageMeta('plated', true);
        this.callbacks.onStageChange('plated');
        this.callbacks.onComplete();
      },
    });
    this.activeTl = tl;

    // ------------------------------------------------------------------
    // ACT 1 (0.00s -> 1.85s): CAUSAL POUCH SQUASH -> TEAR -> BALLISTIC LAUNCH
    // ------------------------------------------------------------------
    this.stage.setActiveStageMeta('pack', false);
    this.callbacks.onStageChange('pack');

    // Pull smoothly to hero angle if not already there
    tl.to(this.stage.camState, { ...CAMERA_VANTAGES.pack, duration: 0.42, ease: 'expo.out' }, 0);

    // Causal anticipation squash before tear
    tl.to(r.pouchGroup.scale, { x: 1.045, y: 0.94, z: 1.04, duration: 0.18, ease: 'power2.in' }, 0.28);
    tl.to(r.pouchGroup.scale, { x: 0.98, y: 1.03, z: 0.99, duration: 0.22, ease: 'power3.out' }, 0.46);

    // Tear strip rips cleanly upward-right along a crisp peel arc!
    tl.to(
      r.pouchTearStrip.rotation,
      { z: -2.15, x: 0.38, y: -0.42, duration: 0.44, ease: 'power3.inOut' },
      0.44,
    );
    tl.to(
      r.pouchTearStrip.position,
      {
        x: r.pouchTearRestPos.x + 1.15,
        y: r.pouchTearRestPos.y + 0.78,
        z: r.pouchTearRestPos.z + 0.35,
        duration: 0.48,
        ease: 'power2.out',
      },
      0.52,
    );
    tl.set(r.pouchTearStrip, { visible: false }, 0.96);

    // Emit crisp frost/flour cloud ON the exact rip frame!
    tl.call(() => {
      r.burst.emit(new THREE.Vector3(ZONE_X.pack, 1.92, 0.08), 'frost');
    }, undefined, 0.56);

    // Pouch tilts eagerly toward the stove as pieces launch out!
    tl.to(r.pouchGroup.rotation, { z: -0.44, x: 0.08, duration: 0.46, ease: 'power3.out' }, 0.62);
    tl.to(r.pouchGroup.position, { y: 0.38, x: ZONE_X.pack + 0.32, duration: 0.46, ease: 'power3.out' }, 0.62);

    // Ignite stove early so warm fire glows invitingly as camera sweeps right!
    if (dish.cookMethod === 'hearth') {
      tl.to(r.hearthUniforms.uHeat, { value: 0.92, duration: 0.8, ease: 'power2.out' }, 0.85);
    } else {
      tl.to(r.flameUniforms.uHeat, { value: 0.96, duration: 0.75, ease: 'power2.out' }, 0.82);
    }

    // Skillet signature beat: butter cube drops onto hot cast iron and melts into golden pool!
    if (dish.cookMethod === 'skillet') {
      tl.set(r.skilletButterCube, { visible: true }, 0.85);
      tl.fromTo(
        r.skilletButterCube.position,
        { x: 0.05, y: 1.45, z: 0.04 },
        { x: 0, y: 0.16, z: 0, duration: 0.34, ease: 'power3.in' },
        0.85,
      );
      tl.to(r.skilletButterCube.scale, { x: 2.2, y: 0.12, z: 2.2, duration: 0.55, ease: 'power2.out' }, 1.19);
      tl.set(r.skilletButterCube, { visible: false }, 1.72);
      tl.set(r.skilletButterPool, { visible: true }, 1.18);
      tl.fromTo(r.skilletButterPool.scale, { x: 0.12, y: 0.12, z: 1 }, { x: 1, y: 1, z: 1, duration: 0.65, ease: 'expo.out' }, 1.18);
    }

    // Continuous Camera Flight from Countertop -> Stove (following the flying food!)
    tl.to(this.stage.camState, { ...CAMERA_VANTAGES.cook, duration: 1.35, ease: 'expo.out' }, 0.86);

    // Staggered parabolic flight of EVERY food piece from inside pouch mouth into active cookware!
    const launchBase = 0.72;
    const totalStagger = Math.min(0.46, r.foodPieces.length * 0.052);
    r.foodPieces.forEach((piece, idx) => {
      const target = cookTargets[idx] ?? cookTargets[0];
      const delay = launchBase + (r.foodPieces.length > 1 ? (idx / (r.foodPieces.length - 1)) * totalStagger : 0);
      const flightDur = 0.78;
      const startPos = new THREE.Vector3(ZONE_X.pack + 0.55, 2.02, (idx % 3 - 1) * 0.14);
      const apexY = 3.15 + (idx % 3) * 0.28;
      const arcProxy = { t: 0 };

      tl.set(piece, { visible: true }, delay);
      tl.to(piece.scale, { x: target.scale ?? 1, y: target.scale ?? 1, z: target.scale ?? 1, duration: 0.25, ease: 'power2.out' }, delay);
      tl.to(
        arcProxy,
        {
          t: 1,
          duration: flightDur,
          ease: 'power2.inOut',
          onUpdate: () => {
            const t = arcProxy.t;
            // True quadratic Bezier parabolic arc from pouch mouth to cookware!
            const inv = 1 - t;
            const midX = (startPos.x + target.x) * 0.52;
            const midZ = (startPos.z + target.z) * 0.5 + ((idx % 2 === 0 ? 1 : -1) * 0.24);
            piece.position.set(
              inv * inv * startPos.x + 2 * inv * t * midX + t * t * target.x,
              inv * inv * startPos.y + 2 * inv * t * apexY + t * t * target.y,
              inv * inv * startPos.z + 2 * inv * t * midZ + t * t * target.z,
            );
            piece.rotation.set(
              (1 - t) * (idx + 1) * 1.4,
              target.ry + (1 - t) * 2.2,
              (1 - t) * ((idx % 2 === 0 ? 1 : -1) * 1.1),
            );
          },
        },
        delay,
      );

      // Causal landing impact on the FIRST & MIDDLE landing frames!
      if (idx === 0 || idx === Math.floor(r.foodPieces.length / 2)) {
        tl.call(() => {
          if (dish.cookMethod === 'boil' || dish.cookMethod === 'kazan') {
            r.burst.emit(new THREE.Vector3(target.x, target.y + 0.08, target.z), 'splash');
            gsap.fromTo(r.waterUniforms.uSplash, { value: 1.0 }, { value: 0.0, duration: 0.85, ease: 'power2.out' });
          } else if (dish.cookMethod === 'skillet') {
            r.burst.emit(new THREE.Vector3(target.x, target.y + 0.05, target.z), 'sizzle');
          }
        }, undefined, delay + flightDur - 0.02);
      }
    });

    // Return pouch upright gracefully in the background
    tl.to(r.pouchGroup.rotation, { z: 0, x: 0, duration: 0.55, ease: 'expo.out' }, 1.55);
    tl.to(r.pouchGroup.position, { y: 0, x: ZONE_X.pack, duration: 0.55, ease: 'expo.out' }, 1.55);

    // ------------------------------------------------------------------
    // ACT 2 (2.00s -> 4.55s): DISH-SPECIFIC SIGNATURE COOKING ON STOVE!
    // ------------------------------------------------------------------
    tl.call(() => {
      this.stage.setActiveStageMeta('cook', true);
      this.callbacks.onStageChange('cook');
    }, undefined, 2.02);

    // Transform food materials smoothly from frozen frosted -> glossy / golden seared!
    tl.to(
      cookProxy,
      {
        value: 1.0,
        duration: 2.35,
        ease: 'power2.inOut',
        onUpdate: () => this.setCookUniform(cookProxy.value),
      },
      2.05,
    );

    if (dish.cookMethod === 'boil' || dish.cookMethod === 'kazan') {
      // Vigorous boil + rich steam + buoyant bobbing dumplings/noodles!
      tl.to(r.waterUniforms.uBoil, { value: 1.0, duration: 0.65, ease: 'power2.out' }, 1.95);
      tl.to(r.stoveSteam, { intensity: 1.0, duration: 0.7, ease: 'power2.out' }, 2.1);

      r.foodPieces.forEach((p, idx) => {
        const t = cookTargets[idx] ?? cookTargets[0];
        // Submerge slightly then buoyantly rise as they cook!
        tl.to(p.position, { y: t.y - 0.22, duration: 0.55, ease: 'sine.inOut' }, 2.1 + idx * 0.02);
        tl.to(
          p.position,
          { y: t.y + 0.06, duration: 0.95, ease: 'power2.out' },
          2.85 + idx * 0.025,
        );
        tl.to(p.rotation, { y: t.ry + 0.9, duration: 1.6, ease: 'sine.inOut' }, 2.2);
      });
    } else if (dish.cookMethod === 'steam') {
      // MANTOVARKA SIGNATURE: Domed lid descends onto rim -> thick clouds of steam billow -> lid lifts dramatically!
      tl.to(r.steamerLid.position, { x: 0, y: 1.51, z: 0, duration: 0.52, ease: 'power3.inOut' }, 2.12);
      tl.to(r.stoveSteam, { intensity: 1.25, duration: 0.6, ease: 'power2.out' }, 2.55);
      // Slight plump expansion of manty on steam
      r.foodPieces.forEach((p, idx) => {
        const s = (cookTargets[idx]?.scale ?? 1) * 1.08;
        tl.to(p.scale, { x: s, y: s * 1.06, z: s, duration: 1.1, ease: 'power1.out' }, 2.75);
      });
      // Dramatic lid lift revealing glistening plump manty!
      tl.to(r.steamerLid.position, { x: 1.35, y: 2.15, z: -1.15, duration: 0.68, ease: 'expo.out' }, 3.72);
      tl.to(r.steamerLid.rotation, { z: -0.24, duration: 0.68, ease: 'expo.out' }, 3.72);
    } else if (dish.cookMethod === 'skillet') {
      // SYRNIKI SIGNATURE: Sizzle + synchronized mid-air 180° chef flip showing caramelized golden sear!
      tl.to(r.stoveSteam, { intensity: 0.55, duration: 0.5, ease: 'power2.out' }, 2.05);
      r.foodPieces.forEach((p, idx) => {
        const t = cookTargets[idx] ?? cookTargets[0];
        const flipAt = 2.75 + idx * 0.065;
        // Toss upward & execute crisp 360° chef flip so bottom lands flush on buttered skillet!
        tl.to(p.position, { y: t.y + 0.96, duration: 0.28, ease: 'power2.out' }, flipAt);
        tl.to(p.position, { y: t.y, duration: 0.26, ease: 'power2.in' }, flipAt + 0.28);
        tl.to(p.rotation, { x: Math.PI * 2, duration: 0.52, ease: 'power2.inOut' }, flipAt);
        // Causal landing sizzle on first & third flip!
        if (idx === 0 || idx === 2) {
          tl.call(() => {
            r.burst.emit(new THREE.Vector3(t.x, t.y + 0.05, t.z), 'sizzle');
          }, undefined, flipAt + 0.52);
        }
      });
    } else if (dish.cookMethod === 'hearth') {
      // SAMSA SIGNATURE: Radiant hearth heat swells -> flaky triangles puff visibly & bake golden!
      tl.to(r.hearthUniforms.uHeat, { value: 1.25, duration: 0.8, ease: 'power2.out' }, 2.1);
      tl.to(r.stoveSteam, { intensity: 0.42, duration: 0.6, ease: 'power2.out' }, 2.35);
      r.foodPieces.forEach((p, idx) => {
        const s = cookTargets[idx]?.scale ?? 0.92;
        tl.to(p.scale, { x: s * 1.04, y: s * 1.18, z: s * 1.04, duration: 1.45, ease: 'power2.out' }, 2.35 + idx * 0.05);
      });
    }

    // ------------------------------------------------------------------
    // STILLNESS BEFORE CLIMAX (0.42s beat: 4.40s -> 4.82s) + ACT 3 PLATING!
    // ------------------------------------------------------------------
    tl.call(() => {
      this.stage.setActiveStageMeta('cook', false);
    }, undefined, 4.48);

    // Quiet down stove flame gracefully as dishes sweep to the dining table
    tl.to(r.flameUniforms.uHeat, { value: 0.18, duration: 0.65, ease: 'power2.out' }, 4.65);
    tl.to(r.hearthUniforms.uHeat, { value: 0.15, duration: 0.65, ease: 'power2.out' }, 4.65);
    tl.to(r.stoveSteam, { intensity: 0.2, duration: 0.8 }, 4.75);

    // Continuous sweeping camera flight from Stove -> Warm Oak Dining Table!
    tl.to(this.stage.camState, { ...CAMERA_VANTAGES.plated, duration: 1.28, ease: 'expo.out' }, 4.72);

    // Arc every cooked glistening piece onto the artisanal ceramic plate / bowl / oak board!
    const plateBase = 4.78;
    const plateStagger = Math.min(0.42, r.foodPieces.length * 0.045);
    r.foodPieces.forEach((piece, idx) => {
      const src = cookTargets[idx] ?? cookTargets[0];
      const dst = platedTargets[idx] ?? platedTargets[0];
      const delay = plateBase + (r.foodPieces.length > 1 ? (idx / (r.foodPieces.length - 1)) * plateStagger : 0);
      const dur = 0.72;
      const apexY = Math.max(src.y, dst.y) + 1.45 + (idx % 3) * 0.16;
      const arcProxy = { t: 0 };

      tl.to(
        arcProxy,
        {
          t: 1,
          duration: dur,
          ease: 'power3.inOut',
          onUpdate: () => {
            const t = arcProxy.t;
            const inv = 1 - t;
            const midX = (src.x + dst.x) * 0.5;
            const midZ = (src.z + dst.z) * 0.5 + 0.18;
            piece.position.set(
              inv * inv * src.x + 2 * inv * t * midX + t * t * dst.x,
              inv * inv * src.y + 2 * inv * t * apexY + t * t * dst.y,
              inv * inv * src.z + 2 * inv * t * midZ + t * t * dst.z,
            );
            piece.rotation.set(
              dst.rx ?? 0,
              dst.ry + (1 - t) * 1.1,
              dst.rz ?? 0,
            );
          },
        },
        delay,
      );
      tl.to(
        piece.scale,
        { x: dst.scale ?? 1, y: dst.scale ?? 1, z: dst.scale ?? 1, duration: 0.45, ease: 'power2.out' },
        delay,
      );
    });

    // Appetizing garnish landing beat right after the food settles!
    const garnishAt = 5.62;
    tl.call(() => this.animateGarnishDrop(dish), undefined, garnishAt);
    tl.to(r.tableSteam, { intensity: 0.65, duration: 0.85, ease: 'power2.out' }, garnishAt + 0.1);

    // Final settle buffer so complete fires cleanly after garnish settles
    tl.to({}, { duration: 0.55 }, garnishAt + 0.25);
  }

  private configureGarnishes(dish: DishProduct, visible: boolean) {
    const r = this.stage.rig;
    r.tableButter.visible = false;
    r.tableHerb.visible = false;
    r.tableBerries.visible = false;
    r.tableOnion.visible = false;
    r.tableHoneyPool.visible = false;

    if (!visible) return;

    if (dish.garnishType === 'butter_dill') {
      r.tableButter.visible = true;
      r.tableButter.position.set(0.10, 0.80, 0.08);
      r.tableButter.rotation.set(0.16, 0.42, -0.18);
      r.tableButter.scale.set(1.28, 0.96, 1.28);
      r.tableHerb.visible = true;
      r.tableHerb.position.set(-0.08, 0.79, -0.04);
      r.tableHerb.scale.setScalar(1.65);
    } else if (dish.garnishType === 'herb_pepper') {
      r.tableHerb.visible = true;
      r.tableHerb.position.set(0.0, 0.48, 0.02);
      r.tableHerb.scale.setScalar(1.65);
    } else if (dish.garnishType === 'berries_honey') {
      r.tableBerries.visible = true;
      r.tableBerries.position.set(0.04, 0.58, 0.0);
      r.tableBerries.scale.setScalar(1.55);
      r.tableHoneyPool.visible = true;
      r.tableHoneyPool.scale.setScalar(1);
    } else if (dish.garnishType === 'onion_butter') {
      r.tableOnion.visible = true;
      r.tableOnion.position.set(0.0, 0.74, 0.0);
      r.tableOnion.scale.setScalar(1.75);
      r.tableButter.visible = true;
      r.tableButter.position.set(0.10, 0.77, 0.08);
      r.tableButter.scale.set(1.15, 0.88, 1.15);
    } else if (dish.garnishType === 'broth_herb') {
      r.tableHerb.visible = true;
      r.tableHerb.position.set(0.0, 0.68, 0.0);
      r.tableHerb.scale.setScalar(1.70);
    }
  }

  private animateGarnishDrop(dish: DishProduct) {
    this.configureGarnishes(dish, true);
    const r = this.stage.rig;
    const active: THREE.Object3D[] = [r.tableButter, r.tableHerb, r.tableBerries, r.tableOnion].filter(
      (g) => g.visible,
    );
    active.forEach((g, i) => {
      const finalY = g.position.y;
      gsap.fromTo(
        g.position,
        { y: finalY + 0.78 },
        { y: finalY, duration: 0.42, delay: i * 0.08, ease: 'power3.out' },
      );
      const sx = g.scale.x;
      const sy = g.scale.y;
      const sz = g.scale.z;
      gsap.fromTo(
        g.scale,
        { x: sx * 0.3, y: sy * 0.3, z: sz * 0.3 },
        { x: sx, y: sy, z: sz, duration: 0.42, delay: i * 0.08, ease: 'expo.out' },
      );
    });
    if (r.tableHoneyPool.visible) {
      gsap.fromTo(r.tableHoneyPool.scale, { x: 0.1, y: 0.1, z: 1 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'expo.out' });
    }
  }

  dispose() {
    this.killActive();
  }
}
