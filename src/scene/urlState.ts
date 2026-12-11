import { DISHES, type DishId, type StageKey } from '../data/products';

export interface UrlDeepLinkState {
  open3dDish: DishId | null;
  stage: StageKey | null;
  reducedMotionOverride: boolean | null;
}

const VALID_STAGES = new Set<StageKey>(['pack', 'cook', 'plated']);
const VALID_DISHES = new Set<string>(DISHES.map((d) => d.id));

export function parseUrlState(search: string): UrlDeepLinkState {
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const rawDish = params.get('3d') ?? params.get('dish') ?? '';
  const rawStage = params.get('stage') ?? '';
  const rawReduced = params.get('reduced');

  const open3dDish: DishId | null = VALID_DISHES.has(rawDish) ? (rawDish as DishId) : null;
  const stage: StageKey | null = VALID_STAGES.has(rawStage as StageKey) ? (rawStage as StageKey) : null;

  let reducedMotionOverride: boolean | null = null;
  if (rawReduced === '1' || rawReduced === 'true') reducedMotionOverride = true;
  if (rawReduced === '0' || rawReduced === 'false') reducedMotionOverride = false;

  return {
    open3dDish,
    stage,
    reducedMotionOverride,
  };
}
