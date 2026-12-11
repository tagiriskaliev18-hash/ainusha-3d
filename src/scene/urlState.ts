import { DISHES, type DishId, type StageKey } from '../data/products';

export interface UrlDeepLinkState {
  dish: DishId;
  stage: StageKey;
  autoPlay: boolean;
  reducedMotionOverride: boolean | null;
  openCart: boolean;
  openCatalog: boolean;
}

const VALID_STAGES = new Set<StageKey>(['pack', 'cook', 'plated']);
const VALID_DISHES = new Set<string>(DISHES.map((d) => d.id));

export function parseUrlState(search: string): UrlDeepLinkState {
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const rawDish = params.get('dish') ?? '';
  const rawStage = params.get('stage') ?? '';
  const rawReduced = params.get('reduced');

  const dish: DishId = VALID_DISHES.has(rawDish) ? (rawDish as DishId) : 'pelmeni';
  const stage: StageKey = VALID_STAGES.has(rawStage as StageKey) ? (rawStage as StageKey) : 'pack';
  const autoPlay = params.get('play') === '1';

  let reducedMotionOverride: boolean | null = null;
  if (rawReduced === '1' || rawReduced === 'true') reducedMotionOverride = true;
  if (rawReduced === '0' || rawReduced === 'false') reducedMotionOverride = false;

  return {
    dish,
    stage,
    autoPlay,
    reducedMotionOverride,
    openCart: params.get('cart') === '1',
    openCatalog: params.get('catalog') === '1',
  };
}
