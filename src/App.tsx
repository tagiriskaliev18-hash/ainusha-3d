import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  ChefHat,
  Clock,
  CreditCard,
  ExternalLink,
  Flame,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  Play,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react';
import {
  buildWhatsAppInquiryUrl,
  COMBO_SETS,
  DISHES,
  formatTenge,
  getDishById,
  SHOP_INFO,
  type DishId,
  type DishProduct,
  type ProductCategory,
} from './data/products';
import { preloadAinusha3DAssets } from './scene/AinushaStage';
import { parseUrlState } from './scene/urlState';
import { AinushaLogo } from './ui/AinushaLogo';
import { CookingTheater } from './ui/CookingTheater';
import { UralskShopMap } from './ui/UralskShopMap';

declare global {
  interface Window {
    __ready?: boolean;
  }
}

export const App: React.FC = () => {
  const initialUrl = useRef(parseUrlState(window.location.search));
  const [filter, setFilter] = useState<'all' | ProductCategory>('all');
  const [selectedRecipeId, setSelectedRecipeId] = useState<DishId>('pelmeni');
  const [active3dDish, setActive3dDish] = useState<DishProduct | null>(() =>
    initialUrl.current.open3dDish ? getDishById(initialUrl.current.open3dDish) : null,
  );
  const [initial3dStage, setInitial3dStage] = useState(initialUrl.current.stage);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (initialUrl.current.reducedMotionOverride !== null) return initialUrl.current.reducedMotionOverride;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    window.__ready = true;
    const warmTimer = window.setTimeout(preloadAinusha3DAssets, 700);
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq || initialUrl.current.reducedMotionOverride !== null) {
      return () => window.clearTimeout(warmTimer);
    }
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => {
      window.clearTimeout(warmTimer);
      mq.removeEventListener('change', onChange);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = active3dDish ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [active3dDish]);

  const visibleDishes = useMemo(
    () => (filter === 'all' ? DISHES : DISHES.filter((d) => d.category === filter)),
    [filter],
  );

  const selectedRecipeDish = useMemo(() => getDishById(selectedRecipeId), [selectedRecipeId]);

  const openDishIn3D = (dish: DishProduct) => {
    setInitial3dStage(null);
    setActive3dDish(dish);
  };

  const openRecipeSection = (dish: DishProduct) => {
    setSelectedRecipeId(dish.id);
    document.getElementById('recipes')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const base = import.meta.env.BASE_URL || './';
  const assetUrl = (p: string) => (p.startsWith('/') ? `${base}${p.slice(1)}` : p);

  return (
    <div className="site-page">
      <a className="skip-link" href="#menu">
        Перейти к меню
      </a>

      {/* ============================================================
          CLEAN SUNLIT HEADER (NO CLUTTER, NO CART)
          ============================================================ */}
      <header className="site-header">
        <div className="wrap header-inner">
          <a href="#top" className="header-brand" aria-label="Айнуша — главная">
            <AinushaLogo compact />
          </a>

          <nav className="header-nav" aria-label="Навигация">
            <a href="#menu">Меню</a>
            <a href="#recipes">Рецепты</a>
            <a href="#sets">Сеты</a>
            <a href="#about">О цехе</a>
            <a href="#visit">На карте</a>
          </nav>

          <a href={`tel:+${SHOP_INFO.phones.orders.raw}`} className="btn-call">
            <Phone size={15} strokeWidth={2.2} />
            <span>{SHOP_INFO.phones.orders.display}</span>
          </a>
        </div>
      </header>

      <main id="top">
        {/* ============================================================
            SECTION 1 — THE HOOK HERO (WARM, BRIGHT, AUTHENTIC BRANDED PACKS!)
            ============================================================ */}
        <section className="hero-section">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <div className="halal-chip">
                <Award size={15} strokeWidth={2.1} />
                <span>
                  {SHOP_INFO.halalBadge} · {SHOP_INFO.city}
                </span>
              </div>

              <h1 className="hero-title">
                Горячий домашний дастархан <span className="brand-red">за 7 минут</span>
              </h1>

              <p className="hero-lead">
                Более 45 видов пельменей, мантов, самсы, сырников и свежего теста ручной лепки в Уральске.
                Нажмите «Готовить» на любом блюде — и смотрите пошаговый 3D-рецепт от пачки до стола.
              </p>

              <div className="hero-actions">
                <button type="button" className="btn-primary btn-hero-cook" onClick={() => scrollToSection('menu')}>
                  <Flame size={18} />
                  <span>Готовить в 3D</span>
                </button>
                <button type="button" className="btn-secondary" onClick={() => scrollToSection('recipes')}>
                  <BookOpen size={17} />
                  <span>Рецепты цеха</span>
                </button>
                <button type="button" className="btn-secondary" onClick={() => scrollToSection('visit')}>
                  <MapPin size={17} />
                  <span>На карте</span>
                </button>
              </div>

              <dl className="hero-proof">
                <div>
                  <dt>{SHOP_INFO.productsCount}</dt>
                  <dd>полуфабрикатов и теста</dd>
                </div>
                <div>
                  <dt>{SHOP_INFO.followers}</dt>
                  <dd>подписчиков в Instagram</dd>
                </div>
                <div>
                  <dt>Kaspi Red</dt>
                  <dd>и бесплатная доставка от 15 000 ₸</dd>
                </div>
              </dl>
            </div>

            <div className="hero-visual">
              <img
                src={assetUrl('/images/hero-feast.jpg')}
                alt="Горячие домашние пельмени, манты, сырники и слоёная самса Айнуша с фирменными упаковками"
                width={1024}
                height={768}
                fetchPriority="high"
              />
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 2 — OPEN CATALOG WITH BIG "ГОТОВИТЬ" BUTTONS + RECIPES!
            ============================================================ */}
        <section id="menu" className="catalog-section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>Меню цеха «Айнуша»</h2>
                <p className="section-lead">
                  Нажмите большую кнопку «Готовить» — пачка откроется сама, а 3D-кухня покажет готовку по шагам рецепта с подписями.
                </p>
              </div>

              <div className="filter-tabs" role="tablist" aria-label="Категории продукции">
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'all'}
                  className={`filter-tab ${filter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setFilter('all')}
                >
                  Все ({DISHES.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'semifinished'}
                  className={`filter-tab ${filter === 'semifinished' ? 'is-active' : ''}`}
                  onClick={() => setFilter('semifinished')}
                >
                  Полуфабрикаты (6)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'dough'}
                  className={`filter-tab ${filter === 'dough' ? 'is-active' : ''}`}
                  onClick={() => setFilter('dough')}
                >
                  Домашнее тесто (4)
                </button>
              </div>
            </div>

            <div className="catalog-grid">
              {visibleDishes.map((dish) => (
                <article
                  key={dish.id}
                  className="dish-card"
                  onClick={() => openDishIn3D(dish)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openDishIn3D(dish);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`${dish.name}, ${formatTenge(dish.price)} — готовить в 3D по рецепту`}
                >
                  <div className="dish-photo-frame">
                    <img
                      src={assetUrl(dish.image)}
                      alt={`${dish.name} с фирменной упаковкой Айнуша`}
                      loading="lazy"
                      width={1024}
                      height={768}
                    />
                    <span className="dish-time-chip">
                      <Clock size={12} />
                      <span>{dish.cookTime}</span>
                    </span>
                  </div>

                  <div className="dish-card-body">
                    <div className="dish-card-top">
                      <h3>{dish.name}</h3>
                      <strong className="dish-price">{formatTenge(dish.price)}</strong>
                    </div>
                    <p className="dish-specs">
                      {dish.weight} · {dish.piecesNote} · {dish.cookMethodLabel}
                    </p>
                    <p className="dish-desc">{dish.tagline}</p>

                    {/* BIG, PROMINENT "ГОТОВИТЬ" BUTTON + RECIPE LINK ON EVERY CARD! */}
                    <div className="dish-card-actions">
                      <button
                        type="button"
                        className="btn-cook-big"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDishIn3D(dish);
                        }}
                      >
                        <Play size={17} fill="currentColor" />
                        <span>Готовить в 3D</span>
                      </button>

                      <button
                        type="button"
                        className="btn-recipe-card"
                        onClick={(e) => {
                          e.stopPropagation();
                          openRecipeSection(dish);
                        }}
                        title={`Открыть рецепт: ${dish.name}`}
                      >
                        <BookOpen size={16} />
                        <span>Рецепт</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 3 — AUTHENTIC STEP-BY-STEP RECIPES FROM AINUSHA!
            ============================================================ */}
        <section id="recipes" className="recipes-section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>Рецепты от цеха «Айнуша»</h2>
                <p className="section-lead">
                  Проверенные домашние рецепты для каждой пачки — с точной температурой, временем и секретами наших мастеров.
                </p>
              </div>
              <div className="recipe-head-badge">
                <ChefHat size={17} />
                <span>10 пошаговых рецептов с 3D-показом</span>
              </div>
            </div>

            {/* Dish selector ribbon for recipes */}
            <div className="recipe-selector" role="tablist" aria-label="Выберите блюдо для рецепта">
              {DISHES.map((dish) => (
                <button
                  key={dish.id}
                  type="button"
                  role="tab"
                  aria-selected={dish.id === selectedRecipeId}
                  className={`recipe-tab ${dish.id === selectedRecipeId ? 'is-active' : ''}`}
                  onClick={() => setSelectedRecipeId(dish.id)}
                >
                  {dish.shortName}
                </button>
              ))}
            </div>

            <div className="recipe-showcase">
              <div className="recipe-media-col">
                <div className="recipe-photo-box">
                  <img
                    src={assetUrl(selectedRecipeDish.image)}
                    alt={`Рецепт блюда ${selectedRecipeDish.name} Айнуша`}
                    width={1024}
                    height={768}
                  />
                  <div className="recipe-photo-pills">
                    <span>
                      <Clock size={14} /> {selectedRecipeDish.cookTime}
                    </span>
                    <span>
                      <Flame size={14} /> {selectedRecipeDish.cookTemp}
                    </span>
                    <span>
                      <Users size={14} /> {selectedRecipeDish.recipe.servings}
                    </span>
                  </div>
                </div>

                <div className="recipe-ingredients-card">
                  <h3>Что понадобится</h3>
                  <ul>
                    {selectedRecipeDish.recipe.ingredients.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <div className="recipe-chef-tip">
                    <strong>Секрет цеха «Айнуша»:</strong> {selectedRecipeDish.recipe.chefTip}
                  </div>
                </div>
              </div>

              <div className="recipe-steps-col">
                <div className="recipe-title-bar">
                  <div>
                    <span className="recipe-kz-sub">{selectedRecipeDish.kzName}</span>
                    <h3>{selectedRecipeDish.name}</h3>
                  </div>
                  <strong className="recipe-price-tag">{formatTenge(selectedRecipeDish.price)}</strong>
                </div>

                <ol className="recipe-steps-list">
                  {selectedRecipeDish.recipe.steps.map((step) => (
                    <li key={step.stepNumber} className="recipe-step-item">
                      <div className="recipe-step-num">{step.stepNumber}</div>
                      <div className="recipe-step-body">
                        <div className="recipe-step-head">
                          <h4>{step.title}</h4>
                          <span className="recipe-step-temp">{step.tempBadge}</span>
                        </div>
                        <p>{step.instruction}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="recipe-cta-bar">
                  <button
                    type="button"
                    className="btn-cook-xl"
                    onClick={() => openDishIn3D(selectedRecipeDish)}
                  >
                    <Play size={20} fill="currentColor" />
                    <span>Готовить «{selectedRecipeDish.shortName}» в 3D по рецепту</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 4 — REAL COMBO SETS & LOYALTY PROMO FROM @AINUSHAA.KZ
            ============================================================ */}
        <section id="sets" className="sets-section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>Готовые сеты для всей семьи</h2>
                <p className="section-lead">
                  Любимые наборы из {SHOP_INFO.handle} — удобно забрать в магазине или заказать домой с бесплатной доставкой.
                </p>
              </div>
              <div className="loyalty-banner">
                <Sparkles size={17} />
                <span>{SHOP_INFO.loyaltyNote}</span>
              </div>
            </div>

            <div className="sets-grid">
              {COMBO_SETS.map((set) => (
                <article key={set.id} className="set-card">
                  <div className="set-photo-frame">
                    <img
                      src={assetUrl(set.image)}
                      alt={`${set.name} — домашний набор полуфабрикатов Айнуша`}
                      loading="lazy"
                      width={1024}
                      height={768}
                    />
                    <span className="set-tag">{set.tag}</span>
                  </div>
                  <div className="set-card-body">
                    <div className="set-top">
                      <h3>{set.name}</h3>
                      <strong className="set-price">{formatTenge(set.price)}</strong>
                    </div>
                    <p>{set.itemsSummary}</p>
                    <a
                      href={`${SHOP_INFO.links.whatsapp}?text=${encodeURIComponent(`Здравствуйте, Айнуша! Подскажите по набору ${set.name} (${formatTenge(set.price)}).`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="set-link"
                    >
                      <span>Написать в WhatsApp</span>
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 5 — ABOUT THE SELLER & FAMILY WORKSHOP
            ============================================================ */}
        <section id="about" className="about-section">
          <div className="wrap about-grid">
            <div className="about-story">
              <h2>Семейный цех «Айнуша» в Уральске</h2>
              <p className="about-lead">
                Основатели — <strong>{SHOP_INFO.founders}</strong> ({SHOP_INFO.legalSeller}). Начав с 5 домашних
                рецептов, мы вырастили чистое современное производство более чем на 45 видов полуфабрикатов и теста,
                которому доверяют десятки тысяч семей в Уральске.
              </p>

              <ul className="about-pillars">
                <li>
                  <Award size={18} />
                  <span>
                    <strong>Официальный сертификат QMDB Halal</strong> — строгий контроль каждого килограмма мяса и сырья.
                  </span>
                </li>
                <li>
                  <Truck size={18} />
                  <span>
                    <strong>{SHOP_INFO.freeDeliveryNote}</strong> — доставляем замороженными прямо к вашему порогу.
                  </span>
                </li>
                <li>
                  <CreditCard size={18} />
                  <span>
                    <strong>{SHOP_INFO.paymentNote}</strong> — удобно покупать сеты и запасы на всю неделю.
                  </span>
                </li>
              </ul>
            </div>

            <div className="about-directions">
              <div className="direction-box">
                <h3>Мастер-классы по лепке и бизнесу</h3>
                <p>Обучаем технологии производства полуфабрикатов и открытию собственного цеха с нуля.</p>
                <a href={`tel:+${SHOP_INFO.phones.masterclass.raw}`} className="direction-phone">
                  <Phone size={15} />
                  <span>{SHOP_INFO.phones.masterclass.display}</span>
                </a>
              </div>

              <div className="direction-box">
                <h3>Франшиза «Айнуша» по Казахстану</h3>
                <p>Готовая бизнес-модель, рецептуры, обучение команды и 21 бонус для партнёра в вашем городе.</p>
                <a href={`tel:+${SHOP_INFO.phones.franchise.raw}`} className="direction-phone">
                  <Phone size={15} />
                  <span>{SHOP_INFO.phones.franchise.display}</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 6 — FIND OUR SHOP (ADDRESS, PHONE, MAP PIN!)
            ============================================================ */}
        <section id="visit" className="visit-section">
          <div className="wrap">
            <div className="visit-grid">
              <div className="visit-card">
                <h2>Приходите в магазин «Айнуша»</h2>
                <p className="visit-sub">
                  Свежая заморозка всегда в наличии в нашем фирменном магазине при цехе в Уральске.
                </p>

                <dl className="contact-list">
                  <div className="contact-item">
                    <dt>
                      <MapPin size={17} />
                      <span>Адрес магазина</span>
                    </dt>
                    <dd>{SHOP_INFO.address}</dd>
                  </div>

                  <div className="contact-item">
                    <dt>
                      <Phone size={17} />
                      <span>Телефон и WhatsApp</span>
                    </dt>
                    <dd>
                      <a href={`tel:+${SHOP_INFO.phones.orders.raw}`} className="contact-phone-link">
                        {SHOP_INFO.phones.orders.display}
                      </a>
                    </dd>
                  </div>

                  <div className="contact-item">
                    <dt>
                      <Clock size={17} />
                      <span>Режим работы</span>
                    </dt>
                    <dd>{SHOP_INFO.hours}</dd>
                  </div>

                  <div className="contact-item">
                    <dt>
                      <Instagram size={17} />
                      <span>Официальный Instagram</span>
                    </dt>
                    <dd>
                      <a href={SHOP_INFO.links.instagram} target="_blank" rel="noreferrer" className="contact-ig-link">
                        {SHOP_INFO.handle} ({SHOP_INFO.followers} подписчиков)
                      </a>
                    </dd>
                  </div>
                </dl>

                <div className="visit-buttons">
                  <a href={SHOP_INFO.links.twoGis} target="_blank" rel="noreferrer" className="btn-primary">
                    <MapPin size={16} />
                    <span>Открыть в 2ГИС</span>
                  </a>
                  <a href={SHOP_INFO.links.yandexMaps} target="_blank" rel="noreferrer" className="btn-secondary">
                    <span>Яндекс Карты</span>
                    <ExternalLink size={15} />
                  </a>
                  <a href={buildWhatsAppInquiryUrl()} target="_blank" rel="noreferrer" className="btn-whatsapp-solid">
                    <MessageCircle size={16} />
                    <span>Написать в WhatsApp</span>
                  </a>
                </div>
              </div>

              <UralskShopMap />
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <AinushaLogo compact />
          <p>
            {SHOP_INFO.legalSeller} · {SHOP_INFO.address} · {SHOP_INFO.halalBadge}
          </p>
          <a href={SHOP_INFO.links.instagram} target="_blank" rel="noreferrer" className="footer-ig">
            <Instagram size={16} />
            <span>{SHOP_INFO.handle}</span>
          </a>
        </div>
      </footer>

      {active3dDish && (
        <CookingTheater
          dish={active3dDish}
          initialStage={initial3dStage}
          reducedMotion={reducedMotion}
          onClose={() => setActive3dDish(null)}
          onFindShop={() => scrollToSection('visit')}
        />
      )}
    </div>
  );
};
