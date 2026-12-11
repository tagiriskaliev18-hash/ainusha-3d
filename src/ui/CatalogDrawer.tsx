import React from 'react';
import { ExternalLink, Play, Plus, X } from 'lucide-react';
import { formatTenge } from '../data/cart';
import { DISHES, EXTRA_CATALOG, SHOP_INFO, type DishProduct, type ExtraProduct } from '../data/products';

interface CatalogDrawerProps {
  open: boolean;
  activeDishId: string;
  onClose: () => void;
  onWatchDish: (dish: DishProduct) => void;
  onAddDish: (dish: DishProduct) => void;
  onAddExtra: (extra: ExtraProduct) => void;
}

export const CatalogDrawer: React.FC<CatalogDrawerProps> = ({
  open,
  activeDishId,
  onClose,
  onWatchDish,
  onAddDish,
  onAddExtra,
}) => {
  if (!open) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Полный каталог Ainusha">
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <h2>Каталог {SHOP_INFO.brand}</h2>
            <p className="drawer-sub">{SHOP_INFO.tagline}</p>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Закрыть каталог">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-scroll">
          <div className="catalog-section">
            <h3 className="catalog-heading">Интерактивное 3D-меню</h3>
            <div className="catalog-list">
              {DISHES.map((dish) => (
                <div key={dish.id} className={`catalog-item ${dish.id === activeDishId ? 'is-active' : ''}`}>
                  <div className="catalog-item-main">
                    <div className="catalog-item-top">
                      <strong>{dish.name}</strong>
                      <span className="catalog-price">{formatTenge(dish.price)}</span>
                    </div>
                    <p className="catalog-meta">
                      {dish.weight} · {dish.cookMethodLabel} ({dish.cookTime})
                    </p>
                    <p className="catalog-desc">{dish.ingredients}</p>
                  </div>
                  <div className="catalog-item-actions">
                    <button
                      type="button"
                      className="mini-btn mini-btn--ghost"
                      onClick={() => {
                        onWatchDish(dish);
                        onClose();
                      }}
                    >
                      <Play size={13} fill="currentColor" />
                      <span>Готовить в 3D</span>
                    </button>
                    <button type="button" className="mini-btn mini-btn--solid" onClick={() => onAddDish(dish)}>
                      <Plus size={14} />
                      <span>В корзину</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="catalog-section">
            <h3 className="catalog-heading">Домашнее тесто и заготовки</h3>
            <div className="catalog-list">
              {EXTRA_CATALOG.map((item) => (
                <div key={item.id} className="catalog-item">
                  <div className="catalog-item-main">
                    <div className="catalog-item-top">
                      <strong>{item.name}</strong>
                      <span className="catalog-price">{formatTenge(item.price)}</span>
                    </div>
                    <p className="catalog-meta">{item.weight}</p>
                    <p className="catalog-desc">{item.note}</p>
                  </div>
                  <div className="catalog-item-actions">
                    <button type="button" className="mini-btn mini-btn--solid" onClick={() => onAddExtra(item)}>
                      <Plus size={14} />
                      <span>В корзину</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="shop-info-footer">
            <p>{SHOP_INFO.address}</p>
            <p>{SHOP_INFO.hours}</p>
            <p>{SHOP_INFO.sameDayCutoff} · Бесплатно от {formatTenge(SHOP_INFO.freeDeliveryThreshold)}</p>
            <a href={SHOP_INFO.instagramUrl} target="_blank" rel="noreferrer" className="info-link">
              <span>Instagram @ainushaa.kz</span>
              <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
};
