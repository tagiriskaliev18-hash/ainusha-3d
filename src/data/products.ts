export type DishId = 'pelmeni' | 'manty' | 'syrniki' | 'vareniki' | 'samsa' | 'lagman';

export type CookMethod = 'boil' | 'steam' | 'skillet' | 'hearth' | 'kazan';

export type StageKey = 'pack' | 'cook' | 'plated';

export interface CalloutSpec {
  id: string;
  label: string;
  note: string;
  /** Local offset relative to the stage focus center (pack / stove / table) */
  anchor: [number, number, number];
  side: 'left' | 'right';
}

export interface DishProduct {
  id: DishId;
  name: string;
  shortName: string;
  subtitle: string;
  price: number;
  weight: string;
  cookTime: string;
  cookTemp: string;
  cookMethod: CookMethod;
  cookMethodLabel: string;
  ingredients: string;
  badge: string;
  accentHex: string;
  labelBandHex: string;
  foodMeshName: string;
  pieceCount: number;
  plateMeshName: 'Plate_Bowl' | 'Plate_Flat' | 'Plate_Board';
  garnishType: 'butter_dill' | 'herb_pepper' | 'berries_honey' | 'onion_butter' | 'sesame_tea' | 'broth_herb';
  packCallouts: CalloutSpec[];
  cookCallouts: CalloutSpec[];
  platedCallouts: CalloutSpec[];
}

export interface ExtraProduct {
  id: string;
  name: string;
  weight: string;
  price: number;
  category: string;
  note: string;
}

export const SHOP_INFO = {
  brand: 'AINUSHA',
  tagline: 'Домашние полуфабрикаты · Халяль ҚМДБ',
  city: 'Уральск',
  address: 'г. Уральск, мкр. Северо-Восток-2, 15/3',
  hours: 'Пн–Сб · 09:00–18:00 (Вс — выходной)',
  sameDayCutoff: 'Заказы до 13:00 — доставка сегодня',
  freeDeliveryThreshold: 10000,
  whatsappNumber: '77779889101',
  whatsappDisplay: '+7 (777) 988-91-01',
  instagramUrl: 'https://www.instagram.com/ainushaa.kz',
  siteUrl: 'https://ainusha.kz',
} as const;

export const DISHES: DishProduct[] = [
  {
    id: 'pelmeni',
    name: 'Пельмени домашние',
    shortName: 'Пельмени',
    subtitle: 'Сочная говядина, тонкое яичное тесто ручной лепки',
    price: 2200,
    weight: '500 г',
    cookTime: '7–9 мин',
    cookTemp: '100 °C',
    cookMethod: 'boil',
    cookMethodLabel: 'Варка в кастрюле',
    ingredients: 'Говядина халяль, лук репчатый, мука в/с, яйцо, чёрный перец',
    badge: 'Хит продаж',
    accentHex: '#D97736',
    labelBandHex: '#8A3B1E',
    foodMeshName: 'Food_Pelmeni',
    pieceCount: 11,
    plateMeshName: 'Plate_Bowl',
    garnishType: 'butter_dill',
    packCallouts: [
      { id: 'p-wt', label: '500 г · Халяль ҚМДБ', note: 'шоковая заморозка -24 °C', anchor: [-0.72, 1.48, 0.25], side: 'left' },
      { id: 'p-seal', label: 'Крафт-клапан Zip', note: 'вскрытие одним движением', anchor: [0.68, 1.88, 0.16], side: 'right' },
      { id: 'p-method', label: 'Варка 7–9 мин', note: 'в кипящей подсоленной воде', anchor: [0.66, 0.72, 0.28], side: 'right' },
    ],
    cookCallouts: [
      { id: 'c-boil', label: 'Кипение 100 °C', note: 'пельмени всплывают через 3 мин', anchor: [-0.88, 1.38, 0.22], side: 'left' },
      { id: 'c-dough', label: 'Тонкое тесто 1.2 мм', note: 'держит бульон внутри, не рвётся', anchor: [0.85, 1.22, 0.15], side: 'right' },
    ],
    platedCallouts: [
      { id: 'pl-butter', label: 'Сливочное масло и укроп', note: 'тает на горячем тесте', anchor: [-0.45, 0.62, 0.2], side: 'left' },
      { id: 'pl-smetana', label: 'Фермерская сметана', note: 'классическая подача к столу', anchor: [0.95, 0.34, 0.45], side: 'right' },
    ],
  },
  {
    id: 'manty',
    name: 'Манты ручной лепки',
    shortName: 'Манты',
    subtitle: 'Рубленая говядина с сочным луком, тонкая косичка на пару',
    price: 2600,
    weight: '600 г',
    cookTime: '35–40 мин',
    cookTemp: 'Пар 100 °C',
    cookMethod: 'steam',
    cookMethodLabel: 'На пару в мантоварке',
    ingredients: 'Рубленая говядина халяль, сладкий лук, зира, соль, нежное тесто',
    badge: 'Ручная лепка',
    accentHex: '#C8A26A',
    labelBandHex: '#5A4632',
    foodMeshName: 'Food_Manty',
    pieceCount: 6,
    plateMeshName: 'Plate_Flat',
    garnishType: 'herb_pepper',
    packCallouts: [
      { id: 'm-wt', label: '600 г · 8–10 шт', note: 'ручная косичка, Халяль ҚМДБ', anchor: [-0.72, 1.46, 0.25], side: 'left' },
      { id: 'm-method', label: 'Мантоварка · Пар', note: '35–40 минут без разморозки', anchor: [0.70, 1.65, 0.18], side: 'right' },
      { id: 'm-meat', label: 'Рубленый фарш', note: 'сочный бульон внутри каждого', anchor: [0.68, 0.78, 0.26], side: 'right' },
    ],
    cookCallouts: [
      { id: 'mc-tier', label: 'Ярус мантоварки', note: 'плотный мягкий пар под крышкой', anchor: [-0.95, 1.48, 0.25], side: 'left' },
      { id: 'mc-pleat', label: 'Глянцевое тесто', note: 'становится полупрозрачным на пару', anchor: [0.92, 1.26, 0.18], side: 'right' },
    ],
    platedCallouts: [
      { id: 'mp-herb', label: 'Свежая зелень и перец', note: 'аромат горячего дастархана', anchor: [-0.55, 0.45, 0.2], side: 'left' },
      { id: 'mp-tea', label: 'К семейному дастархану', note: 'подаётся со сметаной и чаем', anchor: [1.05, 0.36, -0.35], side: 'right' },
    ],
  },
  {
    id: 'syrniki',
    name: 'Сырники творожные',
    shortName: 'Сырники',
    subtitle: 'Воздушный фермерский творог 9%, нежная ваниль, золотистая корочка',
    price: 1700,
    weight: '12 шт · 600 г',
    cookTime: '6–8 мин',
    cookTemp: '165 °C',
    cookMethod: 'skillet',
    cookMethodLabel: 'Жарка на сковороде',
    ingredients: 'Фермерский творог 9%, яйцо, сахар, манка, натуральная ваниль',
    badge: 'Идеальный завтрак',
    accentHex: '#E09A43',
    labelBandHex: '#9C6224',
    foodMeshName: 'Food_Syrnik',
    pieceCount: 5,
    plateMeshName: 'Plate_Flat',
    garnishType: 'berries_honey',
    packCallouts: [
      { id: 's-wt', label: '12 сырников в пачке', note: '1 700 ₸ · готовый завтрак', anchor: [-0.72, 1.48, 0.25], side: 'left' },
      { id: 's-curd', label: 'Творог 9% без заменителей', note: 'плотная нежная текстура', anchor: [0.68, 1.72, 0.18], side: 'right' },
      { id: 's-method', label: 'Чугунная сковорода', note: 'по 3 мин на сливочном масле', anchor: [0.66, 0.72, 0.28], side: 'right' },
    ],
    cookCallouts: [
      { id: 'sc-butter', label: 'Сливочное масло', note: 'карамелизует корочку до янтаря', anchor: [-0.95, 0.48, 0.25], side: 'left' },
      { id: 'sc-flip', label: 'Двусторонняя обжарка', note: 'воздушная серединка внутри', anchor: [0.92, 0.56, 0.12], side: 'right' },
    ],
    platedCallouts: [
      { id: 'sp-berry', label: 'Ягоды и тёплый мёд', note: 'хрустящий верх, нежный центр', anchor: [-0.52, 0.42, 0.18], side: 'left' },
      { id: 'sp-cream', label: 'Густая сметана', note: 'идеальный утренний баланс', anchor: [0.95, 0.34, 0.45], side: 'right' },
    ],
  },
  {
    id: 'vareniki',
    name: 'Вареники с картофелем',
    shortName: 'Вареники',
    subtitle: 'Нежное пюре со сливочным маслом, ажурная волнистая кромка',
    price: 950,
    weight: '500 г',
    cookTime: '5–7 мин',
    cookTemp: '100 °C',
    cookMethod: 'boil',
    cookMethodLabel: 'Варка в кастрюле',
    ingredients: 'Отборный картофель, сливочное масло, жареный лук, мука в/с',
    badge: '950 ₸ · Классика',
    accentHex: '#C98A4B',
    labelBandHex: '#6E502B',
    foodMeshName: 'Food_Varenik',
    pieceCount: 9,
    plateMeshName: 'Plate_Bowl',
    garnishType: 'onion_butter',
    packCallouts: [
      { id: 'v-wt', label: '500 г · 950 ₸', note: 'домашнее пюре на масле', anchor: [-0.72, 1.48, 0.25], side: 'left' },
      { id: 'v-crimp', label: 'Ажурный защип', note: 'держит форму при кипении', anchor: [0.68, 1.72, 0.18], side: 'right' },
      { id: 'v-method', label: 'Варка 5–7 мин', note: 'быстрый семейный ужин', anchor: [0.66, 0.72, 0.28], side: 'right' },
    ],
    cookCallouts: [
      { id: 'vc-boil', label: 'Мягкое кипение', note: 'всплывают за 2 минуты', anchor: [-0.88, 1.38, 0.22], side: 'left' },
      { id: 'vc-mash', label: 'Сливочная начинка', note: 'прогревается равномерно', anchor: [0.85, 1.22, 0.15], side: 'right' },
    ],
    platedCallouts: [
      { id: 'vp-onion', label: 'Золотистый жареный лук', note: 'хрустящий сладкий карамельный штрих', anchor: [-0.46, 0.62, 0.2], side: 'left' },
      { id: 'vp-smetana', label: 'Домашняя сметана', note: 'подчёркивает нежность пюре', anchor: [0.95, 0.34, 0.45], side: 'right' },
    ],
  },
  {
    id: 'samsa',
    name: 'Самса слоёная с мясом',
    shortName: 'Самса',
    subtitle: 'Хрустящее домашнее слоёное тесто, сочная говядина и кунжут',
    price: 1900,
    weight: '6 шт · 540 г',
    cookTime: '22–25 мин',
    cookTemp: '200 °C',
    cookMethod: 'hearth',
    cookMethodLabel: 'Жар печи / духовка',
    ingredients: 'Слоёное тесто на масле, рубленая говядина, лук, зира, белый и чёрный кунжут',
    badge: 'Хрустящие слои',
    accentHex: '#D97736',
    labelBandHex: '#7A3E18',
    foodMeshName: 'Food_Samsa',
    pieceCount: 5,
    plateMeshName: 'Plate_Board',
    garnishType: 'sesame_tea',
    packCallouts: [
      { id: 'sm-wt', label: '6 слоёных треугольников', note: 'готово к запеканию', anchor: [-0.72, 1.48, 0.25], side: 'left' },
      { id: 'sm-layers', label: 'Слоёное тесто Ainusha', note: 'раскатка на сливочном масле', anchor: [0.68, 1.72, 0.18], side: 'right' },
      { id: 'sm-temp', label: 'Печь 200 °C · 25 мин', note: 'золотистый хруст без хлопот', anchor: [0.66, 0.72, 0.28], side: 'right' },
    ],
    cookCallouts: [
      { id: 'smc-hearth', label: 'Каменный жар 200 °C', note: 'слои поднимаются и румянятся', anchor: [-0.95, 0.46, 0.25], side: 'left' },
      { id: 'smc-sesame', label: 'Белый и чёрный кунжут', note: 'раскрывает ореховый аромат', anchor: [0.92, 0.56, 0.18], side: 'right' },
    ],
    platedCallouts: [
      { id: 'smp-board', label: 'Подача на дубовой доске', note: 'горячий слоёный хруст', anchor: [-0.62, 0.36, 0.22], side: 'left' },
      { id: 'smp-tea', label: 'Пиала янтарного чая', note: 'традиционное сочетание', anchor: [1.05, 0.38, -0.35], side: 'right' },
    ],
  },
  {
    id: 'lagman',
    name: 'Лагман домашний',
    shortName: 'Лагман',
    subtitle: 'Упругая тянутая лапша ручной работы — идеальна для наваристого казана',
    price: 1250,
    weight: '1 кг',
    cookTime: '4–6 мин',
    cookTemp: '98 °C',
    cookMethod: 'kazan',
    cookMethodLabel: 'Томление в казане',
    ingredients: 'Тянутая лапша высшего сорта, яйцо, соль, растительное масло',
    badge: '1 кг · Семейная пачка',
    accentHex: '#C2532B',
    labelBandHex: '#7B2B1B',
    foodMeshName: 'Food_Lagman',
    pieceCount: 3,
    plateMeshName: 'Plate_Bowl',
    garnishType: 'broth_herb',
    packCallouts: [
      { id: 'l-wt', label: '1 кг · 4–5 порций', note: 'упругая домашняя лапша', anchor: [-0.72, 1.48, 0.25], side: 'left' },
      { id: 'l-stretch', label: 'Тянутая вручную', note: 'не слипается и держит соус', anchor: [0.68, 1.72, 0.18], side: 'right' },
      { id: 'l-method', label: 'Чугунный казан', note: '5 минут в горячей подливе', anchor: [0.66, 0.72, 0.28], side: 'right' },
    ],
    cookCallouts: [
      { id: 'lc-kazan', label: 'Наваристый казан', note: 'лапша впитывает аромат пряностей', anchor: [-0.98, 1.05, 0.25], side: 'left' },
      { id: 'lc-veg', label: 'Овощи и специи', note: 'яркий вкус восточной кухни', anchor: [0.95, 0.98, 0.15], side: 'right' },
    ],
    platedCallouts: [
      { id: 'lp-bowl', label: 'Глубокая керамическая пиала', note: 'сохраняет жар бульона', anchor: [-0.46, 0.62, 0.2], side: 'left' },
      { id: 'lp-herb', label: 'Свежая зелень и перец', note: 'готовый обед за 10 минут', anchor: [0.95, 0.34, 0.45], side: 'right' },
    ],
  },
];

export const EXTRA_CATALOG: ExtraProduct[] = [
  {
    id: 'zhayma',
    name: 'Жайма для бешбармака',
    weight: '2 листа',
    price: 950,
    category: 'Домашнее тесто',
    note: 'Тонко раскатанное, не разваривается в сорпе',
  },
  {
    id: 'testo-manty',
    name: 'Тесто для мантов (кружочки)',
    weight: '500 г · 40 шт',
    price: 1350,
    category: 'Домашнее тесто',
    note: 'Идеально ровные порционные листы',
  },
  {
    id: 'testo-sloenoe',
    name: 'Слоёное тесто (бездрожжевое)',
    weight: '500 г',
    price: 900,
    category: 'Домашнее тесто',
    note: 'Для самсы, пирогов и хрустящей выпечки',
  },
  {
    id: 'testo-pizza',
    name: 'Тесто для пиццы',
    weight: '500 г · 2 основы',
    price: 900,
    category: 'Домашнее тесто',
    note: 'Воздушный бортик за 12 минут в духовке',
  },
];

export function getDishById(id: string): DishProduct {
  return DISHES.find((d) => d.id === id) ?? DISHES[0];
}
