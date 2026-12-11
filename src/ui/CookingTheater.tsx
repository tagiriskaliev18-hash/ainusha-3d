import React, { useEffect, useRef, useState } from 'react';
import { MapPin, MessageCircle, RotateCcw, X } from 'lucide-react';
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
      replay: () => void;
      renderer: AinushaStage['renderer'];
    };
  }
}

/**
 * Automatic Sunlit 3D Cooking Cinema Modal.
 * The moment a visitor clicks any product in the catalog, the 3D scene opens and AUTOMATICALLY plays
 * the entire sequence (pouch opens -> raw food flies out -> cooks & changes color -> served on table)
 * with ZERO buttons the user has to press to cook.
 */
export const CookingTheater: React.FC<CookingTheaterProps> = ({
  dish,
  initialStage,
  reducedMotion,
  onClose,
  onFindShop,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const directorRef = useRef<CookingDirector | null>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [phaseText, setPhaseText] = useState('Готовим солнечную 3D-кухню…');
  const [finished, setFinished] = useState(false);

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
      onProgress: (p, text) => {
        if (!cancelled) {
          setProgress(p);
          setPhaseText(text);
        }
      },
      onComplete: () => {
        if (!cancelled) setFinished(true);
      },
    });
    director.reducedMotion = reducedMotion;
    directorRef.current = director;

    stage
      .loadAssets()
      .then(() => {
        if (cancelled) return;
        stage.start();
        setLoading(false);

        if (initialStage) {
          director.jumpToStage(dish, initialStage);
          setFinished(initialStage === 'plated');
        } else {
          // AUTOMATICALLY play full cooking film with zero extra clicks required!
          setFinished(false);
          director.playFullCookingFilm(dish);
        }

        window.__ainusha3d = {
          ready: true,
          jump: (st) => {
            director.jumpToStage(dish, st);
            setFinished(st === 'plated');
          },
          replay: () => {
            setFinished(false);
            director.playFullCookingFilm(dish);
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
      director.dispose();
      stage.dispose();
      directorRef.current = null;
    };
  }, [dish, initialStage, reducedMotion]);

  const handleReplay = () => {
    if (!directorRef.current) return;
    setFinished(false);
    directorRef.current.playFullCookingFilm(dish);
  };

  return (
    <div
      className="theater-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`3D-приготовление: ${dish.name}`}
      onClick={onClose}
    >
      <div className="theater-frame" onClick={(e) => e.stopPropagation()}>
        <div ref={hostRef} className="theater-canvas-host" />

        {loading && (
          <div className="theater-loader">
            <div className="theater-spinner" />
            <span>Открываем пачку «{dish.shortName}»…</span>
          </div>
        )}

        {/* Minimal clean top bar: only dish title + live status + close button */}
        <div className="theater-top">
          <div className="theater-title-pill">
            <strong>{dish.name}</strong>
            <span className="theater-dot" />
            <span>{phaseText}</span>
          </div>
          <button type="button" className="theater-close" onClick={onClose} aria-label="Закрыть 3D-просмотр">
            <X size={20} strokeWidth={2.2} />
          </button>
        </div>

        {/* Ultra-simple bottom bar: quiet progress filament + replay + find shop / WhatsApp */}
        <div className="theater-bottom">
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
                title="Повторить анимацию готовки"
              >
                <RotateCcw size={16} />
                <span>{finished ? 'Смотреть ещё раз' : 'Сначала'}</span>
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
