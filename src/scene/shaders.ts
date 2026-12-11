import * as THREE from 'three';
import type { CookMethod } from '../data/products';

/**
 * Vivid Gas Burner Flame Ring — visible blue gas core with flickering warm amber tips.
 */
export function createGasFlameMesh(): {
  mesh: THREE.Mesh;
  uniforms: { uTime: { value: number }; uHeat: { value: number } };
} {
  const uniforms = {
    uTime: { value: 0 },
    uHeat: { value: 0 },
  };
  const geo = new THREE.CylinderGeometry(1.12, 0.84, 0.44, 48, 6, true);
  geo.translate(0, 0.14, 0);

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
      varying vec2 vUv;
      varying float vJet;
      void main() {
        vUv = uv;
        float jets = 0.5 + 0.5 * sin(uv.x * 6.2831853 * 28.0);
        vJet = pow(jets, 1.5);
        vec3 p = position;
        p.x += sin(uTime * 12.0 + uv.x * 42.0) * 0.036 * uv.y * uHeat;
        p.z += cos(uTime * 10.5 + uv.x * 33.0) * 0.036 * uv.y * uHeat;
        p.y *= (0.45 + 0.85 * vJet) * (0.25 + 0.95 * uHeat);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
      varying vec2 vUv;
      varying float vJet;
      void main() {
        if (uHeat < 0.01) discard;
        float flicker = 0.85 + 0.15 * sin(uTime * 19.0 + vUv.x * 95.0);
        float vertical = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.36, 0.98, vUv.y));
        float tongue = smoothstep(0.14, 0.82, vJet);
        vec3 blueCore = vec3(0.08, 0.52, 1.45);
        vec3 amberTip = vec3(1.65, 0.54, 0.08);
        vec3 col = mix(blueCore, amberTip, smoothstep(0.22, 0.70, vUv.y));
        gl_FragColor = vec4(col * (1.0 + 0.35 * uHeat), vertical * tongue * flicker * uHeat * 0.95);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  return { mesh, uniforms };
}

/**
 * Animated Boiling Water / Golden Sorpa / Rich Crimson Lagman Broth surface!
 */
export function createBoilingWaterMesh(radius = 1.07): {
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uBoil: { value: number };
    uSplash: { value: number };
    uBrothMode: { value: number };
  };
} {
  const uniforms = {
    uTime: { value: 0 },
    uBoil: { value: 0 },
    uSplash: { value: 0 },
    uBrothMode: { value: 0 },
  };
  const geo = new THREE.CircleGeometry(radius, 40);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoil;
      uniform float uSplash;
      varying vec2 vUv;
      varying float vHeight;
      void main() {
        vUv = uv;
        vec3 p = position;
        float r = length(p.xz);
        float ripple = sin(r * 18.0 - uTime * 9.0) * 0.045 * uSplash * exp(-r * 1.1);
        float boil = (
          sin(p.x * 11.0 + uTime * 8.2) * cos(p.z * 10.5 - uTime * 7.4) +
          0.55 * sin((p.x + p.z) * 17.0 - uTime * 12.5)
        ) * 0.025 * uBoil;
        p.y += ripple + boil;
        vHeight = ripple + boil;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoil;
      uniform float uSplash;
      uniform float uBrothMode;
      varying vec2 vUv;
      varying float vHeight;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }

      void main() {
        vec2 uv = (vUv - 0.5) * 2.0;
        float r = length(uv);
        vec3 waterCol = mix(vec3(0.45, 0.62, 0.68), vec3(0.72, 0.82, 0.85), smoothstep(0.25, 0.95, r));
        vec3 crimsonBroth = mix(vec3(0.48, 0.08, 0.02), vec3(0.78, 0.20, 0.04), smoothstep(0.1, 0.9, r));
        vec3 goldenSorpa = mix(vec3(0.76, 0.50, 0.12), vec3(0.92, 0.70, 0.24), smoothstep(0.1, 0.9, r));

        vec3 base = waterCol;
        if (uBrothMode > 0.5 && uBrothMode < 1.5) base = crimsonBroth;
        else if (uBrothMode >= 1.5) base = goldenSorpa;

        float n1 = noise(uv * 7.5 + vec2(uTime * 0.9, -uTime * 1.1));
        float n2 = noise(uv * 16.0 - vec2(uTime * 1.6, uTime * 1.3));
        float bubbles = smoothstep(0.60, 0.86, n1 * 0.6 + n2 * 0.55) * uBoil;
        float rimFoam = smoothstep(0.66, 0.98, r) * (0.35 + 0.65 * n1) * (0.3 + 0.7 * uBoil);
        float splashRing = smoothstep(0.015, 0.04, abs(vHeight)) * uSplash * 0.85;
        float spec = smoothstep(0.014, 0.042, vHeight) * 0.55;

        vec3 foamCol = uBrothMode > 0.5 ? vec3(0.98, 0.86, 0.66) : vec3(0.98, 0.98, 0.96);
        vec3 col = mix(base, foamCol, clamp(bubbles * 0.70 + rimFoam * 0.52 + splashRing, 0.0, 0.92));
        col += vec3(1.0, 0.96, 0.90) * spec;

        gl_FragColor = vec4(col, clamp(0.90 + bubbles * 0.10, 0.0, 0.98));
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  return { mesh, uniforms };
}

export function createHearthEmberMesh(): {
  mesh: THREE.Mesh;
  uniforms: { uTime: { value: number }; uHeat: { value: number } };
} {
  const uniforms = { uTime: { value: 0 }, uHeat: { value: 0 } };
  const geo = new THREE.PlaneGeometry(2.35, 1.9);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
      varying vec2 vUv;
      void main() {
        if (uHeat < 0.01) discard;
        vec2 c = vUv - 0.5;
        float rad = length(c * vec2(1.0, 1.2));
        float pulse = 0.88 + 0.12 * sin(uTime * 4.2 + c.x * 9.0);
        float glow = (1.0 - smoothstep(0.12, 0.55, rad)) * pulse * uHeat;
        vec3 col = mix(vec3(1.1, 0.30, 0.04), vec3(1.5, 0.68, 0.16), glow);
        gl_FragColor = vec4(col, glow * 0.45);
      }
    `,
  });
  return { mesh: new THREE.Mesh(geo, mat), uniforms };
}

/**
 * Delicate translucent curling sunlit steam wisps (reads crisply against a bright sunlit kitchen!).
 */
export class SteamEmitter {
  readonly group = new THREE.Group();
  private readonly sprites: THREE.Sprite[] = [];
  private readonly seeds: Array<{ phase: number; speed: number; radius: number; angle: number; baseScale: number }> = [];
  private readonly material: THREE.SpriteMaterial;
  intensity = 0;
  spread = 0.52;
  height = 1.9;

  constructor(count = 16) {
    const tex = createSoftPuffTexture();
    this.material = new THREE.SpriteMaterial({
      map: tex,
      color: new THREE.Color('#FFFFFF'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    for (let i = 0; i < count; i++) {
      const sprite = new THREE.Sprite(this.material.clone());
      this.seeds.push({
        phase: i / count,
        speed: 0.38 + (i % 5) * 0.06,
        radius: 0.12 + (((i * 37) % 100) / 100) * 0.78,
        angle: i * 2.39996,
        baseScale: 0.36 + (i % 4) * 0.12,
      });
      this.sprites.push(sprite);
      this.group.add(sprite);
    }
  }

  update(dt: number, elapsed: number) {
    const active = this.intensity > 0.01;
    this.group.visible = active;
    if (!active) return;

    for (let i = 0; i < this.sprites.length; i++) {
      const s = this.sprites[i];
      const seed = this.seeds[i];
      seed.phase = (seed.phase + dt * seed.speed) % 1;
      const t = seed.phase;
      const swirl = seed.angle + elapsed * 0.5 + t * 1.4;
      const rad = seed.radius * this.spread * (0.42 + t * 1.0);
      s.position.set(Math.cos(swirl) * rad, t * this.height, Math.sin(swirl) * rad * 0.8);
      const grow = seed.baseScale * (0.55 + t * 1.35);
      s.scale.set(grow, grow * 1.2, 1);
      const fade = Math.sin(t * Math.PI);
      (s.material as THREE.SpriteMaterial).opacity = fade * fade * 0.28 * this.intensity;
    }
  }

  dispose() {
    this.material.map?.dispose();
    this.material.dispose();
    this.sprites.forEach((s) => s.material.dispose());
  }
}

function createSoftPuffTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.84)');
  g.addColorStop(0.45, 'rgba(255, 252, 246, 0.44)');
  g.addColorStop(0.8, 'rgba(255, 250, 242, 0.10)');
  g.addColorStop(1, 'rgba(255, 250, 242, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class BurstParticles {
  readonly mesh: THREE.InstancedMesh;
  private readonly count: number;
  private readonly dummy = new THREE.Object3D();
  private readonly particles: Array<{ pos: THREE.Vector3; vel: THREE.Vector3; life: number; maxLife: number; size: number }> = [];

  constructor(count = 36) {
    this.count = count;
    const geo = new THREE.SphereGeometry(0.028, 6, 6);
    const mat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.35, transparent: true, opacity: 0.9 });
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.visible = false;
    for (let i = 0; i < count; i++) {
      this.particles.push({ pos: new THREE.Vector3(0, -10, 0), vel: new THREE.Vector3(), life: 0, maxLife: 0.5, size: 0.5 });
    }
  }

  emit(origin: THREE.Vector3, kind: 'frost' | 'splash' | 'sizzle') {
    const mat = this.mesh.material as THREE.MeshStandardMaterial;
    mat.color.set(kind === 'frost' ? '#FFFDF8' : kind === 'splash' ? '#D6EFF8' : '#F4B028');
    mat.roughness = kind === 'frost' ? 0.88 : 0.14;

    for (let i = 0; i < this.count; i++) {
      const p = this.particles[i];
      const ang = (i / this.count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = kind === 'splash' ? 1.1 + Math.random() * 1.6 : 0.65 + Math.random() * 1.2;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.24, (Math.random() - 0.3) * 0.14, (Math.random() - 0.5) * 0.24));
      p.vel.set(Math.cos(ang) * spd, (kind === 'splash' ? 2.3 : 1.3) + Math.random() * 1.5, Math.sin(ang) * spd);
      p.maxLife = kind === 'frost' ? 0.78 + Math.random() * 0.35 : 0.45 + Math.random() * 0.28;
      p.life = p.maxLife;
      p.size = 0.52 + Math.random() * 0.8;
    }
    this.mesh.visible = true;
  }

  update(dt: number) {
    if (!this.mesh.visible) return;
    let alive = 0;
    for (let i = 0; i < this.count; i++) {
      const p = this.particles[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vel.y -= 6.8 * dt;
        p.pos.addScaledVector(p.vel, dt);
        const s = p.size * Math.sin(Math.max(0, p.life / p.maxLife) * Math.PI);
        this.dummy.position.copy(p.pos);
        this.dummy.scale.setScalar(Math.max(0.001, s));
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        alive++;
      } else {
        this.dummy.position.set(0, -10, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (alive === 0) this.mesh.visible = false;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

export interface CookUniformHandle {
  uCook: { value: number };
}

/**
 * HIGH-CONTRAST DUAL-TEXTURE RAW -> COOKED CULINARY PBR SHADER (ZERO MOBILE FPS COST!)
 * - Morphs smoothly from matte flour-dusted raw frozen dough (uCook = 0) into deeply detailed,
 *   high-contrast caramelized/flaky/butter-glazed cooked food (uCook = 1).
 * - Adds micro-contrast curve + warm culinary subsurface scatter + directional butter/oil sheen
 *   so steamed pleats, seared syrniki crusts & crispy samsa layers POP cleanly on iPhone & desktop!
 */
export function attachDualCookShader(
  material: THREE.MeshStandardMaterial,
  rawMap: THREE.Texture,
  cookedMap: THREE.Texture,
  bumpMap: THREE.Texture,
  method: CookMethod,
): CookUniformHandle {
  const handle: CookUniformHandle = { uCook: { value: 0 } };
  material.map = rawMap;
  material.bumpMap = bumpMap;
  material.bumpScale = method === 'skillet' || method === 'hearth' ? 0.036 : 0.018;
  material.color.set('#FFFFFF');

  const isSear = method === 'skillet' ? 1.0 : method === 'hearth' ? 2.0 : method === 'kazan' ? 3.0 : 0.0;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCook = handle.uCook;
    shader.uniforms.uCookedMap = { value: cookedMap };
    shader.uniforms.uCookMode = { value: isSear };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vObjNormal;\nvarying vec2 vFoodUv;\nvarying vec3 vWorldPos;\nvarying vec3 vWorldNorm;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vObjNormal = normalize(normal);
        vFoodUv = uv;
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        vWorldPos = wp.xyz;
        vWorldNorm = normalize(mat3(modelMatrix) * normal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uCook;
        uniform sampler2D uCookedMap;
        uniform float uCookMode;
        varying vec3 vObjNormal;
        varying vec2 vFoodUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNorm;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec4 cookedSample = texture2D(uCookedMap, vFoodUv);
        float cT = smoothstep(0.04, 0.98, uCook);
        if (uCookMode > 0.5 && uCookMode < 1.5) {
          // SYRNIKI: warm creamy-gold cottage-cheese sides + rich caramelized seared top crust!
          float flatFace = smoothstep(0.20, 0.68, abs(vObjNormal.y));
          vec3 warmSide = mix(diffuseColor.rgb, vec3(0.76, 0.56, 0.24), cT * 0.86);
          diffuseColor.rgb = mix(warmSide, cookedSample.rgb, cT * flatFace);
        } else {
          diffuseColor.rgb = mix(diffuseColor.rgb, cookedSample.rgb, cT);
        }
        // Crisp editorial micro-contrast, rich chroma & subtle Maillard glaze for AgX tone mapping
        vec3 centered = diffuseColor.rgb - vec3(0.47);
        diffuseColor.rgb = clamp(vec3(0.47) + centered * (1.0 + 0.24 * cT), 0.0, 1.0);
        float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb = clamp(mix(vec3(luma), diffuseColor.rgb, 1.0 + 0.34 * cT) * mix(vec3(1.0), vec3(1.04, 0.96, 0.84), cT * 0.45), 0.0, 1.0);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float rawRough = 0.95;
        // Syrniki: velvety seared crust (0.42); Samsa: flaky satin-gloss egg wash (0.28);
        // Boiled/steamed buttered dough: soft warm butter sheen (0.26 — NEVER wet plastic!)
        float cookedRough = (uCookMode > 0.5 && uCookMode < 1.5) ? 0.42
                          : (uCookMode > 1.5 && uCookMode < 2.5) ? 0.28
                          : (uCookMode > 2.5) ? 0.18
                          : 0.26;
        roughnessFactor = mix(rawRough, cookedRough, smoothstep(0.12, 0.95, uCook));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // Warm culinary subsurface translucency (thin steamed dough & golden baked edges!)
        vec3 viewDirW = normalize(cameraPosition - vWorldPos);
        vec3 nW = normalize(vWorldNorm);
        vec3 sunDirW = normalize(vec3(-0.54, 0.62, 0.56));
        float rimF = pow(1.0 - max(0.0, dot(viewDirW, nW)), 2.8);
        float backScatter = pow(max(0.0, dot(viewDirW, -sunDirW) * 0.5 + 0.5), 2.0) * (0.28 + 0.72 * rimF);
        vec3 sssTint = (uCookMode > 1.5 && uCookMode < 2.5) ? vec3(0.32, 0.20, 0.06)
                     : (uCookMode > 2.5) ? vec3(0.36, 0.16, 0.04)
                     : vec3(0.28, 0.21, 0.08);
        totalEmissiveRadiance += sssTint * backScatter * smoothstep(0.18, 1.0, uCook) * 0.16;`,
      );
  };
  material.customProgramCacheKey = () => `ainusha-dual-cook-v6-vivid-${method}`;
  material.needsUpdate = true;
  return handle;
}

/**
 * PHOTOREALISTIC MESHY-TEXTURE COOKING SHADER (PRESERVES REAL AI PHOTO-SCAN ALBEDO!)
 * - Raw state (uCook = 0): slight frozen frost/flour desaturation & matte frosted roughness (0.90)
 * - Cooked state (uCook = 1): full vibrant rich Meshy photo-scan albedo + warm Maillard caramelization
 *   (deepened golden contrast, juicy butter/oil gloss ~0.26, gentle warm culinary rim SSS).
 */
export function attachMeshyPhotoCookShader(
  material: THREE.MeshStandardMaterial,
  method: CookMethod,
): CookUniformHandle {
  const handle: CookUniformHandle = { uCook: { value: 0 } };
  const isBakeOrSear = method === 'skillet' || method === 'hearth';
  const cookedRough = method === 'kazan' ? 0.16 : isBakeOrSear ? 0.22 : 0.18;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCook = handle.uCook;
    shader.uniforms.uCookedRough = { value: cookedRough };
    shader.uniforms.uBakeMode = { value: isBakeOrSear ? 1.0 : 0.0 };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vWorldPos;\nvarying vec3 vWorldNorm;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        vWorldPos = wp.xyz;
        vWorldNorm = normalize(mat3(modelMatrix) * normal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uCook;
        uniform float uCookedRough;
        uniform float uBakeMode;
        varying vec3 vWorldPos;
        varying vec3 vWorldNorm;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float cT = smoothstep(0.05, 0.96, uCook);
        // Frozen/raw flour veil at uCook=0 -> full appetizing photo scan + golden Maillard richness at uCook=1
        float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        vec3 frosted = mix(vec3(luma), diffuseColor.rgb, 0.85) * 1.04;
        vec3 cookedBase = clamp((diffuseColor.rgb - vec3(0.46)) * 1.26 + vec3(0.46), 0.0, 1.0);
        float cookedLuma = dot(cookedBase, vec3(0.299, 0.587, 0.114));
        vec3 cooked = clamp(mix(vec3(cookedLuma), cookedBase, 1.36) * mix(vec3(1.03, 0.99, 0.95), vec3(1.08, 0.94, 0.78), uBakeMode), 0.0, 1.0);
        diffuseColor.rgb = mix(frosted, cooked, cT);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(0.88, uCookedRough, smoothstep(0.10, 0.95, uCook));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 viewDirW = normalize(cameraPosition - vWorldPos);
        vec3 nW = normalize(vWorldNorm);
        float rimF = pow(1.0 - max(0.0, dot(viewDirW, nW)), 2.8);
        vec3 sssTint = mix(vec3(0.26, 0.19, 0.08), vec3(0.32, 0.17, 0.05), uBakeMode);
        totalEmissiveRadiance += sssTint * (0.20 + 0.80 * rimF) * smoothstep(0.22, 1.0, uCook) * 0.12;`,
      );
  };
  material.customProgramCacheKey = () => `ainusha-meshy-cook-v6-vivid-${method}`;
  material.needsUpdate = true;
  return handle;
}
