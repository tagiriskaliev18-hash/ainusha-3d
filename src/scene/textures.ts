import * as THREE from 'three';
import type { DishProduct } from '../data/products';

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

export function createKraftTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(4211);

  ctx.fillStyle = '#B28D63';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Subtle fibrous kraft mottling
  for (let i = 0; i < 4800; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 3 + rand() * 16;
    const ang = rand() * Math.PI * 2;
    const dark = rand() > 0.45;
    ctx.strokeStyle = dark ? 'rgba(92, 64, 38, 0.14)' : 'rgba(232, 206, 170, 0.12)';
    ctx.lineWidth = 0.6 + rand() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    bctx.strokeStyle = dark ? 'rgba(40,40,40,0.18)' : 'rgba(215,215,215,0.18)';
    bctx.lineWidth = 1;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bctx.stroke();
  }

  // Subtle kraft crease shadow hints
  for (let i = 0; i < 18; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 35 + rand() * 80;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(68, 46, 26, 0.08)');
    g.addColorStop(1, 'rgba(68, 46, 26, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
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

export function createSlateCounterTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(9001);

  ctx.fillStyle = '#1B1816';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Soft mineral stone patches
  for (let i = 0; i < 120; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 18 + rand() * 68;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    const v = rand() > 0.5 ? 'rgba(54, 46, 40, 0.14)' : 'rgba(10, 8, 7, 0.22)';
    g.addColorStop(0, v);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine stone veins & basalt sparkle specks
  for (let i = 0; i < 18; i++) {
    ctx.strokeStyle = 'rgba(200, 178, 150, 0.05)';
    ctx.lineWidth = 0.8 + rand() * 1.4;
    ctx.beginPath();
    let x = rand() * 512;
    let y = rand() * 512;
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (rand() - 0.3) * 75;
      y += (rand() - 0.5) * 45;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 2400; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const l = 18 + Math.floor(rand() * 34);
    ctx.fillStyle = `rgba(${l + 6}, ${l + 2}, ${l}, 0.26)`;
    ctx.fillRect(x, y, 1.5, 1.5);
    const b = 95 + Math.floor(rand() * 65);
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

export function createWarmOakTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(7331);

  ctx.fillStyle = '#4A2F1D';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Horizontal oak planks with rich natural grain
  const plankCount = 4;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const toneShift = (rand() - 0.5) * 14;
    ctx.fillStyle = `rgb(${78 + toneShift}, ${50 + toneShift * 0.7}, ${31 + toneShift * 0.4})`;
    ctx.fillRect(0, y0, 512, plankH);

    // Longitudinal wood grain streaks
    for (let i = 0; i < 160; i++) {
      const yy = y0 + rand() * plankH;
      const dark = rand() > 0.35;
      ctx.strokeStyle = dark ? 'rgba(32, 18, 9, 0.22)' : 'rgba(146, 102, 62, 0.14)';
      ctx.lineWidth = 0.8 + rand() * 2.2;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      for (let x = 32; x <= 512; x += 32) {
        const wave = Math.sin(x * 0.012 + i * 0.5 + p) * 2.4;
        ctx.lineTo(x, yy + wave);
      }
      ctx.stroke();

      bctx.strokeStyle = dark ? 'rgba(65,65,65,0.25)' : 'rgba(180,180,180,0.20)';
      bctx.lineWidth = 1.2;
      bctx.beginPath();
      bctx.moveTo(0, yy);
      bctx.lineTo(512, yy);
      bctx.stroke();
    }

    // Subtle plank join seam
    ctx.fillStyle = 'rgba(18, 10, 5, 0.65)';
    ctx.fillRect(0, y0, 512, 2);
    bctx.fillStyle = '#202020';
    bctx.fillRect(0, y0, 512, 3);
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

export function createCeramicSpeckleTexture(baseHex = '#ECE5D8'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const rand = mulberry32(31415);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 0.4 + rand() * 1.1;
    ctx.fillStyle = rand() > 0.25 ? 'rgba(92, 68, 48, 0.26)' : 'rgba(195, 160, 110, 0.20)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function drawDishEmblem(ctx: CanvasRenderingContext2D, dish: DishProduct, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#3B281B';
  ctx.fillStyle = dish.labelBandHex;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Delicate ornamental medallion ring
  ctx.beginPath();
  ctx.arc(0, 0, 122, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(200, 162, 106, 0.14)';
  ctx.fill();
  ctx.strokeStyle = '#C8A26A';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 108, 0, Math.PI * 2);
  ctx.setLineDash([6, 6]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#2B1D14';
  ctx.lineWidth = 5;

  if (dish.id === 'pelmeni') {
    // Classic ear-folded pelmeni line art
    ctx.beginPath();
    ctx.arc(0, 8, 56, Math.PI * 0.9, Math.PI * 2.1);
    ctx.quadraticCurveTo(45, 58, 0, 42);
    ctx.quadraticCurveTo(-45, 58, -54, 24);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 10, 26, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  } else if (dish.id === 'manty') {
    // Pleated Kazakh manty crest line art
    ctx.beginPath();
    ctx.ellipse(0, 12, 72, 44, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let x = -46; x <= 46; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x - 8, -16);
      ctx.lineTo(x + 2, 0);
      ctx.lineTo(x + 12, -16);
      ctx.stroke();
    }
  } else if (dish.id === 'syrniki') {
    // Stack of golden syrniki with berry sprig
    ctx.beginPath();
    ctx.ellipse(0, 26, 62, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -4, 58, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#F5EFE4';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = dish.labelBandHex;
    ctx.beginPath();
    ctx.arc(-10, -28, 9, 0, Math.PI * 2);
    ctx.arc(10, -24, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (dish.id === 'vareniki') {
    // Crescent varenik with ruffled frill
    ctx.beginPath();
    ctx.moveTo(-66, 20);
    ctx.quadraticCurveTo(0, 44, 66, 20);
    ctx.bezierCurveTo(64, -38, -64, -38, -66, 20);
    ctx.stroke();
    ctx.beginPath();
    for (let i = -5; i <= 5; i++) {
      const a = Math.PI + ((i + 5.5) / 11) * Math.PI;
      const rx = Math.cos(a) * 62;
      const ry = Math.sin(a) * 38 + 14;
      if (i === -5) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry + (i % 2 === 0 ? -7 : 5));
    }
    ctx.stroke();
  } else if (dish.id === 'samsa') {
    // Triangular flaky samsa with sesame dots
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.quadraticCurveTo(64, 18, 60, 42);
    ctx.quadraticCurveTo(0, 56, -60, 42);
    ctx.quadraticCurveTo(-64, 18, 0, -56);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#2B1D14';
    [
      [0, -14], [-14, 4], [14, 4], [0, 18], [-22, 22], [22, 22],
    ].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 4, 2.2, 0.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // Coiled lagman bowl & noodles
    ctx.beginPath();
    ctx.arc(0, 12, 58, 0, Math.PI);
    ctx.closePath();
    ctx.stroke();
    for (let y = -16; y <= 2; y += 9) {
      ctx.beginPath();
      ctx.moveTo(-42, y);
      ctx.bezierCurveTo(-18, y - 10, 18, y + 10, 42, y);
      ctx.stroke();
    }
    // Chopsticks
    ctx.beginPath();
    ctx.moveTo(10, -48);
    ctx.lineTo(66, -12);
    ctx.moveTo(22, -56);
    ctx.lineTo(74, -22);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Generates an editorial 1024x1280 Cyrillic pouch label texture for each Ainusha dish.
 * Painted onto canvas using our self-hosted Playfair Display, Golos Text, and JetBrains Mono fonts.
 */
export function createPouchLabelTexture(dish: DishProduct): THREE.CanvasTexture {
  const W = 1024;
  const H = 1280;
  const [c, ctx] = makeCanvas(W, H);
  const rand = mulberry32(dish.id.charCodeAt(0) * 97 + dish.price);

  // Warm archival parchment stock
  ctx.fillStyle = '#F5EFE4';
  ctx.fillRect(0, 0, W, H);

  // Subtle paper fibers
  for (let i = 0; i < 1600; i++) {
    const x = rand() * W;
    const y = rand() * H;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 102, 72, 0.06)' : 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(x, y, 2 + rand() * 5, 1.5);
  }

  // Outer brass double-hairline editorial frame
  ctx.strokeStyle = '#C8A26A';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  // Corner brass diamonds
  for (const [cx, cy] of [
    [52, 52],
    [W - 52, 52],
    [52, H - 52],
    [W - 52, H - 52],
  ]) {
    ctx.fillStyle = '#C8A26A';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx, cy + 8);
    ctx.lineTo(cx - 8, cy);
    ctx.closePath();
    ctx.fill();
  }

  // Top Header — Brand Identity
  ctx.fillStyle = '#1E1611';
  ctx.textAlign = 'center';
  ctx.font = '700 84px "Playfair Display", Georgia, serif';
  ctx.fillText('AINUSHA', W / 2, 168);

  ctx.fillStyle = '#7A5E42';
  ctx.font = '500 24px "JetBrains Mono", monospace';
  ctx.fillText('УРАЛЬСК · ДОМАШНИЕ ПОЛУФАБРИКАТЫ', W / 2, 214);

  // Rich color-coded category ribbon + Halal QMDB certification pill
  ctx.fillStyle = dish.labelBandHex;
  ctx.fillRect(52, 248, W - 104, 72);

  ctx.fillStyle = '#F7F1E7';
  ctx.font = '600 26px "Golos Text", sans-serif';
  ctx.fillText(`★  ХАЛЯЛЬ ҚМДБ  ·  ${dish.cookMethodLabel.toUpperCase()}  ★`, W / 2, 294);

  // Center custom culinary line-art medallion
  drawDishEmblem(ctx, dish, W / 2, 516);

  // Dish Name (large crisp Playfair Display)
  ctx.fillStyle = '#1A130F';
  ctx.font = '700 76px "Playfair Display", Georgia, serif';
  ctx.fillText(dish.shortName.toUpperCase(), W / 2, 742);

  // Subtitle wrapped cleanly into max 2 lines
  ctx.fillStyle = '#4B3A2C';
  ctx.font = '500 32px "Golos Text", sans-serif';
  const words = dish.subtitle.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > W - 180) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((ln, idx) => {
    ctx.fillText(ln, W / 2, 804 + idx * 44);
  });

  // Hairline divider
  ctx.strokeStyle = 'rgba(138, 108, 74, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, 916);
  ctx.lineTo(W - 110, 916);
  ctx.stroke();

  // Ingredients micro-copy
  ctx.fillStyle = '#6B5542';
  ctx.font = '400 24px "Golos Text", sans-serif';
  ctx.fillText('НАТУРАЛЬНЫЙ СОСТАВ БЕЗ ДОБАВОК', W / 2, 962);
  ctx.fillStyle = '#3B2B20';
  ctx.font = '400 24px "Golos Text", sans-serif';
  const ing = dish.ingredients.length > 56 ? dish.ingredients.slice(0, 56) + '…' : dish.ingredients;
  ctx.fillText(ing, W / 2, 1002);

  // Bottom 3-column spec strip (Weight | Cook Time | Price)
  const specY = 1072;
  ctx.fillStyle = '#1C1612';
  ctx.fillRect(88, specY, W - 176, 118);

  const cols = [
    { k: 'МАССА', v: dish.weight },
    { k: 'ГОТОВКА', v: dish.cookTime },
    { k: 'ЦЕНА', v: `${dish.price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸` },
  ];
  const colW = (W - 176) / 3;
  cols.forEach((col, i) => {
    const cx = 88 + colW * (i + 0.5);
    if (i > 0) {
      ctx.strokeStyle = 'rgba(200, 162, 106, 0.35)';
      ctx.beginPath();
      ctx.moveTo(88 + colW * i, specY + 20);
      ctx.lineTo(88 + colW * i, specY + 98);
      ctx.stroke();
    }
    ctx.fillStyle = '#C8A26A';
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.fillText(col.k, cx, specY + 46);
    ctx.fillStyle = '#F5EFE4';
    ctx.font = '700 32px "Golos Text", sans-serif';
    ctx.fillText(col.v, cx, specY + 90);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
