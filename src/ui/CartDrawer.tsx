import React, { useState } from 'react';
import { Check, Copy, MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  buildWhatsAppOrderText,
  buildWhatsAppOrderUrl,
  computeCartSummary,
  formatTenge,
  type CartItem,
  type OrderCustomer,
} from '../data/cart';
import { SHOP_INFO } from '../data/products';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (id: string, nextQty: number) => void;
  onOpenCatalog: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onOpenCatalog,
}) => {
  const [customer, setCustomer] = useState<OrderCustomer>({
    name: '',
    phone: '',
    address: '',
    comment: '',
  });
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const summary = computeCartSummary(items);
  const waUrl = buildWhatsAppOrderUrl(items, customer);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildWhatsAppOrderText(items, customer));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Корзина заказа Ainusha">
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <h2>Корзина</h2>
            <p className="drawer-sub">{SHOP_INFO.sameDayCutoff}</p>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Закрыть корзину">
            <X size={18} />
          </button>
        </div>

        {/* Free Delivery Progress Meter */}
        <div className="delivery-meter">
          <div className="delivery-meter-row">
            <span>
              {summary.isFreeDelivery
                ? 'Бесплатная доставка по Уральску активна'
                : `До бесплатной доставки: ${formatTenge(summary.remainingForFree)}`}
            </span>
            <strong>{Math.round(summary.progress * 100)}%</strong>
          </div>
          <div className="delivery-bar">
            <div className="delivery-bar-fill" style={{ width: `${summary.progress * 100}%` }} />
          </div>
        </div>

        <div className="drawer-scroll">
          {items.length === 0 ? (
            <div className="cart-empty">
              <p>В корзине пока пусто.</p>
              <p className="cart-empty-sub">Нажмите на любое блюдо в 3D-меню или откройте полный каталог.</p>
              <button
                type="button"
                className="btn-add"
                onClick={() => {
                  onClose();
                  onOpenCatalog();
                }}
              >
                Открыть каталог
              </button>
            </div>
          ) : (
            <>
              <div className="cart-items">
                {items.map((item) => (
                  <div key={item.id} className="cart-row">
                    <div className="cart-row-info">
                      <strong>{item.name}</strong>
                      <span>
                        {item.weight} · {formatTenge(item.price)}
                      </span>
                    </div>
                    <div className="cart-row-controls">
                      <div className="qty-stepper">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, item.qty - 1)}
                          aria-label={`Уменьшить ${item.name}`}
                        >
                          {item.qty === 1 ? <Trash2 size={13} /> : <Minus size={13} />}
                        </button>
                        <span>{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, item.qty + 1)}
                          aria-label={`Увеличить ${item.name}`}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <strong className="cart-row-sum">{formatTenge(item.price * item.qty)}</strong>
                    </div>
                  </div>
                ))}
              </div>

              <div className="checkout-form">
                <h3>Данные для доставки ({SHOP_INFO.city})</h3>
                <label className="field">
                  <span>Имя</span>
                  <input
                    type="text"
                    placeholder="Например, Айгуль"
                    value={customer.name}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, name: e.target.value }))}
                  />
                </label>
                <label className="field">
                  <span>Телефон</span>
                  <input
                    type="tel"
                    placeholder="+7 (7__) ___-__-__"
                    value={customer.phone}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                </label>
                <label className="field">
                  <span>Адрес доставки</span>
                  <input
                    type="text"
                    placeholder="мкр. / улица, дом, квартира"
                    value={customer.address}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, address: e.target.value }))}
                  />
                </label>
                <label className="field">
                  <span>Комментарий</span>
                  <input
                    type="text"
                    placeholder="Удобное время или домофон"
                    value={customer.comment}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, comment: e.target.value }))}
                  />
                </label>
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer-footer">
            <div className="total-line">
              <span>Итого ({summary.count} шт.)</span>
              <strong>{formatTenge(summary.subtotal)}</strong>
            </div>
            <div className="checkout-actions">
              <a href={waUrl} target="_blank" rel="noreferrer" className="btn-whatsapp">
                <MessageCircle size={17} strokeWidth={1.9} />
                <span>Оформить в WhatsApp</span>
              </a>
              <button type="button" className="btn-copy" onClick={handleCopy} title="Скопировать текст заказа">
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <p className="checkout-phone-note">
              Прямой чат с цехом Ainusha: {SHOP_INFO.whatsappDisplay}
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};
