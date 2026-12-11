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

export interface RecipeStep {
  stepNumber: number;
  stage: StageKey;
  title: string;
  instruction: string;
  tempBadge: string;
  calloutLabel: string;
  calloutSub: string;
  calloutAnchor: 'pack' | 'cookware' | 'food' | 'garnish' | 'plate';
}

export interface DishRecipe {
  servings: string;
  difficulty: string;
  ingredients: string[];
  chefTip: string;
  steps: [RecipeStep, RecipeStep, RecipeStep, RecipeStep];
}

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
  pouchWindowBgHex: string;
  foodMeshName: string;
  plateMeshName: 'Plate_Bowl' | 'Plate_Flat' | 'Plate_Board';
  pieceCount: number;
  garnishType:
    | 'butter_dill'
    | 'herb_pepper'
    | 'berries_honey'
    | 'onion_butter'
    | 'sesame_steam'
    | 'broth_herb'
    | 'sorpa_onion';
  recipe: DishRecipe;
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
    kzName: 'Тұшпара · 56–60 дана',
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
    pouchColorHex: '#1565C0',
    pouchAccentHex: '#D61F26',
    pouchWindowBgHex: '#FFFFFF',
    foodMeshName: 'Food_Pelmeni',
    plateMeshName: 'Plate_Bowl',
    pieceCount: 7,
    garnishType: 'butter_dill',
    recipe: {
      servings: '3–4 порции',
      difficulty: 'Легко · 9 мин',
      ingredients: [
        'Пельмени домашние «Айнуша» — 1 пачка (500 г)',
        'Питьевая вода — 2 л',
        'Соль — 1 ч. л. с горкой, лавровый лист — 2 шт.',
        'Сливочное масло — 30 г',
        'Свежий укроп, свежемолотый перец и сметана для подачи',
      ],
      chefTip:
        'Не размораживайте пельмени заранее и аккуратно помешайте их в первые 15 секунд после опускания в кипяток — тонкое тесто не прилипнет ко дну и сохранит весь сочный бульон внутри.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Вскрываем пачку без разморозки',
          instruction: 'Открываем фирменную синюю пачку «Айнуша» и достаём замороженные пельмени ручной лепки.',
          tempBadge: '−18 °C · Без разморозки',
          calloutLabel: 'Пачка «Айнуша» 500 г',
          calloutSub: 'Тонкое тесто · QMDB Halal',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Опускаем в кипящую подсоленную воду',
          instruction: 'Доводим 2 л воды с солью и лавровым листом до бурного кипения и аккуратно опускаем пельмени.',
          tempBadge: '100 °C · Кипяток + соль',
          calloutLabel: 'Кипящая вода 100 °C',
          calloutSub: '2 л воды · 1 ч. л. соли',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Варим 7–9 минут до всплытия',
          instruction: 'Как только пельмени всплывут, убавляем огонь до среднего и варим ещё 4 минуты до шелковистого теста.',
          tempBadge: '7–9 мин · Средний огонь',
          calloutLabel: 'Сочный бульон внутри',
          calloutSub: 'Тесто становится упругим и нежным',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Подаём со сливочным маслом и укропом',
          instruction: 'Перекладываем шумовкой в тёплую пиалу, добавляем кусочек сливочного масла, свежий укроп и сметану.',
          tempBadge: 'Подача · Горячим',
          calloutLabel: 'Сливочное масло и укроп',
          calloutSub: 'Подавайте со сметаной и чёрным перцем',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'manty',
    category: 'semifinished',
    name: 'Манты с рубленым мясом',
    shortName: 'Манты',
    kzName: 'Үйдің мәнтісі · 10–12 дана',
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
    pouchColorHex: '#1F8E3D',
    pouchAccentHex: '#F3C644',
    pouchWindowBgHex: '#FFFFFF',
    foodMeshName: 'Food_Manty',
    plateMeshName: 'Plate_Flat',
    pieceCount: 5,
    garnishType: 'herb_pepper',
    recipe: {
      servings: '2–3 порции',
      difficulty: 'Классика · 40 мин',
      ingredients: [
        'Домашние манты «Айнуша» — 1 пачка (600 г)',
        'Растительное масло — 1 ст. л. для смазывания листа',
        'Сливочное масло — 25 г для смазывания готовых мант',
        'Свежий укроп, зелёный лук, молотый чёрный перец и сметана',
      ],
      chefTip:
        'Окуните донышко каждого замороженного манта в растительное масло перед выкладкой на ярус мантоварки — тогда манты снимутся целыми, сохранив весь мясной сок.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Достаём манты из зелёной пачки',
          instruction: 'Берём замороженные манты ручной лепки «Айнуша» и слегка смазываем дно каждого каплей масла.',
          tempBadge: '−18 °C · Смазать дно',
          calloutLabel: 'Үйдің мәнтісі · 600 г',
          calloutSub: 'Рубленая говядина и сладкий лук',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Выкладываем на ярус мантоварки',
          instruction: 'Раскладываем манты на смазанный ярус с зазором 2 см и ставим над бурно кипящей водой.',
          tempBadge: 'Пар 100 °C · Зазор 2 см',
          calloutLabel: 'Мантоварка на пару',
          calloutSub: 'Плотно накрываем крышкой',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Томим на пару 35–40 минут',
          instruction: 'Не открываем крышку во время готовки: за 35–40 минут тесто станет полупрозрачным, а начинка даст сок.',
          tempBadge: '35–40 мин · Плотный пар',
          calloutLabel: 'Ручные складки теста',
          calloutSub: 'Сочный мясной бульон внутри',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Смазываем маслом и посыпаем зеленью',
          instruction: 'Выкладываем горячие манты на блюдо, смазываем сливочным маслом, добавляем зелёный лук, укроп и перец.',
          tempBadge: 'Подача · Со сметаной',
          calloutLabel: 'Зелёный лук, укроп и перец',
          calloutSub: 'Смазано топлёным сливочным маслом',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'syrniki',
    category: 'semifinished',
    name: 'Сырники творожные',
    shortName: 'Сырники',
    kzName: 'Сүзбелі бәліш · 12 дана',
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
    pouchColorHex: '#1598B8',
    pouchAccentHex: '#F48C2A',
    pouchWindowBgHex: '#FFFFFF',
    foodMeshName: 'Food_Syrnik',
    plateMeshName: 'Plate_Flat',
    pieceCount: 4,
    garnishType: 'berries_honey',
    recipe: {
      servings: '3–4 завтрака',
      difficulty: 'Быстро · 7 мин',
      ingredients: [
        'Сырники творожные «Айнуша» — 4–6 шт. (из пачки 12 шт.)',
        'Сливочное и растительное масло — по 1 ч. л. для жарки',
        'Свежая малина, голубика и листики мяты',
        'Фермерская сметана, цветочный мёд и щепотка сахарной пудры',
      ],
      chefTip:
        'Жарьте сырники на среднем огне, не на сильном, а в последние 2 минуты накройте крышкой — корочка станет румяно-хрустящей, а творог внутри останется воздушным.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Открываем пачку к завтраку',
          instruction: 'Достаём нежные творожные сырники «Айнуша» из бирюзовой пачки — размораживать не обязательно.',
          tempBadge: 'Натуральный творог 9%',
          calloutLabel: 'Сүзбелі бәліш · 12 шт',
          calloutSub: 'Фермерский творог и ваниль',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Растапливаем сливочное масло',
          instruction: 'Разогреваем сковороду до 175 °C, растапливаем кусочек сливочного масла и выкладываем сырники.',
          tempBadge: '175 °C · Средний огонь',
          calloutLabel: 'Сливочное масло на сковороде',
          calloutSub: 'Равномерный золотистый жар',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Обжариваем по 3–4 минуты с каждой стороны',
          instruction: 'Переворачиваем сырники до карамельно-румяной корочки и прогреваем под крышкой 2 минуты.',
          tempBadge: '6–8 мин · Переворот',
          calloutLabel: 'Румяная карамельная корочка',
          calloutSub: 'Воздушный творог внутри',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Украшаем ягодами, мятой и сметаной',
          instruction: 'Выкладываем тёплые сырники горкой, добавляем свежую малину, голубику, мяту и густую сметану.',
          tempBadge: 'Подача · Завтрак готов',
          calloutLabel: 'Свежие ягоды и мята',
          calloutSub: 'Подаём со сметаной и мёдом',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'vareniki',
    category: 'semifinished',
    name: 'Вареники с картофелем',
    shortName: 'Вареники',
    kzName: 'Варениктер · 32–35 дана',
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
    pouchColorHex: '#C91D30',
    pouchAccentHex: '#F5CB62',
    pouchWindowBgHex: '#FFFFFF',
    foodMeshName: 'Food_Varenik',
    plateMeshName: 'Plate_Bowl',
    pieceCount: 6,
    garnishType: 'onion_butter',
    recipe: {
      servings: '3 порции',
      difficulty: 'Легко · 6 мин',
      ingredients: [
        'Вареники с картофелем «Айнуша» — 1 пачка (500 г)',
        'Подсоленная вода — 2 л',
        'Репчатый лук — 1 средняя луковица, обжаренная на сливочном масле',
        'Свежий укроп и густая сметана для подачи',
      ],
      chefTip:
        'Пока вода закипает, потомите тонкие полукольца лука на сливочном масле до карамельного золота — аромат мгновенно наполнит всю кухню.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Достаём вареники с ручной косичкой',
          instruction: 'Открываем алую пачку «Айнуша» — каждый вареник защипнут вручную ажурной косичкой.',
          tempBadge: '500 г · 32–35 шт',
          calloutLabel: 'Варениктер «Айнуша»',
          calloutSub: 'Сливочное пюре и ручная косичка',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Опускаем в кипящую воду',
          instruction: 'Забрасываем вареники в подсоленный кипяток и бережно перемешиваем деревянной ложкой.',
          tempBadge: '100 °C · Бережное кипение',
          calloutLabel: 'Подсоленный кипяток',
          calloutSub: 'Не дают трещин при варке',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Варим 5–7 минут до мягкости',
          instruction: 'После всплытия держим на слабом кипении 3 минуты — начинка уже готова, тесто станет нежным.',
          tempBadge: '5–7 мин · До всплытия',
          calloutLabel: 'Ажурный защип «косичка»',
          calloutSub: 'Нежное сливочное пюре внутри',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Заправляем жареным луком и укропом',
          instruction: 'Подаём в глубокой миске, щедро посыпаем золотистым карамелизованным луком и свежим укропом.',
          tempBadge: 'Подача · С золотистым луком',
          calloutLabel: 'Карамельный лук и укроп',
          calloutSub: 'Идеально с домашней сметаной',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'samsa',
    category: 'semifinished',
    name: 'Самса слоёная с мясом',
    shortName: 'Самса',
    kzName: 'Ұйғыр самсасы · 6 дана',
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
    pouchColorHex: '#133C8E',
    pouchAccentHex: '#F0BA40',
    pouchWindowBgHex: '#FFFFFF',
    foodMeshName: 'Food_Samsa',
    plateMeshName: 'Plate_Board',
    pieceCount: 4,
    garnishType: 'sesame_steam',
    recipe: {
      servings: '6 крупных самс',
      difficulty: 'В духовке · 25 мин',
      ingredients: [
        'Уйгурская слоёная самса «Айнуша» — 1 пачка (6 шт.)',
        'Яичный желток + 1 ч. л. молока — для глянцевого румянца',
        'Чёрный и белый кунжут — по щепотке сверху',
        'Крепкий горячий чай в пиале для подачи',
      ],
      chefTip:
        'Ставьте самсу в уже хорошо разогретую до 200 °C духовку — резкий жар мгновенно поднимет тончайшие масляные слои, и тесто станет звонко-хрустящим.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Выкладываем самсу на пергамент',
          instruction: 'Достаём треугольную самсу из синей пачки «Айнуша» и раскладываем на противне швом вниз.',
          tempBadge: '6 шт · Слоёное тесто',
          calloutLabel: 'Ұйғыр самсасы · 540 г',
          calloutSub: 'Сливочные слои и рубленая говядина',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Смазываем желтком и ставим в жар 200 °C',
          instruction: 'Смазываем верх яичным желтком, посыпаем белым и чёрным кунжутом и отправляем в духовку 200 °C.',
          tempBadge: '200 °C · Желток + кунжут',
          calloutLabel: 'Разогретая духовка 200 °C',
          calloutSub: 'Верх-низ без разморозки',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Выпекаем 22–25 минут до янтарного хруста',
          instruction: 'Слои раскрываются воздушным веером, а корочка приобретает насыщенный медово-золотой блеск.',
          tempBadge: '22–25 мин · Хрустящие слои',
          calloutLabel: 'Слоистый янтарный хруст',
          calloutSub: 'Аромат зиры и сочной начинки',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Подаём на деревянной доске к чаю',
          instruction: 'Даём самсе отдохнуть 3 минуты на дубовой доске и подаём с ароматным чаем в пиале.',
          tempBadge: 'Подача · С горячим чаем',
          calloutLabel: 'Чёрный и белый кунжут',
          calloutSub: 'Хрустящая подача на дубовой доске',
          calloutAnchor: 'plate',
        },
      ],
    },
  },
  {
    id: 'lagman',
    category: 'semifinished',
    name: 'Лагман тянутый домашний',
    shortName: 'Лагман',
    kzName: 'Лағман · Созылған үй лапшасы',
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
    pouchColorHex: '#E68012',
    pouchAccentHex: '#D61F26',
    pouchWindowBgHex: '#FFF6DC',
    foodMeshName: 'Food_Lagman',
    plateMeshName: 'Plate_Bowl',
    pieceCount: 26, // 16 individual noodles + 5 hand-diced beef cubes + 5 crisp bell pepper slices!
    garnishType: 'broth_herb',
    recipe: {
      servings: '4–5 больших порций',
      difficulty: 'В казане · 15 мин',
      ingredients: [
        'Тянутая лапша для лагмана «Айнуша» — 1 пачка',
        'Обжаренная говядина кубиками — 350 г',
        'Болгарский перец красный и зелёный, сельдерей, томаты, чеснок',
        'Свежая кинза и колечки зелёного лука для подачи',
      ],
      chefTip:
        'Ошпарьте готовую тянутую лапшу в кипятке всего 2 минуты и сразу прогрейте в казане с пряной подливой (сай) — каждая нить пропитается ароматом специй и останется упругой.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Открываем тянутую лапшу «Айнуша»',
          instruction: 'Достаём длинные ровные нити домашней тянутой лапши из оранжевой пачки «Айнуша».',
          tempBadge: 'Ручная вытяжка · 1 кг',
          calloutLabel: 'Лагман «Айнуша»',
          calloutSub: 'Упругие длинные нити лапши',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Соединяем в казане с пряной подливой',
          instruction: 'В разогретый казан с ароматным томатным саем, кусочками говядины и перцем выкладываем лапшу.',
          tempBadge: 'Казан · Рубиновый сай',
          calloutLabel: 'Казан с пряной подливой',
          calloutSub: 'Говядина, томаты и сладкий перец',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Прогреваем 3–5 минут до глянца',
          instruction: 'Каждая отдельная макаронина покрывается пряным папричным маслом и впитывает насыщенный вкус.',
          tempBadge: '5 мин · Насыщенный вкус',
          calloutLabel: 'Отдельные тянутые нити',
          calloutSub: 'Кубики говядины и хрустящий перец',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Подаём в глубокой пиале с кинзой',
          instruction: 'Выкладываем лапшу, сверху раскладываем сочную говядину, перец, свежую кинзу и зелёный лук.',
          tempBadge: 'Подача · С кинзой и луком',
          calloutLabel: 'Свежая кинза и зелёный лук',
          calloutSub: 'Насыщенный рубиновый бульон',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'zhayma',
    category: 'dough',
    name: 'Жайылған жайма',
    shortName: 'Жайма',
    kzName: 'Бешбармаққа арналған жайма · 500 г',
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
    pouchColorHex: '#178B36',
    pouchAccentHex: '#F7C626',
    pouchWindowBgHex: '#E8F7EA',
    foodMeshName: 'Food_Zhayma',
    plateMeshName: 'Plate_Flat',
    pieceCount: 4,
    garnishType: 'sorpa_onion',
    recipe: {
      servings: 'На большой астау (4–6 чел.)',
      difficulty: 'Традиция · 8 мин',
      ingredients: [
        'Жайылған жайма «Айнуша» — 1 пачка (500 г)',
        'Наваристая мясная сорпа — 2,5 л',
        'Лук кольцами для туздыка + чёрный перец',
        'Отварное мясо и свежий укроп для подачи',
      ],
      chefTip:
        'Опускайте ромбики жаймы в кипящую сорпу по одному, чтобы листы свободно плавали — тесто получается тончайшим и шёлковым, как после домашней скалки.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Нарезаем тонкие листы жаймы',
          instruction: 'Достаём готовые раскатанные листы из зелёной пачки «Айнуша» и нарезаем крупными ромбами.',
          tempBadge: '500 г · На отборном яйце',
          calloutLabel: 'Жайылған жайма · 500 г',
          calloutSub: 'Тонкая раскатка — без возни со скалкой',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Опускаем в кипящую золотую сорпу',
          instruction: 'Погружаем листы по одному в ароматный мясной бульон (сорпу), кипящий на среднем огне.',
          tempBadge: 'Сорпа 100 °C · По одному листу',
          calloutLabel: 'Наваристая золотая сорпа',
          calloutSub: 'Тесто не разваривается и не слипается',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Варим 6–8 минут до шелковистости',
          instruction: 'Листы жаймы впитывают аромат бульона и становятся мягкими, глянцевыми и упругими.',
          tempBadge: '6–8 мин · Шёлковая текстура',
          calloutLabel: 'Упругие шёлковые листы',
          calloutSub: 'Держат форму на астау',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Поливаем туздыком с луком и укропом',
          instruction: 'Выкладываем горячую жайму на большое блюдо, добавляем ароматный луковый туздык и свежий укроп.',
          tempBadge: 'Подача · К бешбармаку',
          calloutLabel: 'Ароматный луковый туздык',
          calloutSub: 'Подаём с пиалой горячей сорпы',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'testo-manty',
    category: 'dough',
    name: 'Тесто для мант',
    shortName: 'Тесто для мант',
    kzName: 'Манты қамыры · 500 г',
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
    pouchColorHex: '#258A3C',
    pouchAccentHex: '#F3D060',
    pouchWindowBgHex: '#FFFDF5',
    foodMeshName: 'Food_MantyDough',
    plateMeshName: 'Plate_Board',
    pieceCount: 6,
    garnishType: 'herb_pepper',
    recipe: {
      servings: '40 домашних мант',
      difficulty: 'Экономия 1 часа',
      ingredients: [
        'Тесто для мант «Айнуша» — 1 пачка (40 кружочков, 500 г)',
        'Рубленая говядина с луком и зирой — 700 г',
        'Вода для лёгкого смачивания краёв при лепке',
      ],
      chefTip:
        'Достаньте кружочки за 15 минут до лепки и держите под полотенцем — они мгновенно становятся эластичными и не рвутся даже при щедрой начинке.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Открываем 40 готовых кружочков',
          instruction: 'Достаём идеально ровные тонкие кружочки «Манты қамыры» — экономим целый час на раскатке!',
          tempBadge: '40 кружочков · 500 г',
          calloutLabel: 'Манты қамыры «Айнуша»',
          calloutSub: '40 готовых кружочков без раскатки',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Выкладываем на доску для лепки',
          instruction: 'Раскладываем эластичные кружочки на деревянную доску, добавляем ложку сочного фарша в центр.',
          tempBadge: '15 мин при комн. t°',
          calloutLabel: 'Эластичное тонкое тесто',
          calloutSub: 'Не рвётся и легко защипывается',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Защипываем края за считанные минуты',
          instruction: 'Складываем уголки к центру и защипываем шов — тесто идеально держит сок при варке на пару.',
          tempBadge: 'Готово к мантоварке',
          calloutLabel: 'Ровная толщина каждого листа',
          calloutSub: 'Быстрая домашняя лепка',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Варим на пару 35 минут и подаём',
          instruction: 'Готовое блюдо из нашего теста всегда получается нежным, с тончайшим тестом и сочной начинкой.',
          tempBadge: 'Подача · С зеленью',
          calloutLabel: 'Тонкое нежное тесто',
          calloutSub: 'Как домашнее, но за 10 минут',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'testo-sloenoe',
    category: 'dough',
    name: 'Слоёное тесто',
    shortName: 'Слоёное тесто',
    kzName: 'Қатпарлы қамыр · 500 г',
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
    pouchColorHex: '#D61F26',
    pouchAccentHex: '#F7CA36',
    pouchWindowBgHex: '#FFF6E8',
    foodMeshName: 'Food_PuffPastry',
    plateMeshName: 'Plate_Board',
    pieceCount: 4,
    garnishType: 'sesame_steam',
    recipe: {
      servings: '8–10 воздушных слоек',
      difficulty: 'В духовке · 20 мин',
      ingredients: [
        'Слоёное бездрожжевое тесто «Айнуша» — 1 пачка (500 г)',
        'Любимая начинка: мясо, сыр, творог или яблоки',
        'Яичный желток для золотистого глянца',
      ],
      chefTip:
        'Раскатывайте пласт строго в одном направлении и режьте острым ножом — не приминайте боковые срезы, и слои поднимутся в 2 раза выше!',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Открываем фирменную красную пачку',
          instruction: 'Достаём готовый пласт бездрожжевого слоёного теста «Айнуша» на натуральном сливочном масле.',
          tempBadge: '500 г · На сливочном масле',
          calloutLabel: 'Тесто слоёное «Айнуша»',
          calloutSub: 'Воздушная многослойная раскатка',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Ставим в горячую духовку 200 °C',
          instruction: 'Нарезаем квадраты, смазываем желтком и отправляем на горячий противень при 200 °C.',
          tempBadge: '200 °C · Горячий старт',
          calloutLabel: 'Жар 200 °C раскрывает слои',
          calloutSub: 'Масло в слоях даёт объём',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Слойки поднимаются за 18–20 минут',
          instruction: 'На глазах тесто вырастает воздушными золотистыми лепестками с хрустящей карамельной корочкой.',
          tempBadge: '18–20 мин · Воздушный подъём',
          calloutLabel: 'Хрустящие золотые слои',
          calloutSub: 'Тонкие лепестки внутри',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Подаём румяные слойки к чаю',
          instruction: 'Выкладываем хрустящие ароматные слойки на деревянную доску — идеально к утреннему чаю.',
          tempBadge: 'Подача · Хрустит сразу',
          calloutLabel: 'Воздушная выпечка дома',
          calloutSub: 'Как из пекарни за 20 минут',
          calloutAnchor: 'plate',
        },
      ],
    },
  },
  {
    id: 'testo-pizza',
    category: 'dough',
    name: 'Тесто для пиццы',
    shortName: 'Тесто для пиццы',
    kzName: 'Пицца қамыры · 2 дана',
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
    pouchColorHex: '#6E1EA8',
    pouchAccentHex: '#E01E6C',
    pouchWindowBgHex: '#FFFFFF',
    foodMeshName: 'Food_PizzaDough',
    plateMeshName: 'Plate_Board',
    pieceCount: 1,
    garnishType: 'herb_pepper',
    recipe: {
      servings: '2 большие пиццы (30 см)',
      difficulty: 'В духовке · 12 мин',
      ingredients: [
        'Тесто для пиццы «Айнуша» — 1 пачка (2 основы)',
        'Томатный соус — 4 ст. л.',
        'Сыр моцарелла — 150 г, томаты черри и свежий базилик',
      ],
      chefTip:
        'Разогрейте духовку вместе с противнем до 220 °C — тогда дно пиццы мгновенно пропечётся до хруста, а бортик останется пышным и воздушным.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Достаём готовую основу для пиццы',
          instruction: 'Открываем фиолетовую пачку «Айнуша» — внутри уже 2 готовые основы с правильным бортиком.',
          tempBadge: '2 основы · 500 г',
          calloutLabel: 'Тесто для пиццы · 2 дана',
          calloutSub: 'На оливковом масле',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Добавляем соус, моцареллу и ставим на 220 °C',
          instruction: 'Смазываем основу томатным соусом, раскладываем моцареллу с черри и ставим в жар 220 °C.',
          tempBadge: '220 °C · Максимум жара',
          calloutLabel: 'Духовка 220 °C',
          calloutSub: 'Соус, моцарелла и томаты черри',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Выпекаем 12 минут до румяного бортика',
          instruction: 'Бортик поднимается с аппетитными подпалинами, а сыр плавится в тягучую золотистую шапку.',
          tempBadge: '12 мин · Хрустящий борт',
          calloutLabel: 'Пузырчатый румяный бортик',
          calloutSub: 'Тягучая моцарелла и сочные черри',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Подаём со свежим базиликом',
          instruction: 'Переносим горячую пиццу на деревянную доску, украшаем листиками свежего базилика и нарезаем!',
          tempBadge: 'Подача · Горячей',
          calloutLabel: 'Свежий базилик и хруст',
          calloutSub: 'Домашняя пицца за 12 минут',
          calloutAnchor: 'plate',
        },
      ],
    },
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
