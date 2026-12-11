export type DishId =
  | 'pelmeni'
  | 'manty'
  | 'syrniki'
  | 'vareniki'
  | 'samsa'
  | 'lagman'
  | 'zhayma'
  | 'testo-manty'
  | 'testo-sloenoe'
  | 'testo-pizza';

export type ProductCategory = 'semifinished' | 'dough';
export type CookMethod = 'boil' | 'steam' | 'skillet' | 'hearth' | 'kazan' | 'board';
export type StageKey = 'pack' | 'cook' | 'plated';

export interface DishProduct {
  id: DishId;
  category: ProductCategory;
  name: string;
  shortName: string;
  kzName: string;
  price: number;
  weight: string;
  piecesNote: string;
  cookTime: string;
  cookTemp: string;
  cookMethod: CookMethod;
  cookMethodLabel: string;
  tagline: string;
  composition: string;
  image: string;
  pouchColorHex: string;
  pouchAccentHex: string;
  foodMeshName: string;
  plateMeshName: 'Plate_Bowl' | 'Plate_Flat' | 'Plate_Board';
  pieceCount: number;
  garnishType: 'butter_dill' | 'herb_pepper' | 'berries_honey' | 'onion_butter' | 'sesame_steam' | 'broth_herb' | 'sorpa_onion';
}

export interface ComboSet {
  id: string;
  name: string;
  price: number;
  itemsSummary: string;
  tag: string;
  image: string;
}

export const SHOP_INFO = {
  brandName: 'Айнуша',
  taglineKz: 'ммм... дәмді',
  handle: '@ainushaa.kz',
  followers: '53,8 тыс.',
  productsCount: '45+ видов',
  founders: 'Ернар и Гүлперизат Нурболатовы',
  legalSeller: 'Семейный цех «Айнуша» (ИП Ерсултан)',
  city: 'Уральск (Орал)',
  address: 'г. Уральск, мкр. Северо-Восток-2, 15/3 (цокольный этаж)',
  postalCode: '090003',
  lat: 51.240161,
  lng: 51.421238,
  hours: 'Пн–Сб: 09:00–18:00 · Вс — выходной',
  halalBadge: 'Сертификат QMDB Halal',
  freeDeliveryNote: 'Бесплатная доставка по Уральску от 15 000 ₸',
  paymentNote: 'Kaspi Red и рассрочка (бөліп төлеу)',
  loyaltyNote: '6 покупок по 15 000 ₸ — 7-я бесплатно (7-СІ ТЕГІН)',
  phones: {
    orders: { display: '+7 (777) 988-91-01', raw: '77779889101', label: 'Магазин и заказы' },
    masterclass: { display: '+7 (776) 707-70-78', raw: '77767077078', label: 'Мастер-классы' },
    franchise: { display: '+7 (777) 403-00-01', raw: '77774030001', label: 'Франшиза и опт' },
  },
  links: {
    instagram: 'https://www.instagram.com/ainushaa.kz',
    whatsapp: 'https://wa.me/77779889101',
    twoGis: 'https://2gis.ru/oral/firm/70030076177541373',
    yandexMaps: 'https://yandex.kz/maps/?pt=51.421238,51.240161&z=17&l=map',
  },
} as const;

export const DISHES: DishProduct[] = [
  {
    id: 'pelmeni',
    category: 'semifinished',
    name: 'Пельмени домашние',
    shortName: 'Пельмени',
    kzName: 'Тұшпара · Қоспалары бірге',
    price: 2200,
    weight: '500 г',
    piecesNote: '57–60 шт',
    cookTime: '7–9 мин',
    cookTemp: '100 °C',
    cookMethod: 'boil',
    cookMethodLabel: 'Варка в кастрюле',
    tagline: 'Отборная говядина в тонком упругом тесте — сочный бульон внутри каждого пельменя.',
    composition: 'Говядина халал, мука высшего сорта, лук, соль, чёрный перец',
    image: '/images/pelmeni.jpg',
    pouchColorHex: '#C5623B',
    pouchAccentHex: '#F3C87B',
    foodMeshName: 'Food_Pelmeni',
    plateMeshName: 'Plate_Bowl',
    pieceCount: 9,
    garnishType: 'butter_dill',
  },
  {
    id: 'manty',
    category: 'semifinished',
    name: 'Манты с рубленым мясом',
    shortName: 'Манты',
    kzName: 'Етпен манты',
    price: 2600,
    weight: '600 г',
    piecesNote: '8–10 шт',
    cookTime: '35–40 мин',
    cookTemp: 'Пар 100 °C',
    cookMethod: 'steam',
    cookMethodLabel: 'На пару в мантоварке',
    tagline: 'Крупная ручная лепка, рубленая говядина и сладкий лук — тают на пару без разрывов.',
    composition: 'Рубленая говядина халал, репчатый лук, зира, чёрный перец, тонкое тесто',
    image: '/images/manty.jpg',
    pouchColorHex: '#1F7A3D',
    pouchAccentHex: '#B6E689',
    foodMeshName: 'Food_Manty',
    plateMeshName: 'Plate_Flat',
    pieceCount: 5,
    garnishType: 'herb_pepper',
  },
  {
    id: 'syrniki',
    category: 'semifinished',
    name: 'Сырники творожные',
    shortName: 'Сырники',
    kzName: 'Ірімшік сырниктері',
    price: 1700,
    weight: '600 г',
    piecesNote: '12 шт',
    cookTime: '6–8 мин',
    cookTemp: '175 °C',
    cookMethod: 'skillet',
    cookMethodLabel: 'Обжарка на сковороде',
    tagline: 'Нежнейший фермерский творог и ваниль — золотистая корочка за шесть минут утром.',
    composition: 'Натуральный творог 9%, деревенское яйцо, сахар, ваниль, минимум муки',
    image: '/images/syrniki.jpg',
    pouchColorHex: '#1E828C',
    pouchAccentHex: '#F79A36',
    foodMeshName: 'Food_Syrnik',
    plateMeshName: 'Plate_Flat',
    pieceCount: 4,
    garnishType: 'berries_honey',
  },
  {
    id: 'vareniki',
    category: 'semifinished',
    name: 'Вареники с картофелем',
    shortName: 'Вареники',
    kzName: 'Картоппен варениктер',
    price: 950,
    weight: '500 г',
    piecesNote: '32–35 шт',
    cookTime: '5–7 мин',
    cookTemp: '100 °C',
    cookMethod: 'boil',
    cookMethodLabel: 'Варка в кастрюле',
    tagline: 'Сливочное пюре и ажурная ручная косичка — идеальны с золотистым жареным луком.',
    composition: 'Картофель, сливочное масло, жареный лук, мука высшего сорта',
    image: '/images/vareniki.jpg',
    pouchColorHex: '#C6382E',
    pouchAccentHex: '#F8D488',
    foodMeshName: 'Food_Varenik',
    plateMeshName: 'Plate_Bowl',
    pieceCount: 7,
    garnishType: 'onion_butter',
  },
  {
    id: 'samsa',
    category: 'semifinished',
    name: 'Самса слоёная с мясом',
    shortName: 'Самса',
    kzName: 'Қатпарлы самса',
    price: 1900,
    weight: '540 г',
    piecesNote: '6 шт',
    cookTime: '22–25 мин',
    cookTemp: '200 °C',
    cookMethod: 'hearth',
    cookMethodLabel: 'Выпечка в духовке',
    tagline: 'Хрустящие слои на сливочном масле, сочное мясо и россыпь двух видов кунжута.',
    composition: 'Говядина халал, слоёное тесто на сливочном масле, лук, зира, кунжут',
    image: '/images/samsa.jpg',
    pouchColorHex: '#1E3C6B',
    pouchAccentHex: '#F3BA48',
    foodMeshName: 'Food_Samsa',
    plateMeshName: 'Plate_Board',
    pieceCount: 4,
    garnishType: 'sesame_steam',
  },
  {
    id: 'lagman',
    category: 'semifinished',
    name: 'Лагман тянутый домашний',
    shortName: 'Лагман',
    kzName: 'Созылған үй лағманы',
    price: 1250,
    weight: '1 кг',
    piecesNote: '4–5 порций',
    cookTime: '5 мин',
    cookTemp: '100 °C',
    cookMethod: 'kazan',
    cookMethodLabel: 'Томление в казане',
    tagline: 'Упругие нити лапши ручной вытяжки — каждая макаронина впитывает пряную подливу.',
    composition: 'Мука из твёрдых сортов пшеницы, родниковая вода, растительное масло, соль',
    image: '/images/lagman.jpg',
    pouchColorHex: '#D17018',
    pouchAccentHex: '#FCE09B',
    foodMeshName: 'Food_Lagman',
    plateMeshName: 'Plate_Bowl',
    pieceCount: 26, // 16 individual noodles + 5 beef chunks + 5 bell pepper strips!
    garnishType: 'broth_herb',
  },
  {
    id: 'zhayma',
    category: 'dough',
    name: 'Жайылған жайма',
    shortName: 'Жайма',
    kzName: 'Бешбармаққа арналған жайма',
    price: 950,
    weight: '500 г',
    piecesNote: '2 круглых листа',
    cookTime: '6–8 мин',
    cookTemp: 'Сорпа 100 °C',
    cookMethod: 'boil',
    cookMethodLabel: 'Варка в сорпе',
    tagline: 'Шёлковое тесто на яйце — не слипается и держит форму в наваристой сорпе для бешбармака.',
    composition: 'Мука высшего сорта, отборные яйца, чистая вода, соль',
    image: '/images/zhayma.jpg',
    pouchColorHex: '#1F7A3D',
    pouchAccentHex: '#D61F26',
    foodMeshName: 'Food_Zhayma',
    plateMeshName: 'Plate_Flat',
    pieceCount: 4,
    garnishType: 'sorpa_onion',
  },
  {
    id: 'testo-manty',
    category: 'dough',
    name: 'Тесто для мант',
    shortName: 'Тесто для мант',
    kzName: 'Манты қамыры · 40 дана',
    price: 1350,
    weight: '500 г',
    piecesNote: '40 кружочков',
    cookTime: 'Готово к лепке',
    cookTemp: 'На пару',
    cookMethod: 'board',
    cookMethodLabel: 'Лепка без раскатки',
    tagline: 'Сорок идеально тонких кружочков — остаётся только выложить начинку и защипнуть.',
    composition: 'Мука высшего сорта, очищенная вода, соль, без консервантов',
    image: '/images/testo-manty.jpg',
    pouchColorHex: '#2B7A4B',
    pouchAccentHex: '#F3DFBA',
    foodMeshName: 'Food_MantyDough',
    plateMeshName: 'Plate_Board',
    pieceCount: 6,
    garnishType: 'herb_pepper',
  },
  {
    id: 'testo-sloenoe',
    category: 'dough',
    name: 'Слоёное тесто',
    shortName: 'Слоёное тесто',
    kzName: 'Қатпарлы қамыр',
    price: 900,
    weight: '500 г',
    piecesNote: 'Готовый пласт',
    cookTime: '18–20 мин',
    cookTemp: '200 °C',
    cookMethod: 'hearth',
    cookMethodLabel: 'Выпечка в духовке',
    tagline: 'Бездрожжевой пласт поднимается воздушными хрустящими слоями для самсы и пирогов.',
    composition: 'Мука высшего сорта, сливочное масло, вода, соль',
    image: '/images/testo-sloenoe.jpg',
    pouchColorHex: '#C62026',
    pouchAccentHex: '#F8D88A',
    foodMeshName: 'Food_PuffPastry',
    plateMeshName: 'Plate_Board',
    pieceCount: 4,
    garnishType: 'sesame_steam',
  },
  {
    id: 'testo-pizza',
    category: 'dough',
    name: 'Тесто для пиццы',
    shortName: 'Тесто для пиццы',
    kzName: 'Пицца қамыры · 2 негіз',
    price: 900,
    weight: '500 г',
    piecesNote: '2 основы',
    cookTime: '12 мин',
    cookTemp: '220 °C',
    cookMethod: 'hearth',
    cookMethodLabel: 'Выпечка в духовке',
    tagline: 'Пышный румяный бортик и тонкое хрустящее дно за двенадцать минут дома.',
    composition: 'Мука высшего сорта, оливковое масло, дрожжи, морская соль',
    image: '/images/testo-pizza.jpg',
    pouchColorHex: '#B6461E',
    pouchAccentHex: '#F7D070',
    foodMeshName: 'Food_PizzaDough',
    plateMeshName: 'Plate_Board',
    pieceCount: 1,
    garnishType: 'herb_pepper',
  },
];

export const COMBO_SETS: ComboSet[] = [
  {
    id: 'set-detskiy',
    name: 'Сет «Детский»',
    price: 9250,
    itemsSummary: 'Тесто для пиццы, пельмени, творожные сырники, самса и сырные палочки.',
    tag: 'На всю неделю',
    image: '/images/set-detskiy.jpg',
  },
  {
    id: 'set-oraza',
    name: 'Сет «Ораза»',
    price: 11750,
    itemsSummary: 'Пельмени, тесто для мант, песочное тесто, кеспе и куриная самса.',
    tag: 'Выгодный',
    image: '/images/set-oraza.jpg',
  },
  {
    id: 'set-merekelik',
    name: 'Сет «Мерекелік дәм»',
    price: 20550,
    itemsSummary: 'Сигара-бөрек, тефтели, самса, чебуреки, манты и пельмени к столу.',
    tag: 'На дастархан',
    image: '/images/set-merekelik.jpg',
  },
  {
    id: 'set-ainusha',
    name: 'Сет «Айнуша»',
    price: 20990,
    itemsSummary: 'Хиты цеха: пицца, голубцы, самса, сигара-бөрек, вареники и пельмени.',
    tag: 'Хит продаж',
    image: '/images/set-ainusha.jpg',
  },
];

export function getDishById(id: string | null | undefined): DishProduct {
  return DISHES.find((d) => d.id === id) ?? DISHES[0];
}

export function formatTenge(amount: number): string {
  return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`;
}

export function buildWhatsAppInquiryUrl(dish?: DishProduct): string {
  const msg = dish
    ? `Здравствуйте, Айнуша! Подскажите, есть ли сегодня в наличии «${dish.name}» (${formatTenge(dish.price)}) в магазине на Северо-Востоке-2?`
    : `Здравствуйте, Айнуша! Подскажите по ассортименту и наличию в магазине на мкр. Северо-Восток-2, 15/3.`;
  return `${SHOP_INFO.links.whatsapp}?text=${encodeURIComponent(msg)}`;
}
