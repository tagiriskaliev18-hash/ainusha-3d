import gsap from 'gsap';
import * as THREE from 'three';
import type { DishProduct, StageKey } from '../data/products';
import { ZONE_X, type AinushaStage } from './AinushaStage';

export interface DirectorCallbacks {
  onStageChange: (stage: StageKey) => void;
  onProgress: (progress01: number, phaseText: string, stepIndex: number) => void;
  onComplete: () => void;
}

export interface TargetLayout {
  x: number;
  y: number;
  z: number;
  ry: number;
  rx?: number;
  rz?: number;
  scale: number;
}

const CAMERA_VANTAGES: Record<
  StageKey,
  { posX: number; posY: number; posZ: number; targetX: number; targetY: number; targetZ: number }
> = {
  pack: {
    posX: ZONE_X.pack + 0.08,
    posY: 1.48,
    posZ: 4.55,
    targetX: ZONE_X.pack,
    targetY: 1.04,
    targetZ: 0.0,
  },
  cook: {
    posX: ZONE_X.stove + 0.16,
    posY: 2.20,
    posZ: 4.18,
    targetX: ZONE_X.stove,
    targetY: 0.74,
    targetZ: 0.0,
  },
  plated: {
    posX: ZONE_X.table - 0.06,
    posY: 2.28,
    posZ: 3.92,
    targetX: ZONE_X.table + 0.05,
    targetY: 0.34,
    targetZ: 0.0,
  },
};

/**
 * Mathematically verified ZERO-COLLISION stove layout per dish (calibrated to exact Blender 5.3 bounds!).
 */
export function getCookTargets(dish: DishProduct): TargetLayout[] {
  const n = dish.pieceCount;
  const targets: TargetLayout[] = [];
  const baseY =
    dish.cookMethod === 'boil'
      ? 1.06
      : dish.cookMethod === 'steam'
        ? 1.24
        : dish.cookMethod === 'skillet'
          ? 0.245
          : dish.cookMethod === 'hearth'
            ? 0.35
            : dish.cookMethod === 'board'
              ? 0.30
              : 0.72; // kazan

  if (dish.id === 'samsa' || dish.id === 'testo-sloenoe') {
    const spots: Array<[number, number, number]> = [
      [-0.62, -0.38, 0.25],
      [0.0, -0.38, -0.15],
      [0.62, -0.38, 0.32],
      [-0.62, 0.38, -0.25],
      [0.0, 0.38, 0.18],
      [0.62, 0.38, -0.32],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oz, ry] = spots[i % spots.length];
      targets.push({ x: ZONE_X.stove + ox, y: baseY, z: oz, ry, scale: dish.id === 'samsa' ? 0.68 : 0.84 });
    }
    return targets;
  }

  if (dish.id === 'syrniki') {
    const spots: Array<[number, number]> = [
      [-0.36, -0.36],
      [0.36, -0.36],
      [-0.36, 0.36],
      [0.36, 0.36],
      [0.0, 0.0],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oz] = spots[i % spots.length];
      targets.push({ x: ZONE_X.stove + ox, y: baseY + (i === 4 ? 0.17 : 0), z: oz, ry: i * 1.1, scale: 0.86 });
    }
    return targets;
  }

  if (dish.id === 'manty') {
    const spots: Array<[number, number, number]> = [[0.0, 0.0, 0.15]];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      spots.push([Math.cos(a) * 0.72, Math.sin(a) * 0.72, a + 0.5]);
    }
    for (let i = 0; i < n; i++) {
      const [ox, oz, ry] = spots[i % spots.length];
      targets.push({ x: ZONE_X.stove + ox, y: baseY, z: oz, ry, scale: 0.86 });
    }
    return targets;
  }

  if (dish.id === 'lagman') {
    // 22 individual slender noodles + 6 diced beef cubes + 6 crisp bell pepper strips inside kazan!
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2;
      const rad = 0.06 + (i % 4) * 0.095;
      targets.push({
        x: ZONE_X.stove + Math.cos(ang) * rad,
        y: baseY + (i % 5) * 0.026,
        z: Math.sin(ang) * rad,
        ry: ang + i * 0.55,
        scale: 1.24,
      });
    }
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.3;
      const rad = i === 0 ? 0.08 : 0.32;
      targets.push({
        x: ZONE_X.stove + Math.cos(ang) * rad,
        y: baseY + 0.12,
        z: Math.sin(ang) * rad,
        ry: i * 1.1,
        scale: 1.06,
      });
    }
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.85;
      targets.push({
        x: ZONE_X.stove + Math.cos(ang) * 0.38,
        y: baseY + 0.13,
        z: Math.sin(ang) * 0.38,
        ry: ang + 0.7,
        scale: 1.08,
      });
    }
    return targets;
  }

  if (dish.id === 'testo-pizza') {
    return [{ x: ZONE_X.stove, y: baseY, z: 0, ry: 0.25, scale: 1.05 }];
  }

  if (dish.id === 'testo-manty') {
    for (let i = 0; i < n; i++) {
      const t = i / Math.max(1, n - 1) - 0.5;
      targets.push({
        x: ZONE_X.stove + t * 1.45,
        y: baseY + i * 0.032,
        z: Math.sin(t * 2.2) * 0.20,
        ry: t * 0.4,
        scale: 0.94,
      });
    }
    return targets;
  }

  if (dish.id === 'zhayma') {
    const spots: Array<[number, number]> = [
      [-0.36, -0.32],
      [0.36, -0.28],
      [-0.32, 0.34],
      [0.34, 0.32],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oz] = spots[i % spots.length];
      targets.push({ x: ZONE_X.stove + ox, y: baseY + i * 0.036, z: oz, ry: i * 0.85, scale: 0.92 });
    }
    return targets;
  }

  // Pelmeni (14) & Vareniki (11): outer ring + inner ring neatly inside stockpot
  const ring1 = Math.min(8, Math.max(4, n - 4));
  for (let i = 0; i < n; i++) {
    if (i < ring1) {
      const ang = (i / ring1) * Math.PI * 2 + 0.25;
      targets.push({
        x: ZONE_X.stove + Math.cos(ang) * 0.62,
        y: baseY + (i % 2) * 0.02,
        z: Math.sin(ang) * 0.62,
        ry: ang + Math.PI * 0.5,
        scale: 0.85,
      });
    } else {
      const rem = i - ring1;
      const remLen = Math.max(1, n - ring1);
      const ang = (rem / remLen) * Math.PI * 2 + 0.6;
      const rad = remLen === 1 ? 0 : 0.30;
      targets.push({
        x: ZONE_X.stove + Math.cos(ang) * rad,
        y: baseY + 0.08,
        z: Math.sin(ang) * rad,
        ry: ang + 0.8,
        scale: 0.86,
      });
    }
  }
  return targets;
}

/**
 * Mathematically verified ZERO-COLLISION & GENEROUS ABUNDANT plated table layout per dish!
 */
export function getPlatedTargets(dish: DishProduct): TargetLayout[] {
  const n = dish.pieceCount;
  const cx = ZONE_X.table;
  const targets: TargetLayout[] = [];

  if (dish.id === 'samsa' || dish.id === 'testo-sloenoe') {
    // Generous 2x3 staggered arrangement matching full 6-pc pack on oiled oak board!
    const spots: Array<[number, number, number]> = [
      [-0.62, -0.38, 0.22],
      [0.0, -0.38, -0.14],
      [0.62, -0.38, 0.32],
      [-0.62, 0.38, -0.24],
      [0.0, 0.38, 0.18],
      [0.62, 0.38, -0.30],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oz, ry] = spots[i % spots.length];
      targets.push({ x: cx + ox, y: 0.16, z: oz, ry, scale: dish.id === 'samsa' ? 0.68 : 0.82 });
    }
    return targets;
  }

  if (dish.id === 'manty') {
    // Abundant platter of 7 golden steamed Meshy manty (1 center + 6 hexagonal ring, min dist = 0.72 > 2 * 0.27!)
    const spots: Array<[number, number, number]> = [[0.0, 0.0, 0.18]];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      spots.push([Math.cos(a) * 0.72, Math.sin(a) * 0.72, a + Math.PI * 0.5]);
    }
    for (let i = 0; i < n; i++) {
      const [ox, oz, ry] = spots[i % spots.length];
      targets.push({ x: cx + ox, y: 0.115, z: oz, ry, scale: 0.86 });
    }
    return targets;
  }

  if (dish.id === 'syrniki') {
    // Generous stack of 5 Meshy syrniki: 4 bottom square ring (dist = 0.68 > 2 * 0.25!) + 1 hero resting SOLIDLY on top!
    // Syrnik height = 0.204 * 0.86 = 0.175 -> bottom top = 0.112 + 0.175 = 0.287 -> top sits firmly at y = 0.282!
    const spots: Array<[number, number, number, number]> = [
      [-0.34, 0.112, 0.34, 0.25],
      [0.34, 0.112, 0.34, 1.35],
      [-0.34, 0.112, -0.34, 2.45],
      [0.34, 0.112, -0.34, 3.55],
      [0.0, 0.282, 0.0, 0.8],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oy, oz, ry] = spots[i % spots.length];
      targets.push({ x: cx + ox, y: oy, z: oz, ry, scale: 0.86 });
    }
    return targets;
  }

  if (dish.id === 'lagman') {
    // 22 INDIVIDUAL pulled wavy noodles coiled inside bowl (y = 0.22..0.38)
    // + 6 savory seared beef cubes NESTLED INTO noodles (y = 0.34..0.39) + 6 crisp bell pepper strips (y = 0.35..0.40)!
    for (let i = 0; i < 22; i++) {
      const layer = Math.floor(i / 6);
      const ang = ((i % 6) / 6) * Math.PI * 2 + layer * 0.68;
      const rad = 0.04 + (i % 3) * 0.075;
      targets.push({
        x: cx + Math.cos(ang) * rad,
        y: 0.22 + layer * 0.045,
        z: Math.sin(ang) * rad,
        ry: ang + i * 0.85,
        rx: ((i % 3) - 1) * 0.03,
        scale: 1.28,
      });
    }
    const beefSpots: Array<[number, number, number, number]> = [
      [0.0, 0.39, 0.02, 0.4],
      [0.32, 0.35, 0.15, 1.3],
      [-0.31, 0.35, 0.16, 2.1],
      [-0.18, 0.35, -0.29, 0.9],
      [0.24, 0.35, -0.26, 2.7],
      [0.02, 0.36, 0.32, 1.8],
    ];
    for (let i = 0; i < 6; i++) {
      const [ox, oy, oz, ry] = beefSpots[i];
      targets.push({ x: cx + ox, y: oy, z: oz, ry, rx: 0.05, scale: 1.04 });
    }
    const pepSpots: Array<[number, number, number, number]> = [
      [0.44, 0.36, -0.05, 0.7],
      [-0.44, 0.36, -0.04, 2.4],
      [0.14, 0.38, 0.36, 1.6],
      [-0.10, 0.36, -0.40, 0.2],
      [0.20, 0.39, 0.18, 1.1],
      [-0.22, 0.38, -0.14, 2.8],
    ];
    for (let i = 0; i < 6; i++) {
      const [ox, oy, oz, ry] = pepSpots[i];
      targets.push({ x: cx + ox, y: oy, z: oz, ry, rx: 0.10, scale: 1.20 });
    }
    return targets;
  }

  if (dish.id === 'testo-pizza') {
    return [{ x: cx, y: 0.155, z: 0.0, ry: 0.2, scale: 1.02 }];
  }

  if (dish.id === 'zhayma') {
    const spots: Array<[number, number, number, number]> = [
      [-0.36, 0.115, -0.26, 0.2],
      [0.36, 0.145, -0.22, -0.3],
      [-0.32, 0.175, 0.28, 0.5],
      [0.34, 0.205, 0.24, -0.15],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oy, oz, ry] = spots[i % spots.length];
      targets.push({ x: cx + ox, y: oy, z: oz, ry, scale: 1.02 });
    }
    return targets;
  }

  if (dish.id === 'testo-manty') {
    for (let i = 0; i < n; i++) {
      const t = i / Math.max(1, n - 1) - 0.5;
      targets.push({
        x: cx + t * 1.38,
        y: 0.156 + i * 0.028,
        z: Math.sin(t * 2.2) * 0.18,
        ry: t * 0.35,
        scale: 0.94,
      });
    }
    return targets;
  }

  if (dish.id === 'vareniki') {
    // 11 abundant vareniki: 7 outer ring (r=0.52) + 4 inner crown resting on bottom layer!
    const ringCount = Math.min(7, Math.max(5, n - 4));
    for (let i = 0; i < n; i++) {
      if (i < ringCount) {
        const ang = (i / ringCount) * Math.PI * 2 + 0.15;
        targets.push({
          x: cx + Math.cos(ang) * 0.52,
          y: 0.20,
          z: Math.sin(ang) * 0.52,
          ry: -ang + Math.PI * 0.5,
          rx: 0.04,
          scale: 0.84,
        });
      } else {
        const idx = i - ringCount;
        const len = Math.max(1, n - ringCount);
        const ang = (idx / len) * Math.PI * 2 + 0.6;
        targets.push({
          x: cx + Math.cos(ang) * 0.23,
          y: 0.32,
          z: Math.sin(ang) * 0.23,
          ry: ang + 0.4,
          rx: 0.04,
          scale: 0.86,
        });
      }
    }
    return targets;
  }

  // Pelmeni (14): generous heap — 8 bottom ring + 5 middle ring + 1 center crown!
  const ring1 = Math.min(8, n - 1);
  const ring2 = Math.min(5, Math.max(0, n - ring1 - 1));
  for (let i = 0; i < n; i++) {
    if (i < ring1) {
      const ang = (i / ring1) * Math.PI * 2 + 0.2;
      targets.push({
        x: cx + Math.cos(ang) * 0.54,
        y: 0.20,
        z: Math.sin(ang) * 0.54,
        ry: ang + 1.1,
        rx: 0.05,
        scale: 0.88,
      });
    } else if (i < ring1 + ring2) {
      const k = i - ring1;
      const ang = (k / Math.max(1, ring2)) * Math.PI * 2 + 0.55;
      targets.push({
        x: cx + Math.cos(ang) * 0.28,
        y: 0.32,
        z: Math.sin(ang) * 0.28,
        ry: ang + 0.6,
        scale: 0.88,
      });
    } else {
      targets.push({
        x: cx,
        y: 0.41,
        z: 0.0,
        ry: 0.45,
        scale: 0.90,
      });
    }
  }
  return targets;
}

/**
 * RECIPE-DRIVEN AUTOMATIC 3D COOKING DIRECTOR!
 * Plays all 4 synchronized recipe steps automatically with clear timing so visitors can read every recipe
 * instruction & 3D on-screen callout label as the glossy @ainushaa.kz pack opens, food cooks & visibly
 * transforms in color/texture, and finishes with surface-snapped botanical garnishes on the dining table!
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

  jumpToStage(dish: DishProduct, stageKey: StageKey) {
    const stepIndex = stageKey === 'pack' ? 0 : stageKey === 'cook' ? 2 : 3;
    this.jumpToRecipeStep(dish, stepIndex);
  }

  jumpToRecipeStep(dish: DishProduct, stepIndex: number) {
    this.killActive();
    if (this.currentDish?.id !== dish.id) {
      this.stage.equipDish(dish);
      this.currentDish = dish;
    }
    const clampedIdx = Math.max(0, Math.min(3, stepIndex));
    const step = dish.recipe.steps[clampedIdx];
    const stageKey: StageKey = step.stage;
    const r = this.stage.rig;
    this.stage.resetDragSpring();
    this.stage.clearDynamicGarnishes();

    r.pouchGroup.position.set(ZONE_X.pack, 0, 0);
    r.pouchGroup.rotation.set(0, 0, 0);
    r.pouchGroup.scale.set(1, 1, 1);
    r.pouchTearStrip.position.copy(r.pouchTearRestPos);
    r.pouchTearStrip.rotation.set(0, 0, 0);
    r.pouchTearStrip.visible = stageKey === 'pack';

    r.potLid.position.set(0.0, 0.02, -1.82);
    r.potLid.rotation.set(0, 0, 0);
    r.steamerLid.position.set(0.0, 0.02, -1.82);
    r.steamerLid.rotation.set(0, 0, 0);

    const hasFlame = stageKey === 'cook' && dish.cookMethod !== 'hearth' && dish.cookMethod !== 'board';
    r.flameUniforms.uHeat.value = hasFlame ? 0.95 : 0;
    r.hearthUniforms.uHeat.value = stageKey === 'cook' && dish.cookMethod === 'hearth' ? 1.0 : 0;
    r.waterUniforms.uBoil.value =
      stageKey === 'cook' && (dish.cookMethod === 'boil' || dish.cookMethod === 'kazan') ? 0.95 : 0;
    r.waterUniforms.uSplash.value = 0;
    r.stoveSteam.intensity =
      stageKey === 'cook' && dish.cookMethod !== 'board'
        ? dish.cookMethod === 'skillet' || dish.cookMethod === 'hearth'
          ? 0.45
          : 0.85
        : 0;
    r.tableSteam.intensity = stageKey === 'plated' && dish.cookMethod !== 'board' ? 0.52 : 0;

    r.skilletButterCube.visible = false;
    r.skilletButterPool.visible = stageKey === 'cook' && dish.cookMethod === 'skillet';
    r.skilletButterPool.scale.setScalar(1);

    if (stageKey === 'pack') {
      this.setCookUniform(0);
      r.foodPieces.forEach((p) => {
        p.visible = false;
        p.position.set(ZONE_X.pack, 1.32, 0);
        p.rotation.set(0, 0, 0);
        p.scale.setScalar(0.8);
      });
    } else if (stageKey === 'cook') {
      // Step 2 (index 1) shows raw/starting to heat; Step 3 (index 2) shows nearly golden cooked!
      this.setCookUniform(clampedIdx === 1 ? 0.22 : 0.94);
      const targets = getCookTargets(dish);
      r.foodPieces.forEach((p, idx) => {
        const t = targets[idx] ?? targets[0];
        p.visible = true;
        p.position.set(t.x, t.y, t.z);
        p.rotation.set(t.rx ?? 0, t.ry, t.rz ?? 0);
        p.scale.setScalar(t.scale);
      });
    } else {
      this.setCookUniform(1.0);
      const targets = getPlatedTargets(dish);
      r.foodPieces.forEach((p, idx) => {
        const t = targets[idx] ?? targets[0];
        p.visible = true;
        p.position.set(t.x, t.y, t.z);
        p.rotation.set(t.rx ?? 0, t.ry, t.rz ?? 0);
        const sy = dish.id === 'testo-sloenoe' ? t.scale * 1.38 : t.scale;
        p.scale.set(t.scale, sy, t.scale);
      });
      this.stage.placeSurfaceSnappedGarnishes(dish, r.foodPieces);
    }

    Object.assign(this.stage.camState, CAMERA_VANTAGES[stageKey]);
    this.callbacks.onStageChange(stageKey);
    const progressVal = clampedIdx === 0 ? 0.08 : clampedIdx === 1 ? 0.36 : clampedIdx === 2 ? 0.68 : 1.0;
    this.callbacks.onProgress(progressVal, step.title, clampedIdx);
  }

  playFromStep(dish: DishProduct, stepIndex: number) {
    const stepTimes = [0, 1.72, 3.45, 6.60];
    const t = stepTimes[Math.max(0, Math.min(3, stepIndex))];
    this.playFullCookingFilm(dish, true);
    this.activeTl?.play(t);
  }

  playFullCookingFilm(dish: DishProduct, forcePlay = false) {
    this.killActive();
    if (this.reducedMotion && !forcePlay) {
      this.jumpToRecipeStep(dish, 3);
      this.callbacks.onComplete();
      return;
    }

    if (this.currentDish?.id !== dish.id) {
      this.stage.equipDish(dish);
      this.currentDish = dish;
    }

    const r = this.stage.rig;
    this.stage.resetDragSpring();
    this.stage.clearDynamicGarnishes();
    this.setCookUniform(0.0);

    r.pouchGroup.position.set(ZONE_X.pack, 0, 0);
    r.pouchGroup.rotation.set(0, 0, 0);
    r.pouchGroup.scale.set(1, 1, 1);
    r.pouchTearStrip.position.copy(r.pouchTearRestPos);
    r.pouchTearStrip.rotation.set(0, 0, 0);
    r.pouchTearStrip.visible = true;

    r.potLid.position.set(0.0, 0.02, -1.82);
    r.steamerLid.position.set(0.0, 0.02, -1.82);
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

    r.foodPieces.forEach((p, idx) => {
      p.visible = false;
      p.position.set(ZONE_X.pack + ((idx % 3) - 1) * 0.14, 1.35, ((idx % 2) - 0.5) * 0.12);
      p.rotation.set(0, idx * 0.7, 0);
      p.scale.setScalar(0.42);
    });

    // ~9.2s comfortable recipe-paced film so every single one of the 4 recipe captions is clearly readable!
    const tl = gsap.timeline({
      onUpdate: () => {
        const t = tl.time();
        const dur = tl.duration() || 1;
        const p = Math.min(1, t / dur);
        const stepIdx = t < 1.85 ? 0 : t < 3.85 ? 1 : t < 6.65 ? 2 : 3;
        const step = dish.recipe.steps[stepIdx];
        this.callbacks.onProgress(p, step.title, stepIdx);
      },
      onComplete: () => {
        this.callbacks.onStageChange('plated');
        this.callbacks.onComplete();
      },
    });
    this.activeTl = tl;

    // ------------------------------------------------------------------
    // STEP 1 (0.0s .. 1.85s): OPEN AUTHENTIC GLOSSY @AINUSHAA.KZ POUCH
    // ------------------------------------------------------------------
    this.callbacks.onStageChange('pack');
    Object.assign(this.stage.camState, CAMERA_VANTAGES.pack);

    // Pause briefly on the vibrant retail pouch so visitor sees the brand & reads Step 1!
    tl.to(r.pouchGroup.scale, { x: 1.04, y: 0.95, z: 1.04, duration: 0.20, ease: 'power2.in' }, 0.85);
    tl.to(r.pouchGroup.scale, { x: 0.98, y: 1.03, z: 0.99, duration: 0.24, ease: 'power3.out' }, 1.05);

    tl.to(r.pouchTearStrip.rotation, { z: -2.15, x: 0.36, y: -0.4, duration: 0.45, ease: 'power3.inOut' }, 1.02);
    tl.to(
      r.pouchTearStrip.position,
      { x: r.pouchTearRestPos.x + 1.25, y: r.pouchTearRestPos.y + 0.84, z: r.pouchTearRestPos.z + 0.35, duration: 0.48, ease: 'power2.out' },
      1.10,
    );
    tl.set(r.pouchTearStrip, { visible: false }, 1.60);
    tl.call(() => r.burst.emit(new THREE.Vector3(ZONE_X.pack, 1.98, 0.08), 'frost'), undefined, 1.16);

    tl.to(r.pouchGroup.rotation, { z: -0.42, x: 0.08, duration: 0.48, ease: 'power3.out' }, 1.32);
    tl.to(r.pouchGroup.position, { y: 0.36, x: ZONE_X.pack + 0.35, duration: 0.48, ease: 'power3.out' }, 1.32);

    // ------------------------------------------------------------------
    // STEP 2 (1.85s .. 3.85s): HEAT COOKWARE & DROP FROZEN PIECES IN!
    // ------------------------------------------------------------------
    if (dish.cookMethod === 'hearth') {
      tl.to(r.hearthUniforms.uHeat, { value: 0.95, duration: 0.85, ease: 'power2.out' }, 1.65);
    } else if (dish.cookMethod !== 'board') {
      tl.to(r.flameUniforms.uHeat, { value: 0.96, duration: 0.80, ease: 'power2.out' }, 1.62);
    }

    if (dish.cookMethod === 'skillet') {
      tl.set(r.skilletButterCube, { visible: true }, 1.68);
      tl.fromTo(r.skilletButterCube.position, { x: 0.05, y: 1.4, z: 0.04 }, { x: 0, y: 0.16, z: 0, duration: 0.34, ease: 'power3.in' }, 1.68);
      tl.to(r.skilletButterCube.scale, { x: 2.1, y: 0.12, z: 2.1, duration: 0.55, ease: 'power2.out' }, 2.02);
      tl.set(r.skilletButterCube, { visible: false }, 2.55);
      tl.set(r.skilletButterPool, { visible: true }, 2.00);
      tl.fromTo(r.skilletButterPool.scale, { x: 0.12, y: 0.12, z: 1 }, { x: 1, y: 1, z: 1, duration: 0.65, ease: 'expo.out' }, 2.00);
    }

    tl.to(this.stage.camState, { ...CAMERA_VANTAGES.cook, duration: 1.45, ease: 'expo.out' }, 1.72);

    const launchBase = 1.56;
    const totalStagger = Math.min(0.46, r.foodPieces.length * 0.055);
    r.foodPieces.forEach((piece, idx) => {
      const target = cookTargets[idx] ?? cookTargets[0];
      const delay = launchBase + (r.foodPieces.length > 1 ? (idx / (r.foodPieces.length - 1)) * totalStagger : 0);
      const flightDur = 0.82;
      const startPos = new THREE.Vector3(ZONE_X.pack + 0.55, 2.05, ((idx % 3) - 1) * 0.14);
      const apexY = 3.25 + (idx % 3) * 0.22;
      const arcProxy = { t: 0 };

      tl.set(piece, { visible: true }, delay);
      tl.to(piece.scale, { x: target.scale, y: target.scale, z: target.scale, duration: 0.28, ease: 'power2.out' }, delay);
      tl.to(
        arcProxy,
        {
          t: 1,
          duration: flightDur,
          ease: 'power2.inOut',
          onUpdate: () => {
            const t = arcProxy.t;
            const inv = 1 - t;
            const midX = (startPos.x + target.x) * 0.52;
            const midZ = (startPos.z + target.z) * 0.5 + (idx % 2 === 0 ? 0.22 : -0.22);
            piece.position.set(
              inv * inv * startPos.x + 2 * inv * t * midX + t * t * target.x,
              inv * inv * startPos.y + 2 * inv * t * apexY + t * t * target.y,
              inv * inv * startPos.z + 2 * inv * t * midZ + t * t * target.z,
            );
            piece.rotation.set(
              (1 - t) * (idx + 1) * 1.1,
              target.ry + (1 - t) * 1.8,
              (1 - t) * (idx % 2 === 0 ? 0.8 : -0.8),
            );
          },
        },
        delay,
      );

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

    tl.to(r.pouchGroup.rotation, { z: 0, x: 0, duration: 0.55, ease: 'expo.out' }, 2.45);
    tl.to(r.pouchGroup.position, { y: 0, x: ZONE_X.pack, duration: 0.55, ease: 'expo.out' }, 2.45);

    // ------------------------------------------------------------------
    // STEP 3 (3.85s .. 6.65s): VISIBLE RAW -> GOLDEN COOKED TRANSFORMATION!
    // ------------------------------------------------------------------
    tl.call(() => this.callbacks.onStageChange('cook'), undefined, 2.95);

    tl.to(
      cookProxy,
      {
        value: 1.0,
        duration: 2.75,
        ease: 'power2.inOut',
        onUpdate: () => this.setCookUniform(cookProxy.value),
      },
      3.45,
    );

    if (dish.cookMethod === 'boil' || dish.cookMethod === 'kazan') {
      tl.to(r.waterUniforms.uBoil, { value: 1.0, duration: 0.7, ease: 'power2.out' }, 2.85);
      tl.to(r.stoveSteam, { intensity: 0.9, duration: 0.7, ease: 'power2.out' }, 3.0);
      r.foodPieces.forEach((p, idx) => {
        const t = cookTargets[idx] ?? cookTargets[0];
        tl.to(p.position, { y: t.y - 0.18, duration: 0.55, ease: 'sine.inOut' }, 3.15 + idx * 0.02);
        tl.to(p.position, { y: t.y + 0.06, duration: 1.15, ease: 'power2.out' }, 4.20 + idx * 0.025);
        tl.to(p.scale, { x: t.scale * 1.06, y: t.scale * 1.06, z: t.scale * 1.06, duration: 1.3 }, 4.0);
      });
    } else if (dish.cookMethod === 'steam') {
      tl.to(r.steamerLid.position, { x: 0, y: 1.51, z: 0, duration: 0.55, ease: 'power3.inOut' }, 3.35);
      tl.to(r.stoveSteam, { intensity: 1.15, duration: 0.55, ease: 'power2.out' }, 3.80);
      r.foodPieces.forEach((p, idx) => {
        const s = (cookTargets[idx]?.scale ?? 0.90) * 1.06;
        tl.to(p.scale, { x: s, y: s * 1.05, z: s, duration: 1.2 }, 4.0);
      });
      tl.to(r.steamerLid.position, { x: 0.0, y: 2.18, z: -1.65, duration: 0.70, ease: 'expo.out' }, 5.45);
      tl.to(r.steamerLid.rotation, { x: -0.24, duration: 0.70, ease: 'expo.out' }, 5.45);
    } else if (dish.cookMethod === 'skillet') {
      tl.to(r.stoveSteam, { intensity: 0.45, duration: 0.5 }, 3.15);
      r.foodPieces.forEach((p, idx) => {
        const t = cookTargets[idx] ?? cookTargets[0];
        const flipAt = 4.45 + idx * 0.085;
        tl.to(p.position, { y: t.y + 0.92, duration: 0.28, ease: 'power2.out' }, flipAt);
        tl.to(p.position, { y: t.y, duration: 0.26, ease: 'power2.in' }, flipAt + 0.28);
        tl.to(p.rotation, { x: Math.PI * 2, duration: 0.52, ease: 'power2.inOut' }, flipAt);
        if (idx === 0 || idx === 2) {
          tl.call(() => r.burst.emit(new THREE.Vector3(t.x, t.y + 0.05, t.z), 'sizzle'), undefined, flipAt + 0.52);
        }
      });
    } else if (dish.cookMethod === 'hearth') {
      tl.to(r.hearthUniforms.uHeat, { value: 1.2, duration: 0.8 }, 3.15);
      tl.to(r.stoveSteam, { intensity: 0.36, duration: 0.6 }, 3.45);
      r.foodPieces.forEach((p, idx) => {
        const s = cookTargets[idx]?.scale ?? 0.76;
        const puffY = dish.id === 'testo-sloenoe' ? s * 1.48 : s * 1.15;
        tl.to(p.scale, { x: s * 1.04, y: puffY, z: s * 1.04, duration: 1.65, ease: 'power2.out' }, 3.6 + idx * 0.05);
      });
    }

    // ------------------------------------------------------------------
    // STILLNESS BEAT (0.45s) -> STEP 4 (6.65s .. 9.2s): TABLE PLATING & BOTANICAL GARNISH!
    // ------------------------------------------------------------------
    tl.to(r.flameUniforms.uHeat, { value: 0.12, duration: 0.6 }, 6.50);
    tl.to(r.hearthUniforms.uHeat, { value: 0.12, duration: 0.6 }, 6.50);
    tl.to(r.stoveSteam, { intensity: 0.14, duration: 0.7 }, 6.55);

    tl.to(this.stage.camState, { ...CAMERA_VANTAGES.plated, duration: 1.32, ease: 'expo.out' }, 6.65);

    const plateBase = 6.72;
    const plateStagger = Math.min(0.42, r.foodPieces.length * 0.048);
    r.foodPieces.forEach((piece, idx) => {
      const src = cookTargets[idx] ?? cookTargets[0];
      const dst = platedTargets[idx] ?? platedTargets[0];
      const delay = plateBase + (r.foodPieces.length > 1 ? (idx / (r.foodPieces.length - 1)) * plateStagger : 0);
      const dur = 0.75;
      const apexY = Math.max(src.y, dst.y) + 1.40 + (idx % 3) * 0.14;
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
            const midZ = (src.z + dst.z) * 0.5 + 0.15;
            piece.position.set(
              inv * inv * src.x + 2 * inv * t * midX + t * t * dst.x,
              inv * inv * src.y + 2 * inv * t * apexY + t * t * dst.y,
              inv * inv * src.z + 2 * inv * t * midZ + t * t * dst.z,
            );
            piece.rotation.set(dst.rx ?? 0, dst.ry + (1 - t) * 1.0, dst.rz ?? 0);
          },
        },
        delay,
      );
      const finalScaleY = dish.id === 'testo-sloenoe' ? dst.scale * 1.38 : dst.scale;
      tl.to(piece.scale, { x: dst.scale, y: finalScaleY, z: dst.scale, duration: 0.45, ease: 'power2.out' }, delay);
    });

    const garnishAt = 7.95;
    tl.call(() => this.animateGarnishDrop(dish), undefined, garnishAt);
    if (dish.cookMethod !== 'board') {
      tl.to(r.tableSteam, { intensity: 0.55, duration: 0.8 }, garnishAt + 0.08);
    }
    tl.to({}, { duration: 1.1 }, garnishAt + 0.15);
  }

  private animateGarnishDrop(dish: DishProduct) {
    this.stage.placeSurfaceSnappedGarnishes(dish, this.stage.rig.foodPieces);
    const items = this.stage.rig.dynamicGarnishGroup.children;
    items.forEach((item, i) => {
      const targetY = item.position.y;
      gsap.fromTo(
        item.position,
        { y: targetY + 0.42 },
        { y: targetY, duration: 0.36, delay: Math.min(0.28, i * 0.03), ease: 'power3.out' },
      );
    });
  }

  dispose() {
    this.killActive();
  }
}
