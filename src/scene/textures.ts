import * as THREE from 'three';
import { formatTenge, type DishProduct } from '../data/products';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return [c, ctx];
}

/**
 * Bright sunlit travertine / cream marble countertop texture with subtle natural veining.
 */
export function createSunlitMarbleTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rand = mulberry32(1402);

  ctx.fillStyle = '#F3ECE0';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 120; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 24 + rand() * 88;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(214, 196, 172, 0.24)' : 'rgba(255, 253, 248, 0.34)');
    g.addColorStop(1, 'rgba(243, 236, 224, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (let i = 0; i < 24; i++) {
    ctx.strokeStyle = 'rgba(176, 152, 124, 0.26)';
    ctx.lineWidth = 0.7 + rand() * 1.9;
    ctx.beginPath();
    let x = rand() * S;
    let y = rand() * S;
    ctx.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += (rand() - 0.3) * 70;
      y += (rand() - 0.5) * 40;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 1400; i++) {
    const x = rand() * S;
    const y = rand() * S;
    ctx.fillStyle = 'rgba(164, 142, 118, 0.14)';
    ctx.fillRect(x, y, 1.5, 1.5);
    const b = 114 + Math.floor(rand() * 28);
    bctx.fillStyle = `rgb(${b},${b},${b})`;
    bctx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);
  return { map, bumpMap };
}

/**
 * Rich, natural warm walnut-oak dining table texture (organic wood grain & subtle plank joints,
 * ZERO flat zebra stripes -> makes white stoneware plates and golden foods POP with editorial contrast!).
 */
export function createHoneyOakTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 1024;
  const [c, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rand = mulberry32(7339);

  ctx.fillStyle = '#7E4F28';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  const plankCount = 5;
  const plankH = S / plankCount;

  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const toneShift = (rand() - 0.5) * 20;
    const grad = ctx.createLinearGradient(0, y0, S, y0 + plankH);
    grad.addColorStop(0, `rgb(${122 + toneShift}, ${76 + toneShift * 0.72}, ${38 + toneShift * 0.45})`);
    grad.addColorStop(0.5, `rgb(${136 + toneShift}, ${88 + toneShift * 0.72}, ${46 + toneShift * 0.45})`);
    grad.addColorStop(1, `rgb(${116 + toneShift}, ${72 + toneShift * 0.72}, ${35 + toneShift * 0.45})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, y0, S, plankH);

    // Organic soft oak cathedral grain clouds & pores (never repetitive sharp lines!)
    const knotX = (0.18 + rand() * 0.64) * S;
    const knotY = y0 + (0.28 + rand() * 0.44) * plankH;

    for (let i = 0; i < 95; i++) {
      const yy = y0 + rand() * plankH;
      const dark = rand() > 0.38;
      ctx.strokeStyle = dark ? 'rgba(54, 28, 10, 0.14)' : 'rgba(182, 130, 74, 0.12)';
      ctx.lineWidth = 1.2 + rand() * 4.5;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      for (let x = 24; x <= S; x += 24) {
        const dx = (x - knotX) / 140;
        const dy = (yy - knotY) / 48;
        const deflect = Math.exp(-(dx * dx + dy * dy)) * (yy > knotY ? 10 : -10);
        const wave = Math.sin(x * 0.008 + i * 0.7 + p * 2.1) * 3.8 + deflect;
        ctx.lineTo(x, yy + wave);
      }
      ctx.stroke();

      bctx.strokeStyle = dark ? 'rgba(98,98,98,0.16)' : 'rgba(154,154,154,0.14)';
      bctx.lineWidth = 1.4;
      bctx.beginPath();
      bctx.moveTo(0, yy);
      bctx.lineTo(S, yy);
      bctx.stroke();
    }

    // Subtle oak medullary micro-pores
    for (let k = 0; k < 550; k++) {
      const px = rand() * S;
      const py = y0 + rand() * plankH;
      const len = 6 + rand() * 18;
      ctx.fillStyle = 'rgba(48, 24, 8, 0.16)';
      ctx.fillRect(px, py, len, 1.1);
      bctx.fillStyle = 'rgba(72, 72, 72, 0.24)';
      bctx.fillRect(px, py, len, 1.2);
    }

    // Subtle V-bevel plank seam
    ctx.fillStyle = 'rgba(38, 18, 6, 0.48)';
    ctx.fillRect(0, y0, S, 2.2);
    ctx.fillStyle = 'rgba(188, 136, 78, 0.18)';
    ctx.fillRect(0, y0 + 2.2, S, 1.6);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.6, 1.6);
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.6, 1.6);
  return { map, bumpMap };
}

/**
 * Sunlit warm plaster kitchen backdrop wall with soft morning window light & gentle vignette
 * (eliminates the dead flat uniform grey wall!).
 */
export function createSunlitWallTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const [c, ctx] = makeCanvas(W, H);
  const rand = mulberry32(9201);

  // Warm sunlit morning kitchen plaster gradient (bright golden window glow from left!)
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#FFF6E8');
  g.addColorStop(0.45, '#EFE2CE');
  g.addColorStop(1, '#D7C3A8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Soft diagonal sunlit window light shafts across the kitchen backsplash
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const sx = 120 + i * 260;
    const shaft = ctx.createLinearGradient(sx, 0, sx + 180, H);
    shaft.addColorStop(0, 'rgba(255, 248, 232, 0.26)');
    shaft.addColorStop(0.6, 'rgba(255, 240, 210, 0.10)');
    shaft.addColorStop(1, 'rgba(255, 240, 210, 0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 135, 0);
    ctx.lineTo(sx + 310, H);
    ctx.lineTo(sx + 165, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle artisan limewash / ceramic subway tile hints in lower kitchen backsplash
  ctx.strokeStyle = 'rgba(182, 160, 134, 0.14)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 5; row++) {
    const y = H * 0.56 + row * 44;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
    const offset = (row % 2) * 58;
    for (let x = offset; x < W; x += 116) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 44);
      ctx.stroke();
    }
  }

  // Gentle plaster micro-texture
  for (let i = 0; i < 2400; i++) {
    const x = rand() * W;
    const y = rand() * H;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,252,245,0.16)' : 'rgba(148,122,94,0.08)';
    ctx.fillRect(x, y, 2.2, 2.2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Woven natural beige-cream Kazakh table runner texture under plates for instant food contrast!
 */
export function createWovenPlacematTexture(): THREE.CanvasTexture {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  ctx.fillStyle = '#D9C7AC';
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(138, 108, 76, 0.18)' : 'rgba(255, 250, 240, 0.16)';
    ctx.fillRect(0, y, S, 3);
  }
  for (let x = 0; x < S; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(118, 90, 62, 0.14)' : 'rgba(255, 248, 236, 0.12)';
    ctx.fillRect(x, 0, 3, S);
  }
  // Subtle crimson-gold stitched border stripe
  ctx.strokeStyle = 'rgba(176, 46, 36, 0.42)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, S - 20, S - 20);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft radial contact shadow disc texture baked onto canvas (ZERO runtime shadow cost!).
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const S = 128;
  const [c, ctx] = makeCanvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 8, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(32, 16, 4, 0.54)');
  g.addColorStop(0.55, 'rgba(38, 20, 6, 0.24)');
  g.addColorStop(1, 'rgba(38, 20, 6, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCeramicSpeckleTexture(baseHex = '#FAF5EC'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const rand = mulberry32(31415);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.28 ? 'rgba(116, 86, 58, 0.22)' : 'rgba(196, 158, 108, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, 0.4 + rand() * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Rich fibrous roasted-beef seared texture for individual Lagman beef cubes!
 */
export function createSearedBeefTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rand = mulberry32(5512);

  ctx.fillStyle = '#6A3016';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  // Fibrous braised meat grain & warm savory browned crust patches
  for (let i = 0; i < 160; i++) {
    const y = rand() * S;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(46, 18, 8, 0.44)' : 'rgba(156, 86, 42, 0.40)';
    ctx.lineWidth = 1.0 + rand() * 2.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 16; x <= S; x += 16) {
      ctx.lineTo(x, y + Math.sin(x * 0.06 + i) * 3.5);
    }
    ctx.stroke();

    bctx.strokeStyle = rand() > 0.5 ? 'rgba(42,42,42,0.45)' : 'rgba(212,212,212,0.40)';
    bctx.lineWidth = 1.5;
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(S, y);
    bctx.stroke();
  }
  for (let i = 0; i < 90; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 4 + rand() * 14;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rand() > 0.4 ? 'rgba(42, 16, 6, 0.48)' : 'rgba(176, 102, 50, 0.36)');
    g.addColorStop(1, 'rgba(106, 48, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/**
 * HIGH-CONTRAST PHOTO-INSPIRED RAW -> COOKED PBR SURFACE TEXTURES FOR 3D FOOD!
 * Uses 1024px on desktop and 512px on mobile for razor-sharp detail with ZERO mobile lag.
 */
export function createFoodCookTextures(dish: DishProduct): {
  rawMap: THREE.CanvasTexture;
  cookedMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const S = typeof window !== 'undefined' && window.innerWidth <= 768 ? 512 : 1024;
  const scale = S / 512;
  const [rc, rctx] = makeCanvas(S, S);
  const [cc, cctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rand = mulberry32(dish.id.charCodeAt(0) * 131 + dish.price);

  // ---- 1. RAW FROZEN TEXTURE (distinct matte frosty flour-dusted pale dough!) ----
  rctx.fillStyle = dish.id === 'samsa' || dish.id === 'testo-sloenoe' ? '#F5ECD8' : '#F6F3EB';
  rctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 2000; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = (1 + rand() * 8) * scale;
    rctx.fillStyle = rand() > 0.32 ? 'rgba(255,255,255,0.34)' : 'rgba(218,208,190,0.22)';
    rctx.beginPath();
    rctx.arc(x, y, rad, 0, Math.PI * 2);
    rctx.fill();
  }

  // ---- 2. COOKED HIGH-CONTRAST APPETIZING TEXTURE ----
  if (dish.id === 'syrniki') {
    // Authentic warm golden-caramel pan-seared syrnik crust (rich honey-chestnut gold, ZERO red tint!)
    cctx.fillStyle = '#E0AF5C';
    cctx.fillRect(0, 0, S, S);
    const gCenter = cctx.createRadialGradient(S / 2, S / 2, 16 * scale, S / 2, S / 2, S * 0.48);
    gCenter.addColorStop(0, '#7A4212');
    gCenter.addColorStop(0.45, '#AF6820');
    gCenter.addColorStop(0.74, '#D6953B');
    gCenter.addColorStop(0.90, '#EAC172');
    gCenter.addColorStop(1, '#F3D99C');
    cctx.fillStyle = gCenter;
    cctx.fillRect(0, 0, S, S);

    for (let i = 0; i < 650; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * S * 0.44;
      const x = S / 2 + Math.cos(ang) * dist;
      const y = S / 2 + Math.sin(ang) * dist;
      const r = (3.5 + rand() * 19) * scale;
      const g = cctx.createRadialGradient(x, y, 1, x, y, r);
      const dark = rand() > 0.34;
      g.addColorStop(0, dark ? 'rgba(98, 52, 14, 0.55)' : 'rgba(246, 200, 108, 0.48)');
      g.addColorStop(1, 'rgba(182, 114, 38, 0)');
      cctx.fillStyle = g;
      cctx.fillRect(x - r, y - r, r * 2, r * 2);

      bctx.fillStyle = dark ? 'rgba(42,42,42,0.44)' : 'rgba(220,220,220,0.42)';
      bctx.beginPath();
      bctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
      bctx.fill();
    }

    // Delicate powdered-sugar snow dusting around outer crown ring!
    for (let i = 0; i < 520; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = (0.26 + rand() * 0.19) * S;
      const x = S / 2 + Math.cos(ang) * dist;
      const y = S / 2 + Math.sin(ang) * dist;
      cctx.fillStyle = `rgba(255, 253, 248, ${0.26 + rand() * 0.42})`;
      cctx.beginPath();
      cctx.arc(x, y, (0.9 + rand() * 2.2) * scale, 0, Math.PI * 2);
      cctx.fill();
    }
  } else if (dish.id === 'samsa' || dish.id === 'testo-sloenoe' || dish.id === 'testo-pizza') {
    // Rich bakery egg-washed golden-amber flaky puff pastry (warm honey-chestnut gold, ZERO red tint!)
    cctx.fillStyle = '#C67E2A';
    cctx.fillRect(0, 0, S, S);
    const gDome = cctx.createRadialGradient(S / 2, S / 2, 14 * scale, S / 2, S / 2, S * 0.52);
    gDome.addColorStop(0, '#8A4C16');
    gDome.addColorStop(0.48, '#BF7524');
    gDome.addColorStop(0.78, '#DFA044');
    gDome.addColorStop(1, '#F0C778');
    cctx.fillStyle = gDome;
    cctx.fillRect(0, 0, S, S);

    for (let i = 0; i < 740; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const r = (4 + rand() * 22) * scale;
      const g = cctx.createRadialGradient(x, y, 1, x, y, r);
      const dark = rand() > 0.38;
      g.addColorStop(0, dark ? 'rgba(116, 62, 16, 0.46)' : 'rgba(250, 210, 126, 0.42)');
      g.addColorStop(1, 'rgba(196, 122, 38, 0)');
      cctx.fillStyle = g;
      cctx.fillRect(x - r, y - r, r * 2, r * 2);

      bctx.strokeStyle = dark ? 'rgba(38,38,38,0.46)' : 'rgba(228,228,228,0.38)';
      bctx.lineWidth = 1.8 * scale;
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.lineTo(x + (rand() - 0.5) * 28 * scale, y + (rand() - 0.5) * 18 * scale);
      bctx.stroke();
    }
  } else if (dish.id === 'lagman') {
    // Glossy hand-pulled egg-wheat noodles kissed with vibrant ruby-orange spiced lagman chili oil!
    cctx.fillStyle = '#E4B254';
    cctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const r = (6 + rand() * 24) * scale;
      const g = cctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, rand() > 0.42 ? 'rgba(186, 46, 10, 0.44)' : 'rgba(246, 188, 72, 0.42)');
      g.addColorStop(1, 'rgba(220, 152, 54, 0)');
      cctx.fillStyle = g;
      cctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  } else {
    // PELMENI, MANTY, VARENIKI, ZHAYMA:
    // Warm luminous butter-brushed steamed egg dough (creamy ivory-gold, NEVER sickly mustard-yellow!),
    // with appetizing warm translucent filling glow in the center belly, golden butter puddles,
    // handmade dough micro-pores, and freshly cracked black pepper specks!
    cctx.fillStyle = '#EEDBA8';
    cctx.fillRect(0, 0, S, S);

    // Subtle translucent savory meat/filling warmth showing through thin steamed dough center!
    const gFill = cctx.createRadialGradient(S / 2, S / 2, 12 * scale, S / 2, S / 2, S * 0.44);
    gFill.addColorStop(0, 'rgba(164, 118, 66, 0.52)');
    gFill.addColorStop(0.52, 'rgba(212, 174, 112, 0.34)');
    gFill.addColorStop(1, 'rgba(245, 229, 186, 0)');
    cctx.fillStyle = gFill;
    cctx.fillRect(0, 0, S, S);

    // Warm golden melted-butter sheen ribbons & organic handmade wheat dough mottling
    for (let i = 0; i < 460; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const r = (5 + rand() * 22) * scale;
      const g = cctx.createRadialGradient(x, y, 1, x, y, r);
      const isButter = rand() > 0.45;
      g.addColorStop(0, isButter ? 'rgba(242, 192, 56, 0.36)' : 'rgba(174, 134, 82, 0.24)');
      g.addColorStop(1, 'rgba(238, 219, 168, 0)');
      cctx.fillStyle = g;
      cctx.fillRect(x - r, y - r, r * 2, r * 2);

      bctx.fillStyle = isButter ? 'rgba(176,176,176,0.22)' : 'rgba(84,84,84,0.22)';
      bctx.beginPath();
      bctx.arc(x, y, r * 0.38, 0, Math.PI * 2);
      bctx.fill();
    }

    // Crisp freshly cracked black pepper & micro herb flecks on pelmeni & manty!
    if (dish.id === 'pelmeni' || dish.id === 'manty') {
      for (let i = 0; i < 160; i++) {
        const x = rand() * S;
        const y = rand() * S;
        const isPepper = rand() > 0.24;
        cctx.fillStyle = isPepper ? 'rgba(28, 18, 10, 0.85)' : 'rgba(22, 112, 26, 0.82)';
        cctx.beginPath();
        cctx.arc(x, y, (0.9 + rand() * 1.6) * scale, 0, Math.PI * 2);
        cctx.fill();
      }
    }
  }

  const rawMap = new THREE.CanvasTexture(rc);
  rawMap.colorSpace = THREE.SRGBColorSpace;
  rawMap.wrapS = rawMap.wrapT = THREE.RepeatWrapping;
  rawMap.anisotropy = 4;

  const cookedMap = new THREE.CanvasTexture(cc);
  cookedMap.colorSpace = THREE.SRGBColorSpace;
  cookedMap.wrapS = cookedMap.wrapT = THREE.RepeatWrapping;
  cookedMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { rawMap, cookedMap, bumpMap };
}

/**
 * AUTHENTIC FULL-BLEED @AINUSHAA.KZ COMMERCIAL RETAIL FOIL PACKAGING ARTWORK!
 * Directly modeled on the real Instagram franchise/catalog packages:
 *   - Vibrant color-coded top/bottom foil header & footer with Kazakh ornamental wave trim
 *   - Edge-to-edge appetizing dish photograph in the top half
 *   - Iconic crimson-red oval 'АЙНУША · ммм... дәмді' logo with white halo & wheat stalk
 *   - Clean white/cream retail center band with bold KZ + RU product title
 *   - Official green QMDB Halal medallion + bold crimson weight/count pill badge!
 */
export function createAinushaPouchTexture(
  dish: DishProduct,
  dishPhoto?: HTMLImageElement | null,
): THREE.CanvasTexture {
  const W = 1024;
  const H = 1280;
  const [c, ctx] = makeCanvas(W, H);

  const isLightCenter =
    dish.id === 'pelmeni' ||
    dish.id === 'manty' ||
    dish.id === 'syrniki' ||
    dish.id === 'vareniki' ||
    dish.id === 'samsa' ||
    dish.id === 'testo-manty';

  // 1. Vibrant Glossy Full-Bleed Base Foil Gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, dish.pouchColorHex);
  bg.addColorStop(0.55, dish.pouchColorHex);
  bg.addColorStop(1, '#101420');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Diagonal glossy foil sheen highlight across upper corner
  const gloss = ctx.createLinearGradient(0, 0, W * 0.7, H * 0.45);
  gloss.addColorStop(0, 'rgba(255,255,255,0.22)');
  gloss.addColorStop(0.45, 'rgba(255,255,255,0.03)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss;
  ctx.fillRect(0, 0, W, H);

  // Subtle top diagonal gold accent corner (like real Ainusha dough packs!)
  if (!isLightCenter) {
    ctx.fillStyle = dish.pouchAccentHex;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W * 0.42, 0);
    ctx.lineTo(0, H * 0.24);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Top Rich Food Photography Showcase Window (fills top 44% of glossy pack!)
  const photoTop = 36;
  const photoH = isLightCenter ? 470 : 510;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(44, photoTop, W - 88, photoH, 42);
  ctx.clip();
  if (dishPhoto && dishPhoto.complete && dishPhoto.naturalWidth > 0) {
    // Crop tightly onto the appetizing cooked dish in the lower-left foreground (no nested pouch!)
    const sx = dishPhoto.naturalWidth * 0.04;
    const sy = dishPhoto.naturalHeight * 0.44;
    const sw = dishPhoto.naturalWidth * 0.72;
    const sh = dishPhoto.naturalHeight * 0.54;
    const scale = Math.max((W - 88) / sw, photoH / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    ctx.drawImage(dishPhoto, sx, sy, sw, sh, 44 + (W - 88 - dw) / 2, photoTop + (photoH - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = '#FFF3DF';
    ctx.fillRect(44, photoTop, W - 88, photoH);
  }
  // Subtle warm inner vignette on photo edges
  const pv = ctx.createLinearGradient(0, photoTop, 0, photoTop + photoH);
  pv.addColorStop(0, 'rgba(0,0,0,0.06)');
  pv.addColorStop(0.75, 'rgba(0,0,0,0)');
  pv.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = pv;
  ctx.fillRect(44, photoTop, W - 88, photoH);
  ctx.restore();

  // Golden border frame around dish photo
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.85)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(44, photoTop, W - 88, photoH, 42);
  ctx.stroke();

  // 3. Clean Bright White/Cream Lower-Middle Retail Body (matches real @ainushaa.kz packs!)
  if (isLightCenter) {
    ctx.fillStyle = dish.pouchWindowBgHex;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.quadraticCurveTo(W / 2, 466, W, 520);
    ctx.lineTo(W, 1085);
    ctx.quadraticCurveTo(W / 2, 1135, 0, 1085);
    ctx.closePath();
    ctx.fill();

    // Golden wave divider ribbons above & below white center
    ctx.strokeStyle = '#E8B84B';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.quadraticCurveTo(W / 2, 466, W, 520);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 1085);
    ctx.quadraticCurveTo(W / 2, 1135, W, 1085);
    ctx.stroke();
  } else {
    // Rich color-coded bottom gold curve band for dough/lagman packs
    ctx.fillStyle = 'rgba(18, 12, 8, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0, 1080);
    ctx.quadraticCurveTo(W / 2, 1030, W, 1080);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
  }

  // 4. Iconic Crimson-Red Oval 'АЙНУША · ммм... дәмді' Logo overlapping photo seam!
  const lx = W / 2;
  const ly = 515;
  ctx.save();
  ctx.shadowColor = 'rgba(24, 12, 6, 0.34)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 314, 116, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#D61F26';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 294, 98, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden wheat ear arc above АЙНУША
  ctx.fillStyle = '#FBE18A';
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.ellipse(lx + i * 16, ly - 58 + Math.abs(i) * 1.4, 7.5, 3.6, i * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '800 84px "Manrope", "Golos Text", sans-serif';
  ctx.fillText('АЙНУША', lx, ly + 22);
  ctx.font = '600 italic 31px "Cormorant Garamond", Georgia, serif';
  ctx.fillStyle = '#FFF5D6';
  ctx.fillText('ммм... дәмді', lx, ly + 66);

  // 5. Bold High-Contrast Bilingual Product Name
  const titleColor = isLightCenter ? dish.pouchColorHex : '#FFFFFF';
  const subColor = isLightCenter ? '#2A1B12' : '#FFF4D4';
  ctx.fillStyle = titleColor;
  ctx.font = '800 72px "Manrope", sans-serif';
  ctx.fillText(dish.shortName.toUpperCase(), W / 2, 742);

  ctx.fillStyle = subColor;
  ctx.font = '700 36px "Manrope", sans-serif';
  ctx.fillText(dish.kzName, W / 2, 804);

  // Short appetizing subtitle
  ctx.fillStyle = isLightCenter ? '#5D4A3D' : 'rgba(255,250,240,0.92)';
  ctx.font = '600 28px "Manrope", sans-serif';
  ctx.fillText(`${dish.cookMethodLabel} · ${dish.cookTime}`, W / 2, 862);

  // 6. Left: Official Green QMDB HALAL Medallion Seal
  const hx = 200;
  const hy = 985;
  ctx.fillStyle = '#1E8238';
  ctx.beginPath();
  ctx.arc(hx, hy, 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(hx, hy, 68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 26px "Manrope", sans-serif';
  ctx.fillText('HALAL', hx, hy - 4);
  ctx.font = '700 18px "Manrope", sans-serif';
  ctx.fillText('QMDB 100%', hx, hy + 26);

  // 7. Right: Iconic Red/Gold Weight & Pieces Retail Badge (matching Instagram poster!)
  ctx.fillStyle = '#D61F26';
  ctx.beginPath();
  ctx.roundRect(W - 430, 922, 355, 126, 36);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 46px "Manrope", sans-serif';
  ctx.fillText(dish.weight, W - 252, 982);
  ctx.fillStyle = '#FFE8A0';
  ctx.font = '700 26px "Manrope", sans-serif';
  ctx.fillText(dish.piecesNote, W - 252, 1024);

  // 8. Bottom Authentic Footer Strip (City + Price)
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Manrope", sans-serif';
  ctx.fillText(`Орал · @ainushaa.kz · ${formatTenge(dish.price)}`, W / 2, 1212);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rich, deeply glossy spiced Uyghur lagman ruby broth texture (organic chili-oil sheen, NO cartoon dots!).
 */
export function createLagmanBrothTexture(): THREE.CanvasTexture {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const rand = mulberry32(8842);

  const gBase = ctx.createRadialGradient(S / 2, S / 2, 18, S / 2, S / 2, S * 0.5);
  gBase.addColorStop(0, '#4E0B02');
  gBase.addColorStop(0.55, '#7A1604');
  gBase.addColorStop(0.88, '#A42608');
  gBase.addColorStop(1, '#BC340C');
  ctx.fillStyle = gBase;
  ctx.fillRect(0, 0, S, S);

  // Organic swirling paprika chili-oil currents (soft radial glows, NOT flat polka dots!)
  for (let i = 0; i < 180; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 8 + rand() * 34;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rand() > 0.35 ? 'rgba(210, 68, 12, 0.28)' : 'rgba(246, 152, 34, 0.20)');
    g.addColorStop(1, 'rgba(122, 22, 4, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Fine crushed garlic, pepper & tomato pulp flecks
  for (let i = 0; i < 220; i++) {
    const x = rand() * S;
    const y = rand() * S;
    ctx.fillStyle = rand() > 0.3 ? 'rgba(42, 8, 2, 0.45)' : 'rgba(24, 98, 22, 0.48)';
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + rand() * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
