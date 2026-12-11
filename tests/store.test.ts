import { describe, expect, it } from 'vitest';
import {
  addCartItem,
  buildWhatsAppOrderText,
  buildWhatsAppOrderUrl,
  computeCartSummary,
  formatTenge,
  updateCartQty,
} from '../src/data/cart';
import { DISHES, EXTRA_CATALOG, getDishById } from '../src/data/products';
import { solveLeaderLayout } from '../src/scene/leaderLayout';
import { parseUrlState } from '../src/scene/urlState';

describe('Ainusha catalog & cart logic', () => {
  it('contains all 6 flagship 3D dishes covering 5 cooking methods + 4 extra dough items', () => {
    expect(DISHES).toHaveLength(6);
    expect(EXTRA_CATALOG).toHaveLength(4);
    const methods = new Set(DISHES.map((d) => d.cookMethod));
    expect(methods).toEqual(new Set(['boil', 'steam', 'skillet', 'hearth', 'kazan']));
    expect(getDishById('unknown-id').id).toBe('pelmeni');
  });

  it('formats tenge amounts cleanly with space separators', () => {
    expect(formatTenge(0)).toBe('0 ₸');
    expect(formatTenge(950)).toBe('950 ₸');
    expect(formatTenge(2200)).toBe('2 200 ₸');
    expect(formatTenge(10000)).toBe('10 000 ₸');
  });

  it('tracks add, increment, decrement to zero, and free-delivery threshold at 10 000 ₸', () => {
    let items = addCartItem([], { id: 'pelmeni', name: 'Пельмени домашние', weight: '500 г', price: 2200 }, 2);
    expect(computeCartSummary(items)).toMatchObject({
      subtotal: 4400,
      count: 2,
      remainingForFree: 5600,
      isFreeDelivery: false,
    });

    items = addCartItem(items, { id: 'manty', name: 'Манты ручной лепки', weight: '600 г', price: 2600 }, 3);
    expect(computeCartSummary(items)).toMatchObject({
      subtotal: 12200,
      count: 5,
      remainingForFree: 0,
      isFreeDelivery: true,
      progress: 1,
    });

    items = updateCartQty(items, 'pelmeni', 0);
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe('manty');
  });

  it('builds valid encoded WhatsApp order URL with customer details & special characters', () => {
    const items = addCartItem([], { id: 'syrniki', name: 'Сырники творожные', weight: '12 шт', price: 1700 }, 6);
    const text = buildWhatsAppOrderText(items, {
      name: 'Айгуль',
      phone: '+7 701 555-12-34',
      address: 'мкр. Северо-Восток-2, д. 15/3, кв. 42 & домофон #42',
      comment: 'Позвонить за 15 мин',
    });
    expect(text).toContain('Сырники творожные');
    expect(text).toContain('10 200 ₸');
    expect(text).toContain('Бесплатно');
    const url = buildWhatsAppOrderUrl(items, {
      name: 'Айгуль',
      phone: '+7 701 555-12-34',
      address: 'д. 15/3 & #42',
      comment: '',
    });
    expect(url.startsWith('https://wa.me/77779889101?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1])).toContain('д. 15/3 & #42');
  });
});

describe('Leader-line column layout solver', () => {
  it('separates overlapping labels vertically, keeps them in bounds, and hides behind-camera anchors', () => {
    const placed = solveLeaderLayout(
      [
        { id: 'a', label: 'A', note: '', side: 'right', screenX: 800, screenY: 300, ndcZ: 0.4 },
        { id: 'b', label: 'B', note: '', side: 'right', screenX: 810, screenY: 305, ndcZ: 0.5 },
        { id: 'c', label: 'C', note: '', side: 'right', screenX: 820, screenY: 310, ndcZ: 0.6 },
        { id: 'behind', label: 'Hidden', note: '', side: 'left', screenX: 400, screenY: 400, ndcZ: 1.25 },
      ],
      { width: 1440, height: 900, minGap: 74, topMargin: 100, bottomMargin: 180 },
    );

    expect(placed.find((p) => p.id === 'behind')).toBeUndefined();
    const right = placed.filter((p) => p.side === 'right');
    expect(right).toHaveLength(3);
    expect(right[1].labelY - right[0].labelY).toBeGreaterThanOrEqual(74);
    expect(right[2].labelY - right[1].labelY).toBeGreaterThanOrEqual(74);
    expect(right[2].labelY).toBeLessThanOrEqual(900 - 180);
  });
});

describe('URL deep-link state parser', () => {
  it('parses valid dish, stage, reduced flag and safely falls back on garbage values', () => {
    expect(parseUrlState('?dish=syrniki&stage=plated&reduced=1&cart=1')).toEqual({
      dish: 'syrniki',
      stage: 'plated',
      autoPlay: false,
      reducedMotionOverride: true,
      openCart: true,
      openCatalog: false,
    });

    expect(parseUrlState('?dish=nonexistent&stage=bogus')).toEqual({
      dish: 'pelmeni',
      stage: 'pack',
      autoPlay: false,
      reducedMotionOverride: null,
      openCart: false,
      openCatalog: false,
    });
  });
});
