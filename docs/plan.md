# Ainusha 3D Storefront — Design Spec & Implementation Plan

**Goal:** Build an Apple/Teenage Engineering-tier interactive 3D e-commerce web application for **Ainusha** (`@ainushaa.kz`, Uralsk, Halal QMDB), where clicking any dish opens a sculpted 3D craft pouch, launches the contents into dish-specific cookware on a live stove, cooks them with real-time heat/steam/searing shaders, and plates them appetizingly onto a dining table — integrated with a real shopping cart and WhatsApp checkout.

**Architecture:** One continuous Three.js kitchen-to-table world (Countertop `x = -2.4` → Gas Stove `x = 0.0` → Warm Oak Dining Table `x = +2.55`) lit by a procedural warm culinary studio PMREM HDRI, AgX tone mapping, directional soft shadows, and selective subtle bloom (fire/specular only). High-craft PBR `.glb` models are sculpted headlessly in Blender 5.3 and loaded via `GLTFLoader`. GSAP drives causal camera flights and dish cooking choreographies without crossfades or idle wobble. React + TypeScript renders the hairline glass HUD, 3D-projected leader-line callouts, full catalog drawer, and WhatsApp cart.

**Tech Stack:** Vite 6, React 19, TypeScript 5, Three.js (`r170+`), GSAP 3, Blender 5.3 (Python `bpy` asset generator), `@fontsource/playfair-display`, `@fontsource/golos-text`, `@fontsource/jetbrains-mono`, Vitest.

## Global Constraints
- **Palette:** `#12100E` (obsidian slate), `#1E1A17` (stone surface), `#F4EFE6` (warm porcelain/flour), `#D97736` (hearth ember/sear accent), `#C8A26A` (aged brass), `#5E7A52` (fresh herb / Halal badge).
- **Fonts (self-hosted in bundle):** Playfair Display (display/3D title), Golos Text (UI & tabular ₸ prices), JetBrains Mono (technical leader-line callouts). Verify `.woff2` bundled in `dist/assets/`.
- **Real Ainusha Data:** Uralsk, mkr. Severo-Vostok-2, 15/3; WhatsApp `+7 (777) 988-91-01` (`77779889101`); free delivery threshold `10 000 ₸`; same-day delivery before `13:00`; Mon–Sat `09:00–18:00`; Halal QMDB.
- **Motion Doctrine:** One continuous camera, causal motion (click → squash → rip → flight → impact/splash → cook → 0.45s stillness → plate → garnish), exponential ease-out (`expo.out`/`power4.out`) for camera, springs for interactive drag/settle, zero idle wobble, full `prefers-reduced-motion` support.
- **Volumetric Type:** 3D `AINUSHA` letters live inside the 3D scene behind the hero pouch so the pouch physically occludes them; fades/recedes smoothly when transitioning to stove/table so it never collides with leader lines.
- **Responsive & Performance:** Desktop `1440×900` and iPhone `390×844` (adaptive vertical FOV, compact bottom product selector, single mobile callout pill, DPR cap `<= 2` / `<= 1.5` on mobile).

## Review Focus (Edge Cases Pinned by Tests)
1. Rapidly switching dishes mid-cooking animation must cleanly kill previous GSAP timelines, reset cookware/food visibility, and never leave orphaned pieces floating on the stove or table.
2. Free delivery progress & WhatsApp message formatting must handle `0 ₸`, partial totals, exact `10 000 ₸`, quantity increments/decrements to zero, and special characters in customer address/notes.
3. Leader-line layout algorithm must resolve overlapping Y-coordinates in both left/right columns, clamp within viewport margins, and hide anchors behind the camera (`z > 1`).
4. URL query parameters (`?dish=syrniki&stage=plated`, invalid dish IDs, `?reduced=1`) must safely parse with fallback to default `pelmeni` / `pack` without throwing.
5. `prefers-reduced-motion` must jump immediately to target camera vantage and dish state without autoplaying particle storms or sweeping camera flights.

## File Map
- `blender/build_assets.py` — Blender 5.3 headless script sculpting and exporting optimized GLB packs (`public/models/ainusha_pack.glb`, `ainusha_foods.glb`, `ainusha_cookware.glb`, `ainusha_tableware.glb`) + preview render `blender/preview_sheet.png`.
- `src/data/products.ts` — Typed catalog of 6 3D-cooked flagship dishes + 4 extra Ainusha dough/testo products, cooking specs, leader-line callouts, and shop constants.
- `src/data/cart.ts` — Pure cart state reducer, delivery progress calculation (`10 000 ₸`), price formatting (`2 200 ₸`), and WhatsApp order URL generator.
- `src/scene/urlState.ts` — Deep-link state parser (`?dish=&stage=&reduced=`) for sharing & automated verification.
- `src/scene/leaderLayout.ts` — Pure 2D column-separation & occlusion/behind-camera solver for 3D leader-line callouts.
- `src/scene/textures.ts` — Procedural crisp 2K canvas textures (kraft paper, slate, warm oak woodgrain, ceramic speckle, and sharp Cyrillic Ainusha pouch labels per dish).
- `src/scene/shaders.ts` — Custom GLSL materials: gas burner flame ring, boiling water surface with ripples, soft volumetric steam particles, frost/flour burst & splash droplets, and cook-progress `onBeforeCompile` material transform (frosted → glossy/caramelized).
- `src/scene/AinushaStage.ts` — Complete Three.js WebGL stage (PMREM studio lightroom, AgX, directional shadows, selective bloom, continuous slate→stove→oak architecture, 3D volumetric `AINUSHA` title, GLB loader + rigging, spring pointer parallax/drag, adaptive portrait FOV, clean disposal).
- `src/scene/CookingDirector.ts` — GSAP master choreography engine driving per-dish sequences (`pack → open → cook → plated`) across all 5 cooking apparatus types (`pot`, `steamer`, `skillet`, `hearth`, `kazan`) with causal timing and reduced-motion jump mode.
- `src/ui/LeaderOverlay.tsx` — SVG hairline leader lines + edge-column callout cards (desktop) & single active caption pill (mobile `<= 768px`).
- `src/ui/TopBar.tsx` — Minimalist brand mark, Halal badge, Catalog & Cart triggers.
- `src/ui/BottomDock.tsx` — Dish selector strip, stage scrubber (`Упаковка · Готовка · Подача`), replay/cook CTA, and instant «В корзину» button.
- `src/ui/CatalogDrawer.tsx` — Slide-over complete Ainusha catalog (flagships + dough/testo line).
- `src/ui/CartDrawer.tsx` — Slide-over cart with free-delivery bar, Uralsk address form, and WhatsApp checkout.
- `src/App.tsx` — Main orchestration connecting Three.js stage, CookingDirector, leader projection bridge, and store UI; exposes `window.__ainusha` debug/verification hook.
- `tests/store.test.ts` — Vitest suite covering cart math, WhatsApp builder, leader-line collision solver, and URL deep-link parser.
