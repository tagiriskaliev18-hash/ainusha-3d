import React from 'react';
import { BookOpen, ShoppingBag } from 'lucide-react';
import { formatTenge } from '../data/cart';
import { SHOP_INFO } from '../data/products';

interface TopBarProps {
  cartCount: number;
  cartSubtotal: number;
  onOpenCatalog: () => void;
  onOpenCart: () => void;
  onResetHero: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  cartCount,
  cartSubtotal,
  onOpenCatalog,
  onOpenCart,
  onResetHero,
}) => {
  return (
    <header className="top-bar">
      <button type="button" className="brand-lockup" onClick={onResetHero} aria-label="Ainusha — на главный экран">
        <span className="brand-wordmark">{SHOP_INFO.brand}</span>
        <span className="brand-meta">
          <span className="halal-dot" />
          <span>Халяль ҚМДБ · {SHOP_INFO.city}</span>
        </span>
      </button>

      <div className="top-actions">
        <button type="button" className="glass-btn" onClick={onOpenCatalog}>
          <BookOpen size={15} strokeWidth={1.7} />
          <span>Каталог</span>
        </button>

        <button
          type="button"
          className={`glass-btn glass-btn--cart ${cartCount > 0 ? 'has-items' : ''}`}
          onClick={onOpenCart}
          aria-label={`Корзина: ${cartCount} товаров`}
        >
          <ShoppingBag size={15} strokeWidth={1.75} />
          <span className="cart-label-desktop">Корзина</span>
          {cartCount > 0 ? (
            <span className="cart-pill-total">
              {cartCount} · {formatTenge(cartSubtotal)}
            </span>
          ) : (
            <span className="cart-pill-empty">0</span>
          )}
        </button>
      </div>
    </header>
  );
};
