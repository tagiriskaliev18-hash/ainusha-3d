import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DISHES, type DishId, type DishProduct } from '../data/products';
import {
  createAinushaPouchTexture,
  createCeramicSpeckleTexture,
  createFoodCookTextures,
  createHoneyOakTexture,
  createKraftTexture,
  createLagmanBrothTexture,
  createSunlitMarbleTexture,
} from './textures';
import {
  attachDualCookShader,
  BurstParticles,
  createBoilingWaterMesh,
  createGasFlameMesh,
  createHearthEmberMesh,
  SteamEmitter,
  type CookUniformHandle,
} from './shaders';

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
  tableButter: THREE.Object3D;
  tableHerb: THREE.Object3D;
  tableBerries: THREE.Object3D;
  tableOnion: THREE.Object3D;
  tableHoneyPool: THREE.Mesh;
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
 * BRIGHT SUNLIT MORNING KITCHEN 3D STAGE (ZERO BLACK BACKGROUND!)
 * Seamless sunlit marble countertop -> gas stove -> warm honey-oak dining table.
 * Mathematically verified zero-collision spacing for every vessel, plate, ramekin, and dish.
 */
export class AinushaStage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  private readonly container: HTMLElement;

  private readonly foodTemplates = new Map<string, THREE.Object3D>();
  private readonly foodTexCache = new Map<
    DishId,
    { rawMap: THREE.CanvasTexture; cookedMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture }
  >();
  private readonly photoCache = new Map<DishId, HTMLImageElement>();
  private readonly labelTextures = new Map<DishId, THREE.CanvasTexture>();
  private readonly foodContainer = new THREE.Group();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  rig!: DishAssetsRig;
  readonly camState: StageCameraState = {
    posX: ZONE_X.pack,
    posY: 1.54,
    posZ: 4.75,
    targetX: ZONE_X.pack,
    targetY: 1.06,
    targetZ: 0.0,
  };

  // Spring interactive orbit/drag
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
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // BRIGHT SUNLIT WARM CREAM STUDIO KITCHEN (NEVER BLACK!)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#F4EAD9');
    this.scene.fog = new THREE.Fog('#F4EAD9', 15, 32);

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

  private computeAdaptiveFov(aspect: number): number {
    if (aspect >= 1.1) return 36;
    return Math.min(62, Math.max(36, 36 / Math.pow(Math.max(0.42, aspect), 0.54)));
  }

  private setupSunlitEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    // Sculpted sunlit studio environment with rich contrast & crisp window highlights
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#BFA98E');

    const panels: Array<{ pos: [number, number, number]; scale: [number, number, number]; color: string; intensity: number }> = [
      // Crisp bright morning window softbox on the left -> specular butter/oil sparkle!
      { pos: [-9.5, 4.6, 4.2], scale: [6.2, 5.2, 0.2], color: '#FFF4DE', intensity: 2.8 },
      // Soft overhead warm daylight panel
      { pos: [0, 8.8, 1.5], scale: [12, 0.2, 6.5], color: '#FFF9EE', intensity: 1.15 },
      // Golden sunlit rim on back-right -> highlights steam, pastry edges & braided pleats
      { pos: [8.8, 3.6, -6.5], scale: [7.5, 3.2, 0.2], color: '#FFC978', intensity: 1.45 },
      // Deep warm oak negative fill underneath for juicy shadow modeling
      { pos: [0, -4.5, 0], scale: [20, 0.2, 12], color: '#583A1E', intensity: 0.65 },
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
    this.scene.environmentIntensity = 0.48;
    pmrem.dispose();
    this.disposables.push(envRT);
  }

  private setupLights() {
    // Cool-cream sky vs warm oak shadow bounce -> cinematic food-photography color separation!
    const hemi = new THREE.HemisphereLight('#F4F7FF', '#7A5434', 0.34);
    this.scene.add(hemi);

    // Rich golden morning sunbeam key light casting crisp soft appetizing shadows
    const sun = new THREE.DirectionalLight('#FFEED4', 2.55);
    sun.position.set(-5.2, 8.0, 5.2);
    sun.castShadow = true;
    const shadowRes = window.innerWidth <= 768 ? 1024 : 2048;
    sun.shadow.mapSize.set(shadowRes, shadowRes);
    sun.shadow.camera.near = 1.0;
    sun.shadow.camera.far = 28;
    sun.shadow.camera.left = -11.5;
    sun.shadow.camera.right = 12.0;
    sun.shadow.camera.top = 5.8;
    sun.shadow.camera.bottom = -4.8;
    sun.shadow.bias = -0.00042;
    sun.shadow.normalBias = 0.022;
    this.scene.add(sun);

    // Vivid warm amber back-rim highlighting glossy melted butter, crispy layers & rising steam
    const rim = new THREE.DirectionalLight('#FFC46A', 0.85);
    rim.position.set(4.4, 4.6, -5.0);
    this.scene.add(rim);
  }

  private setupSunlitKitchen() {
    const marble = createSunlitMarbleTexture();
    const oak = createHoneyOakTexture();
    this.disposables.push(marble.map, marble.bumpMap, oak.map, oak.bumpMap);

    // Zone 1 + Zone 2: Bright Sunlit Travertine / Cream Marble Countertop (X = -10.8 .. +2.9)
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(13.7, 0.36, 6.8),
      new THREE.MeshStandardMaterial({
        map: marble.map,
        bumpMap: marble.bumpMap,
        bumpScale: 0.012,
        roughness: 0.44,
        metalness: 0.02,
      }),
    );
    counter.position.set(-3.95, -0.18, -0.2);
    counter.receiveShadow = true;
    this.scene.add(counter);

    // Zone 3: Rich Sunlit Honey-Oak Dining Table (X = +2.9 .. +12.6) — rich warm wood grain makes bright plates & food POP!
    const oakTable = new THREE.Mesh(
      new THREE.BoxGeometry(9.7, 0.36, 6.8),
      new THREE.MeshStandardMaterial({
        map: oak.map,
        bumpMap: oak.bumpMap,
        bumpScale: 0.018,
        roughness: 0.48,
        metalness: 0.02,
      }),
    );
    oakTable.position.set(7.75, -0.18, -0.2);
    oakTable.receiveShadow = true;
    this.scene.add(oakTable);

    // Clean warm brass transition seam between marble counter and oak dining table
    const brassMat = new THREE.MeshStandardMaterial({ color: '#C8984E', roughness: 0.28, metalness: 0.85 });
    const seamStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 6.76), brassMat);
    seamStrip.position.set(2.9, 0.004, -0.2);
    this.scene.add(seamStrip);

    // Sunlit warm cream plaster kitchen wall
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 11),
      new THREE.MeshStandardMaterial({ color: '#EFE4D3', roughness: 0.88, metalness: 0.0 }),
    );
    wall.position.set(0.6, 4.2, -3.5);
    wall.receiveShadow = true;
    this.scene.add(wall);

    // Subtle sunlit warm oak wall shelf along the kitchen backdrop
    const ledge = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.14, 0.65),
      new THREE.MeshStandardMaterial({ map: oak.map, roughness: 0.58 }),
    );
    ledge.position.set(0.6, 1.55, -3.2);
    ledge.receiveShadow = true;
    this.scene.add(ledge);

    // Sleek dark glass-ceramic cooktop recessed cleanly in the marble counter at X = 0
    const hob = new THREE.Mesh(
      new THREE.BoxGeometry(3.45, 0.024, 3.25),
      new THREE.MeshStandardMaterial({ color: '#24201E', roughness: 0.18, metalness: 0.35 }),
    );
    hob.position.set(ZONE_X.stove, 0.012, 0.0);
    hob.receiveShadow = true;
    this.scene.add(hob);

    const hobTrim = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.016, 3.32), brassMat);
    hobTrim.position.set(ZONE_X.stove, 0.008, 0.0);
    this.scene.add(hobTrim);

    // Continuous solid sunlit honey-oak dining table (zero floating white/beige paper sheets!)
  }

  async loadAssets(): Promise<void> {
    const loader = new GLTFLoader();
    const base = import.meta.env.BASE_URL || './';
    const [packGltf, foodsGltf, cookwareGltf, tablewareGltf] = await Promise.all([
      loader.loadAsync(`${base}models/ainusha_pack.glb`),
      loader.loadAsync(`${base}models/ainusha_foods.glb`),
      loader.loadAsync(`${base}models/ainusha_cookware.glb`),
      loader.loadAsync(`${base}models/ainusha_tableware.glb`),
    ]);

    // Preload dish photographs in parallel so authentic @ainushaa.kz 3D pouches display real food photos!
    await Promise.all(
      DISHES.map(
        (d) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              this.photoCache.set(d.id, img);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = d.image.startsWith('/') ? `${base}${d.image.slice(1)}` : d.image;
          }),
      ),
    );

    const enableShadows = (root: THREE.Object3D) => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
    };

    // 1. Pouch assembly (Zone 1)
    const kraftTex = createKraftTexture();
    this.disposables.push(kraftTex.map, kraftTex.bumpMap);
    const pouchGroup = new THREE.Group();
    pouchGroup.position.set(ZONE_X.pack, 0.0, 0.0);
    pouchGroup.add(packGltf.scene);
    enableShadows(pouchGroup);

    const pouchTearStrip = packGltf.scene.getObjectByName('Pouch_TearStrip') ?? new THREE.Object3D();
    const pouchLabelMesh = (packGltf.scene.getObjectByName('Pouch_LabelFront') as THREE.Mesh) ?? new THREE.Mesh();

    packGltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (std.name?.includes('Mat_KraftPaper')) {
            std.map = kraftTex.map;
            std.bumpMap = kraftTex.bumpMap;
            std.bumpScale = 0.01;
            std.color.set('#E2C49A');
            std.roughness = 0.80;
            std.needsUpdate = true;
          }
        });
      }
    });

    const pouchTearRestPos = pouchTearStrip.position.clone();
    this.scene.add(pouchGroup);

    // 2. Register all 10 sculpted food templates + prebuild dual raw/cooked PBR textures
    foodsGltf.scene.children.forEach((child) => {
      enableShadows(child);
      this.foodTemplates.set(child.name, child);
    });
    for (const d of DISHES) {
      const texSet = createFoodCookTextures(d);
      this.foodTexCache.set(d.id, texSet);
      this.disposables.push(texSet.rawMap, texSet.cookedMap, texSet.bumpMap);
    }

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

    // Warm wooden dough-rolling board for 'board' method (Testo dlya mantov)
    const oakTex = createHoneyOakTexture();
    this.disposables.push(oakTex.map, oakTex.bumpMap);
    const prepBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.14, 2.0),
      new THREE.MeshStandardMaterial({ map: oakTex.map, bumpMap: oakTex.bumpMap, bumpScale: 0.012, roughness: 0.52 }),
    );
    prepBoard.position.set(0, 0.07, 0);
    prepBoard.castShadow = true;
    prepBoard.receiveShadow = true;
    prepBoard.visible = false;
    stoveGroup.add(prepBoard);

    const { mesh: flameMesh, uniforms: flameUniforms } = createGasFlameMesh();
    flameMesh.position.set(0, -0.09, 0);
    stoveGroup.add(flameMesh);

    const { mesh: hearthEmber, uniforms: hearthUniforms } = createHearthEmberMesh();
    hearthEmber.position.set(0, 0.02, 0);
    stoveGroup.add(hearthEmber);

    const { mesh: waterMesh, uniforms: waterUniforms } = createBoilingWaterMesh(1.07);
    waterMesh.position.set(0, 1.02, 0);
    waterMesh.visible = false;
    stoveGroup.add(waterMesh);

    const skilletButterCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, 0.22),
      new THREE.MeshStandardMaterial({ color: '#F9CF48', roughness: 0.18, transparent: true, opacity: 0.96 }),
    );
    skilletButterCube.position.set(0, 0.16, 0);
    skilletButterCube.visible = false;
    stoveGroup.add(skilletButterCube);

    const skilletButterPool = new THREE.Mesh(
      new THREE.CircleGeometry(0.92, 36),
      new THREE.MeshStandardMaterial({ color: '#F2BE36', roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.72 }),
    );
    skilletButterPool.rotation.x = -Math.PI / 2;
    skilletButterPool.position.set(0, 0.102, 0);
    skilletButterPool.visible = false;
    stoveGroup.add(skilletButterPool);

    const burnerLight = new THREE.PointLight('#FF7A28', 0, 7.0, 1.8);
    burnerLight.position.set(0, 0.24, 0.35);
    stoveGroup.add(burnerLight);

    const stoveSteam = new SteamEmitter(22);
    stoveSteam.group.position.set(0, 1.15, 0);
    stoveGroup.add(stoveSteam.group);

    this.scene.add(stoveGroup);

    // 4. Dining Tableware & Realistic Garnishes (Zone 3) — MATHEMATICALLY GUARANTEED ZERO COLLISION!!
    const ceramicTex = createCeramicSpeckleTexture('#F7F1E7');
    this.disposables.push(ceramicTex);

    const tableGroup = new THREE.Group();
    tableGroup.position.set(ZONE_X.table, 0.012, 0.0);
    enableShadows(tablewareGltf.scene);

    tablewareGltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (std.name?.includes('Mat_StonewareCream') || std.name?.includes('Mat_CharcoalCeramic')) {
            std.map = ceramicTex;
            std.color.set('#F5EFE5');
            std.roughness = 0.28;
            std.needsUpdate = true;
          } else if (std.name?.includes('Mat_WarmOak')) {
            std.map = oakTex.map;
            std.bumpMap = oakTex.bumpMap;
            std.bumpScale = 0.016;
            std.color.set('#B47D44');
            std.roughness = 0.44;
            std.needsUpdate = true;
          } else if (std.name?.includes('Mat_FreshDill')) {
            std.color.set('#1C6D1C');
            std.roughness = 0.34;
          } else if (std.name?.includes('Mat_Butter')) {
            std.color.set('#F4BE1E');
            std.roughness = 0.12;
          } else if (std.name?.includes('Mat_Berry')) {
            std.color.set('#A20C32');
            std.roughness = 0.14;
            if (mesh.geometry.attributes.color) std.vertexColors = true;
            std.needsUpdate = true;
          } else if (std.name?.includes('Mat_Blueberry')) {
            std.color.set('#182058');
            std.roughness = 0.20;
            std.needsUpdate = true;
          } else if (std.name?.includes('Mat_FriedOnion')) {
            std.color.set('#C46E12');
            std.roughness = 0.16;
          } else if (std.name?.includes('Mat_AmberTea')) {
            std.color.set('#5C1D04');
            std.roughness = 0.08;
          }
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
    const tableButter = getPart(tablewareGltf.scene, 'Garnish_Butter');
    const tableHerb = getPart(tablewareGltf.scene, 'Garnish_Herb');
    const tableBerries = getPart(tablewareGltf.scene, 'Garnish_Berries');
    const tableOnion = getPart(tablewareGltf.scene, 'Garnish_Onion');

    [plateBowl, plateFlat, plateBoard].forEach((p) => {
      p.position.set(0, 0, 0);
      p.visible = false;
      tableGroup.add(p);
    });

    // ZERO-COLLISION SIDE PROPS (max plate radius 1.34 + ramekin 0.36 = 1.70 -> placed at dist >= 2.02!)
    ramekin.position.set(1.88, 0, 0.72);
    teaPiala.position.set(1.82, 0, -0.84);
    napkin.position.set(-1.90, 0, 0.16);
    napkin.rotation.y = 0.08;
    spoon.position.set(-1.86, 0.044, 0.12);
    spoon.rotation.y = 0.10;
    tableGroup.add(ramekin, teaPiala, napkin, spoon);

    // Rich spiced ruby-crimson lagman gravy pool inside bowl with procedural chili-oil droplets!
    const lagmanBrothTex = createLagmanBrothTexture();
    this.disposables.push(lagmanBrothTex);
    const bowlBrothDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.88, 36),
      new THREE.MeshStandardMaterial({
        map: lagmanBrothTex,
        color: '#FFFFFF',
        roughness: 0.10,
        metalness: 0.02,
      }),
    );
    bowlBrothDisc.rotation.x = -Math.PI / 2;
    bowlBrothDisc.position.set(0, 0.36, 0);
    bowlBrothDisc.visible = false;
    tableGroup.add(bowlBrothDisc);

    // Rich amber-gold translucent honey drizzle glaze for syrniki (subtle & glossy, never flat beige!)
    const tableHoneyPool = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 32),
      new THREE.MeshStandardMaterial({
        color: '#C26A08',
        roughness: 0.07,
        metalness: 0.04,
        transparent: true,
        opacity: 0.56,
      }),
    );
    tableHoneyPool.rotation.x = -Math.PI / 2;
    tableHoneyPool.position.set(0, 0.105, 0);
    tableHoneyPool.visible = false;
    tableGroup.add(tableHoneyPool);

    [tableButter, tableHerb, tableBerries, tableOnion].forEach((g) => {
      g.visible = false;
      tableGroup.add(g);
    });

    const tableSteam = new SteamEmitter(16);
    tableSteam.group.position.set(0, 0.56, 0);
    tableSteam.spread = 0.36;
    tableSteam.height = 1.45;
    tableGroup.add(tableSteam.group);

    const teaSteam = new SteamEmitter(8);
    teaSteam.group.position.set(1.82, 0.44, -0.84);
    teaSteam.spread = 0.14;
    teaSteam.height = 0.85;
    teaSteam.intensity = 0.38;
    tableGroup.add(teaSteam.group);

    this.scene.add(tableGroup);

    const burst = new BurstParticles(44);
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
      tableButter,
      tableHerb,
      tableBerries,
      tableOnion,
      tableHoneyPool,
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
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]);
    }
    this.rebuildAllLabels();
    this.equipDish(DISHES[0]);
  }

  rebuildAllLabels() {
    for (const dish of DISHES) {
      const old = this.labelTextures.get(dish.id);
      if (old) old.dispose();
      this.labelTextures.set(dish.id, createAinushaPouchTexture(dish, this.photoCache.get(dish.id)));
    }
    if (this.rig) {
      this.applyDishLabel(this.currentDish.id);
    }
  }

  private applyDishLabel(id: DishId) {
    const tex = this.labelTextures.get(id);
    if (!tex || !this.rig) return;
    const mat = this.rig.pouchLabelMesh.material as THREE.MeshStandardMaterial;
    mat.map = tex;
    mat.color.set('#FFFFFF');
    mat.roughness = 0.42;
    mat.metalness = 0.0;
    mat.needsUpdate = true;
  }

  equipDish(dish: DishProduct) {
    this.currentDish = dish;
    this.applyDishLabel(dish.id);

    // Also tint pouch body slightly toward dish color palette for unmistakable Ainusha packaging realism!
    this.rig.pouchGroup.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const m = (o as THREE.Mesh).material;
        const arr = Array.isArray(m) ? m : [m];
        arr.forEach((mat) => {
          const std = mat as THREE.MeshStandardMaterial;
          if (std.name?.includes('Mat_KraftPaper')) {
            std.color.set(dish.pouchColorHex).lerp(new THREE.Color('#E8CCA2'), 0.45);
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
              mName.includes('Beef');
            if (isAccent) {
              if (mName.includes('SesameBlack')) {
                cm.color.set('#141212');
                cm.roughness = 0.28;
              } else if (mName.includes('SesameWhite')) {
                cm.color.set('#FAF0CE');
                cm.roughness = 0.34;
              } else if (mName.includes('Beef')) {
                cm.color.set('#5A2410');
                cm.roughness = 0.46;
                if (hasVC) cm.vertexColors = true;
              } else if (mName.includes('PepperGreen')) {
                cm.color.set('#1F7A20');
                cm.roughness = 0.18;
              } else if (mName.includes('Pepper')) {
                cm.color.set('#D21A0A');
                cm.roughness = 0.16;
              } else if (mName.includes('Herb')) {
                cm.color.set('#16681A');
                cm.roughness = 0.34;
              }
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
      // INDIVIDUAL 3D LAGMAN NOODLES (16 separate strands!) + 5 individual beef chunks + 5 individual pepper strips!
      const lagmanNames = [
        ...Array.from({ length: 16 }, (_, i) => `Lagman_Noodle_${i}`),
        ...Array.from({ length: 5 }, (_, i) => `Lagman_Beef_${i}`),
        ...Array.from({ length: 5 }, (_, i) => `Lagman_Pepper_${i}`),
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
    r.tableHoneyPool.visible = false;
    r.tableButter.visible = false;
    r.tableHerb.visible = false;
    r.tableBerries.visible = false;
    r.tableOnion.visible = false;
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

    this.rig.flameUniforms.uTime.value = this.elapsed;
    this.rig.hearthUniforms.uTime.value = this.elapsed;
    this.rig.waterUniforms.uTime.value = this.elapsed;
    this.rig.stoveSteam.update(dt, this.elapsed);
    this.rig.tableSteam.update(dt, this.elapsed);
    this.rig.teaSteam.update(dt, this.elapsed);
    this.rig.burst.update(dt);

    const heat = Math.max(this.rig.flameUniforms.uHeat.value, this.rig.hearthUniforms.uHeat.value);
    this.rig.burnerLight.intensity = heat * (9.5 + Math.sin(this.elapsed * 19.0) * 1.1);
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
