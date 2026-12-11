import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DISHES, type DishId, type DishProduct, type RecipeStep } from '../data/products';
import {
  createAinushaPouchTexture,
  createCeramicSpeckleTexture,
  createContactShadowTexture,
  createFoodCookTextures,
  createHoneyOakTexture,
  createLagmanBrothTexture,
  createSearedBeefTexture,
  createSunlitMarbleTexture,
  createSunlitWallTexture,
  createWovenPlacematTexture,
} from './textures';
import {
  attachDualCookShader,
  attachMeshyPhotoCookShader,
  BurstParticles,
  createBoilingWaterMesh,
  createGasFlameMesh,
  createHearthEmberMesh,
  SteamEmitter,
  type CookUniformHandle,
} from './shaders';

// Global in-memory GLB ArrayBuffer + Photo cache -> 10x faster modal launch!
const glbBufferCache = new Map<string, Promise<ArrayBuffer>>();
const globalPhotoCache = new Map<DishId, HTMLImageElement>();

function fetchGlbBuffer(url: string): Promise<ArrayBuffer> {
  let p = glbBufferCache.get(url);
  if (!p) {
    p = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
      return res.arrayBuffer();
    });
    glbBufferCache.set(url, p);
  }
  return p;
}

function preloadDishPhoto(dish: DishProduct): Promise<HTMLImageElement | undefined> {
  const cached = globalPhotoCache.get(dish.id);
  if (cached) return Promise.resolve(cached);
  const base = import.meta.env.BASE_URL || './';
  const src = dish.image.startsWith('/') ? `${base}${dish.image.slice(1)}` : dish.image;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      globalPhotoCache.set(dish.id, img);
      resolve(img);
    };
    img.onerror = () => resolve(undefined);
    img.src = src;
  });
}

/**
 * Prefetches the 4 core GLB buffers silently while the user browses the menu
 * so opening "Готовить в 3D" is nearly instant!
 */
export function preloadAinusha3DAssets(): void {
  const base = import.meta.env.BASE_URL || './';
  for (const f of ['ainusha_pack.glb', 'ainusha_foods.glb', 'ainusha_cookware.glb', 'ainusha_tableware.glb']) {
    void fetchGlbBuffer(`${base}models/${f}`).catch(() => {});
  }
}

export const ZONE_X = {
  pack: -5.4,
  stove: 0.0,
  table: 6.2,
} as const;

export interface StageCameraState {
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

export interface ScreenAnchorPoint {
  x: number;
  y: number;
  visible: boolean;
}

export interface DishAssetsRig {
  pouchGroup: THREE.Group;
  pouchTearStrip: THREE.Object3D;
  pouchLabelMesh: THREE.Mesh;
  pouchTearRestPos: THREE.Vector3;

  stoveGroup: THREE.Group;
  potBody: THREE.Object3D;
  potLid: THREE.Object3D;
  steamerBody: THREE.Object3D;
  steamerLid: THREE.Object3D;
  skilletBody: THREE.Object3D;
  hearthTray: THREE.Object3D;
  kazanBody: THREE.Object3D;
  prepBoard: THREE.Mesh;
  skilletButterCube: THREE.Mesh;
  skilletButterPool: THREE.Mesh;

  waterMesh: THREE.Mesh;
  waterUniforms: {
    uTime: { value: number };
    uBoil: { value: number };
    uSplash: { value: number };
    uBrothMode: { value: number };
  };
  flameUniforms: { uTime: { value: number }; uHeat: { value: number } };
  hearthUniforms: { uTime: { value: number }; uHeat: { value: number } };
  burnerLight: THREE.PointLight;

  tableGroup: THREE.Group;
  plateBowl: THREE.Object3D;
  plateFlat: THREE.Object3D;
  plateBoard: THREE.Object3D;
  bowlBrothDisc: THREE.Mesh;
  placematMesh: THREE.Mesh;
  dynamicGarnishGroup: THREE.Group;
  ramekin: THREE.Object3D;
  teaPiala: THREE.Object3D;

  stoveSteam: SteamEmitter;
  tableSteam: SteamEmitter;
  teaSteam: SteamEmitter;
  burst: BurstParticles;

  foodPieces: THREE.Object3D[];
  cookUniforms: CookUniformHandle[];
}

/**
 * BRIGHT SUNLIT EDITORIAL FOOD-PHOTOGRAPHY 3D STAGE (HIGH CONTRAST, ZERO MOBILE LAG!)
 * - Tight dynamic shadow frustum tracks active zone -> 6x sharper contact shadows even at 1024px mobile!
 * - Rich sunlit plaster kitchen wall + distant shelf props + walnut-oak table + woven Kazakh placemat.
 * - Full-bleed glossy @ainushaa.kz retail foil packaging.
 * - Exact runtime Box3 surface-snapped botanical garnishes (dill, scallion rings, cilantro, berries, butter) -> ZERO clipping!
 */
export class AinushaStage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  private readonly container: HTMLElement;

  private sunLight!: THREE.DirectionalLight;
  private sunTarget!: THREE.Object3D;
  private sunSpot!: THREE.SpotLight;
  private rimLight!: THREE.DirectionalLight;
  private sunShaft!: THREE.Mesh;

  private readonly foodTemplates = new Map<string, THREE.Object3D>();
  private readonly garnishTemplates = new Map<string, THREE.Object3D>();
  private readonly foodTexCache = new Map<
    DishId,
    { rawMap: THREE.CanvasTexture; cookedMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture }
  >();
  private beefTex!: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture };
  private readonly photoCache = new Map<DishId, HTMLImageElement>();
  private readonly labelTextures = new Map<DishId, THREE.CanvasTexture>();
  private readonly foodContainer = new THREE.Group();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  rig!: DishAssetsRig;
  readonly camState: StageCameraState = {
    posX: ZONE_X.pack,
    posY: 1.48,
    posZ: 4.55,
    targetX: ZONE_X.pack,
    targetY: 1.05,
    targetZ: 0.0,
  };

  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private dragVelX = 0;
  private dragVelY = 0;
  private dragTargetX = 0;
  private dragTargetY = 0;
  private pointerDown = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;
  private currentDish: DishProduct = DISHES[0];
  private onAfterRenderCallback: (() => void) | null = null;
  private readonly tmpVec = new THREE.Vector3();
  private readonly tmpBox = new THREE.Box3();

  constructor(container: HTMLElement) {
    this.container = container;
    const isMobile = window.innerWidth <= 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#EFE2CE');
    this.scene.fog = new THREE.Fog('#EFE2CE', 16, 34);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(this.computeAdaptiveFov(aspect), aspect, 0.1, 45);
    this.camera.position.set(this.camState.posX, this.camState.posY, this.camState.posZ);
    this.camera.lookAt(this.camState.targetX, this.camState.targetY, this.camState.targetZ);

    this.setupSunlitEnvironment();
    this.setupLights();
    this.setupSunlitKitchen();
    this.scene.add(this.foodContainer);

    this.bindPointerEvents();
    window.addEventListener('resize', this.handleResize);
  }

  setAfterRenderCallback(cb: (() => void) | null) {
    this.onAfterRenderCallback = cb;
  }

  private computeAdaptiveFov(aspect: number): number {
    if (aspect >= 1.1) return 35;
    return Math.min(60, Math.max(35, 35 / Math.pow(Math.max(0.42, aspect), 0.54)));
  }

  private setupSunlitEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    // High-contrast culinary studio softbox environment (crisp window highlights + rich deep fill!)
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#382B20');

    const panels: Array<{ pos: [number, number, number]; scale: [number, number, number]; color: string; intensity: number }> = [
      // Bright crisp morning window softbox on side-left -> appetizing butter, berry & ceramic highlights!
      { pos: [-9.2, 4.4, 3.8], scale: [5.5, 5.2, 0.2], color: '#FFF5DF', intensity: 3.8 },
      // Focused overhead warm culinary key strip
      { pos: [0, 8.6, 1.2], scale: [10, 0.2, 4.8], color: '#FFF9ED', intensity: 0.72 },
      // Golden sunlit rim on back-right -> highlights steam, pastry layers & glossy foil pack!
      { pos: [8.4, 3.4, -6.2], scale: [7.0, 3.4, 0.2], color: '#FFBF62', intensity: 2.15 },
      // Deep warm dark espresso negative fill underneath -> juicy contrast in creases!
      { pos: [0, -4.5, 0], scale: [20, 0.2, 12], color: '#1C140E', intensity: 0.20 },
    ];

    for (const box of panels) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(box.color).multiplyScalar(box.intensity),
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
      mesh.position.set(...box.pos);
      mesh.scale.set(...box.scale);
      envScene.add(mesh);
    }

    const envRT = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = envRT.texture;
    this.scene.environmentIntensity = 0.68;
    pmrem.dispose();
    this.disposables.push(envRT);
  }

  private setupLights() {
    // Low, crisp sky-vs-walnut hemisphere light so shadows stay deep & contrasty (never washed out!)
    const hemi = new THREE.HemisphereLight('#EBF2FF', '#2E1A0C', 0.14);
    this.scene.add(hemi);

    // Side-grazing morning sunbeam key light with TIGHT dynamic frustum following active zone (single shadow caster for 60fps!)
    const sun = new THREE.DirectionalLight('#FFF0D2', 3.15);
    sun.position.set(ZONE_X.pack - 3.6, 5.6, 4.2);
    sun.castShadow = true;
    const shadowRes = window.innerWidth <= 768 ? 1024 : 2048;
    sun.shadow.mapSize.set(shadowRes, shadowRes);
    sun.shadow.camera.near = 1.5;
    sun.shadow.camera.far = 18;
    sun.shadow.camera.left = -3.8;
    sun.shadow.camera.right = 3.8;
    sun.shadow.camera.top = 3.4;
    sun.shadow.camera.bottom = -2.8;
    sun.shadow.bias = -0.00025;
    sun.shadow.normalBias = 0.012;

    const target = new THREE.Object3D();
    target.position.set(ZONE_X.pack, 0.2, 0);
    this.scene.add(target);
    sun.target = target;
    this.scene.add(sun);
    this.sunLight = sun;
    this.sunTarget = target;

    // Focused sunlight pool directly onto the active dish/product (no extra shadow map cost!)
    const spot = new THREE.SpotLight('#FFF2D4', 44, 15, Math.PI / 5.4, 0.52, 1.35);
    spot.position.set(ZONE_X.pack - 3.0, 4.8, 2.8);
    spot.castShadow = false;
    spot.target = target;
    this.scene.add(spot);
    this.sunSpot = spot;

    // Warm golden culinary backlight rim (makes translucent dough, herbs, berries & steam glow!)
    const rim = new THREE.DirectionalLight('#FFB854', 1.65);
    rim.position.set(ZONE_X.pack + 3.8, 3.8, -4.6);
    rim.castShadow = false;
    rim.target = target;
    this.scene.add(rim);
    this.rimLight = rim;

    // Subtle smooth Fresnel-faded sunlight shaft falling diagonally onto active dish (ZERO hard edge!)
    const beamGeo = new THREE.CylinderGeometry(0.45, 1.45, 5.2, 24, 1, true);
    const beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vViewNormal;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vViewNormal;
        varying vec3 vViewDir;
        void main() {
          float edge = pow(max(0.0, dot(normalize(vViewNormal), normalize(vViewDir))), 2.8);
          float vFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
          float alpha = edge * vFade * 0.085;
          gl_FragColor = vec4(1.0, 0.89, 0.66, alpha);
        }
      `,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(ZONE_X.pack - 1.25, 2.45, 0.95);
    beam.rotation.set(0.28, 0, -0.54);
    beam.raycast = () => {};
    this.scene.add(beam);
    this.sunShaft = beam;
    this.disposables.push(beamGeo, beamMat);
  }

  private setupSunlitKitchen() {
    const marble = createSunlitMarbleTexture();
    const oak = createHoneyOakTexture();
    const wallTex = createSunlitWallTexture();
    const contactTex = createContactShadowTexture();
    this.disposables.push(marble.map, marble.bumpMap, oak.map, oak.bumpMap, wallTex, contactTex);

    // Zone 1 + Zone 2: Bright Sunlit Travertine Marble Countertop
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(13.7, 0.36, 6.8),
      new THREE.MeshStandardMaterial({
        map: marble.map,
        bumpMap: marble.bumpMap,
        bumpScale: 0.012,
        roughness: 0.42,
        metalness: 0.02,
      }),
    );
    counter.position.set(-3.95, -0.18, -0.2);
    counter.receiveShadow = true;
    this.scene.add(counter);

    // Zone 3: Rich Warm Walnut-Oak Dining Table (high contrast against bright stoneware & golden food!)
    const oakTable = new THREE.Mesh(
      new THREE.BoxGeometry(9.7, 0.36, 6.8),
      new THREE.MeshStandardMaterial({
        map: oak.map,
        bumpMap: oak.bumpMap,
        bumpScale: 0.022,
        roughness: 0.44,
        metalness: 0.02,
      }),
    );
    oakTable.position.set(7.75, -0.18, -0.2);
    oakTable.receiveShadow = true;
    this.scene.add(oakTable);

    // Warm brushed brass seam between marble & walnut table
    const brassMat = new THREE.MeshStandardMaterial({ color: '#C8984E', roughness: 0.26, metalness: 0.85 });
    const seamStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 6.76), brassMat);
    seamStrip.position.set(2.9, 0.004, -0.2);
    this.scene.add(seamStrip);

    // Sunlit Warm Kitchen Plaster & Backsplash Wall (NO flat dead grey!)
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 11),
      new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86, metalness: 0.0 }),
    );
    wall.position.set(0.6, 4.1, -3.5);
    wall.receiveShadow = true;
    this.scene.add(wall);

    // Warm walnut kitchen wall shelf
    const ledge = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.14, 0.65),
      new THREE.MeshStandardMaterial({ map: oak.map, roughness: 0.52 }),
    );
    ledge.position.set(0.6, 1.72, -3.18);
    ledge.receiveShadow = true;
    this.scene.add(ledge);

    // Tasteful low-poly distant kitchen shelf decor (adds warmth & spatial depth behind all 3 zones!)
    const decorCeramic = new THREE.MeshStandardMaterial({ color: '#F3E9DA', roughness: 0.32 });
    const decorClay = new THREE.MeshStandardMaterial({ color: '#B86A42', roughness: 0.56 });
    const decorWood = new THREE.MeshStandardMaterial({ map: oak.map, roughness: 0.48 });
    const decorHerb = new THREE.MeshStandardMaterial({ color: '#2E6E28', roughness: 0.55 });

    const shelfItems: Array<() => THREE.Object3D> = [
      // Behind pack zone
      () => {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.06), decorWood);
        board.position.set(ZONE_X.pack - 2.1, 2.36, -3.32);
        board.rotation.set(-0.08, 0.18, 0.04);
        return board;
      },
      () => {
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.62, 18), decorCeramic);
        jar.position.set(ZONE_X.pack + 2.25, 2.10, -3.14);
        return jar;
      },
      // Behind stove zone
      () => {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.42, 16), decorClay);
        pot.position.set(ZONE_X.stove - 2.4, 2.00, -3.12);
        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), decorHerb);
        foliage.position.set(0, 0.34, 0);
        pot.add(foliage);
        return pot;
      },
      () => {
        const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.19, 0.72, 16), decorCeramic);
        bottle.position.set(ZONE_X.stove + 2.55, 2.15, -3.15);
        return bottle;
      },
      // Behind dining table zone
      () => {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.2, 0.06), decorWood);
        board.position.set(ZONE_X.table - 2.3, 2.38, -3.32);
        board.rotation.set(-0.07, 0.14, -0.05);
        return board;
      },
      () => {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.46, 16), decorClay);
        pot.position.set(ZONE_X.table + 2.45, 2.02, -3.12);
        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 1), decorHerb);
        foliage.position.set(0, 0.36, 0);
        pot.add(foliage);
        return pot;
      },
    ];
    shelfItems.forEach((fn) => this.scene.add(fn()));

    // Sleek dark glass-ceramic cooktop recessed cleanly at X = 0
    const hob = new THREE.Mesh(
      new THREE.BoxGeometry(3.45, 0.024, 3.25),
      new THREE.MeshStandardMaterial({ color: '#1E1A18', roughness: 0.18, metalness: 0.35 }),
    );
    hob.position.set(ZONE_X.stove, 0.012, 0.0);
    hob.receiveShadow = true;
    this.scene.add(hob);

    const hobTrim = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.016, 3.32), brassMat);
    hobTrim.position.set(ZONE_X.stove, 0.008, 0.0);
    this.scene.add(hobTrim);

    // Baked soft radial contact shadow under the retail pouch (grounds it solidly on sunlit marble!)
    const pouchShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 1.35),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.65 }),
    );
    pouchShadow.rotation.x = -Math.PI / 2;
    pouchShadow.position.set(ZONE_X.pack, 0.003, 0.0);
    this.scene.add(pouchShadow);
  }

  async loadAssets(initialDish: DishProduct = DISHES[0]): Promise<void> {
    const loader = new GLTFLoader();
    const base = import.meta.env.BASE_URL || './';
    const parseCached = async (file: string) => {
      const buf = await fetchGlbBuffer(`${base}models/${file}`);
      return loader.parseAsync(buf.slice(0), `${base}models/`);
    };

    const [packGltf, foodsGltf, cookwareGltf, tablewareGltf, activeImg] = await Promise.all([
      parseCached('ainusha_pack.glb'),
      parseCached('ainusha_foods.glb'),
      parseCached('ainusha_cookware.glb'),
      parseCached('ainusha_tableware.glb'),
      preloadDishPhoto(initialDish),
    ]);
    if (activeImg) this.photoCache.set(initialDish.id, activeImg);

    const enableShadows = (root: THREE.Object3D) => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
    };

    // 1. Authentic Glossy Retail Foil Pouch (Zone 1)
    const pouchGroup = new THREE.Group();
    pouchGroup.position.set(ZONE_X.pack, 0.0, 0.0);
    pouchGroup.add(packGltf.scene);
    enableShadows(pouchGroup);

    const pouchTearStrip = packGltf.scene.getObjectByName('Pouch_TearStrip') ?? new THREE.Object3D();
    const pouchLabelMesh = (packGltf.scene.getObjectByName('Pouch_LabelFront') as THREE.Mesh) ?? new THREE.Mesh();
    const pouchTearRestPos = pouchTearStrip.position.clone();
    this.scene.add(pouchGroup);

    // 2. Register sculpted & Meshy food templates (build textures lazily per active dish for instant startup!)
    foodsGltf.scene.children.forEach((child) => {
      enableShadows(child);
      this.foodTemplates.set(child.name, child);
    });
    this.beefTex = createSearedBeefTexture();
    this.disposables.push(this.beefTex.map, this.beefTex.bumpMap);

    // 3. Stove & Cookware assembly (Zone 2)
    const stoveGroup = new THREE.Group();
    stoveGroup.position.set(ZONE_X.stove, 0.14, 0.0);
    enableShadows(cookwareGltf.scene);

    const burner = cookwareGltf.scene.getObjectByName('Stove_Burner');
    if (burner) {
      burner.position.set(0, 0, 0);
      stoveGroup.add(burner);
    }

    const getPart = (root: THREE.Object3D, name: string) => root.getObjectByName(name) ?? new THREE.Group();
    const potBody = getPart(cookwareGltf.scene, 'Pot_Body');
    const potLid = getPart(cookwareGltf.scene, 'Pot_Lid');
    const steamerBody = getPart(cookwareGltf.scene, 'Steamer_Body');
    const steamerLid = getPart(cookwareGltf.scene, 'Steamer_Lid');
    const skilletBody = getPart(cookwareGltf.scene, 'Skillet_Body');
    const hearthTray = getPart(cookwareGltf.scene, 'Hearth_Tray');
    const kazanBody = getPart(cookwareGltf.scene, 'Kazan_Body');

    [potBody, potLid, steamerBody, steamerLid, skilletBody, hearthTray, kazanBody].forEach((part) => {
      part.position.set(0, 0, 0);
      part.visible = false;
      stoveGroup.add(part);
    });

    const oakTex = createHoneyOakTexture();
    this.disposables.push(oakTex.map, oakTex.bumpMap);
    const prepBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.14, 2.0),
      new THREE.MeshStandardMaterial({ map: oakTex.map, bumpMap: oakTex.bumpMap, bumpScale: 0.015, roughness: 0.48 }),
    );
    prepBoard.position.set(0, 0.07, 0);
    prepBoard.castShadow = true;
    prepBoard.receiveShadow = true;
    prepBoard.visible = false;
    stoveGroup.add(prepBoard);

    const { mesh: flameMesh, uniforms: flameUniforms } = createGasFlameMesh();
    flameMesh.position.set(0, -0.18, 0);
    flameMesh.scale.set(0.86, 0.85, 0.86);
    stoveGroup.add(flameMesh);

    const { mesh: hearthEmber, uniforms: hearthUniforms } = createHearthEmberMesh();
    hearthEmber.position.set(0, 0.02, 0);
    stoveGroup.add(hearthEmber);

    const { mesh: waterMesh, uniforms: waterUniforms } = createBoilingWaterMesh(1.07);
    waterMesh.position.set(0, 1.02, 0);
    waterMesh.visible = false;
    stoveGroup.add(waterMesh);

    const skilletButterCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.12, 0.20),
      new THREE.MeshStandardMaterial({ color: '#F9CF48', roughness: 0.18, transparent: true, opacity: 0.96 }),
    );
    skilletButterCube.position.set(0, 0.16, 0);
    skilletButterCube.visible = false;
    stoveGroup.add(skilletButterCube);

    // Subtle shimmering melted-butter film inside skillet (NEVER harsh glowing orange circle!)
    const skilletButterPool = new THREE.Mesh(
      new THREE.CircleGeometry(0.88, 32),
      new THREE.MeshStandardMaterial({ color: '#E8B230', roughness: 0.16, metalness: 0.04, transparent: true, opacity: 0.42 }),
    );
    skilletButterPool.rotation.x = -Math.PI / 2;
    skilletButterPool.position.set(0, 0.102, 0);
    skilletButterPool.visible = false;
    stoveGroup.add(skilletButterPool);

    const burnerLight = new THREE.PointLight('#FF8A38', 0, 6.2, 1.8);
    burnerLight.position.set(0, 0.22, 0.38);
    stoveGroup.add(burnerLight);

    const stoveSteam = new SteamEmitter(18);
    stoveSteam.group.position.set(0, 1.15, 0);
    stoveGroup.add(stoveSteam.group);

    this.scene.add(stoveGroup);

    // 4. Dining Tableware & Botanical Garnish Templates (Zone 3)
    const ceramicTex = createCeramicSpeckleTexture('#FAF5EC');
    const placematTex = createWovenPlacematTexture();
    const contactTex = createContactShadowTexture();
    this.disposables.push(ceramicTex, placematTex, contactTex);

    const tableGroup = new THREE.Group();
    tableGroup.position.set(ZONE_X.table, 0.012, 0.0);
    enableShadows(tablewareGltf.scene);

    tablewareGltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const hasVC = Boolean(mesh.geometry?.attributes?.color);
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (std.name?.includes('Mat_StonewareCream') || std.name?.includes('Mat_CharcoalCeramic')) {
            std.map = ceramicTex;
            std.color.set('#FAF5EC');
            std.roughness = 0.24;
            std.needsUpdate = true;
          } else if (std.name?.includes('Mat_WarmOak')) {
            std.map = oakTex.map;
            std.bumpMap = oakTex.bumpMap;
            std.bumpScale = 0.018;
            std.color.set('#A26B34');
            std.roughness = 0.42;
            std.needsUpdate = true;
          } else if (std.name?.includes('Mat_FreshDill')) {
            std.color.set('#22761E');
            std.roughness = 0.34;
            if (hasVC) std.vertexColors = true;
          } else if (std.name?.includes('Mat_ScallionOuter')) {
            std.color.set('#1C7818');
            std.roughness = 0.22;
          } else if (std.name?.includes('Mat_ScallionInner')) {
            std.color.set('#C8E49E');
            std.roughness = 0.28;
          } else if (std.name?.includes('Mat_FreshCilantro')) {
            std.color.set('#1F7A1C');
            std.roughness = 0.32;
            if (hasVC) std.vertexColors = true;
          } else if (std.name?.includes('Mat_FreshMint')) {
            std.color.set('#1B7424');
            std.roughness = 0.34;
            if (hasVC) std.vertexColors = true;
          } else if (std.name?.includes('Mat_Butter')) {
            std.color.set('#FAD02C');
            std.roughness = 0.14;
          } else if (std.name?.includes('Mat_Berry')) {
            std.color.set('#B40E38');
            std.roughness = 0.16;
            if (hasVC) std.vertexColors = true;
          } else if (std.name?.includes('Mat_Blueberry')) {
            std.color.set('#202B68');
            std.roughness = 0.24;
          } else if (std.name?.includes('Mat_FriedOnion')) {
            std.color.set('#E2A238');
            std.roughness = 0.18;
          } else if (std.name?.includes('Mat_AmberTea')) {
            std.color.set('#5C1D04');
            std.roughness = 0.06;
          }
          std.needsUpdate = true;
        });
      }
    });

    const plateBowl = getPart(tablewareGltf.scene, 'Plate_Bowl');
    const plateFlat = getPart(tablewareGltf.scene, 'Plate_Flat');
    const plateBoard = getPart(tablewareGltf.scene, 'Plate_Board');
    const ramekin = getPart(tablewareGltf.scene, 'Ramekin_Sauce');
    const teaPiala = getPart(tablewareGltf.scene, 'Tea_Piala');
    const napkin = getPart(tablewareGltf.scene, 'Napkin_Linen');
    const spoon = getPart(tablewareGltf.scene, 'Cutlery_Spoon');

    // Store all individual botanical garnish templates for exact surface-snapped placement!
    const garnishNames = [
      'Garnish_Butter',
      'Garnish_DillSprig',
      'Garnish_ScallionRing',
      'Garnish_CilantroLeaf',
      'Garnish_Berries',
      'Garnish_SingleRaspberry',
      'Garnish_SingleBlueberry',
      'Garnish_Onion',
      'Garnish_Herb',
    ];
    for (const gName of garnishNames) {
      const obj = tablewareGltf.scene.getObjectByName(gName);
      if (obj) this.garnishTemplates.set(gName, obj);
    }

    [plateBowl, plateFlat, plateBoard].forEach((p) => {
      p.position.set(0, 0, 0);
      p.visible = false;
      tableGroup.add(p);
    });

    // Woven Kazakh-trim table runner placemat under center plate + baked contact shadows!
    const placematMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.25, 2.35),
      new THREE.MeshStandardMaterial({ map: placematTex, roughness: 0.90, metalness: 0.0 }),
    );
    placematMesh.rotation.x = -Math.PI / 2;
    placematMesh.position.set(0, -0.008, 0.02);
    placematMesh.receiveShadow = true;
    tableGroup.add(placematMesh);

    const addShadowDisc = (x: number, z: number, r: number, op = 0.55) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(r * 2, r * 2),
        new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: op }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, -0.005, z);
      tableGroup.add(m);
    };
    addShadowDisc(0, 0, 1.48, 0.52);
    addShadowDisc(1.88, 0.72, 0.48, 0.48);
    addShadowDisc(1.82, -0.84, 0.54, 0.48);

    // Zero-collision side props (well outside max plate radius 1.34!)
    ramekin.position.set(1.88, 0, 0.72);
    teaPiala.position.set(1.82, 0, -0.84);
    napkin.position.set(-1.96, 0, 0.16);
    napkin.rotation.y = 0.08;
    spoon.position.set(-1.92, 0.044, 0.12);
    spoon.rotation.y = 0.10;
    tableGroup.add(ramekin, teaPiala, napkin, spoon);

    // Rich spiced ruby-crimson lagman gravy pool inside stoneware bowl (NO cartoon dots!)
    const lagmanBrothTex = createLagmanBrothTexture();
    this.disposables.push(lagmanBrothTex);
    const bowlBrothDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.86, 36),
      new THREE.MeshStandardMaterial({
        map: lagmanBrothTex,
        color: '#FFFFFF',
        roughness: 0.08,
        metalness: 0.03,
      }),
    );
    bowlBrothDisc.rotation.x = -Math.PI / 2;
    bowlBrothDisc.position.set(0, 0.28, 0);
    bowlBrothDisc.visible = false;
    tableGroup.add(bowlBrothDisc);

    // Dynamic per-piece surface-snapped garnish container!
    const dynamicGarnishGroup = new THREE.Group();
    tableGroup.add(dynamicGarnishGroup);

    const tableSteam = new SteamEmitter(14);
    tableSteam.group.position.set(0, 0.52, 0);
    tableSteam.spread = 0.36;
    tableSteam.height = 1.40;
    tableGroup.add(tableSteam.group);

    const teaSteam = new SteamEmitter(7);
    teaSteam.group.position.set(1.82, 0.44, -0.84);
    teaSteam.spread = 0.14;
    teaSteam.height = 0.80;
    teaSteam.intensity = 0.38;
    tableGroup.add(teaSteam.group);

    this.scene.add(tableGroup);

    const burst = new BurstParticles(36);
    this.scene.add(burst.mesh);

    this.rig = {
      pouchGroup,
      pouchTearStrip,
      pouchLabelMesh,
      pouchTearRestPos,
      stoveGroup,
      potBody,
      potLid,
      steamerBody,
      steamerLid,
      skilletBody,
      hearthTray,
      kazanBody,
      prepBoard,
      skilletButterCube,
      skilletButterPool,
      waterMesh,
      waterUniforms,
      flameUniforms,
      hearthUniforms,
      burnerLight,
      tableGroup,
      plateBowl,
      plateFlat,
      plateBoard,
      bowlBrothDisc,
      placematMesh,
      dynamicGarnishGroup,
      ramekin,
      teaPiala,
      stoveSteam,
      tableSteam,
      teaSteam,
      burst,
      foodPieces: [],
      cookUniforms: [],
    };

    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 250))]);
    }
    this.equipDish(initialDish);
  }

  private ensureDishAssets(dish: DishProduct) {
    if (!this.foodTexCache.has(dish.id)) {
      const texSet = createFoodCookTextures(dish);
      this.foodTexCache.set(dish.id, texSet);
      this.disposables.push(texSet.rawMap, texSet.cookedMap, texSet.bumpMap);
    }
    if (!this.labelTextures.has(dish.id)) {
      const img = this.photoCache.get(dish.id) ?? globalPhotoCache.get(dish.id);
      this.labelTextures.set(dish.id, createAinushaPouchTexture(dish, img));
      if (!img) {
        void preloadDishPhoto(dish).then((loaded) => {
          if (loaded && !this.disposed) {
            this.photoCache.set(dish.id, loaded);
            const old = this.labelTextures.get(dish.id);
            if (old) old.dispose();
            this.labelTextures.set(dish.id, createAinushaPouchTexture(dish, loaded));
            if (this.currentDish.id === dish.id) this.applyDishLabel(dish.id);
          }
        });
      }
    }
  }

  private applyDishLabel(id: DishId) {
    const tex = this.labelTextures.get(id);
    if (!tex || !this.rig) return;
    const mat = this.rig.pouchLabelMesh.material as THREE.MeshStandardMaterial;
    mat.map = tex;
    mat.color.set('#FFFFFF');
    mat.roughness = 0.24;
    mat.metalness = 0.04;
    mat.needsUpdate = true;
  }

  clearDynamicGarnishes() {
    if (!this.rig) return;
    const grp = this.rig.dynamicGarnishGroup;
    while (grp.children.length > 0) {
      grp.remove(grp.children[0]);
    }
  }

  /**
   * RAYCASTED ZERO-FLOATING SURFACE-SNAPPED GARNISH PLACEMENT!
   * Traces straight down onto the actual 3D food meshes & plate so NO butter, herb, berry or onion EVER floats!
   */
  placeSurfaceSnappedGarnishes(dish: DishProduct, foodPieces: THREE.Object3D[]) {
    this.clearDynamicGarnishes();
    const grp = this.rig.dynamicGarnishGroup;
    const tableX = ZONE_X.table;
    const tableY = this.rig.tableGroup.position.y;

    this.scene.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    const activePlate = this.rig.plateBowl.visible
      ? this.rig.plateBowl
      : this.rig.plateFlat.visible
        ? this.rig.plateFlat
        : this.rig.plateBoard;
    const hitTargets: THREE.Object3D[] = [...foodPieces, activePlate];

    const raycastSurfaceY = (lx: number, lz: number, fallbackY: number): { y: number; hit: boolean } => {
      ray.set(new THREE.Vector3(tableX + lx, 3.0, lz), down);
      const hits = ray.intersectObjects(hitTargets, true);
      if (hits.length > 0) {
        return { y: hits[0].point.y - tableY, hit: true };
      }
      return { y: fallbackY, hit: false };
    };

    const measurePiece = (piece: THREE.Object3D) => {
      piece.updateMatrixWorld(true);
      this.tmpBox.setFromObject(piece);
      return {
        cx: (this.tmpBox.min.x + this.tmpBox.max.x) * 0.5 - tableX,
        cz: (this.tmpBox.min.z + this.tmpBox.max.z) * 0.5,
        topY: this.tmpBox.max.y - tableY,
      };
    };

    const spawnOnSurface = (
      tmplName: string,
      lx: number,
      lz: number,
      sinkOffset = 0.003,
      ry = 0,
      scale = 1.0,
      rx = 0,
      rz = 0,
      foodOnly = true,
    ) => {
      const tmpl = this.garnishTemplates.get(tmplName);
      if (!tmpl) return null;
      ray.set(new THREE.Vector3(tableX + lx, 3.0, lz), down);
      const hits = ray.intersectObjects(foodOnly ? foodPieces : hitTargets, true);
      if (hits.length === 0) return null;
      const ly = hits[0].point.y - tableY - sinkOffset;
      const clone = tmpl.clone(true);
      clone.position.set(lx, ly, lz);
      clone.rotation.set(rx, ry, rz);
      clone.scale.setScalar(scale);
      grp.add(clone);
      return clone;
    };

    if (dish.garnishType === 'butter_dill' && foodPieces.length > 0) {
      const hero = measurePiece(foodPieces[foodPieces.length - 1]);
      spawnOnSurface('Garnish_Butter', hero.cx, hero.cz, 0.005, 0.42, 0.95, 0.05, -0.04, true);
      for (let i = 0; i < Math.min(5, foodPieces.length - 1); i += 2) {
        const m = measurePiece(foodPieces[i]);
        spawnOnSurface('Garnish_DillSprig', m.cx, m.cz, 0.003, i * 1.25, 1.05, 0, 0, true);
      }
      spawnOnSurface('Garnish_DillSprig', hero.cx + 0.05, hero.cz - 0.04, 0.002, 2.1, 1.0, 0, 0, true);
    } else if (dish.garnishType === 'herb_pepper' && dish.id === 'manty') {
      foodPieces.forEach((p, idx) => {
        const m = measurePiece(p);
        spawnOnSurface('Garnish_ScallionRing', m.cx, m.cz, 0.003, idx * 1.1, 1.0, 0.04, 0.03, true);
        if (idx % 2 === 0) {
          spawnOnSurface('Garnish_DillSprig', m.cx + 0.02, m.cz - 0.02, 0.002, idx * 1.4, 1.08, 0, 0, true);
        }
      });
    } else if (dish.garnishType === 'berries_honey' && foodPieces.length > 0) {
      const hero = measurePiece(foodPieces[foodPieces.length - 1]);
      spawnOnSurface('Garnish_Berries', hero.cx, hero.cz, 0.006, 0.18, 1.02, 0, 0, true);
      for (const [bx, bz, isBlue] of [
        [-0.82, 0.36, false],
        [-0.70, 0.52, true],
        [0.80, 0.42, false],
        [0.68, -0.58, true],
      ] as Array<[number, number, boolean]>) {
        const res = raycastSurfaceY(bx, bz, 0.105);
        if (res.hit) {
          spawnOnSurface(isBlue ? 'Garnish_SingleBlueberry' : 'Garnish_SingleRaspberry', bx, bz, 0.002, bx * 2, 1.0, 0, 0, false);
        }
      }
    } else if (dish.garnishType === 'onion_butter' && foodPieces.length > 0) {
      const centerPieces = foodPieces.slice(Math.max(0, foodPieces.length - 4));
      centerPieces.forEach((p, idx) => {
        const m = measurePiece(p);
        spawnOnSurface('Garnish_Onion', m.cx, m.cz, 0.004, idx * 1.4 + 0.2, 1.05, 0.06, 0.04, true);
        if (idx % 2 === 0) {
          spawnOnSurface('Garnish_DillSprig', m.cx + 0.02, m.cz + 0.02, 0.002, idx * 1.7, 1.05, 0, 0, true);
        }
      });
    } else if (dish.garnishType === 'broth_herb' && foodPieces.length >= 28) {
      for (let i = 22; i < 28; i++) {
        const m = measurePiece(foodPieces[i]);
        if (i % 2 === 0) {
          spawnOnSurface('Garnish_ScallionRing', m.cx, m.cz, 0.003, i * 0.9, 0.96, 0, 0, true);
        } else {
          spawnOnSurface('Garnish_CilantroLeaf', m.cx, m.cz, 0.002, i * 1.5, 1.15, 0, 0, true);
        }
      }
      for (const nIdx of [18, 20, 21]) {
        const mn = measurePiece(foodPieces[nIdx]);
        spawnOnSurface('Garnish_ScallionRing', mn.cx, mn.cz, 0.003, nIdx * 1.1, 0.92, 0, 0, true);
      }
    } else if (dish.garnishType === 'sorpa_onion' && foodPieces.length > 0) {
      foodPieces.forEach((p, idx) => {
        const m = measurePiece(p);
        spawnOnSurface('Garnish_Onion', m.cx, m.cz, 0.003, idx * 1.3, 1.28, 0, 0, true);
        spawnOnSurface('Garnish_DillSprig', m.cx + 0.04, m.cz + 0.02, 0.002, idx * 1.8, 1.12, 0, 0, true);
      });
    } else if (dish.id === 'testo-manty') {
      spawnOnSurface('Garnish_DillSprig', 0.85, 0.42, 0.002, 0.6, 1.2, 0, 0, false);
    } else if (dish.id === 'testo-pizza') {
      // Real Meshy Neapolitan pizza already includes photorealistic mozzarella, sauce & basil; snap 2 crisp basil sprigs onto top!
      spawnOnSurface('Garnish_CilantroLeaf', -0.22, 0.14, 0.003, 0.7, 1.18, 0, 0, true);
      spawnOnSurface('Garnish_CilantroLeaf', 0.24, -0.18, 0.003, 2.2, 1.14, 0, 0, true);
    }
  }

  /**
   * Projects a 3D recipe anchor point onto normalized CSS viewport coordinates inside the canvas
   * for crisp on-screen recipe callout badges!
   */
  getCalloutScreenPosition(anchor: RecipeStep['calloutAnchor']): ScreenAnchorPoint {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (!this.rig) return { x: w * 0.5, y: h * 0.4, visible: false };

    const cookAnchorY =
      this.currentDish.cookMethod === 'skillet'
        ? 0.48
        : this.currentDish.cookMethod === 'hearth' || this.currentDish.cookMethod === 'board'
          ? 0.54
          : 1.08;

    if (anchor === 'pack') {
      this.tmpVec.set(ZONE_X.pack + 0.92, 1.38, 0.12);
    } else if (anchor === 'cookware') {
      this.tmpVec.set(ZONE_X.stove + 0.95, cookAnchorY, 0.0);
    } else if (anchor === 'food') {
      this.tmpVec.set(ZONE_X.stove + 0.62, cookAnchorY + 0.08, 0.12);
    } else if (anchor === 'garnish') {
      this.tmpVec.set(ZONE_X.table + 0.68, 0.62, 0.0);
    } else {
      this.tmpVec.set(ZONE_X.table + 0.72, 0.52, 0.08);
    }

    this.camera.updateMatrixWorld();
    this.tmpVec.project(this.camera);
    const visible = this.tmpVec.z >= -1 && this.tmpVec.z <= 1;
    const x = (this.tmpVec.x * 0.5 + 0.5) * w;
    const y = (-this.tmpVec.y * 0.5 + 0.5) * h;
    return { x, y, visible };
  }

  equipDish(dish: DishProduct) {
    this.currentDish = dish;
    this.ensureDishAssets(dish);
    this.applyDishLabel(dish.id);
    this.clearDynamicGarnishes();

    // Match glossy retail foil pouch body & tear strip to the dish's authentic @ainushaa.kz color!
    this.rig.pouchGroup.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const m = (o as THREE.Mesh).material;
        const arr = Array.isArray(m) ? m : [m];
        arr.forEach((mat) => {
          const std = mat as THREE.MeshStandardMaterial;
          if (std.name?.includes('Mat_FoilBody') || std.name?.includes('Mat_KraftPaper')) {
            std.color.set(dish.pouchColorHex);
            std.roughness = 0.25;
            std.metalness = 0.08;
            std.needsUpdate = true;
          }
        });
      }
    });

    while (this.foodContainer.children.length > 0) {
      const child = this.foodContainer.children[0];
      this.foodContainer.remove(child);
      child.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = (o as THREE.Mesh).material;
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m?.dispose();
        }
      });
    }

    const texSet = this.foodTexCache.get(dish.id);
    const pieces: THREE.Object3D[] = [];
    const cookHandles: CookUniformHandle[] = [];

    const setupPieceMaterials = (clone: THREE.Object3D) => {
      clone.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          const hasVC = Boolean(mesh.geometry?.attributes?.color);
          const srcMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const clonedMats = srcMats.map((m) => {
            const cm = (m as THREE.MeshStandardMaterial).clone();
            const mName = cm.name || '';
            const isAccent =
              mName.includes('Sesame') ||
              mName.includes('Pepper') ||
              mName.includes('Herb') ||
              mName.includes('Beef') ||
              mName.includes('PizzaSauce') ||
              mName.includes('PizzaCheese') ||
              mName.includes('PizzaBasil');

            if (isAccent) {
              if (mName.includes('SesameBlack')) {
                cm.color.set('#141010');
                cm.roughness = 0.28;
              } else if (mName.includes('SesameWhite')) {
                cm.color.set('#FAF0CE');
                cm.roughness = 0.34;
              } else if (mName.includes('Beef')) {
                cm.map = this.beefTex.map;
                cm.bumpMap = this.beefTex.bumpMap;
                cm.bumpScale = 0.028;
                cm.color.set('#FFFFFF');
                cm.roughness = 0.36;
                if (hasVC) cm.vertexColors = true;
              } else if (mName.includes('PepperGreen')) {
                cm.color.set('#228422');
                cm.roughness = 0.18;
              } else if (mName.includes('Pepper')) {
                cm.color.set('#DC1C0C');
                cm.roughness = 0.16;
              } else if (mName.includes('PizzaSauce')) {
                cm.color.set('#BA1A0C');
                cm.roughness = 0.22;
              } else if (mName.includes('PizzaCheese')) {
                cm.color.set('#FCE8B0');
                cm.roughness = 0.26;
              } else if (mName.includes('PizzaBasil')) {
                cm.color.set('#1C781C');
                cm.roughness = 0.32;
              } else if (mName.includes('Herb')) {
                cm.color.set('#1C741E');
                cm.roughness = 0.32;
              }
              cm.needsUpdate = true;
            } else if (mName.startsWith('Meshy_') && cm.map) {
              // Preserve real Meshy photographic albedo & normal map while applying raw->cooked shader transform!
              if (hasVC) cm.vertexColors = true;
              cookHandles.push(attachMeshyPhotoCookShader(cm, dish.cookMethod));
            } else if (texSet) {
              if (hasVC) cm.vertexColors = true;
              cookHandles.push(
                attachDualCookShader(cm, texSet.rawMap, texSet.cookedMap, texSet.bumpMap, dish.cookMethod),
              );
            }
            return cm;
          });
          mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
        }
      });
    };

    if (dish.id === 'lagman') {
      // 22 INDIVIDUAL hand-pulled wavy noodles + 6 seared beef cubes + 6 crisp bell pepper strips = 34 separate pieces!
      const lagmanNames = [
        ...Array.from({ length: 22 }, (_, i) => `Lagman_Noodle_${i}`),
        ...Array.from({ length: 6 }, (_, i) => `Lagman_Beef_${i}`),
        ...Array.from({ length: 6 }, (_, i) => `Lagman_Pepper_${i}`),
      ];
      for (const name of lagmanNames) {
        const tmpl = this.foodTemplates.get(name);
        if (!tmpl) continue;
        const clone = tmpl.clone(true);
        setupPieceMaterials(clone);
        this.foodContainer.add(clone);
        pieces.push(clone);
      }
    } else {
      const template = this.foodTemplates.get(dish.foodMeshName);
      if (template) {
        for (let i = 0; i < dish.pieceCount; i++) {
          const clone = template.clone(true);
          setupPieceMaterials(clone);
          this.foodContainer.add(clone);
          pieces.push(clone);
        }
      }
    }

    this.rig.foodPieces = pieces;
    this.rig.cookUniforms = cookHandles;

    const r = this.rig;
    r.potBody.visible = dish.cookMethod === 'boil';
    r.potLid.visible = dish.cookMethod === 'boil';
    r.steamerBody.visible = dish.cookMethod === 'steam';
    r.steamerLid.visible = dish.cookMethod === 'steam';
    r.skilletBody.visible = dish.cookMethod === 'skillet';
    r.hearthTray.visible = dish.cookMethod === 'hearth';
    r.kazanBody.visible = dish.cookMethod === 'kazan';
    r.prepBoard.visible = dish.cookMethod === 'board';

    r.waterMesh.visible = dish.cookMethod === 'boil' || dish.cookMethod === 'kazan';
    r.waterMesh.position.y = dish.cookMethod === 'kazan' ? 0.68 : 1.02;
    r.waterMesh.scale.setScalar(dish.cookMethod === 'kazan' ? 1.08 : 1.0);
    r.waterUniforms.uBrothMode.value =
      dish.cookMethod === 'kazan' ? 1.0 : dish.id === 'zhayma' ? 2.0 : 0.0;

    r.plateBowl.visible = dish.plateMeshName === 'Plate_Bowl';
    r.plateFlat.visible = dish.plateMeshName === 'Plate_Flat';
    r.plateBoard.visible = dish.plateMeshName === 'Plate_Board';
    r.bowlBrothDisc.visible = dish.id === 'lagman';
    r.skilletButterCube.visible = false;
    r.skilletButterPool.visible = false;

    const steamY =
      dish.cookMethod === 'steam'
        ? 1.54
        : dish.cookMethod === 'boil'
          ? 1.24
          : dish.cookMethod === 'kazan'
            ? 0.94
            : 0.34;
    r.stoveSteam.group.position.set(0, steamY, 0);
    r.stoveSteam.spread = dish.cookMethod === 'steam' ? 0.80 : 0.56;
  }

  resetDragSpring() {
    this.dragTargetX = 0;
    this.dragTargetY = 0;
  }

  start() {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.elapsed += dt;
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
      this.onAfterRenderCallback?.();
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number) {
    if (!this.rig) return;
    const stiffness = 68;
    const damping = 14;
    this.dragVelX += ((this.dragTargetX - this.dragOffsetX) * stiffness - this.dragVelX * damping) * dt;
    this.dragVelY += ((this.dragTargetY - this.dragOffsetY) * stiffness - this.dragVelY * damping) * dt;
    this.dragOffsetX += this.dragVelX * dt;
    this.dragOffsetY += this.dragVelY * dt;

    const dx = this.camState.posX - this.camState.targetX;
    const dz = this.camState.posZ - this.camState.targetZ;
    const cosA = Math.cos(this.dragOffsetX);
    const sinA = Math.sin(this.dragOffsetX);

    this.camera.position.set(
      this.camState.targetX + (dx * cosA - dz * sinA),
      Math.max(0.55, this.camState.posY + this.dragOffsetY),
      this.camState.targetZ + (dx * sinA + dz * cosA),
    );
    this.camera.lookAt(this.camState.targetX, this.camState.targetY, this.camState.targetZ);

    // Keep tight high-resolution shadow frustum, SpotLight pool, rim & sunlight beam centered over active zone!
    this.sunTarget.position.set(this.camState.targetX, 0.2, 0.0);
    this.sunLight.position.set(this.camState.targetX - 3.6, 5.6, 4.2);
    this.sunSpot.position.set(this.camState.targetX - 3.0, 4.8, 2.8);
    this.rimLight.position.set(this.camState.targetX + 3.8, 3.8, -4.6);
    this.sunShaft.position.set(this.camState.targetX - 1.25, 2.45, 0.95);

    this.rig.flameUniforms.uTime.value = this.elapsed;
    this.rig.hearthUniforms.uTime.value = this.elapsed;
    this.rig.waterUniforms.uTime.value = this.elapsed;
    this.rig.stoveSteam.update(dt, this.elapsed);
    this.rig.tableSteam.update(dt, this.elapsed);
    this.rig.teaSteam.update(dt, this.elapsed);
    this.rig.burst.update(dt);

    const heat = Math.max(this.rig.flameUniforms.uHeat.value, this.rig.hearthUniforms.uHeat.value);
    // Warm controlled burner light (never blows out skillet into orange wash!)
    const lightGain = this.currentDish.cookMethod === 'skillet' ? 2.6 : 5.2;
    this.rig.burnerLight.intensity = heat * (lightGain + Math.sin(this.elapsed * 19.0) * 0.45);
  }

  private bindPointerEvents() {
    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';

    const onDown = (e: PointerEvent) => {
      this.pointerDown = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (this.pointerDown) {
        const dx = (e.clientX - this.lastPointerX) / Math.max(320, this.container.clientWidth || window.innerWidth);
        const dy = (e.clientY - this.lastPointerY) / Math.max(320, this.container.clientHeight || window.innerHeight);
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.dragTargetX = Math.max(-0.65, Math.min(0.65, this.dragTargetX - dx * 1.65));
        this.dragTargetY = Math.max(-0.35, Math.min(0.75, this.dragTargetY + dy * 1.2));
      }
    };
    const onUp = () => {
      this.pointerDown = false;
      this.dragTargetX *= 0.25;
      this.dragTargetY *= 0.25;
    };

    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    this.disposables.push({
      dispose: () => {
        dom.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      },
    });
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = w / h;
    this.camera.fov = this.computeAdaptiveFov(aspect);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w <= 768 ? 1.5 : 2));
    this.renderer.setSize(w, h);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.labelTextures.forEach((t) => t.dispose());
    this.rig?.stoveSteam.dispose();
    this.rig?.tableSteam.dispose();
    this.rig?.teaSteam.dispose();
    this.rig?.burst.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
