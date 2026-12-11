import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { DISHES, type DishId, type DishProduct, type StageKey } from '../data/products';
import { solveLeaderLayout, type PlacedCallout, type ProjectedAnchorInput } from './leaderLayout';
import {
  createCeramicSpeckleTexture,
  createKraftTexture,
  createPouchLabelTexture,
  createSlateCounterTexture,
  createWarmOakTexture,
} from './textures';
import {
  attachCookShader,
  BurstParticles,
  createBoilingWaterMesh,
  createGasFlameMesh,
  createHearthEmberMesh,
  SteamEmitter,
  type CookUniformHandle,
} from './shaders';

export const ZONE_X = {
  pack: -4.85,
  stove: 0.0,
  table: 4.85,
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
  pouchBody: THREE.Object3D;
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
  teaPiala: THREE.Object3D;

  stoveSteam: SteamEmitter;
  tableSteam: SteamEmitter;
  teaSteam: SteamEmitter;
  burst: BurstParticles;

  titleMesh: THREE.Object3D | null;
  foodPieces: THREE.Object3D[];
  cookUniforms: CookUniformHandle[];
}

export class AinushaStage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private readonly container: HTMLElement;

  private readonly foodTemplates = new Map<string, THREE.Object3D>();
  private readonly labelTextures = new Map<DishId, THREE.CanvasTexture>();
  private readonly foodContainer = new THREE.Group();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  rig!: DishAssetsRig;
  readonly camState: StageCameraState = {
    posX: ZONE_X.pack,
    posY: 1.52,
    posZ: 4.95,
    targetX: ZONE_X.pack,
    targetY: 1.08,
    targetZ: 0.0,
  };

  // Spring-driven interactive drag/parallax offset (never fights GSAP camera!)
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
  private currentStage: StageKey = 'pack';
  private showCallouts = true;
  private onCalloutsUpdate?: (placed: PlacedCallout[]) => void;

  private readonly tmpVec = new THREE.Vector3();

  constructor(container: HTMLElement, onCalloutsUpdate?: (placed: PlacedCallout[]) => void) {
    this.container = container;
    this.onCalloutsUpdate = onCalloutsUpdate;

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
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#12100E');
    this.scene.fog = new THREE.FogExp2('#12100E', 0.038);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(this.computeAdaptiveFov(aspect), aspect, 0.1, 45);
    this.camera.position.set(this.camState.posX, this.camState.posY, this.camState.posZ);
    this.camera.lookAt(this.camState.targetX, this.camState.targetY, this.camState.targetZ);

    this.setupStudioEnvironment();
    this.setupLights();
    this.setupArchitecture();
    this.setupPostProcessing(isMobile);
    this.scene.add(this.foodContainer);

    this.bindPointerEvents();
    window.addEventListener('resize', this.handleResize);
  }

  private computeAdaptiveFov(aspect: number): number {
    if (aspect >= 1.1) return 37;
    // Widen vertical FOV smoothly on iPhone portrait so pouch, stove, and table are framed cleanly
    return Math.min(58, Math.max(37, 37 / Math.pow(Math.max(0.42, aspect), 0.48)));
  }

  private setupStudioEnvironment() {
    // Procedural warm culinary lightroom baked into PMREM — authentic reflections on copper, brass, ceramic, glazed dough!
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#171310');

    const softboxes: Array<{ pos: [number, number, number]; scale: [number, number, number]; color: string; intensity: number }> = [
      // Overhead soft silk diffuser
      { pos: [0, 8, 2], scale: [14, 0.2, 7], color: '#FFF4E4', intensity: 3.4 },
      // Warm culinary golden key panel (left-front)
      { pos: [-8, 4.5, 6], scale: [6, 5, 0.2], color: '#FFE5C4', intensity: 2.8 },
      // Crisp amber culinary rim strip (back-right)
      { pos: [7, 4, -7], scale: [9, 3.2, 0.2], color: '#FFB873', intensity: 2.4 },
      // Subtle cool slate fill (right-front)
      { pos: [9, 3.5, 5], scale: [5, 4, 0.2], color: '#D6E2F0', intensity: 1.2 },
      // Warm oak table bounce below
      { pos: [3, -4, 0], scale: [12, 0.2, 10], color: '#5A3820', intensity: 0.9 },
    ];

    for (const box of softboxes) {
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
    this.scene.environmentIntensity = 0.66;
    pmrem.dispose();
    this.disposables.push(envRT);
  }

  private setupLights() {
    const hemi = new THREE.HemisphereLight('#FFF0DC', '#1E1510', 0.32);
    this.scene.add(hemi);

    // Primary overhead studio key light with crisp sculpting shadows across all 3 culinary zones
    const key = new THREE.DirectionalLight('#FFEED8', 1.85);
    key.position.set(-2.5, 8.2, 5.2);
    key.castShadow = true;
    const shadowRes = window.innerWidth <= 768 ? 1024 : 2048;
    key.shadow.mapSize.set(shadowRes, shadowRes);
    key.shadow.camera.near = 1.0;
    key.shadow.camera.far = 26;
    key.shadow.camera.left = -9.2;
    key.shadow.camera.right = 9.4;
    key.shadow.camera.top = 5.0;
    key.shadow.camera.bottom = -4.6;
    key.shadow.bias = -0.00045;
    key.shadow.normalBias = 0.028;
    this.scene.add(key);

    // Warm golden backlight rim carving silhouettes of pouch, steam, cookware & food
    const rim = new THREE.DirectionalLight('#FFA44F', 1.25);
    rim.position.set(2.4, 5.0, -5.8);
    this.scene.add(rim);

    // Dedicated warm culinary spotlight over the oak dining table for appetizing plating luster
    const tableSpot = new THREE.SpotLight('#FFE0B8', 10.5, 13, Math.PI * 0.34, 0.68, 1.8);
    tableSpot.position.set(ZONE_X.table + 0.6, 4.9, 1.9);
    tableSpot.target.position.set(ZONE_X.table, 0.25, 0.0);
    this.scene.add(tableSpot, tableSpot.target);
  }

  private setupArchitecture() {
    const slateTex = createSlateCounterTexture();
    const oakTex = createWarmOakTexture();
    this.disposables.push(slateTex.map, slateTex.bumpMap, oakTex.map, oakTex.bumpMap);

    // Zone 1 + Zone 2: Dark obsidian basalt stone kitchen countertop (X = -9.5 .. +2.35)
    const counterGeo = new THREE.BoxGeometry(11.85, 0.36, 6.2);
    const counterMat = new THREE.MeshStandardMaterial({
      map: slateTex.map,
      bumpMap: slateTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.68,
      metalness: 0.08,
    });
    const counter = new THREE.Mesh(counterGeo, counterMat);
    counter.position.set(-3.575, -0.18, -0.2);
    counter.receiveShadow = true;
    this.scene.add(counter);

    // Zone 3: Seamless Warm Dark Oak Dining Table (X = +2.35 .. +10.5)
    const oakGeo = new THREE.BoxGeometry(8.15, 0.36, 6.2);
    const oakMat = new THREE.MeshStandardMaterial({
      map: oakTex.map,
      bumpMap: oakTex.bumpMap,
      bumpScale: 0.02,
      roughness: 0.50,
      metalness: 0.04,
    });
    const oakTable = new THREE.Mesh(oakGeo, oakMat);
    oakTable.position.set(6.425, -0.18, -0.2);
    oakTable.receiveShadow = true;
    this.scene.add(oakTable);

    // Hairline brushed-brass architectural inlay dividing stove slate & oak dining table
    const seamMat = new THREE.MeshStandardMaterial({
      color: '#C8A26A',
      roughness: 0.28,
      metalness: 0.90,
    });
    const seamStrip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.008, 6.16), seamMat);
    seamStrip.position.set(2.35, 0.004, -0.2);
    this.scene.add(seamStrip);

    // Subtle dark architectural culinary backsplash wall catching soft warm light pools
    const wallGeo = new THREE.PlaneGeometry(30, 10);
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#15120F',
      roughness: 0.88,
      metalness: 0.05,
    });
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.set(0.4, 3.8, -3.2);
    wall.receiveShadow = true;
    this.scene.add(wall);

    // Subtle recessed dark stove glass-ceramic hob plate under the cast-iron burner at X = 0
    const hobGeo = new THREE.BoxGeometry(3.4, 0.024, 3.2);
    const hobMat = new THREE.MeshStandardMaterial({
      color: '#0D0C0B',
      roughness: 0.22,
      metalness: 0.35,
    });
    const hob = new THREE.Mesh(hobGeo, hobMat);
    hob.position.set(ZONE_X.stove, 0.012, 0.0);
    hob.receiveShadow = true;
    this.scene.add(hob);

    // Brass stove trim hairline bezel
    const hobTrim = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.016, 3.26), seamMat);
    hobTrim.position.set(ZONE_X.stove, 0.008, 0.0);
    this.scene.add(hobTrim);

    // Soft woven linen dining runner crossing under the plate zone on the oak table
    const runnerMat = new THREE.MeshStandardMaterial({
      color: '#251D17',
      roughness: 0.92,
    });
    const runner = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.012, 5.8), runnerMat);
    runner.position.set(ZONE_X.table, 0.006, -0.15);
    runner.receiveShadow = true;
    this.scene.add(runner);
  }

  private setupPostProcessing(isMobile: boolean) {
    // On mobile (iPhone 390x844), use native WebGL MSAA directly for razor-sharp Retina edges & 60fps!
    if (isMobile) {
      this.composer = null;
      return;
    }
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    try {
      const rt = new THREE.WebGLRenderTarget(w, h, {
        type: THREE.HalfFloatType,
        samples: 4,
      });
      const composer = new EffectComposer(this.renderer, rt);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.20, 0.40, 1.12);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloom;
    } catch {
      this.composer = null;
    }
  }

  async loadAssets(): Promise<void> {
    const loader = new GLTFLoader();
    const [packGltf, foodsGltf, cookwareGltf, tablewareGltf, titleGltf] = await Promise.all([
      loader.loadAsync('/models/ainusha_pack.glb'),
      loader.loadAsync('/models/ainusha_foods.glb'),
      loader.loadAsync('/models/ainusha_cookware.glb'),
      loader.loadAsync('/models/ainusha_tableware.glb'),
      loader.loadAsync('/models/ainusha_title.glb'),
    ]);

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

    const pouchBody = packGltf.scene.getObjectByName('Pouch_Body') ?? packGltf.scene;
    const pouchTearStrip = packGltf.scene.getObjectByName('Pouch_TearStrip') ?? new THREE.Object3D();
    const pouchLabelMesh = (packGltf.scene.getObjectByName('Pouch_LabelFront') as THREE.Mesh) ?? new THREE.Mesh();

    // Apply tactile fibrous kraft texture to kraft surfaces
    packGltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (std.name?.includes('Mat_KraftPaper')) {
            std.map = kraftTex.map;
            std.bumpMap = kraftTex.bumpMap;
            std.bumpScale = 0.012;
            std.color.set('#D2B48C');
            std.roughness = 0.86;
            std.needsUpdate = true;
          }
        });
      }
    });

    const pouchTearRestPos = pouchTearStrip.position.clone();
    this.scene.add(pouchGroup);

    // 2. Volumetric 3D 'AINUSHA' Typography behind Zone 1 (physically occluded by pouch!)
    const titleMesh = titleGltf.scene.getObjectByName('Title_AINUSHA') ?? titleGltf.scene;
    titleMesh.position.set(ZONE_X.pack, 0.66, -1.65);
    titleMesh.scale.setScalar(0.92);
    enableShadows(titleMesh);
    titleMesh.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
        mat.color.set('#B59057');
        mat.roughness = 0.36;
        mat.metalness = 0.72;
      }
    });
    this.scene.add(titleMesh);

    // 3. Register sculpted food mesh templates
    foodsGltf.scene.children.forEach((child) => {
      enableShadows(child);
      this.foodTemplates.set(child.name, child);
    });

    // 4. Stove & Cookware assembly (Zone 2)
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

    // Gas Flame Ring + Hearth Embers + Boiling Water/Broth Surface + Melting Skillet Butter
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

    // Melting butter cube & glossy butter puddle inside cast-iron skillet
    const butterMat = new THREE.MeshStandardMaterial({
      color: '#F5CE52',
      roughness: 0.20,
      metalness: 0.02,
      transparent: true,
      opacity: 0.96,
    });
    const skilletButterCube = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.22), butterMat);
    skilletButterCube.position.set(0, 0.16, 0);
    skilletButterCube.visible = false;
    stoveGroup.add(skilletButterCube);

    const poolMat = new THREE.MeshStandardMaterial({
      color: '#E8B638',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.68,
    });
    const skilletButterPool = new THREE.Mesh(new THREE.CircleGeometry(0.92, 36), poolMat);
    skilletButterPool.rotation.x = -Math.PI / 2;
    skilletButterPool.position.set(0, 0.102, 0);
    skilletButterPool.visible = false;
    stoveGroup.add(skilletButterPool);

    // Dynamic firelight illuminating cookware & slate counter when stove burns!
    const burnerLight = new THREE.PointLight('#FF7A28', 0, 7.5, 1.8);
    burnerLight.position.set(0, 0.24, 0.35);
    stoveGroup.add(burnerLight);

    const stoveSteam = new SteamEmitter(24);
    stoveSteam.group.position.set(0, 1.15, 0);
    stoveGroup.add(stoveSteam.group);

    this.scene.add(stoveGroup);

    // 5. Dining Tableware & Artisanal Garnishes (Zone 3)
    const ceramicTex = createCeramicSpeckleTexture('#EFE8DC');
    const oakTexBoard = createWarmOakTexture();
    this.disposables.push(ceramicTex, oakTexBoard.map, oakTexBoard.bumpMap);

    const tableGroup = new THREE.Group();
    tableGroup.position.set(ZONE_X.table, 0.012, 0.0);
    enableShadows(tablewareGltf.scene);

    tablewareGltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (std.name?.includes('Mat_StonewareCream')) {
            std.map = ceramicTex;
            std.color.set('#E2D9CB');
            std.needsUpdate = true;
          } else if (std.name?.includes('Mat_WarmOak')) {
            std.map = oakTexBoard.map;
            std.bumpMap = oakTexBoard.bumpMap;
            std.bumpScale = 0.018;
            std.needsUpdate = true;
          } else if (std.name?.includes('Mat_FreshDill')) {
            std.color.set('#1E5A1B');
            std.roughness = 0.42;
          } else if (std.name?.includes('Mat_Butter')) {
            std.color.set('#E8B423');
            std.roughness = 0.16;
          } else if (std.name?.includes('Mat_Berry')) {
            std.color.set('#4D0A28');
            std.roughness = 0.14;
          } else if (std.name?.includes('Mat_FriedOnion')) {
            std.color.set('#6E330B');
            std.roughness = 0.28;
          } else if (std.name?.includes('Mat_AmberTea')) {
            std.color.set('#7A2C06');
            std.roughness = 0.06;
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

    // Editorial side props framing the plated dish on the oak table
    ramekin.position.set(1.26, 0, 0.62);
    teaPiala.position.set(1.18, 0, -0.82);
    napkin.position.set(-1.42, 0, 0.16);
    napkin.rotation.y = 0.09;
    spoon.position.set(-1.38, 0.045, 0.12);
    spoon.rotation.y = 0.11;
    tableGroup.add(ramekin, teaPiala, napkin, spoon);

    // Rich broth disc inside bowl (shown for Lagman plating)
    const bowlBrothDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.86, 36),
      new THREE.MeshStandardMaterial({
        color: '#8D280E',
        roughness: 0.10,
        metalness: 0.08,
        transparent: true,
        opacity: 0.90,
      }),
    );
    bowlBrothDisc.rotation.x = -Math.PI / 2;
    bowlBrothDisc.position.set(0, 0.34, 0);
    bowlBrothDisc.visible = false;
    tableGroup.add(bowlBrothDisc);

    // Honey glaze sheen disc for Syrniki plating
    const tableHoneyPool = new THREE.Mesh(
      new THREE.CircleGeometry(0.82, 32),
      new THREE.MeshStandardMaterial({
        color: '#D68216',
        roughness: 0.08,
        metalness: 0.05,
        transparent: true,
        opacity: 0.68,
      }),
    );
    tableHoneyPool.rotation.x = -Math.PI / 2;
    tableHoneyPool.position.set(0, 0.11, 0);
    tableHoneyPool.visible = false;
    tableGroup.add(tableHoneyPool);

    [tableButter, tableHerb, tableBerries, tableOnion].forEach((g) => {
      g.visible = false;
      tableGroup.add(g);
    });

    const tableSteam = new SteamEmitter(16);
    tableSteam.group.position.set(0, 0.52, 0);
    tableSteam.spread = 0.36;
    tableSteam.height = 1.45;
    tableGroup.add(tableSteam.group);

    const teaSteam = new SteamEmitter(8);
    teaSteam.group.position.set(1.18, 0.42, -0.82);
    teaSteam.spread = 0.14;
    teaSteam.height = 0.85;
    teaSteam.intensity = 0.35;
    tableGroup.add(teaSteam.group);

    this.scene.add(tableGroup);

    // 6. Causal Burst Particles (frost puff / water splash / butter sizzle)
    const burst = new BurstParticles(48);
    this.scene.add(burst.mesh);

    this.rig = {
      pouchGroup,
      pouchBody,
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
      teaPiala,
      stoveSteam,
      tableSteam,
      teaSteam,
      burst,
      titleMesh,
      foodPieces: [],
      cookUniforms: [],
    };

    // Wait briefly for web fonts so pouch label canvas paints genuine Playfair Display + Golos Text!
    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]);
    }
    this.rebuildAllLabels();
    this.equipDish(DISHES[0]);
  }

  rebuildAllLabels() {
    for (const dish of DISHES) {
      const old = this.labelTextures.get(dish.id);
      if (old) old.dispose();
      this.labelTextures.set(dish.id, createPouchLabelTexture(dish));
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
    mat.roughness = 0.52;
    mat.metalness = 0.0;
    mat.needsUpdate = true;
  }

  /**
   * Equips the active dish: swaps pouch label, activates exact cookware & plate,
   * and instantiates fresh cloned food pieces wired to a shared cook-progress shader.
   */
  equipDish(dish: DishProduct) {
    this.currentDish = dish;
    this.applyDishLabel(dish.id);

    // Dispose old food clones cleanly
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

    const template = this.foodTemplates.get(dish.foodMeshName);
    const pieces: THREE.Object3D[] = [];
    const cookHandles: CookUniformHandle[] = [];

    if (template) {
      for (let i = 0; i < dish.pieceCount; i++) {
        const clone = template.clone(true);
        clone.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const srcMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            const clonedMats = srcMats.map((m) => {
              const cm = (m as THREE.MeshStandardMaterial).clone();
              const mName = cm.name || '';
              // Only patch primary dough/pastry/noodle materials — keep black sesame, red pepper & herbs crisp!
              const isAccentDetail =
                mName.includes('Sesame') || mName.includes('Pepper') || mName.includes('Herb');
              if (isAccentDetail) {
                if (mName.includes('SesameBlack')) {
                  cm.color.set('#111010');
                  cm.roughness = 0.34;
                } else if (mName.includes('SesameWhite')) {
                  cm.color.set('#F3E4BC');
                  cm.roughness = 0.38;
                } else if (mName.includes('Pepper')) {
                  cm.color.set('#B51D0E');
                  cm.roughness = 0.24;
                } else if (mName.includes('Herb')) {
                  cm.color.set('#1E5E1C');
                  cm.roughness = 0.42;
                }
              } else {
                cookHandles.push(attachCookShader(cm, dish.cookMethod));
              }
              return cm;
            });
            mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
          }
        });
        this.foodContainer.add(clone);
        pieces.push(clone);
      }
    }

    this.rig.foodPieces = pieces;
    this.rig.cookUniforms = cookHandles;

    // Activate matching cookware & tableware
    const r = this.rig;
    r.potBody.visible = dish.cookMethod === 'boil';
    r.potLid.visible = dish.cookMethod === 'boil';
    r.steamerBody.visible = dish.cookMethod === 'steam';
    r.steamerLid.visible = dish.cookMethod === 'steam';
    r.skilletBody.visible = dish.cookMethod === 'skillet';
    r.hearthTray.visible = dish.cookMethod === 'hearth';
    r.kazanBody.visible = dish.cookMethod === 'kazan';

    r.waterMesh.visible = dish.cookMethod === 'boil' || dish.cookMethod === 'kazan';
    r.waterMesh.position.y = dish.cookMethod === 'kazan' ? 0.68 : 1.02;
    r.waterMesh.scale.setScalar(dish.cookMethod === 'kazan' ? 1.07 : 1.0);
    r.waterUniforms.uBrothMode.value = dish.cookMethod === 'kazan' ? 1.0 : 0.0;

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

    // Position stove steam emitter above active vessel opening
    const steamY =
      dish.cookMethod === 'steam'
        ? 1.54
        : dish.cookMethod === 'boil'
          ? 1.24
          : dish.cookMethod === 'kazan'
            ? 0.94
            : 0.34;
    r.stoveSteam.group.position.set(0, steamY, 0);
    r.stoveSteam.spread = dish.cookMethod === 'steam' ? 0.85 : 0.62;
  }

  setActiveStageMeta(stage: StageKey, showCallouts: boolean) {
    this.currentStage = stage;
    this.showCallouts = showCallouts;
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
      this.render();
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number) {
    if (!this.rig) return;

    // Critically damped spring for interactive drag/parallax camera offset
    const stiffness = 68;
    const damping = 14;
    const ax = (this.dragTargetX - this.dragOffsetX) * stiffness - this.dragVelX * damping;
    const ay = (this.dragTargetY - this.dragOffsetY) * stiffness - this.dragVelY * damping;
    this.dragVelX += ax * dt;
    this.dragVelY += ay * dt;
    this.dragOffsetX += this.dragVelX * dt;
    this.dragOffsetY += this.dragVelY * dt;

    // Apply camera position + gentle interactive spring orbit
    const dx = this.camState.posX - this.camState.targetX;
    const dz = this.camState.posZ - this.camState.targetZ;
    const cosA = Math.cos(this.dragOffsetX);
    const sinA = Math.sin(this.dragOffsetX);
    const rx = dx * cosA - dz * sinA;
    const rz = dx * sinA + dz * cosA;

    this.camera.position.set(
      this.camState.targetX + rx,
      Math.max(0.55, this.camState.posY + this.dragOffsetY),
      this.camState.targetZ + rz,
    );
    this.camera.lookAt(this.camState.targetX, this.camState.targetY, this.camState.targetZ);

    // Update shaders & particle emitters
    this.rig.flameUniforms.uTime.value = this.elapsed;
    this.rig.hearthUniforms.uTime.value = this.elapsed;
    this.rig.waterUniforms.uTime.value = this.elapsed;
    this.rig.stoveSteam.update(dt, this.elapsed);
    this.rig.tableSteam.update(dt, this.elapsed);
    this.rig.teaSteam.update(dt, this.elapsed);
    this.rig.burst.update(dt);

    // Subtle realistic flicker on active stove firelight
    const heat = Math.max(this.rig.flameUniforms.uHeat.value, this.rig.hearthUniforms.uHeat.value);
    this.rig.burnerLight.intensity = heat * (13.5 + Math.sin(this.elapsed * 19.0) * 1.4);
  }

  private render() {
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.projectCallouts();
  }

  private projectCallouts() {
    if (!this.onCalloutsUpdate) return;
    if (!this.showCallouts) {
      this.onCalloutsUpdate([]);
      return;
    }

    const specs =
      this.currentStage === 'pack'
        ? this.currentDish.packCallouts
        : this.currentStage === 'cook'
          ? this.currentDish.cookCallouts
          : this.currentDish.platedCallouts;

    const originX =
      this.currentStage === 'pack'
        ? ZONE_X.pack
        : this.currentStage === 'cook'
          ? ZONE_X.stove
          : ZONE_X.table;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    const inputs: ProjectedAnchorInput[] = specs.map((spec) => {
      this.tmpVec.set(originX + spec.anchor[0], spec.anchor[1], spec.anchor[2]);
      this.tmpVec.project(this.camera);
      return {
        id: spec.id,
        label: spec.label,
        note: spec.note,
        side: spec.side,
        screenX: (this.tmpVec.x * 0.5 + 0.5) * w,
        screenY: (-this.tmpVec.y * 0.5 + 0.5) * h,
        ndcZ: this.tmpVec.z,
      };
    });

    const placed = solveLeaderLayout(inputs, {
      width: w,
      height: h,
      topMargin: 108,
      bottomMargin: 210,
      minGap: 78,
    });
    this.onCalloutsUpdate(placed);
  }

  private bindPointerEvents() {
    const dom = this.renderer.domElement;
    dom.style.touchAction = 'pan-y';

    const onDown = (e: PointerEvent) => {
      this.pointerDown = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (this.pointerDown) {
        const dx = (e.clientX - this.lastPointerX) / Math.max(320, window.innerWidth);
        const dy = (e.clientY - this.lastPointerY) / Math.max(320, window.innerHeight);
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.dragTargetX = Math.max(-0.52, Math.min(0.52, this.dragTargetX - dx * 1.45));
        this.dragTargetY = Math.max(-0.35, Math.min(0.65, this.dragTargetY + dy * 1.15));
      } else if (window.innerWidth > 768) {
        // Subtle tactile cursor parallax on desktop
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        this.dragTargetX = nx * 0.085;
        this.dragTargetY = -ny * 0.065;
      }
    };
    const onUp = () => {
      this.pointerDown = false;
      // Spring back gently toward centered composition on release
      this.dragTargetX *= 0.28;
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
    const isMobile = w <= 768;
    const aspect = w / h;

    this.camera.fov = this.computeAdaptiveFov(aspect);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
    this.bloomPass?.resolution.set(w, h);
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
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
