import React, { useCallback, useEffect, useRef, useState } from 'react';
import { addCartItem, computeCartSummary, updateCartQty, type CartItem } from './data/cart';
import { getDishById, type DishId, type DishProduct, type ExtraProduct, type StageKey } from './data/products';
import { AinushaStage } from './scene/AinushaStage';
import { CookingDirector } from './scene/CookingDirector';
import type { PlacedCallout } from './scene/leaderLayout';
import { parseUrlState } from './scene/urlState';
import { BottomDock } from './ui/BottomDock';
import { CartDrawer } from './ui/CartDrawer';
import { CatalogDrawer } from './ui/CatalogDrawer';
import { LeaderOverlay } from './ui/LeaderOverlay';
import { TopBar } from './ui/TopBar';

declare global {
  interface Window {
    __ready?: boolean;
    __app?: {
      renderer: AinushaStage['renderer'];
      scene: AinushaStage['scene'];
      camera: AinushaStage['camera'];
    };
    __ainusha?: {
      jump: (dishId: DishId, stage: StageKey) => void;
      play: (dishId: DishId) => void;
      openCart: (open: boolean) => void;
      openCatalog: (open: boolean) => void;
      getState: () => { dish: DishId; stage: StageKey; ready: boolean; callouts: number };
    };
  }
}

export const App: React.FC = () => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<AinushaStage | null>(null);
  const directorRef = useRef<CookingDirector | null>(null);

  const initialUrl = useRef(parseUrlState(window.location.search));
  const [ready, setReady] = useState(false);
  const [activeDish, setActiveDish] = useState<DishProduct>(() => getDishById(initialUrl.current.dish));
  const [activeStage, setActiveStage] = useState<StageKey>(initialUrl.current.stage);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(() =>
    initialUrl.current.stage === 'pack' ? 0 : initialUrl.current.stage === 'cook' ? 0.55 : 1,
  );
  const [phaseText, setPhaseText] = useState('Упаковка Ainusha');
  const [callouts, setCallouts] = useState<PlacedCallout[]>([]);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 768);

  const [catalogOpen, setCatalogOpen] = useState(initialUrl.current.openCatalog);
  const [cartOpen, setCartOpen] = useState(initialUrl.current.openCart);
  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    initialUrl.current.openCart
      ? [
          { id: 'pelmeni', name: 'Пельмени домашние', weight: '500 г', price: 2200, qty: 2 },
          { id: 'syrniki', name: 'Сырники творожные', weight: '12 шт · 600 г', price: 1700, qty: 1 },
        ]
      : [],
  );
  const [justAdded, setJustAdded] = useState(false);
  const liveStateRef = useRef({ dish: activeDish.id as DishId, stage: activeStage, callouts: 0 });
  liveStateRef.current = { dish: activeDish.id, stage: activeStage, callouts: callouts.length };

  // Track viewport mobile breakpoint
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Boot Three.js continuous stage + Blender GLBs + GSAP CookingDirector
  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let cancelled = false;
    const url = initialUrl.current;
    const mediaReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduced = url.reducedMotionOverride ?? mediaReduced.matches;

    const stage = new AinushaStage(container, (placed) => {
      if (!cancelled) setCallouts(placed);
    });
    stageRef.current = stage;

    const director = new CookingDirector(stage, {
      onStageChange: (st) => {
        if (!cancelled) setActiveStage(st);
      },
      onProgress: (p, text) => {
        if (!cancelled) {
          setProgress(p);
          setPhaseText(text);
        }
      },
      onComplete: () => {
        if (!cancelled) setIsPlaying(false);
      },
    });
    director.reducedMotion = reduced;
    directorRef.current = director;

    const onReducedChange = (e: MediaQueryListEvent) => {
      if (url.reducedMotionOverride === null) {
        director.reducedMotion = e.matches;
      }
    };
    mediaReduced.addEventListener('change', onReducedChange);

    stage
      .loadAssets()
      .then(() => {
        if (cancelled) return;
        const dish = getDishById(url.dish);
        if (url.autoPlay && !reduced) {
          setIsPlaying(true);
          director.playFullCookingFilm(dish);
        } else {
          director.jumpToStage(dish, url.stage);
        }
        stage.start();
        setReady(true);
        window.__ready = true;
        window.__app = {
          renderer: stage.renderer,
          scene: stage.scene,
          camera: stage.camera,
        };
        window.__ainusha = {
          jump: (dishId, st) => {
            const d = getDishById(dishId);
            setActiveDish(d);
            setIsPlaying(false);
            director.jumpToStage(d, st);
          },
          play: (dishId) => {
            const d = getDishById(dishId);
            setActiveDish(d);
            setIsPlaying(true);
            director.playFullCookingFilm(d);
          },
          openCart: (o) => setCartOpen(o),
          openCatalog: (o) => setCatalogOpen(o),
          getState: () => ({
            dish: liveStateRef.current.dish,
            stage: liveStateRef.current.stage,
            ready: true,
            callouts: liveStateRef.current.callouts,
          }),
        };
      })
      .catch((err) => {
        console.error('Ainusha 3D boot error:', err);
      });

    return () => {
      cancelled = true;
      mediaReduced.removeEventListener('change', onReducedChange);
      director.dispose();
      stage.dispose();
      stageRef.current = null;
      directorRef.current = null;
    };
  }, []);

  // Clicking any dish plays its full 3D unboxing -> cooking -> table plating film!
  const handleSelectDish = useCallback((dish: DishProduct) => {
    setActiveDish(dish);
    const director = directorRef.current;
    if (!director) return;
    setIsPlaying(!director.reducedMotion);
    director.playFullCookingFilm(dish);
  }, []);

  const handleSelectStage = useCallback(
    (stageKey: StageKey) => {
      const director = directorRef.current;
      if (!director) return;
      if (stageKey === 'cook' && !director.reducedMotion) {
        setIsPlaying(true);
        director.playFullCookingFilm(activeDish);
      } else {
        setIsPlaying(false);
        director.focusStage(activeDish, stageKey);
      }
    },
    [activeDish],
  );

  const handlePlayCooking = useCallback(() => {
    const director = directorRef.current;
    if (!director) return;
    setIsPlaying(!director.reducedMotion);
    director.playFullCookingFilm(activeDish);
  }, [activeDish]);

  const handleResetHero = useCallback(() => {
    const director = directorRef.current;
    if (!director) return;
    setIsPlaying(false);
    director.focusStage(activeDish, 'pack');
  }, [activeDish]);

  const handleAddDish = useCallback((dish: DishProduct) => {
    setCartItems((prev) =>
      addCartItem(prev, { id: dish.id, name: dish.name, weight: dish.weight, price: dish.price }, 1),
    );
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  }, []);

  const handleAddExtra = useCallback((extra: ExtraProduct) => {
    setCartItems((prev) =>
      addCartItem(prev, { id: extra.id, name: extra.name, weight: extra.weight, price: extra.price }, 1),
    );
  }, []);

  const handleUpdateQty = useCallback((id: string, nextQty: number) => {
    setCartItems((prev) => updateCartQty(prev, id, nextQty));
  }, []);

  const summary = computeCartSummary(cartItems);

  return (
    <main className="app-shell">
      <div ref={hostRef} className="stage-canvas-host" />
      <div className="cinema-vignette" />

      <div className={`loader-curtain ${ready ? 'is-ready' : ''}`} aria-hidden={ready}>
        <div className="loader-wordmark">AINUSHA</div>
        <div className="loader-rule" />
        <div className="loader-caption">Загружаем 3D-кухню · Уральск</div>
      </div>

      <TopBar
        cartCount={summary.count}
        cartSubtotal={summary.subtotal}
        onOpenCatalog={() => setCatalogOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onResetHero={handleResetHero}
      />

      {!catalogOpen && !cartOpen && <LeaderOverlay callouts={callouts} isMobile={isMobile} />}

      <BottomDock
        activeDish={activeDish}
        activeStage={activeStage}
        isPlaying={isPlaying}
        progress={progress}
        phaseText={phaseText}
        justAdded={justAdded}
        onSelectDish={handleSelectDish}
        onSelectStage={handleSelectStage}
        onPlayCooking={handlePlayCooking}
        onAddToCart={handleAddDish}
      />

      <CatalogDrawer
        open={catalogOpen}
        activeDishId={activeDish.id}
        onClose={() => setCatalogOpen(false)}
        onWatchDish={handleSelectDish}
        onAddDish={handleAddDish}
        onAddExtra={handleAddExtra}
      />

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onOpenCatalog={() => setCatalogOpen(true)}
      />
    </main>
  );
};
