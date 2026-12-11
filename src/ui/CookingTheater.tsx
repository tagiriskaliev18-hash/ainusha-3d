import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, ChefHat, Flame, MapPin, MessageCircle, RotateCcw, X } from 'lucide-react';
import {
  buildWhatsAppInquiryUrl,
  formatTenge,
  type DishProduct,
  type StageKey,
} from '../data/products';
import { AinushaStage } from '../scene/AinushaStage';
import { CookingDirector } from '../scene/CookingDirector';

interface CookingTheaterProps {
  dish: DishProduct;
  initialStage: StageKey | null;
  reducedMotion: boolean;
  onClose: () => void;
  onFindShop: () => void;
}

declare global {
  interface Window {
    __ainusha3d?: {
      ready: boolean;
      jump: (stage: StageKey) => void;
      jumpStep: (stepIndex: number) => void;
      replay: () => void;
      renderer: AinushaStage['renderer'];
    };
  }
}

/**
 * Automatic Recipe-Driven 3D Cooking Cinema Modal.
 * Plays all 4 authentic recipe steps automatically from glossy retail pouch opening -> stove cooking -> table plating,
 * with synchronized step captions, 3D-tracked callout labels, and an expandable full recipe ingredients drawer!
 */
export const CookingTheater: React.FC<CookingTheaterProps> = ({
  dish,
  initialStage,
  reducedMotion,
  onClose,
  onFindShop,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const calloutRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const lineRef = useRef<SVGLineElement | null>(null);
  const directorRef = useRef<CookingDirector | null>(null);
  const activeStepRef = useRef<number>(0);

  const initialIdx = initialStage === 'plated' ? 3 : initialStage === 'cook' ? 2 : 0;
  const initialProg = initialStage === 'plated' ? 1 : initialStage === 'cook' ? 0.68 : 0.08;
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(initialProg);
  const [activeStepIdx, setActiveStepIdx] = useState(initialIdx);
  const [finished, setFinished] = useState(initialStage === 'plated');
  const [showFullRecipe, setShowFullRecipe] = useState(false);

  const currentStep = dish.recipe.steps[activeStepIdx] ?? dish.recipe.steps[0];

  useEffect(() => {
    activeStepRef.current = activeStepIdx;
  }, [activeStepIdx]);

  // Close cleanly with Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;
    let cancelled = false;

    const stage = new AinushaStage(container);
    const director = new CookingDirector(stage, {
      onStageChange: () => {},
      onProgress: (p, _text, stepIdx) => {
        if (!cancelled) {
          setProgress(p);
          setActiveStepIdx(stepIdx);
        }
      },
      onComplete: () => {
        if (!cancelled) setFinished(true);
      },
    });
    director.reducedMotion = reducedMotion;
    directorRef.current = director;

    // Zero-re-render 60fps leader-line projection for the active 3D recipe callout badge!
    stage.setAfterRenderCallback(() => {
      const box = calloutRef.current;
      const dot = dotRef.current;
      const line = lineRef.current;
      if (!box || !dot || !line || !container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 680) {
        box.style.opacity = '0';
        dot.style.opacity = '0';
        line.style.opacity = '0';
        return;
      }

      const step = dish.recipe.steps[activeStepRef.current] ?? dish.recipe.steps[0];
      const pt = stage.getCalloutScreenPosition(step.calloutAnchor);
      if (!pt.visible) {
        box.style.opacity = '0';
        dot.style.opacity = '0';
        line.style.opacity = '0';
        return;
      }

      // Clamp anchor dot cleanly inside viewport and place callout card safely in the right margin
      // so the callout NEVER overlaps the 3D food model!
      const ax = Math.max(120, Math.min(w - 290, pt.x));
      const ay = Math.max(130, Math.min(h - 210, pt.y));
      const cardX = Math.min(w - 270, Math.max(ax + 72, w * 0.69));
      const cardY = Math.max(106, Math.min(h - 245, ay - 36));

      dot.style.opacity = '1';
      dot.style.transform = `translate3d(${ax - 5}px, ${ay - 5}px, 0)`;

      box.style.opacity = '1';
      box.style.transform = `translate3d(${cardX}px, ${cardY}px, 0)`;

      line.style.opacity = '1';
      line.setAttribute('x1', String(ax));
      line.setAttribute('y1', String(ay));
      line.setAttribute('x2', String(cardX));
      line.setAttribute('y2', String(cardY + 26));
    });

    stage
      .loadAssets(dish)
      .then(() => {
        if (cancelled) return;
        stage.start();
        setLoading(false);

        if (initialStage) {
          director.jumpToStage(dish, initialStage);
          setFinished(initialStage === 'plated');
        } else {
          setFinished(false);
          director.playFullCookingFilm(dish);
        }

        window.__ainusha3d = {
          ready: true,
          jump: (st) => {
            director.jumpToStage(dish, st);
            setFinished(st === 'plated');
          },
          jumpStep: (idx) => {
            director.jumpToRecipeStep(dish, idx);
            setFinished(idx === 3);
          },
          replay: () => {
            setFinished(false);
            director.playFullCookingFilm(dish, true);
          },
          renderer: stage.renderer,
        };
      })
      .catch((err) => {
        console.error('3D theater load error:', err);
      });

    return () => {
      cancelled = true;
      window.__ainusha3d = undefined;
      stage.setAfterRenderCallback(null);
      director.dispose();
      stage.dispose();
      directorRef.current = null;
    };
  }, [dish, initialStage, reducedMotion]);

  const handleReplay = () => {
    if (!directorRef.current) return;
    setFinished(false);
    setShowFullRecipe(false);
    directorRef.current.playFullCookingFilm(dish, true);
  };

  const handleSelectStep = (idx: number) => {
    if (!directorRef.current) return;
    setFinished(false);
    directorRef.current.playFromStep(dish, idx);
  };

  return (
    <div
      className="theater-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`3D-приготовление по рецепту: ${dish.name}`}
      onClick={onClose}
    >
      <div className="theater-frame" onClick={(e) => e.stopPropagation()}>
        <div ref={hostRef} className="theater-canvas-host" />

        {/* Live 3D-projected leader line + floating callout badge (desktop; hidden on mobile so 3D food stays 100% open) */}
        {!loading && !showFullRecipe && (
          <div className="theater-callout-layer" aria-hidden="true">
            <svg className="theater-leader-svg">
              <line ref={lineRef} className="theater-leader-line" x1="0" y1="0" x2="0" y2="0" />
            </svg>
            <div ref={dotRef} className="theater-leader-dot" />
            <div ref={calloutRef} className="theater-callout-card">
              <span className="theater-callout-kicker">{currentStep.tempBadge}</span>
              <strong>{currentStep.calloutLabel}</strong>
              <p>{currentStep.calloutSub}</p>
            </div>
          </div>
        )}

        {loading && (
          <div className="theater-loader">
            <div className="theater-spinner" />
            <span>Открываем фирменную пачку «{dish.shortName}»…</span>
          </div>
        )}

        {/* Top Bar: Dish title + Recipe toggle + Close */}
        <div className="theater-top">
          <div className="theater-top-left">
            <div className="theater-title-pill">
              <ChefHat size={16} className="theater-chef-icon" />
              <strong>{dish.name}</strong>
              <span className="theater-dot" />
              <span className="theater-temp-chip">
                <Flame size={13} />
                {currentStep.tempBadge}
              </span>
            </div>

            {/* Live Recipe Step Caption Card — updates automatically as the 3D dish cooks! */}
            {!loading && (
              <div className="theater-recipe-caption" aria-live="polite">
                <div className="theater-caption-head">
                  <span className="theater-step-badge">Шаг {currentStep.stepNumber} из 4</span>
                  <strong>{currentStep.title}</strong>
                </div>
                <p>{currentStep.instruction}</p>
              </div>
            )}
          </div>

          <div className="theater-top-right">
            <button
              type="button"
              className={`theater-recipe-toggle ${showFullRecipe ? 'is-active' : ''}`}
              onClick={() => setShowFullRecipe((v) => !v)}
            >
              <BookOpen size={16} />
              <span>{showFullRecipe ? 'Скрыть рецепт' : 'Полный рецепт'}</span>
            </button>
            <button type="button" className="theater-close" onClick={onClose} aria-label="Закрыть 3D-просмотр">
              <X size={20} strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Optional expandable full recipe ingredients & chef tip side sheet */}
        {showFullRecipe && (
          <aside className="theater-recipe-drawer" aria-label={`Рецепт: ${dish.name}`}>
            <div className="drawer-head">
              <h3>Рецепт: {dish.name}</h3>
              <span className="drawer-meta">
                {dish.recipe.servings} · {dish.recipe.difficulty}
              </span>
            </div>

            <div className="drawer-block">
              <h4>Ингредиенты</h4>
              <ul>
                {dish.recipe.ingredients.map((ing) => (
                  <li key={ing}>{ing}</li>
                ))}
              </ul>
            </div>

            <div className="drawer-block">
              <h4>Пошаговое приготовление</h4>
              <ol>
                {dish.recipe.steps.map((st, idx) => (
                  <li
                    key={st.stepNumber}
                    className={idx === activeStepIdx ? 'is-current' : ''}
                    onClick={() => handleSelectStep(idx)}
                  >
                    <strong>{st.title}</strong>
                    <span>{st.instruction}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="drawer-tip">
              <strong>Секрет цеха «Айнуша»:</strong> {dish.recipe.chefTip}
            </div>
          </aside>
        )}

        {/* Bottom Dock: 4-step interactive recipe bar + progress + controls */}
        <div className="theater-bottom">
          <div className="theater-steps-bar" role="tablist" aria-label="Шаги рецепта">
            {dish.recipe.steps.map((st, idx) => (
              <button
                key={st.stepNumber}
                type="button"
                role="tab"
                aria-selected={idx === activeStepIdx}
                className={`theater-step-pill ${idx === activeStepIdx ? 'is-active' : idx < activeStepIdx ? 'is-done' : ''}`}
                onClick={() => handleSelectStep(idx)}
              >
                <span className="step-num">{st.stepNumber}</span>
                <span className="step-label">{st.title}</span>
              </button>
            ))}
          </div>

          <div className="theater-progress-track" aria-hidden="true">
            <div className="theater-progress-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>

          <div className="theater-bottom-row">
            <div className="theater-dish-meta">
              <span className="theater-price">{formatTenge(dish.price)}</span>
              <span className="theater-weight">
                {dish.weight} · {dish.piecesNote} · {dish.cookTime}
              </span>
            </div>

            <div className="theater-actions">
              <button
                type="button"
                className="btn-theater-ghost"
                onClick={handleReplay}
                title="Повторить анимацию готовки по рецепту"
              >
                <RotateCcw size={16} />
                <span>{finished ? 'Готовить ещё раз' : 'Сначала'}</span>
              </button>

              <button
                type="button"
                className="btn-theater-outline"
                onClick={() => {
                  onClose();
                  onFindShop();
                }}
              >
                <MapPin size={16} />
                <span>Где купить</span>
              </button>

              <a
                href={buildWhatsAppInquiryUrl(dish)}
                target="_blank"
                rel="noreferrer"
                className="btn-theater-primary"
              >
                <MessageCircle size={16} />
                <span>Написать в WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
