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

export type CookMethod = 'boil' | 'steam' | 'skillet' | 'hearth' | 'kazan' | 'board';

export type StageKey = 'pack' | 'cook' | 'plated';

export type ProductCategory = 'semifinished' | 'dough';

export interface DishProduct {
  id: DishId;
  category: ProductCategory;
  name: string;
  kzName: string;
  shortName: string;
  tagline: string;
  price: number;
  weight: string;
  piecesNote: string;
  cookTime: string;
  cookTemp: string;
  cookMethod: CookMethod;
  cookMethodLabel: string;
  ingredients: string;
  image: string;
  /** Authentic @ainushaa.kz pouch color coding from Instagram highlights */
  pouchColorHex: string;
  pouchAccentHex: string;
  foodMeshName: string;
  pieceCount: number;
  plateMeshName: 'Plate_Bowl' | 'Plate_Flat' | 'Plate_Board';
  garnishType:
    | 'butter_dill'
    | 'herb_pepper'
    | 'berries_honey'
    | 'onion_butter'
    | 'sesame_tea'
    | 'broth_herb'
    | 'sorpa_onion'
    | 'none';
}

export interface ComboSet {
  id: string;
  name: string;
  price: number;
  itemsSummary: string;
  tag: string;
}

export const SHOP_INFO = {
  brand: 'АЙНУША',
  latinBrand: 'Ainusha',
  motto: 'ммм... дәмді',
  handle: '@ainushaa.kz',
  followers: '53,8 тыс.',
  productsCount: '45+ видов',
  halalBadge: 'Сертификат QMDB Halal',
  city: 'Уральск (Орал)',
  address: 'г. Уральск, мкр. Северо-Восток-2, 15/3 (цокольный этаж)',
  postalCode: '090003',
  lat: 51.240161,
  lng: 51.421238,
  hours: 'Пн–Сб: 09:00–18:00 · Вс — выходной',
  freeDeliveryNote: 'Бесплатная доставка по Уральску при заказе от 15 000 ₸',
  paymentNote: 'Kaspi Red · Рассрочка (бөліп төлеу)',
  loyaltyNote: 'Акция: 6 покупок по 15 000 ₸ — 7-я покупка бесплатно (7-СІ ТЕГІН)',
  founders: 'Ернар и Гүлперизат Нурболатовы',
  legalSeller: 'Семейный цех «Айнуша» (ИП Ерсултан)',
  phones: {
    orders: { display: '+7 (777) 988-91-01', raw: '77779889101', label: 'Магазин и доставка' },
    masterclass: { display: '+7 (776) 707-70-78', raw: '77767077078', label: 'Мастер-классы' },
    franchise: { display: '+7 (777) 403-00-01', raw: '77774030001', label: 'Франшиза KZ и опт' },
  },
  links: {
    whatsapp: 'https://wa.me/77779889101',
    instagram: 'https://www.instagram.com/ainushaa.kz',
    twoGis: 'https://2gis.ru/oral/firm/70030076177541373',
    yandexMaps: 'https://yandex.kz/maps/?pt=51.421238,51.240161&z=17&l=map',
    masterclass: 'https://ainusha.kz/master-class',
  },
} as const;

export const COMBO_SETS: ComboSet[] = [
  {
    id: 'set-detskiy',
    name: 'Сет «Детский»',
    price: 9250,
    itemsSummary: 'Тесто для пиццы, пельмени, сырники, самса и сырные палочки — готовые завтраки и ужины на неделю',
    tag: 'Для всей семьи',
  },
  {
    id: 'set-oraza',
    name: 'Сет «Ораза»',
    price: 11750,
    itemsSummary: 'Пельмени, манты қамыры, песочное тесто, жылдам жарма-кеспе и куриная самса',
    tag: 'Выгодный набор',
  },
  {
    id: 'set-merekelik',
    name: 'Сет «Мерекелік дәм»',
    price: 20550,
    itemsSummary: 'Сигара-бөрек, тефтели, самса, чебуреки, манты и пельмени для большого дастархана',
    tag: 'К празднику',
  },
  {
    id: 'set-ainusha',
    name: 'Сет «Айнуша»',
    price: 20990,
    itemsSummary: 'Полный фирменный набор хитов: тесто для пиццы, голубцы, самса, сигара-бөрек, вареники и пельмени',
    tag: 'Максимум вкуса',
  },
];

export const DISHES: DishProduct[] = [
  {
    id: 'pelmeni',
    category: 'semifinished',
    name: 'Пельмени домашние',
    kzName: 'Тұшпара · Қоспалары бірге',
    shortName: 'Пельмени',
    tagline: 'Сочная говядина халяль, тонкое яичное тесто и ароматная приправа внутри пачки',
    price: 2200,
    weight: '500 г',
    piecesNote: '57–60 штук',
    cookTime: '7–9 мин',
    cookTemp: '100 °C',
    cookMethod: 'boil',
    cookMethodLabel: 'Варка в кастрюле',
    ingredients: 'Говядина халяль, репчатый лук, мука высшего сорта, яйцо, чёрный перец',
    image: '/images/pelmeni.jpg',
    pouchColorHex: '#B64B21',
    pouchAccentHex: '#E59A24',
    foodMeshName: 'Food_Pelmeni',
    pieceCount: 9,
    plateMeshName: 'Plate_Bowl',
    garnishType: 'butter_dill',
  },
  {
    id: 'manty',
    category: 'semifinished',
    name: 'Манты домашние с мясом',
    kzName: 'Үйдің мәнтісі · Етпен',
    shortName: 'Манты',
    tagline: 'Классическая ручная лепка, рубленая говядина с сочным луком и зирой на пару',
    price: 2600,
    weight: '600 г',
    piecesNote: '8–10 штук',
    cookTime: '35–40 мин',
    cookTemp: 'Пар 100 °C',
    cookMethod: 'steam',
    cookMethodLabel: 'На пару в мантоварке',
    ingredients: 'Рубленая говядина халяль, сладкий лук, зира, соль, нежное тесто',
    image: '/images/manty.jpg',
    pouchColorHex: '#3B8E3E',
    pouchAccentHex: '#8CC63F',
    foodMeshName: 'Food_Manty',
    pieceCount: 5,
    plateMeshName: 'Plate_Flat',
    garnishType: 'herb_pepper',
  },
  {
    id: 'syrniki',
    category: 'semifinished',
    name: 'Сырники творожные',
    kzName: 'Сүзбелі бәліш',
    shortName: 'Сырники',
    tagline: 'Воздушный фермерский творог, нежная ваниль и румяная золотистая корочка за 6 минут',
    price: 1700,
    weight: '600 г',
    piecesNote: '12 штук',
    cookTime: '6–8 мин',
    cookTemp: '165 °C',
    cookMethod: 'skillet',
    cookMethodLabel: 'Обжарка на сковороде',
    ingredients: 'Фермерский творог 9%, яйцо, сахар, манка, натуральная ваниль',
    image: '/images/syrniki.jpg',
    pouchColorHex: '#15939E',
    pouchAccentHex: '#EB8B28',
    foodMeshName: 'Food_Syrnik',
    pieceCount: 4,
    plateMeshName: 'Plate_Flat',
    garnishType: 'berries_honey',
  },
  {
    id: 'vareniki',
    category: 'semifinished',
    name: 'Вареники с картофелем',
    kzName: 'Варениктер · Картоппен',
    shortName: 'Вареники',
    tagline: 'Домашнее сливочное пюре, тонкий ажурный защип и золотистый обжаренный лук',
    price: 950,
    weight: '500 г',
    piecesNote: '32–35 штук',
    cookTime: '5–7 мин',
    cookTemp: '100 °C',
    cookMethod: 'boil',
    cookMethodLabel: 'Варка в кастрюле',
    ingredients: 'Отборный картофель, сливочное масло, жареный лук, мука высшего сорта',
    image: '/images/vareniki.jpg',
    pouchColorHex: '#D84342',
    pouchAccentHex: '#F29C38',
    foodMeshName: 'Food_Varenik',
    pieceCount: 7,
    plateMeshName: 'Plate_Bowl',
    garnishType: 'onion_butter',
  },
  {
    id: 'samsa',
    category: 'semifinished',
    name: 'Самса уйгурская слоёная',
    kzName: 'Ұйғыр самсасы',
    shortName: 'Самса',
    tagline: 'Хрустящее домашнее слоёное тесто на сливочном масле, сочное мясо и два вида кунжута',
    price: 1900,
    weight: '540 г',
    piecesNote: '6 штук',
    cookTime: '22–25 мин',
    cookTemp: '200 °C',
    cookMethod: 'hearth',
    cookMethodLabel: 'Запекание в духовке',
    ingredients: 'Слоёное тесто, рубленая говядина халяль, лук, зира, белый и чёрный кунжут',
    image: '/images/samsa.jpg',
    pouchColorHex: '#203E72',
    pouchAccentHex: '#F4B41A',
    foodMeshName: 'Food_Samsa',
    pieceCount: 4,
    plateMeshName: 'Plate_Board',
    garnishType: 'sesame_tea',
  },
  {
    id: 'lagman',
    category: 'semifinished',
    name: 'Лагман домашний',
    kzName: 'Үй лағманы',
    shortName: 'Лагман',
    tagline: 'Упругая тянутая лапша ручной работы — идеально держит ароматную подливу с мясом и овощами',
    price: 1250,
    weight: '1 кг',
    piecesNote: '4–5 порций',
    cookTime: '5 мин',
    cookTemp: '98 °C',
    cookMethod: 'kazan',
    cookMethodLabel: 'Томление в казане',
    ingredients: 'Тянутая лапша в/с, яйцо, соль, растительное масло — подаётся с пряной подливой',
    image: '/images/lagman.jpg',
    pouchColorHex: '#D96F1C',
    pouchAccentHex: '#F4B41A',
    foodMeshName: 'Food_Lagman',
    pieceCount: 1,
    plateMeshName: 'Plate_Bowl',
    garnishType: 'broth_herb',
  },
  {
    id: 'zhayma',
    category: 'dough',
    name: 'Жайылған жайма',
    kzName: 'Бесбармаққа арналған жайма',
    shortName: 'Жайма',
    tagline: 'Тонко раскатанные круглые листы для бешбармака — не развариваются в горячей сорпе',
    price: 950,
    weight: '500 г',
    piecesNote: '2 круглых листа',
    cookTime: '4–5 мин',
    cookTemp: '100 °C',
    cookMethod: 'boil',
    cookMethodLabel: 'Варка в сорпе',
    ingredients: 'Мука высшего сорта, отборные яйца, чистая вода, щепотка соли',
    image: '/images/zhayma.jpg',
    pouchColorHex: '#24873B',
    pouchAccentHex: '#D61F26',
    foodMeshName: 'Food_Zhayma',
    pieceCount: 4,
    plateMeshName: 'Plate_Flat',
    garnishType: 'sorpa_onion',
  },
  {
    id: 'testo-manty',
    category: 'dough',
    name: 'Тесто для мантов',
    kzName: 'Манты қамыры',
    shortName: 'Тесто для мант',
    tagline: '40 идеально ровных тонких кружочков — осталось только положить любимую начинку',
    price: 1350,
    weight: '500 г',
    piecesNote: '40 кружочков',
    cookTime: 'Готово к лепке',
    cookTemp: 'Пар 100 °C',
    cookMethod: 'board',
    cookMethodLabel: 'Раскладка и пар',
    ingredients: 'Мука высшего сорта, яйцо, соль, шоковая заморозка свежим',
    image: '/images/testo-manty.jpg',
    pouchColorHex: '#358240',
    pouchAccentHex: '#D61F26',
    foodMeshName: 'Food_MantyDough',
    pieceCount: 6,
    plateMeshName: 'Plate_Board',
    garnishType: 'none',
  },
  {
    id: 'testo-sloenoe',
    category: 'dough',
    name: 'Слоёное тесто',
    kzName: 'Қатпарлы ашытқысыз қамыр',
    shortName: 'Слоёное тесто',
    tagline: 'Бездрожжевое слоёное тесто — поднимается десятками нежных хрустящих слоёв в духовке',
    price: 900,
    weight: '500 г',
    piecesNote: 'Готовый пласт',
    cookTime: '18–20 мин',
    cookTemp: '200 °C',
    cookMethod: 'hearth',
    cookMethodLabel: 'Выпечка в духовке',
    ingredients: 'Мука в/с, сливочный маргарин халяль, вода, соль — без улучшителей',
    image: '/images/testo-sloenoe.jpg',
    pouchColorHex: '#D61F26',
    pouchAccentHex: '#F4B41A',
    foodMeshName: 'Food_PuffPastry',
    pieceCount: 4,
    plateMeshName: 'Plate_Board',
    garnishType: 'none',
  },
  {
    id: 'testo-pizza',
    category: 'dough',
    name: 'Тесто для пиццы',
    kzName: 'Пицца қамыры',
    shortName: 'Тесто для пиццы',
    tagline: '2 воздушные основы — румяный пышный бортик и хрустящее дно за 12 минут',
    price: 900,
    weight: '500 г',
    piecesNote: '2 основы',
    cookTime: '12 мин',
    cookTemp: '220 °C',
    cookMethod: 'hearth',
    cookMethodLabel: 'Жар печи 220 °C',
    ingredients: 'Мука в/с, дрожжи, оливковое масло, соль, щепотка сахара',
    image: '/images/testo-pizza.jpg',
    pouchColorHex: '#B8302C',
    pouchAccentHex: '#F4B41A',
    foodMeshName: 'Food_PizzaDough',
    pieceCount: 1,
    plateMeshName: 'Plate_Board',
    garnishType: 'herb_pepper',
  },
];

export function formatTenge(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`;
}

export function getDishById(id: string): DishProduct {
  return DISHES.find((d) => d.id === id) ?? DISHES[0];
}

export function buildWhatsAppInquiryUrl(dish?: DishProduct): string {
  const msg = dish
    ? `Здравствуйте, Айнуша! Увидел(а) на сайте «${dish.name}» (${dish.weight}, ${formatTenge(dish.price)}). Подскажите наличие в магазине или условия доставки по Уральску.`
    : 'Здравствуйте, Айнуша! Хочу уточнить ассортимент и наличие полуфабрикатов в магазине в Уральске.';
  return `${SHOP_INFO.links.whatsapp}?text=${encodeURIComponent(msg)}`;
}
