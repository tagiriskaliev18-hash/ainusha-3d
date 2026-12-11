import * as THREE from 'three';
import type { CookMethod } from '../data/products';

/**
 * Custom GLSL Gas Burner Flame Ring — blue gas core transitioning to warm amber tongues.
 * Reacts smoothly to uHeat (0..1) and uTime.
 */
export function createGasFlameMesh(): {
  mesh: THREE.Mesh;
  uniforms: { uTime: { value: number }; uHeat: { value: number } };
} {
  const uniforms = {
    uTime: { value: 0 },
    uHeat: { value: 0 },
  };

  // Wide ring of vivid blue-to-amber gas flame jets peeking visibly around cookware base!
  const geo = new THREE.CylinderGeometry(1.12, 0.84, 0.42, 56, 8, true);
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
        float sway = sin(uTime * 12.0 + uv.x * 42.0) * 0.036 * uv.y * uHeat;
        p.x += sway;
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
        vec3 blueCore = vec3(0.18, 0.62, 1.65);
        vec3 amberTip = vec3(1.85, 0.68, 0.14);
        vec3 col = mix(blueCore, amberTip, smoothstep(0.24, 0.72, vUv.y));
        float alpha = vertical * tongue * flicker * uHeat * 0.96;
        gl_FragColor = vec4(col * (1.05 + 0.45 * uHeat), alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  return { mesh, uniforms };
}

/**
 * Custom GLSL Boiling Water / Rich Lagman Broth Surface with concentric impact splashes + boiling agitation.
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

  const geo = new THREE.CircleGeometry(radius, 48);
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
      varying float vRad;
      void main() {
        vUv = uv;
        vec3 p = position;
        float r = length(p.xz);
        vRad = r;
        float ripple = sin(r * 18.0 - uTime * 9.0) * 0.045 * uSplash * exp(-r * 1.1);
        float boil = (
          sin(p.x * 11.0 + uTime * 8.2) * cos(p.z * 10.5 - uTime * 7.4) +
          0.55 * sin((p.x + p.z) * 17.0 - uTime * 12.5)
        ) * 0.026 * uBoil;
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
      varying float vRad;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 uv = (vUv - 0.5) * 2.0;
        float r = length(uv);
        // Clear salted boiling water vs deep spiced crimson-amber lagman broth (true linear RGB!)
        vec3 waterCol = mix(vec3(0.16, 0.24, 0.27), vec3(0.34, 0.42, 0.45), smoothstep(0.25, 0.95, r));
        vec3 brothCol = mix(vec3(0.22, 0.035, 0.008), vec3(0.42, 0.095, 0.018), smoothstep(0.1, 0.9, r));
        vec3 base = mix(waterCol, brothCol, uBrothMode);

        // Animated boiling foam rings & sparkling bubbles
        float n1 = noise(uv * 7.5 + vec2(uTime * 0.9, -uTime * 1.1));
        float n2 = noise(uv * 16.0 - vec2(uTime * 1.6, uTime * 1.3));
        float bubbles = smoothstep(0.62, 0.86, n1 * 0.6 + n2 * 0.55) * uBoil;
        float rimFoam = smoothstep(0.66, 0.98, r) * (0.35 + 0.65 * n1) * (0.3 + 0.7 * uBoil);
        float splashRing = smoothstep(0.015, 0.04, abs(vHeight)) * uSplash * 0.85;

        // Warm overhead specular glint
        float spec = smoothstep(0.014, 0.042, vHeight) * 0.55;

        vec3 foamCol = mix(vec3(0.96, 0.96, 0.94), vec3(0.96, 0.78, 0.55), uBrothMode * 0.5);
        vec3 col = mix(base, foamCol, clamp(bubbles * 0.72 + rimFoam * 0.55 + splashRing, 0.0, 0.92));
        col += vec3(1.0, 0.95, 0.88) * spec;

        float alpha = mix(0.84, 0.95, uBrothMode) + clamp(bubbles + rimFoam, 0.0, 0.14);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.98));
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  return { mesh, uniforms };
}

/**
 * Radiant glowing stone hearth under-embers for Samsa baking.
 */
export function createHearthEmberMesh(): {
  mesh: THREE.Mesh;
  uniforms: { uTime: { value: number }; uHeat: { value: number } };
} {
  const uniforms = {
    uTime: { value: 0 },
    uHeat: { value: 0 },
  };
  const geo = new THREE.PlaneGeometry(2.3, 1.85);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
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
        vec3 col = mix(vec3(1.1, 0.28, 0.04), vec3(1.65, 0.72, 0.22), glow);
        gl_FragColor = vec4(col, glow * 0.65);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, uniforms };
}

/**
 * Lightweight instanced volumetric-look steam wisps (soft radial puff texture + rising curl drift).
 */
export class SteamEmitter {
  readonly group = new THREE.Group();
  private readonly sprites: THREE.Sprite[] = [];
  private readonly seeds: Array<{ phase: number; speed: number; radius: number; angle: number; baseScale: number }> = [];
  private readonly material: THREE.SpriteMaterial;
  intensity = 0;
  spread = 0.55;
  height = 2.0;

  constructor(count = 22) {
    const tex = createSoftPuffTexture();
    this.material = new THREE.SpriteMaterial({
      map: tex,
      color: new THREE.Color('#FAF3E8'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    for (let i = 0; i < count; i++) {
      const mat = this.material.clone();
      const sprite = new THREE.Sprite(mat);
      const phase = i / count;
      const seed = {
        phase,
        speed: 0.36 + (i % 5) * 0.065,
        radius: 0.14 + ((i * 37) % 100) / 100 * 0.85,
        angle: i * 2.39996,
        baseScale: 0.42 + (i % 4) * 0.14,
      };
      this.seeds.push(seed);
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

      const swirl = seed.angle + elapsed * 0.45 + t * 1.4;
      const rad = seed.radius * this.spread * (0.45 + t * 1.05);
      s.position.set(
        Math.cos(swirl) * rad,
        t * this.height,
        Math.sin(swirl) * rad * 0.8,
      );

      const grow = seed.baseScale * (0.55 + t * 1.45);
      s.scale.set(grow, grow * 1.18, 1);

      const fade = Math.sin(t * Math.PI);
      const alpha = fade * fade * 0.16 * this.intensity;
      (s.material as THREE.SpriteMaterial).opacity = alpha;
    }
  }

  dispose() {
    this.material.map?.dispose();
    this.material.dispose();
    for (const s of this.sprites) {
      s.material.dispose();
    }
  }
}

function createSoftPuffTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 250, 242, 0.72)');
  g.addColorStop(0.42, 'rgba(248, 240, 228, 0.36)');
  g.addColorStop(0.78, 'rgba(244, 236, 224, 0.08)');
  g.addColorStop(1, 'rgba(244, 236, 224, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Ballistic particle burst for causal moments:
 * - Frost/flour cloud when pouch rips open
 * - Water splash / butter sizzle droplets on pot/skillet impact
 */
export class BurstParticles {
  readonly mesh: THREE.InstancedMesh;
  private readonly count: number;
  private readonly dummy = new THREE.Object3D();
  private readonly particles: Array<{
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    life: number;
    maxLife: number;
    size: number;
  }> = [];

  constructor(count = 48) {
    this.count = count;
    const geo = new THREE.SphereGeometry(0.032, 6, 6);
    const mat = new THREE.MeshStandardMaterial({
      color: '#F7F1E8',
      roughness: 0.32,
      metalness: 0.05,
      transparent: true,
      opacity: 0.88,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.visible = false;

    for (let i = 0; i < count; i++) {
      this.particles.push({
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
        size: 0.5,
      });
    }
  }

  emit(origin: THREE.Vector3, kind: 'frost' | 'splash' | 'sizzle') {
    const mat = this.mesh.material as THREE.MeshStandardMaterial;
    if (kind === 'frost') {
      mat.color.set('#F5EFE6');
      mat.roughness = 0.85;
    } else if (kind === 'splash') {
      mat.color.set('#E2F0F5');
      mat.roughness = 0.12;
    } else {
      mat.color.set('#F4B852');
      mat.roughness = 0.18;
    }

    for (let i = 0; i < this.count; i++) {
      const p = this.particles[i];
      const ang = (i / this.count) * Math.PI * 2 + Math.random() * 0.5;
      const spd =
        kind === 'frost'
          ? 0.55 + Math.random() * 1.4
          : kind === 'splash'
            ? 1.1 + Math.random() * 1.8
            : 0.7 + Math.random() * 1.25;

      p.pos.copy(origin).add(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.25,
          (Math.random() - 0.3) * 0.15,
          (Math.random() - 0.5) * 0.25,
        ),
      );
      p.vel.set(
        Math.cos(ang) * spd,
        (kind === 'splash' ? 2.4 : 1.4) + Math.random() * 1.7,
        Math.sin(ang) * spd,
      );
      p.maxLife = kind === 'frost' ? 0.85 + Math.random() * 0.4 : 0.45 + Math.random() * 0.32;
      p.life = p.maxLife;
      p.size = kind === 'frost' ? 0.55 + Math.random() * 0.9 : 0.6 + Math.random() * 0.95;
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
        const t = Math.max(0, p.life / p.maxLife);
        const s = p.size * Math.sin(t * Math.PI);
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
 * Patches a MeshStandardMaterial via onBeforeCompile so food meshes transform continuously
 * from frosted frozen matte dough (uCook = 0) into glossy boiled / steamed / golden seared culinary state (uCook = 1),
 * while preserving full PBR lighting, shadows, and PMREM reflections!
 */
export function attachCookShader(
  material: THREE.MeshStandardMaterial,
  method: CookMethod,
): CookUniformHandle {
  const handle: CookUniformHandle = { uCook: { value: 0 } };
  const modeNum =
    method === 'skillet' ? 1.0 : method === 'hearth' ? 2.0 : method === 'kazan' ? 3.0 : 0.0;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCook = handle.uCook;
    shader.uniforms.uCookMode = { value: modeNum };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vObjNormal;
        varying vec3 vObjPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vObjNormal = normalize(normal);
        vObjPos = position;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uCook;
        uniform float uCookMode;
        varying vec3 vObjNormal;
        varying vec3 vObjPos;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // True LINEAR RGB culinary color grading: frosted matte raw -> rich appetizing cooked!
        float frostMask = (1.0 - smoothstep(0.0, 0.42, uCook));
        float frostNoise = 0.5 + 0.5 * sin(vObjPos.x * 46.0 + vObjPos.z * 38.0) * cos(vObjPos.y * 52.0);
        // Slightly tone down base linear albedo so studio shadows & sculpted pleats read deeply
        diffuseColor.rgb *= 0.82;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.82, 0.78), frostMask * (0.24 + 0.18 * frostNoise));

        if (uCookMode > 0.5 && uCookMode < 1.5) {
          // SKILLET (Syrniki): deep caramelized golden-brown Maillard crust on flat top & bottom faces!
          float flatFace = smoothstep(0.42, 0.82, abs(vObjNormal.y));
          float speckle = 0.5 + 0.5 * sin(vObjPos.x * 32.0 + vObjPos.z * 21.0) * cos(vObjPos.z * 29.0);
          float edgeRing = smoothstep(0.14, 0.31, length(vObjPos.xz));
          vec3 crustMid = vec3(0.38, 0.135, 0.022);
          vec3 crustDeep = vec3(0.19, 0.052, 0.008);
          vec3 crust = mix(crustMid, crustDeep, speckle * 0.62 + (1.0 - edgeRing) * 0.25);
          vec3 warmSide = vec3(0.68, 0.46, 0.19);
          diffuseColor.rgb = mix(diffuseColor.rgb, warmSide, smoothstep(0.15, 1.0, uCook) * (1.0 - flatFace) * 0.68);
          diffuseColor.rgb = mix(diffuseColor.rgb, crust, smoothstep(0.15, 1.0, uCook) * flatFace * 0.94);
        } else if (uCookMode > 1.5 && uCookMode < 2.5) {
          // HEARTH (Samsa): glossy golden-amber egg-washed baked puff pastry!
          float domeTop = smoothstep(-0.05, 0.78, vObjNormal.y);
          float toastVar = 0.5 + 0.5 * sin(vObjPos.x * 18.0) * cos(vObjPos.z * 18.0);
          vec3 rawPastry = vec3(0.68, 0.56, 0.38);
          vec3 bakedGold = mix(vec3(0.46, 0.20, 0.036), vec3(0.25, 0.088, 0.014), domeTop * 0.68 + toastVar * 0.18);
          diffuseColor.rgb = mix(rawPastry, bakedGold, smoothstep(0.12, 1.0, uCook));
        } else if (uCookMode > 2.5) {
          // KAZAN (Lagman): golden egg noodles glazed with warm rich paprika broth
          vec3 noodleCooked = vec3(0.64, 0.36, 0.11);
          diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.92, 0.76, 0.46), noodleCooked, smoothstep(0.18, 1.0, uCook) * 0.72);
        } else {
          // BOIL / STEAM (Pelmeni, Manty, Vareniki): warm buttery artisanal egg-dough sheen!
          vec3 butteredDough = vec3(0.72, 0.58, 0.36);
          diffuseColor.rgb = mix(diffuseColor.rgb, butteredDough, smoothstep(0.2, 1.0, uCook) * 0.68);
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float frostedRough = mix(roughnessFactor, 0.92, (1.0 - smoothstep(0.0, 0.4, uCook)) * 0.75);
        float cookedRough = (uCookMode > 0.5 && uCookMode < 1.5) ? 0.42 : (uCookMode > 1.5 && uCookMode < 2.5) ? 0.30 : 0.22;
        roughnessFactor = mix(frostedRough, cookedRough, smoothstep(0.35, 1.0, uCook));`,
      );
  };
  material.customProgramCacheKey = () => `ainusha-cook-${method}`;
  material.needsUpdate = true;
  return handle;
}
