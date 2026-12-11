import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppInquiryUrl,
  COMBO_SETS,
  DISHES,
  formatTenge,
  getDishById,
  SHOP_INFO,
} from '../src/data/products';
import { getCookTargets, getPlatedTargets } from '../src/scene/CookingDirector';
import { parseUrlState } from '../src/scene/urlState';

describe('Ainusha catalog & real Instagram data', () => {
  it('contains all 10 interactive 3D products (6 semi-finished + 4 dough) and 4 Instagram combo sets', () => {
    expect(DISHES).toHaveLength(10);
    expect(DISHES.filter((d) => d.category === 'semifinished')).toHaveLength(6);
    expect(DISHES.filter((d) => d.category === 'dough')).toHaveLength(4);
    expect(COMBO_SETS).toHaveLength(4);
    expect(SHOP_INFO.phones.orders.raw).toBe('77779889101');
    expect(SHOP_INFO.lat).toBeCloseTo(51.240161, 4);
    expect(SHOP_INFO.lng).toBeCloseTo(51.421238, 4);
  });

  it('formats tenge cleanly and builds direct WhatsApp inquiry links', () => {
    expect(formatTenge(950)).toBe('950 ₸');
    expect(formatTenge(2200)).toBe('2 200 ₸');
    expect(formatTenge(20990)).toBe('20 990 ₸');

    const url = buildWhatsAppInquiryUrl(getDishById('manty'));
    expect(url.startsWith('https://wa.me/77779889101?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1])).toContain('Манты с рубленым мясом');
    expect(getDishById('testo-manty').name).toBe('Тесто для мант');
    expect(getPlatedTargets(getDishById('lagman'))).toHaveLength(26);
  });

  it('parses deep-link 3D modal query params safely', () => {
    expect(parseUrlState('?3d=samsa&stage=plated&reduced=1')).toEqual({
      open3dDish: 'samsa',
      stage: 'plated',
      reducedMotionOverride: true,
    });
    expect(parseUrlState('?3d=invalid')).toEqual({
      open3dDish: null,
      stage: null,
      reducedMotionOverride: null,
    });
  });
});

describe('3D zero-interpenetration collision guarantees', () => {
  it('keeps all 4 plated Samsa triangles strictly non-overlapping on the oak board', () => {
    const samsa = getDishById('samsa');
    const spots = getPlatedTargets(samsa);
    expect(spots).toHaveLength(4);
    // Exact Blender Samsa max radius is 0.457 * scale 0.78 = 0.356 -> min center distance must exceed 0.72!
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) {
        const dist = Math.hypot(spots[i].x - spots[j].x, spots[i].z - spots[j].z);
        expect(dist).toBeGreaterThan(0.75);
      }
    }
  });

  it('keeps all 5 plated Manty strictly non-overlapping on the ceramic plate', () => {
    const manty = getDishById('manty');
    const spots = getPlatedTargets(manty);
    expect(spots).toHaveLength(5);
    // Exact Blender Manty max radius is 0.311 * 0.94 = 0.292 -> min distance must exceed 0.62!
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) {
        const dist = Math.hypot(spots[i].x - spots[j].x, spots[i].z - spots[j].z);
        expect(dist).toBeGreaterThan(0.66);
      }
    }
  });

  it('keeps bottom-layer Syrniki non-overlapping on skillet and plate', () => {
    const syrniki = getDishById('syrniki');
    const cookSpots = getCookTargets(syrniki);
    for (let i = 0; i < cookSpots.length; i++) {
      for (let j = i + 1; j < cookSpots.length; j++) {
        const dist = Math.hypot(cookSpots[i].x - cookSpots[j].x, cookSpots[i].z - cookSpots[j].z);
        expect(dist).toBeGreaterThan(0.70);
      }
    }
    const platedSpots = getPlatedTargets(syrniki);
    const bottomLayer = platedSpots.filter((p) => p.y < 0.25);
    for (let i = 0; i < bottomLayer.length; i++) {
      for (let j = i + 1; j < bottomLayer.length; j++) {
        const dist = Math.hypot(bottomLayer[i].x - bottomLayer[j].x, bottomLayer[i].z - bottomLayer[j].z);
        expect(dist).toBeGreaterThan(0.68);
      }
    }
  });

  it('keeps outer-ring Pelmeni, Vareniki, and Lagman beef cubes strictly non-overlapping', () => {
    const pelmeniOuter = getPlatedTargets(getDishById('pelmeni')).slice(0, 6);
    for (let i = 0; i < pelmeniOuter.length; i++) {
      for (let j = i + 1; j < pelmeniOuter.length; j++) {
        expect(Math.hypot(pelmeniOuter[i].x - pelmeniOuter[j].x, pelmeniOuter[i].z - pelmeniOuter[j].z)).toBeGreaterThan(0.50);
      }
    }

    const varenikiOuter = getPlatedTargets(getDishById('vareniki')).slice(0, 5);
    for (let i = 0; i < varenikiOuter.length; i++) {
      for (let j = i + 1; j < varenikiOuter.length; j++) {
        expect(Math.hypot(varenikiOuter[i].x - varenikiOuter[j].x, varenikiOuter[i].z - varenikiOuter[j].z)).toBeGreaterThan(0.60);
      }
    }

    const lagmanBeef = getPlatedTargets(getDishById('lagman')).slice(16, 21);
    expect(lagmanBeef).toHaveLength(5);
    for (let i = 0; i < lagmanBeef.length; i++) {
      for (let j = i + 1; j < lagmanBeef.length; j++) {
        expect(Math.hypot(lagmanBeef[i].x - lagmanBeef[j].x, lagmanBeef[i].z - lagmanBeef[j].z)).toBeGreaterThan(0.32);
      }
    }
  });

  it('provides complete 4-step recipes with ingredients, tips, and 3D callouts for all 10 dishes', () => {
    for (const dish of DISHES) {
      expect(dish.recipe.ingredients.length).toBeGreaterThanOrEqual(3);
      expect(dish.recipe.chefTip.length).toBeGreaterThan(20);
      expect(dish.recipe.steps).toHaveLength(4);
      dish.recipe.steps.forEach((step, idx) => {
        expect(step.stepNumber).toBe(idx + 1);
        expect(step.title.length).toBeGreaterThan(5);
        expect(step.instruction.length).toBeGreaterThan(15);
        expect(step.calloutLabel.length).toBeGreaterThan(4);
      });
    }
  });
});
