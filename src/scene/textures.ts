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
 * Bright sunlit travertine / cream marble countertop texture (NO dark gloomy stone!).
 */
export function createSunlitMarbleTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(1402);

  ctx.fillStyle = '#F2EBE0';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Soft warm travertine clouds
  for (let i = 0; i < 110; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 24 + rand() * 88;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(222, 206, 184, 0.24)' : 'rgba(255, 252, 246, 0.30)');
    g.addColorStop(1, 'rgba(242, 235, 224, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Delicate warm gold-taupe marble veins
  for (let i = 0; i < 22; i++) {
    ctx.strokeStyle = 'rgba(186, 166, 140, 0.24)';
    ctx.lineWidth = 0.8 + rand() * 1.8;
    ctx.beginPath();
    let x = rand() * 512;
    let y = rand() * 512;
    ctx.moveTo(x, y);
    for (let s = 0; s < 7; s++) {
      x += (rand() - 0.3) * 72;
      y += (rand() - 0.5) * 42;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Subtle natural stone micro-pores
  for (let i = 0; i < 1400; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle = 'rgba(170, 152, 128, 0.14)';
    ctx.fillRect(x, y, 1.5, 1.5);
    const b = 112 + Math.floor(rand() * 32);
    bctx.fillStyle = `rgb(${b},${b},${b})`;
    bctx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);

  return { map, bumpMap };
}

/**
 * Bright warm sunlit honey-oak wood table texture!
 */
export function createHoneyOakTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(7339);

  ctx.fillStyle = '#A6703B';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  const plankCount = 4;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const shift = (rand() - 0.5) * 16;
    ctx.fillStyle = `rgb(${168 + shift}, ${114 + shift * 0.75}, ${62 + shift * 0.45})`;
    ctx.fillRect(0, y0, 512, plankH);

    for (let i = 0; i < 180; i++) {
      const yy = y0 + rand() * plankH;
      const dark = rand() > 0.36;
      ctx.strokeStyle = dark ? 'rgba(92, 48, 16, 0.30)' : 'rgba(220, 174, 114, 0.22)';
      ctx.lineWidth = 0.8 + rand() * 2.1;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      for (let x = 32; x <= 512; x += 32) {
        ctx.lineTo(x, yy + Math.sin(x * 0.012 + i * 0.5 + p) * 2.2);
      }
      ctx.stroke();

      bctx.strokeStyle = dark ? 'rgba(80,80,80,0.22)' : 'rgba(175,175,175,0.20)';
      bctx.lineWidth = 1.1;
      bctx.beginPath();
      bctx.moveTo(0, yy);
      bctx.lineTo(512, yy);
      bctx.stroke();
    }

    ctx.fillStyle = 'rgba(105, 62, 26, 0.45)';
    ctx.fillRect(0, y0, 512, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { map, bumpMap };
}

export function createKraftTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(4211);

  ctx.fillStyle = '#D8B98E';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 3 + rand() * 14;
    const ang = rand() * Math.PI * 2;
    const dark = rand() > 0.45;
    ctx.strokeStyle = dark ? 'rgba(128, 92, 56, 0.14)' : 'rgba(255, 242, 222, 0.16)';
    ctx.lineWidth = 0.6 + rand() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    bctx.strokeStyle = dark ? 'rgba(55,55,55,0.16)' : 'rgba(205,205,205,0.16)';
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  return { map, bumpMap };
}

export function createCeramicSpeckleTexture(baseHex = '#F6F0E6'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const rand = mulberry32(31415);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 720; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.25 ? 'rgba(116, 88, 62, 0.24)' : 'rgba(195, 160, 112, 0.20)';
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
 * Generates RICH, HIGH-RES PHOTO-INSPIRED RAW & COOKED SURFACE TEXTURES for 3D food models
 * so that during cooking, food visibly transforms from frosty pale flour-dusted raw dough
 * into vibrant caramelized golden crusts, glistening buttered dough with herbs/pepper, and crispy flaky puff pastry!
 */
export function createFoodCookTextures(dish: DishProduct): {
  rawMap: THREE.CanvasTexture;
  cookedMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const S = 512;
  const [rc, rctx] = makeCanvas(S, S);
  const [cc, cctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rand = mulberry32(dish.id.charCodeAt(0) * 131 + dish.price);

  // ---- RAW FROZEN TEXTURE (pale frosty flour-dusted raw dough) ----
  rctx.fillStyle = dish.id === 'samsa' || dish.id === 'testo-sloenoe' ? '#F2E7CF' : '#F4F1E8';
  rctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  // Powdery matte white flour & frost crystal flecks
  for (let i = 0; i < 1800; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 1 + rand() * 9;
    rctx.fillStyle = rand() > 0.35 ? 'rgba(255,255,255,0.28)' : 'rgba(222,214,198,0.18)';
    rctx.beginPath();
    rctx.arc(x, y, rad, 0, Math.PI * 2);
    rctx.fill();
  }

  // ---- COOKED APPETIZING TEXTURE (vivid golden / caramelized / buttered / seared!) ----
  if (dish.id === 'syrniki') {
    // Rich golden pan-seared Maillard crust with irregular crispy dark-caramel sear patches!
    cctx.fillStyle = '#CE8428';
    cctx.fillRect(0, 0, S, S);
    const gCenter = cctx.createRadialGradient(S / 2, S / 2, 18, S / 2, S / 2, S * 0.46);
    gCenter.addColorStop(0, '#5E1E04');
    gCenter.addColorStop(0.55, '#9A3D0A');
    gCenter.addColorStop(0.82, '#C86E16');
    gCenter.addColorStop(1, '#E2A442');
    cctx.fillStyle = gCenter;
    cctx.fillRect(0, 0, S, S);

    // Organic blistered skillet sear mottling + tiny golden crust bubbles
    for (let i = 0; i < 520; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * S * 0.44;
      const x = S / 2 + Math.cos(ang) * dist;
      const y = S / 2 + Math.sin(ang) * dist;
      const r = 4 + rand() * 22;
      const g = cctx.createRadialGradient(x, y, 1, x, y, r);
      const dark = rand() > 0.34;
      g.addColorStop(0, dark ? 'rgba(76, 22, 2, 0.58)' : 'rgba(232, 160, 52, 0.45)');
      g.addColorStop(1, 'rgba(150, 62, 12, 0)');
      cctx.fillStyle = g;
      cctx.fillRect(x - r, y - r, r * 2, r * 2);

      bctx.fillStyle = dark ? 'rgba(42,42,42,0.42)' : 'rgba(220,220,220,0.40)';
      bctx.beginPath();
      bctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
      bctx.fill();
    }
  } else if (dish.id === 'samsa' || dish.id === 'testo-sloenoe' || dish.id === 'testo-pizza') {
    // Rich egg-washed golden-amber flaky baked puff pastry with crisp dark-toasted blisters!
    cctx.fillStyle = '#B85C12';
    cctx.fillRect(0, 0, S, S);
    const gDome = cctx.createRadialGradient(S / 2, S / 2, 16, S / 2, S / 2, S * 0.52);
    gDome.addColorStop(0, '#7E3006');
    gDome.addColorStop(0.55, '#B65B12');
    gDome.addColorStop(0.86, '#D48224');
    gDome.addColorStop(1, '#E2A84A');
    cctx.fillStyle = gDome;
    cctx.fillRect(0, 0, S, S);

    // Flaky blister ridges & toasted golden streaks
    for (let i = 0; i < 680; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const r = 5 + rand() * 24;
      const g = cctx.createRadialGradient(x, y, 1, x, y, r);
      const dark = rand() > 0.40;
      g.addColorStop(0, dark ? 'rgba(98, 34, 4, 0.48)' : 'rgba(244, 186, 84, 0.38)');
      g.addColorStop(1, 'rgba(182, 92, 18, 0)');
      cctx.fillStyle = g;
      cctx.fillRect(x - r, y - r, r * 2, r * 2);

      // Subtle flaky cracks in bump map
      bctx.strokeStyle = dark ? 'rgba(36,36,36,0.42)' : 'rgba(225,225,225,0.34)';
      bctx.lineWidth = 1.6;
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.lineTo(x + (rand() - 0.5) * 26, y + (rand() - 0.5) * 18);
      bctx.stroke();
    }
  } else if (dish.id === 'lagman') {
    // Rich warm golden-red spiced oil-glazed pulled noodles!
    cctx.fillStyle = '#C96D18';
    cctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 460; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const r = 8 + rand() * 26;
      const g = cctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, rand() > 0.38 ? 'rgba(162, 34, 8, 0.48)' : 'rgba(232, 152, 34, 0.40)');
      g.addColorStop(1, 'rgba(196, 102, 24, 0)');
      cctx.fillStyle = g;
      cctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  } else {
    // Pelmeni, Manty, Vareniki, Zhayma: warm golden buttered boiled/steamed egg dough
    // with appetizing inner savory meat/filling warmth + glistening butter glaze + micro cracked pepper specks!
    cctx.fillStyle = '#DFBD74';
    cctx.fillRect(0, 0, S, S);

    // Rich warm savory center translucency showing juicy filling beneath thin steamed dough!
    const gFill = cctx.createRadialGradient(S / 2, S / 2, 14, S / 2, S / 2, S * 0.44);
    gFill.addColorStop(0, 'rgba(164, 110, 52, 0.65)');
    gFill.addColorStop(0.58, 'rgba(210, 166, 92, 0.42)');
    gFill.addColorStop(1, 'rgba(236, 212, 156, 0)');
    cctx.fillStyle = gFill;
    cctx.fillRect(0, 0, S, S);

    // Golden melted butter pools & organic handmade dough grain
    for (let i = 0; i < 360; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const r = 6 + rand() * 24;
      const g = cctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, rand() > 0.42 ? 'rgba(236, 178, 36, 0.38)' : 'rgba(176, 128, 68, 0.28)');
      g.addColorStop(1, 'rgba(223, 189, 116, 0)');
      cctx.fillStyle = g;
      cctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Fine freshly cracked black pepper & micro herb flecks on pelmeni & manty!
    if (dish.id === 'pelmeni' || dish.id === 'manty') {
      for (let i = 0; i < 120; i++) {
        const x = rand() * S;
        const y = rand() * S;
        cctx.fillStyle = rand() > 0.28 ? 'rgba(34, 22, 14, 0.78)' : 'rgba(24, 108, 32, 0.78)';
        cctx.beginPath();
        cctx.arc(x, y, 1.1 + rand() * 1.6, 0, Math.PI * 2);
        cctx.fill();
      }
    }
  }

  const rawMap = new THREE.CanvasTexture(rc);
  rawMap.colorSpace = THREE.SRGBColorSpace;
  rawMap.wrapS = rawMap.wrapT = THREE.RepeatWrapping;

  const cookedMap = new THREE.CanvasTexture(cc);
  cookedMap.colorSpace = THREE.SRGBColorSpace;
  cookedMap.wrapS = cookedMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { rawMap, cookedMap, bumpMap };
}

/**
 * Generates an AUTHENTIC @ainushaa.kz color-coded pouch front texture
 * featuring the real crimson-red oval 'АЙНУША · ммм... дәмді' logo badge + real dish photo window!
 */
export function createAinushaPouchTexture(
  dish: DishProduct,
  dishPhoto?: HTMLImageElement | null,
): THREE.CanvasTexture {
  const W = 1024;
  const H = 1280;
  const [c, ctx] = makeCanvas(W, H);

  // Vibrant category-colored pouch background straight from @ainushaa.kz Instagram highlights!
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, dish.pouchColorHex);
  bgGrad.addColorStop(0.55, dish.pouchColorHex);
  bgGrad.addColorStop(1, '#1E1510');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative golden accent stripe near top & bottom
  ctx.fillStyle = dish.pouchAccentHex;
  ctx.fillRect(0, 0, W, 38);
  ctx.fillRect(0, H - 44, W, 44);

  // Authentic Crimson-Red Oval 'АЙНУША · ммм... дәмді' Brand Logo centered near top!
  const lx = W / 2;
  const ly = 215;
  ctx.save();
  // White outer halo border
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 315, 118, 0, 0, Math.PI * 2);
  ctx.fill();
  // Iconic Ainusha Crimson-Red Oval (#D61F26)
  ctx.fillStyle = '#D61F26';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 296, 102, 0, 0, Math.PI * 2);
  ctx.fill();
  // Golden wheat stalk arc icon above wordmark
  ctx.fillStyle = '#F7D26A';
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.ellipse(lx + i * 18, ly - 58, 7, 3.5, i * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bold white 'АЙНУША'
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '700 84px "Golos Text", sans-serif';
  ctx.fillText('АЙНУША', lx, ly + 22);
  // Italic tagline 'ммм... дәмді'
  ctx.font = '600 italic 30px "Playfair Display", Georgia, serif';
  ctx.fillStyle = '#FFF5D6';
  ctx.fillText('ммм... дәмді', lx, ly + 66);
  ctx.restore();

  // Official QMDB Halal green pill seal
  ctx.fillStyle = '#1E7A38';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 190, 354, 380, 52, 26);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '700 24px "Golos Text", sans-serif';
  ctx.fillText('QMDB HALAL · 100% НАТУРАЛЬНО', W / 2, 389);

  // Dish Title (Kazakh + Russian)
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 64px "Golos Text", sans-serif';
  ctx.fillText(dish.shortName.toUpperCase(), W / 2, 488);
  ctx.fillStyle = 'rgba(255, 248, 232, 0.88)';
  ctx.font = '500 28px "Golos Text", sans-serif';
  ctx.fillText(dish.kzName, W / 2, 534);

  // Real Photorealistic Appetizing Dish Window in lower half of the pouch!
  const wx = 84;
  const wy = 576;
  const ww = W - 168;
  const wh = 490;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, 32);
  ctx.clip();
  if (dishPhoto && dishPhoto.complete && dishPhoto.naturalWidth > 0) {
    // Cover-fit photograph crisply into pouch window
    const scale = Math.max(ww / dishPhoto.naturalWidth, wh / dishPhoto.naturalHeight);
    const dw = dishPhoto.naturalWidth * scale;
    const dh = dishPhoto.naturalHeight * scale;
    ctx.drawImage(dishPhoto, wx + (ww - dw) / 2, wy + (wh - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = '#F6EDE0';
    ctx.fillRect(wx, wy, ww, wh);
  }
  ctx.restore();

  // Crisp white border around photo window
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, 32);
  ctx.stroke();

  // Bottom Spec Strip (Weight · Pieces · Price)
  ctx.fillStyle = 'rgba(20, 14, 10, 0.82)';
  ctx.beginPath();
  ctx.roundRect(84, 1094, W - 168, 108, 22);
  ctx.fill();

  const specs = [
    { k: 'ВЕС', v: dish.weight },
    { k: 'В ПАЧКЕ', v: dish.piecesNote },
    { k: 'ЦЕНА', v: formatTenge(dish.price) },
  ];
  const cw = (W - 168) / 3;
  specs.forEach((s, i) => {
    const cx = 84 + cw * (i + 0.5);
    ctx.fillStyle = '#F7D26A';
    ctx.font = '600 20px "Golos Text", sans-serif';
    ctx.fillText(s.k, cx, 1134);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 32px "Golos Text", sans-serif';
    ctx.fillText(s.v, cx, 1178);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rich, spiced ruby-crimson Uyghur lagman broth texture with chili-oil droplets & herbs!
 */
export function createLagmanBrothTexture(): THREE.CanvasTexture {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  const rand = mulberry32(8842);

  const gBase = ctx.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S * 0.5);
  gBase.addColorStop(0, '#621004');
  gBase.addColorStop(0.65, '#8A1A06');
  gBase.addColorStop(1, '#A6280B');
  ctx.fillStyle = gBase;
  ctx.fillRect(0, 0, S, S);

  // Glistening paprika & chili oil beads floating on rich broth
  for (let i = 0; i < 160; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 1.5 + rand() * 6.5;
    ctx.fillStyle = rand() > 0.3 ? 'rgba(218, 72, 14, 0.55)' : 'rgba(252, 168, 42, 0.42)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tiny chopped cilantro & crushed pepper flecks
  for (let i = 0; i < 65; i++) {
    const x = rand() * S;
    const y = rand() * S;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(22, 92, 24, 0.72)' : 'rgba(42, 12, 4, 0.70)';
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + rand() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
