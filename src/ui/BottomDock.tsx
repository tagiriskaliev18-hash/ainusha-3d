import React from 'react';
import { Check, Flame, Play, RotateCcw, ShoppingBag } from 'lucide-react';
import { formatTenge } from '../data/cart';
import { DISHES, type DishProduct, type StageKey } from '../data/products';

interface BottomDockProps {
  activeDish: DishProduct;
  activeStage: StageKey;
  isPlaying: boolean;
  progress: number;
  phaseText: string;
  justAdded: boolean;
  onSelectDish: (dish: DishProduct) => void;
  onSelectStage: (stage: StageKey) => void;
  onPlayCooking: () => void;
  onAddToCart: (dish: DishProduct) => void;
}

const STAGES: Array<{ key: StageKey; num: string; label: string }> = [
  { key: 'pack', num: '01', label: 'Упаковка' },
  { key: 'cook', num: '02', label: 'Готовка' },
  { key: 'plated', num: '03', label: 'Подача' },
];

export const BottomDock: React.FC<BottomDockProps> = ({
  activeDish,
  activeStage,
  isPlaying,
  progress,
  phaseText,
  justAdded,
  onSelectDish,
  onSelectStage,
  onPlayCooking,
  onAddToCart,
}) => {
  return (
    <section className="bottom-dock" aria-label="Выбор полуфабрикатов и управление 3D-готовкой">
      {/* Upper Control Strip: Active Dish Specs + Stage Scrubber + Action CTAs */}
      <div className="dock-control-row">
        <div className="dock-dish-info">
          <div className="dock-dish-title-row">
            <h1 className="dock-dish-name">{activeDish.name}</h1>
            <span className="dock-dish-weight">{activeDish.weight}</span>
          </div>
          <p className="dock-dish-sub">
            {isPlaying ? phaseText : `${activeDish.cookMethodLabel} · ${activeDish.cookTime} · ${activeDish.subtitle}`}
          </p>
        </div>

        <div className="stage-stepper" role="tablist" aria-label="Этапы приготовления">
          <div className="stage-track" aria-hidden="true">
            <div className="stage-track-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          {STAGES.map((st) => {
            const active = activeStage === st.key;
            return (
              <button
                key={st.key}
                type="button"
                role="tab"
                aria-selected={active}
                className={`stage-tab ${active ? 'is-active' : ''}`}
                onClick={() => onSelectStage(st.key)}
              >
                <span className="stage-num">{st.num}</span>
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>

        <div className="dock-cta-group">
          <button
            type="button"
            className="btn-cook"
            onClick={onPlayCooking}
            title="Запустить 3D-анимацию вскрытия, готовки и подачи"
          >
            {activeStage === 'plated' && !isPlaying ? (
              <>
                <RotateCcw size={15} strokeWidth={1.85} />
                <span>Повторить</span>
              </>
            ) : isPlaying ? (
              <>
                <Flame size={15} strokeWidth={1.85} />
                <span>Готовится…</span>
              </>
            ) : (
              <>
                <Play size={15} strokeWidth={1.85} fill="currentColor" />
                <span>Приготовить</span>
              </>
            )}
          </button>

          <button
            type="button"
            className={`btn-add ${justAdded ? 'is-added' : ''}`}
            onClick={() => onAddToCart(activeDish)}
          >
            {justAdded ? <Check size={16} strokeWidth={2.2} /> : <ShoppingBag size={15} strokeWidth={1.8} />}
            <span>{justAdded ? 'В корзине' : formatTenge(activeDish.price)}</span>
          </button>
        </div>
      </div>

      {/* Lower Strip: All 6 Clickable Interactive 3D Positions */}
      <nav className="dish-selector" aria-label="Позиции меню Ainusha">
        {DISHES.map((dish) => {
          const isSelected = dish.id === activeDish.id;
          return (
            <button
              key={dish.id}
              type="button"
              className={`dish-pill ${isSelected ? 'is-selected' : ''}`}
              onClick={() => onSelectDish(dish)}
              aria-pressed={isSelected}
            >
              <span className="dish-pill-dot" style={{ backgroundColor: dish.accentHex }} />
              <span className="dish-pill-name">{dish.shortName}</span>
              <span className="dish-pill-price">{formatTenge(dish.price)}</span>
            </button>
          );
        })}
      </nav>
    </section>
  );
};
