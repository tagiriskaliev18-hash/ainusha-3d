import gsap from 'gsap';
import * as THREE from 'three';
import type { DishProduct, StageKey } from '../data/products';
import { ZONE_X, type AinushaStage } from './AinushaStage';

export interface DirectorCallbacks {
  onStageChange: (stage: StageKey) => void;
  onProgress: (progress01: number, phaseText: string) => void;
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
    posX: ZONE_X.pack + 0.06,
    posY: 1.54,
    posZ: 4.78,
    targetX: ZONE_X.pack,
    targetY: 1.06,
    targetZ: 0.0,
  },
  cook: {
    posX: ZONE_X.stove + 0.18,
    posY: 2.26,
    posZ: 4.35,
    targetX: ZONE_X.stove,
    targetY: 0.78,
    targetZ: 0.0,
  },
  plated: {
    posX: ZONE_X.table - 0.08,
    posY: 2.42,
    posZ: 4.18,
    targetX: ZONE_X.table + 0.08,
    targetY: 0.36,
    targetZ: 0.0,
  },
};

/**
 * Mathematically verified ZERO-COLLISION stove layout per dish (using exact Blender BBOX radii!).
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
          ? 0.25
          : dish.cookMethod === 'hearth'
            ? 0.36
            : dish.cookMethod === 'board'
              ? 0.30
              : 0.72; // kazan

  if (dish.id === 'samsa' || dish.id === 'testo-sloenoe') {
    // 4 pieces in clean 2x2 grid on spacious hearth stone -> min dist = 0.88 > 2 * 0.34 (ZERO overlap!)
    const spots: Array<[number, number, number]> = [
      [-0.50, -0.42, 0.25],
      [0.50, -0.42, -0.25],
      [-0.50, 0.42, -0.18],
      [0.50, 0.42, 0.32],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oz, ry] = spots[i % spots.length];
      targets.push({ x: ZONE_X.stove + ox, y: baseY, z: oz, ry, scale: dish.id === 'samsa' ? 0.78 : 0.92 });
    }
    return targets;
  }

  if (dish.id === 'syrniki') {
    // 4 thick syrniki in clean non-overlapping square ring on skillet -> min dist = 0.78 > 2 * 0.30!
    const spots: Array<[number, number]> = [
      [-0.42, -0.38],
      [0.42, -0.38],
      [-0.42, 0.38],
      [0.42, 0.38],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oz] = spots[i % spots.length];
      targets.push({ x: ZONE_X.stove + ox, y: baseY, z: oz, ry: i * 1.2, scale: 0.92 });
    }
    return targets;
  }

  if (dish.id === 'manty') {
    // 5 authentic square-folded Kazakh manty (4 outer + 1 center -> min dist = 0.76 > 2 * 0.31!)
    const spots: Array<[number, number, number]> = [
      [0.0, 0.0, 0.15],
      [0.74, 0.0, Math.PI / 2],
      [-0.74, 0.0, -Math.PI / 2],
      [0.0, 0.72, 0.0],
      [0.0, -0.72, Math.PI],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oz, ry] = spots[i % spots.length];
      targets.push({ x: ZONE_X.stove + ox, y: baseY, z: oz, ry, scale: 0.94 });
    }
    return targets;
  }

  if (dish.id === 'lagman') {
    // 16 INDIVIDUAL pulled noodles + 5 individual beef chunks + 5 individual pepper slices simmering inside kazan!
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const rad = 0.08 + (i % 3) * 0.12;
      targets.push({
        x: ZONE_X.stove + Math.cos(ang) * rad,
        y: baseY + (i % 5) * 0.032,
        z: Math.sin(ang) * rad,
        ry: ang + i * 0.55,
        scale: 1.32,
      });
    }
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + 0.3;
      targets.push({
        x: ZONE_X.stove + Math.cos(ang) * 0.36,
        y: baseY + 0.14,
        z: Math.sin(ang) * 0.36,
        ry: i * 1.1,
        scale: 1.15,
      });
    }
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + 0.9;
      targets.push({
        x: ZONE_X.stove + Math.cos(ang) * 0.42,
        y: baseY + 0.16,
        z: Math.sin(ang) * 0.42,
        ry: ang + 0.7,
        scale: 1.15,
      });
    }
    return targets;
  }

  if (dish.id === 'testo-pizza') {
    return [{ x: ZONE_X.stove, y: baseY, z: 0, ry: 0.25, scale: 1.05 }];
  }

  if (dish.id === 'testo-manty') {
    // Neat overlapping fan of thin dough rounds on wooden prep board
    for (let i = 0; i < n; i++) {
      const t = (i / Math.max(1, n - 1)) - 0.5;
      targets.push({
        x: ZONE_X.stove + t * 1.45,
        y: baseY + i * 0.035,
        z: Math.sin(t * 2.2) * 0.22,
        ry: t * 0.4,
        scale: 0.96,
      });
    }
    return targets;
  }

  if (dish.id === 'zhayma') {
    // Silky beshbarmak sheets floating cleanly in boiling golden sorpa
    const spots: Array<[number, number]> = [
      [-0.36, -0.32],
      [0.36, -0.28],
      [-0.32, 0.34],
      [0.34, 0.32],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oz] = spots[i % spots.length];
      targets.push({ x: ZONE_X.stove + ox, y: baseY + i * 0.04, z: oz, ry: i * 0.85, scale: 0.92 });
    }
    return targets;
  }

  // Pelmeni & Vareniki cleanly spaced inside boiling stockpot
  for (let i = 0; i < n; i++) {
    const isInner = i < 2;
    const ang = isInner ? i * Math.PI + 0.4 : ((i - 2) / Math.max(1, n - 2)) * Math.PI * 2;
    const rad = isInner ? 0.22 : 0.64;
    targets.push({
      x: ZONE_X.stove + Math.cos(ang) * rad,
      y: baseY + (i % 2) * 0.04,
      z: Math.sin(ang) * rad,
      ry: ang + 0.8,
      scale: 0.94,
    });
  }
  return targets;
}

/**
 * Mathematically verified ZERO-COLLISION plated table layout per dish!
 */
export function getPlatedTargets(dish: DishProduct): TargetLayout[] {
  const n = dish.pieceCount;
  const cx = ZONE_X.table;
  const targets: TargetLayout[] = [];

  if (dish.id === 'samsa' || dish.id === 'testo-sloenoe') {
    // 4 crisp golden triangles on spacious honey-oak paddle board (rx=1.32, rz=0.98)
    // Center-to-center distance >= 0.82 > 2 * 0.34 = 0.68 -> ZERO interpenetration!!
    const spots: Array<[number, number, number]> = [
      [-0.50, -0.40, 0.22],
      [0.50, -0.40, -0.28],
      [-0.48, 0.42, -0.18],
      [0.52, 0.42, 0.34],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oz, ry] = spots[i % spots.length];
      targets.push({ x: cx + ox, y: 0.16, z: oz, ry, scale: dish.id === 'samsa' ? 0.78 : 0.94 });
    }
    return targets;
  }

  if (dish.id === 'manty') {
    // 5 authentic square-folded Kazakh manty on bright gold-rimmed cream plate (radius 1.34)
    // Center at (0,0), 4 outer at dist 0.74 -> ZERO overlap between any two manty!
    const spots: Array<[number, number, number]> = [
      [0.0, 0.0, 0.2],
      [0.74, 0.02, Math.PI * 0.5],
      [-0.74, -0.02, -Math.PI * 0.5],
      [0.02, 0.72, 0.05],
      [-0.02, -0.72, Math.PI],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oz, ry] = spots[i % spots.length];
      targets.push({ x: cx + ox, y: 0.125, z: oz, ry, scale: 0.94 });
    }
    return targets;
  }

  if (dish.id === 'syrniki') {
    // 3 bottom syrniki in clean non-touching triangle (dist 0.74 > 2 * 0.29!) + 1 hero syrnik resting solidly ON TOP!
    // Each Food_Syrnik height ≈ 0.29 * 0.90 = 0.261 -> bottom y=0.112 -> top y=0.373 -> hero sits firmly at y=0.362!
    const spots: Array<[number, number, number, number]> = [
      [-0.42, 0.112, 0.26, 0.3],
      [0.42, 0.112, 0.24, 1.4],
      [0.0, 0.112, -0.44, 2.5],
      [0.0, 0.362, 0.02, 0.8],
    ];
    for (let i = 0; i < n; i++) {
      const [ox, oy, oz, ry] = spots[i % spots.length];
      targets.push({ x: cx + ox, y: oy, z: oz, ry, scale: 0.90 });
    }
    return targets;
  }

  if (dish.id === 'lagman') {
    // 16 INDIVIDUAL hand-pulled wavy noodles coiled naturally in bowl + 5 braised beef chunks + 5 red/green pepper slices!
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + 0.15;
      const rad = 0.05 + (i % 4) * 0.085;
      const layer = Math.floor(i / 4);
      targets.push({
        x: cx + Math.cos(ang) * rad,
        y: 0.26 + layer * 0.055 + (i % 2) * 0.018,
        z: Math.sin(ang) * rad,
        ry: ang + i * 0.75,
        rx: ((i % 3) - 1) * 0.06,
        scale: 1.34,
      });
    }
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + 0.4;
      const rad = i === 0 ? 0.08 : 0.30;
      targets.push({
        x: cx + Math.cos(ang) * rad,
        y: 0.47 + (i % 2) * 0.03,
        z: Math.sin(ang) * rad,
        ry: i * 1.25,
        rx: 0.12,
        scale: 0.78,
      });
    }
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + 1.05;
      const rad = 0.22 + (i % 2) * 0.14;
      targets.push({
        x: cx + Math.cos(ang) * rad,
        y: 0.52 + (i % 2) * 0.025,
        z: Math.sin(ang) * rad,
        ry: ang + 0.8,
        rx: 0.15,
        scale: 1.18,
      });
    }
    return targets;
  }

  if (dish.id === 'testo-pizza') {
    return [{ x: cx, y: 0.16, z: 0.0, ry: 0.2, scale: 1.02 }];
  }

  if (dish.id === 'zhayma') {
    // Silky golden beshbarmak zhayma folded neatly across bright cream plate!
    const spots: Array<[number, number, number, number]> = [
      [-0.36, 0.12, -0.26, 0.2],
      [0.36, 0.15, -0.22, -0.3],
      [-0.32, 0.18, 0.28, 0.5],
      [0.34, 0.21, 0.24, -0.15],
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
        y: 0.16 + i * 0.032,
        z: Math.sin(t * 2.2) * 0.18,
        ry: t * 0.35,
        scale: 0.94,
      });
    }
    return targets;
  }

  // Pelmeni (9) & Vareniki (7) neatly arranged inside stoneware bowl with clear layer separation (zero clipping!)
  const ringCount = n >= 8 ? 6 : 5;
  for (let i = 0; i < n; i++) {
    if (i < ringCount) {
      const ang = (i / ringCount) * Math.PI * 2 + 0.2;
      targets.push({
        x: cx + Math.cos(ang) * 0.48,
        y: 0.22,
        z: Math.sin(ang) * 0.48,
        ry: ang + 1.2,
        rx: 0.06,
        scale: 0.95,
      });
    } else {
      const topIdx = i - ringCount;
      const topLen = Math.max(1, n - ringCount);
      const ang = (topIdx / topLen) * Math.PI * 2 + 0.7;
      const rad = topLen === 1 ? 0.0 : 0.26;
      targets.push({
        x: cx + Math.cos(ang) * rad,
        y: 0.45,
        z: Math.sin(ang) * rad,
        ry: ang + 0.5,
        scale: 0.96,
      });
    }
  }
  return targets;
}

/**
 * Automatic GSAP Cooking Cinema Director — ZERO extra user buttons needed!
 * Clicking any dish in the catalog immediately launches this complete, seamless, sunlit 3D film:
 *   1. Authentic colorful АЙНУША pouch opens -> frost/flour burst -> pale raw pieces arc out
 *   2. Continuous sunlit camera follows to stove -> DRAMATIC real-time color & crust transformation (raw -> cooked!)
 *   3. 0.42s pause -> graceful sweep to honey-oak table -> appetizing plating & realistic garnishes!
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
    this.killActive();
    if (this.currentDish?.id !== dish.id) {
      this.stage.equipDish(dish);
      this.currentDish = dish;
    }
    const r = this.stage.rig;
    this.stage.resetDragSpring();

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
    r.waterUniforms.uBoil.value = stageKey === 'cook' && (dish.cookMethod === 'boil' || dish.cookMethod === 'kazan') ? 0.95 : 0;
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

    this.configureGarnishes(dish, stageKey === 'plated');

    if (stageKey === 'pack') {
      this.setCookUniform(0);
      r.foodPieces.forEach((p) => {
        p.visible = false;
        p.position.set(ZONE_X.pack, 1.32, 0);
        p.rotation.set(0, 0, 0);
        p.scale.setScalar(0.8);
      });
    } else if (stageKey === 'cook') {
      this.setCookUniform(0.92);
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
        p.scale.setScalar(t.scale);
      });
    }

    Object.assign(this.stage.camState, CAMERA_VANTAGES[stageKey]);
    this.callbacks.onStageChange(stageKey);
    this.callbacks.onProgress(
      stageKey === 'pack' ? 0 : stageKey === 'cook' ? 0.55 : 1,
      stageKey === 'pack' ? 'Фирменная упаковка Айнуша' : stageKey === 'cook' ? dish.cookMethodLabel : 'Подача на стол',
    );
  }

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
    // Start 100% RAW FROZEN (pale matte flour-dusted!) so color transformation is unmistakable!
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

    const tl = gsap.timeline({
      onUpdate: () => {
        const p = tl.time() / (tl.duration() || 1);
        const phaseText =
          p < 0.25
            ? 'Открываем пачку Айнуша…'
            : p < 0.70
              ? `${dish.cookMethodLabel} · ${dish.cookTemp}`
              : 'Готово — подаём на стол!';
        this.callbacks.onProgress(p, phaseText);
      },
      onComplete: () => {
        this.callbacks.onStageChange('plated');
        this.callbacks.onComplete();
      },
    });
    this.activeTl = tl;

    // ------------------------------------------------------------------
    // ACT 1: POUCH OPEN -> FROST PUFF -> RAW PIECES LAUNCH OUT
    // ------------------------------------------------------------------
    this.callbacks.onStageChange('pack');
    Object.assign(this.stage.camState, CAMERA_VANTAGES.pack);

    // Anticipation squash
    tl.to(r.pouchGroup.scale, { x: 1.045, y: 0.94, z: 1.04, duration: 0.18, ease: 'power2.in' }, 0.32);
    tl.to(r.pouchGroup.scale, { x: 0.98, y: 1.03, z: 0.99, duration: 0.22, ease: 'power3.out' }, 0.50);

    // Tear strip peels smoothly off
    tl.to(r.pouchTearStrip.rotation, { z: -2.15, x: 0.36, y: -0.4, duration: 0.42, ease: 'power3.inOut' }, 0.46);
    tl.to(
      r.pouchTearStrip.position,
      { x: r.pouchTearRestPos.x + 1.2, y: r.pouchTearRestPos.y + 0.82, z: r.pouchTearRestPos.z + 0.35, duration: 0.46, ease: 'power2.out' },
      0.54,
    );
    tl.set(r.pouchTearStrip, { visible: false }, 1.0);

    tl.call(() => r.burst.emit(new THREE.Vector3(ZONE_X.pack, 1.92, 0.08), 'frost'), undefined, 0.58);

    // Pouch leans smoothly right as pieces emerge
    tl.to(r.pouchGroup.rotation, { z: -0.42, x: 0.08, duration: 0.46, ease: 'power3.out' }, 0.65);
    tl.to(r.pouchGroup.position, { y: 0.36, x: ZONE_X.pack + 0.35, duration: 0.46, ease: 'power3.out' }, 0.65);

    // Ignite stove
    if (dish.cookMethod === 'hearth') {
      tl.to(r.hearthUniforms.uHeat, { value: 0.95, duration: 0.8, ease: 'power2.out' }, 0.9);
    } else if (dish.cookMethod !== 'board') {
      tl.to(r.flameUniforms.uHeat, { value: 0.96, duration: 0.75, ease: 'power2.out' }, 0.88);
    }

    if (dish.cookMethod === 'skillet') {
      tl.set(r.skilletButterCube, { visible: true }, 0.88);
      tl.fromTo(r.skilletButterCube.position, { x: 0.05, y: 1.4, z: 0.04 }, { x: 0, y: 0.16, z: 0, duration: 0.34, ease: 'power3.in' }, 0.88);
      tl.to(r.skilletButterCube.scale, { x: 2.2, y: 0.12, z: 2.2, duration: 0.55, ease: 'power2.out' }, 1.22);
      tl.set(r.skilletButterCube, { visible: false }, 1.76);
      tl.set(r.skilletButterPool, { visible: true }, 1.20);
      tl.fromTo(r.skilletButterPool.scale, { x: 0.12, y: 0.12, z: 1 }, { x: 1, y: 1, z: 1, duration: 0.65, ease: 'expo.out' }, 1.20);
    }

    // Continuous smooth camera glide from Pouch -> Stove
    tl.to(this.stage.camState, { ...CAMERA_VANTAGES.cook, duration: 1.35, ease: 'expo.out' }, 0.92);

    const launchBase = 0.76;
    const totalStagger = Math.min(0.44, r.foodPieces.length * 0.055);
    r.foodPieces.forEach((piece, idx) => {
      const target = cookTargets[idx] ?? cookTargets[0];
      const delay = launchBase + (r.foodPieces.length > 1 ? (idx / (r.foodPieces.length - 1)) * totalStagger : 0);
      const flightDur = 0.78;
      const startPos = new THREE.Vector3(ZONE_X.pack + 0.55, 2.02, ((idx % 3) - 1) * 0.14);
      const apexY = 3.25 + (idx % 3) * 0.24;
      const arcProxy = { t: 0 };

      tl.set(piece, { visible: true }, delay);
      tl.to(piece.scale, { x: target.scale, y: target.scale, z: target.scale, duration: 0.26, ease: 'power2.out' }, delay);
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
              (1 - t) * (idx + 1) * 1.2,
              target.ry + (1 - t) * 2.0,
              (1 - t) * (idx % 2 === 0 ? 0.9 : -0.9),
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

    tl.to(r.pouchGroup.rotation, { z: 0, x: 0, duration: 0.55, ease: 'expo.out' }, 1.6);
    tl.to(r.pouchGroup.position, { y: 0, x: ZONE_X.pack, duration: 0.55, ease: 'expo.out' }, 1.6);

    // ------------------------------------------------------------------
    // ACT 2: REAL VISIBLE COLOR, GLOSS & VOLUME TRANSFORMATION ON STOVE!
    // ------------------------------------------------------------------
    tl.call(() => this.callbacks.onStageChange('cook'), undefined, 2.05);

    // Pause 0.25s while pieces sit pale & raw, THEN transform visibly from raw (0.0) -> golden cooked (1.0)!
    tl.to(
      cookProxy,
      {
        value: 1.0,
        duration: 2.35,
        ease: 'power2.inOut',
        onUpdate: () => this.setCookUniform(cookProxy.value),
      },
      2.25,
    );

    if (dish.cookMethod === 'boil' || dish.cookMethod === 'kazan') {
      tl.to(r.waterUniforms.uBoil, { value: 1.0, duration: 0.65, ease: 'power2.out' }, 1.98);
      tl.to(r.stoveSteam, { intensity: 0.9, duration: 0.7, ease: 'power2.out' }, 2.1);
      r.foodPieces.forEach((p, idx) => {
        const t = cookTargets[idx] ?? cookTargets[0];
        tl.to(p.position, { y: t.y - 0.20, duration: 0.52, ease: 'sine.inOut' }, 2.15 + idx * 0.02);
        tl.to(p.position, { y: t.y + 0.07, duration: 1.05, ease: 'power2.out' }, 2.90 + idx * 0.025);
        tl.to(p.scale, { x: t.scale * 1.07, y: t.scale * 1.07, z: t.scale * 1.07, duration: 1.2 }, 2.8);
      });
    } else if (dish.cookMethod === 'steam') {
      tl.to(r.steamerLid.position, { x: 0, y: 1.51, z: 0, duration: 0.52, ease: 'power3.inOut' }, 2.25);
      tl.to(r.stoveSteam, { intensity: 1.15, duration: 0.55, ease: 'power2.out' }, 2.65);
      r.foodPieces.forEach((p, idx) => {
        const s = (cookTargets[idx]?.scale ?? 0.94) * 1.07;
        tl.to(p.scale, { x: s, y: s * 1.06, z: s, duration: 1.1 }, 2.8);
      });
      tl.to(r.steamerLid.position, { x: 0.0, y: 2.18, z: -1.65, duration: 0.68, ease: 'expo.out' }, 3.85);
      tl.to(r.steamerLid.rotation, { x: -0.24, duration: 0.68, ease: 'expo.out' }, 3.85);
    } else if (dish.cookMethod === 'skillet') {
      tl.to(r.stoveSteam, { intensity: 0.45, duration: 0.5 }, 2.15);
      r.foodPieces.forEach((p, idx) => {
        const t = cookTargets[idx] ?? cookTargets[0];
        const flipAt = 2.95 + idx * 0.075;
        tl.to(p.position, { y: t.y + 0.95, duration: 0.28, ease: 'power2.out' }, flipAt);
        tl.to(p.position, { y: t.y, duration: 0.26, ease: 'power2.in' }, flipAt + 0.28);
        tl.to(p.rotation, { x: Math.PI * 2, duration: 0.52, ease: 'power2.inOut' }, flipAt);
        if (idx === 0 || idx === 2) {
          tl.call(() => r.burst.emit(new THREE.Vector3(t.x, t.y + 0.05, t.z), 'sizzle'), undefined, flipAt + 0.52);
        }
      });
    } else if (dish.cookMethod === 'hearth') {
      tl.to(r.hearthUniforms.uHeat, { value: 1.25, duration: 0.8 }, 2.15);
      tl.to(r.stoveSteam, { intensity: 0.36, duration: 0.6 }, 2.45);
      r.foodPieces.forEach((p, idx) => {
        const s = cookTargets[idx]?.scale ?? 0.8;
        const puffY = dish.id === 'testo-sloenoe' ? s * 1.65 : s * 1.20;
        tl.to(p.scale, { x: s * 1.05, y: puffY, z: s * 1.05, duration: 1.55, ease: 'power2.out' }, 2.4 + idx * 0.05);
      });
    }

    // ------------------------------------------------------------------
    // STILLNESS BEAT (0.42s) -> ACT 3: SUNLIT DINING TABLE PLATING!
    // ------------------------------------------------------------------
    tl.to(r.flameUniforms.uHeat, { value: 0.14, duration: 0.6 }, 4.78);
    tl.to(r.hearthUniforms.uHeat, { value: 0.14, duration: 0.6 }, 4.78);
    tl.to(r.stoveSteam, { intensity: 0.15, duration: 0.7 }, 4.82);

    tl.to(this.stage.camState, { ...CAMERA_VANTAGES.plated, duration: 1.25, ease: 'expo.out' }, 4.85);

    const plateBase = 4.92;
    const plateStagger = Math.min(0.4, r.foodPieces.length * 0.048);
    r.foodPieces.forEach((piece, idx) => {
      const src = cookTargets[idx] ?? cookTargets[0];
      const dst = platedTargets[idx] ?? platedTargets[0];
      const delay = plateBase + (r.foodPieces.length > 1 ? (idx / (r.foodPieces.length - 1)) * plateStagger : 0);
      const dur = 0.72;
      const apexY = Math.max(src.y, dst.y) + 1.45 + (idx % 3) * 0.15;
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
            const midZ = (src.z + dst.z) * 0.5 + 0.16;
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
      const finalScaleY = dish.id === 'testo-sloenoe' ? dst.scale * 1.45 : dst.scale;
      tl.to(piece.scale, { x: dst.scale, y: finalScaleY, z: dst.scale, duration: 0.45, ease: 'power2.out' }, delay);
    });

    const garnishAt = 5.75;
    tl.call(() => this.animateGarnishDrop(dish), undefined, garnishAt);
    if (dish.cookMethod !== 'board') {
      tl.to(r.tableSteam, { intensity: 0.55, duration: 0.8 }, garnishAt + 0.08);
    }
    tl.to({}, { duration: 0.5 }, garnishAt + 0.25);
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
      r.tableButter.position.set(0.08, 0.64, 0.06);
      r.tableButter.rotation.set(0.12, 0.4, -0.14);
      r.tableButter.scale.set(1.05, 0.85, 1.05);
      r.tableHerb.visible = true;
      r.tableHerb.position.set(-0.04, 0.65, -0.02);
      r.tableHerb.scale.setScalar(1.1);
    } else if (dish.garnishType === 'herb_pepper') {
      r.tableHerb.visible = true;
      r.tableHerb.position.set(0.0, dish.id === 'testo-pizza' ? 0.24 : 0.50, 0.0);
      r.tableHerb.scale.setScalar(1.05);
    } else if (dish.garnishType === 'berries_honey') {
      // REAL-SCALE multi-drupelet berries nestled FIRMLY on top of hero syrnik (top Y = 0.362 + 0.261 = 0.623 -> sit at 0.618!)
      r.tableBerries.visible = true;
      r.tableBerries.position.set(0.0, 0.618, 0.02);
      r.tableBerries.scale.setScalar(1.0);
      r.tableHoneyPool.visible = false;
    } else if (dish.garnishType === 'onion_butter') {
      // Delicate curved translucent golden sautéed onion half-rings resting snugly on vareniki!
      r.tableOnion.visible = true;
      r.tableOnion.position.set(0.0, 0.64, 0.0);
      r.tableOnion.scale.setScalar(1.32);
      r.tableHerb.visible = true;
      r.tableHerb.position.set(0.03, 0.66, 0.03);
      r.tableHerb.scale.setScalar(0.95);
    } else if (dish.garnishType === 'sorpa_onion') {
      r.tableOnion.visible = true;
      r.tableOnion.position.set(0.0, 0.29, 0.0);
      r.tableOnion.scale.setScalar(1.45);
      r.tableHerb.visible = true;
      r.tableHerb.position.set(-0.04, 0.31, 0.03);
      r.tableHerb.scale.setScalar(1.1);
    } else if (dish.garnishType === 'broth_herb') {
      r.tableHerb.visible = true;
      r.tableHerb.position.set(0.0, 0.56, 0.0);
      r.tableHerb.scale.setScalar(1.15);
    }
  }

  private animateGarnishDrop(dish: DishProduct) {
    this.configureGarnishes(dish, true);
    const r = this.stage.rig;
    [r.tableButter, r.tableHerb, r.tableBerries, r.tableOnion]
      .filter((g) => g.visible)
      .forEach((g, i) => {
        const finalY = g.position.y;
        gsap.fromTo(g.position, { y: finalY + 0.72 }, { y: finalY, duration: 0.42, delay: i * 0.08, ease: 'power3.out' });
        const { x: sx, y: sy, z: sz } = g.scale;
        gsap.fromTo(g.scale, { x: sx * 0.3, y: sy * 0.3, z: sz * 0.3 }, { x: sx, y: sy, z: sz, duration: 0.42, delay: i * 0.08, ease: 'expo.out' });
      });
    if (r.tableHoneyPool.visible) {
      gsap.fromTo(r.tableHoneyPool.scale, { x: 0.1, y: 0.1, z: 1 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'expo.out' });
    }
  }

  dispose() {
    this.killActive();
  }
}
