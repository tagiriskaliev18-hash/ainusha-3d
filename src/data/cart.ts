import { SHOP_INFO } from './products';

export interface CartItem {
  id: string;
  name: string;
  weight: string;
  price: number;
  qty: number;
}

export interface OrderCustomer {
  name: string;
  phone: string;
  address: string;
  comment: string;
}

export function formatTenge(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`;
}

export function addCartItem(
  items: CartItem[],
  item: Omit<CartItem, 'qty'>,
  delta = 1,
): CartItem[] {
  if (delta <= 0) return items;
  const existing = items.find((x) => x.id === item.id);
  if (existing) {
    return items.map((x) => (x.id === item.id ? { ...x, qty: x.qty + delta } : x));
  }
  return [...items, { ...item, qty: delta }];
}

export function updateCartQty(items: CartItem[], id: string, nextQty: number): CartItem[] {
  if (nextQty <= 0) {
    return items.filter((x) => x.id !== id);
  }
  return items.map((x) => (x.id === id ? { ...x, qty: Math.floor(nextQty) } : x));
}

export function computeCartSummary(items: CartItem[]) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const count = items.reduce((sum, item) => sum + item.qty, 0);
  const threshold = SHOP_INFO.freeDeliveryThreshold;
  const remainingForFree = Math.max(0, threshold - subtotal);
  const isFreeDelivery = subtotal >= threshold && subtotal > 0;
  const progress = threshold > 0 ? Math.min(1, subtotal / threshold) : 1;

  return {
    subtotal,
    count,
    threshold,
    remainingForFree,
    isFreeDelivery,
    progress,
  };
}

export function buildWhatsAppOrderText(items: CartItem[], customer: OrderCustomer): string {
  const summary = computeCartSummary(items);
  const lines: string[] = [
    'Здравствуйте, Ainusha! Хочу оформить заказ с сайта:',
    '',
  ];

  items.forEach((item, idx) => {
    lines.push(
      `${idx + 1}. ${item.name} (${item.weight}) × ${item.qty} = ${formatTenge(item.price * item.qty)}`,
    );
  });

  lines.push('');
  lines.push(`Итого: ${formatTenge(summary.subtotal)}`);
  lines.push(
    summary.isFreeDelivery
      ? 'Доставка: Бесплатно (заказ от 10 000 ₸)'
      : 'Доставка: по тарифу курьера по г. Уральск',
  );

  const trimmedName = customer.name.trim();
  const trimmedPhone = customer.phone.trim();
  const trimmedAddress = customer.address.trim();
  const trimmedComment = customer.comment.trim();

  if (trimmedName) lines.push(`Имя: ${trimmedName}`);
  if (trimmedPhone) lines.push(`Телефон: ${trimmedPhone}`);
  if (trimmedAddress) lines.push(`Адрес (Уральск): ${trimmedAddress}`);
  if (trimmedComment) lines.push(`Комментарий: ${trimmedComment}`);

  return lines.join('\n');
}

export function buildWhatsAppOrderUrl(items: CartItem[], customer: OrderCustomer): string {
  const text = buildWhatsAppOrderText(items, customer);
  return `https://wa.me/${SHOP_INFO.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
