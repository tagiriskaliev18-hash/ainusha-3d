import React from 'react';
import { ExternalLink, Navigation } from 'lucide-react';
import { SHOP_INFO } from '../data/products';

/**
 * Branded Uralsk neighborhood map centered on мкр. Северо-Восток-2, 15/3
 * featuring real verified nearby Uralsk landmarks:
 * - ТЦ «Астана» & ТД «Алтындар»
 * - Остановка «Северо-Восток-2» (авт. №33)
 * - Directional arrows to ТРЦ «Сити Центр» (пр. Евразия), Центральная мечеть (пр. Абая), Парк Первого Президента
 */
export const UralskShopMap: React.FC = () => {
  return (
    <div className="map-wrapper" aria-label="Карта расположения магазина Айнуша в Уральске">
      <svg
        className="uralsk-map-svg"
        viewBox="0 0 720 520"
        role="img"
        aria-label="Карта Уральска: мкр. Северо-Восток-2, 15/3 и известные ориентиры рядом"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="mapGrid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(120, 92, 62, 0.06)" strokeWidth="1" />
          </pattern>
          <filter id="pinShadow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#691216" floodOpacity="0.32" />
          </filter>
        </defs>

        <rect width="720" height="520" fill="#F3ECE0" />
        <rect width="720" height="520" fill="url(#mapGrid)" />

        {/* Green parks & neighborhood squares */}
        <path d="M 30 50 Q 100 32 162 76 L 146 154 Q 76 164 26 126 Z" fill="#D9EAD4" />
        <rect x="466" y="48" width="212" height="106" rx="22" fill="#D9EAD4" />
        <rect x="478" y="346" width="194" height="110" rx="20" fill="#DDECD8" />
        <rect x="218" y="206" width="218" height="154" rx="18" fill="#EAE1D2" />

        {/* Secondary district roads */}
        <path d="M -20 176 L 740 156" fill="none" stroke="#FFFFFF" strokeWidth="17" strokeLinecap="round" />
        <path d="M 192 -20 L 178 540" fill="none" stroke="#FFFFFF" strokeWidth="15" />
        <path d="M 450 -20 L 466 540" fill="none" stroke="#FFFFFF" strokeWidth="14" />

        {/* Major Artery: пр. Абулхаир хана */}
        <path d="M -30 434 Q 210 410 456 390 T 750 354" fill="none" stroke="#F8D9A0" strokeWidth="26" strokeLinecap="round" />
        <path d="M -30 434 Q 210 410 456 390 T 750 354" fill="none" stroke="#FFFDF9" strokeWidth="20" strokeLinecap="round" />
        <path d="M -30 434 Q 210 410 456 390 T 750 354" fill="none" stroke="#E5B96F" strokeWidth="1.5" strokeDasharray="10 8" />

        {/* Major Artery: ул. Циолковского */}
        <path d="M 102 -20 Q 112 220 132 540" fill="none" stroke="#F8D9A0" strokeWidth="22" />
        <path d="M 102 -20 Q 112 220 132 540" fill="none" stroke="#FFFDF9" strokeWidth="16" />

        {/* Courtyard drive to 15/3 */}
        <path d="M 184 266 L 352 260 L 352 396" fill="none" stroke="#FFFFFF" strokeWidth="10" strokeLinejoin="round" />
        <path d="M 352 396 L 352 260 L 382 260" fill="none" stroke="#D61F26" strokeWidth="3.5" strokeDasharray="6 6" strokeLinecap="round" />

        {/* Residential & Landmark Buildings */}
        <g fill="#E2D6C3" stroke="#CBBBA3" strokeWidth="1.2">
          <rect x="224" y="88" width="84" height="44" rx="6" />
          <rect x="332" y="84" width="90" height="46" rx="6" />
          <rect x="228" y="202" width="76" height="40" rx="6" />
          <rect x="228" y="294" width="84" height="48" rx="6" />
          <rect x="492" y="204" width="110" height="50" rx="8" fill="#EBE0CE" stroke="#BFA98B" />
          <rect x="504" y="274" width="118" height="46" rx="8" fill="#EBE0CE" stroke="#BFA98B" />
          <rect x="18" y="220" width="66" height="86" rx="8" fill="#EBE0CE" stroke="#BFA98B" />
        </g>

        <g fill="#7C6854" fontFamily="'Manrope', sans-serif" fontSize="10.5" fontWeight="600" textAnchor="middle">
          <text x="266" y="114">14</text>
          <text x="377" y="111">15/1</text>
          <text x="266" y="226">15/2</text>
          <text x="270" y="322">16</text>
        </g>

        {/* REAL URALSK LANDMARKS AROUND SEVERO-VOSTOK-2 */}
        {/* 1. ТЦ «Астана» */}
        <g transform="translate(547, 229)">
          <rect x="-48" y="-13" width="96" height="26" rx="13" fill="#FFFDF9" stroke="#D8C8B2" strokeWidth="1.2" />
          <circle cx="-35" cy="0" r="4.5" fill="#1E7A38" />
          <text x="6" y="4" fill="#2A1D15" fontFamily="'Manrope', sans-serif" fontSize="11" fontWeight="700" textAnchor="middle">
            ТЦ «Астана»
          </text>
        </g>

        {/* 2. ТД «Алтындар» */}
        <g transform="translate(562, 297)">
          <rect x="-56" y="-13" width="112" height="26" rx="13" fill="#FFFDF9" stroke="#D8C8B2" strokeWidth="1.2" />
          <circle cx="-43" cy="0" r="4.5" fill="#E59A24" />
          <text x="6" y="4" fill="#2A1D15" fontFamily="'Manrope', sans-serif" fontSize="11" fontWeight="700" textAnchor="middle">
            ТД «Алтындар»
          </text>
        </g>

        {/* 3. Остановка «Северо-Восток-2» (авт. №33) */}
        <g transform="translate(226, 398)">
          <rect x="-74" y="-12" width="148" height="24" rx="12" fill="#2B5B84" />
          <text x="0" y="3.5" fill="#FFFFFF" fontFamily="'Manrope', sans-serif" fontSize="10" fontWeight="700" textAnchor="middle">
            Ост. Северо-Восток-2 · №33
          </text>
        </g>

        {/* 4. Directional Badges to Iconic Uralsk Destinations */}
        {/* Toward ТРЦ «Сити Центр» (west/center) */}
        <g transform="translate(88, 336)">
          <rect x="0" y="0" width="150" height="40" rx="10" fill="rgba(255,253,249,0.95)" stroke="#D8C8B2" strokeWidth="1.2" />
          <text x="10" y="16" fill="#B6171D" fontFamily="'Manrope', sans-serif" fontSize="10.2" fontWeight="800">
            ← ТРЦ «Сити Центр»
          </text>
          <text x="10" y="31" fill="#5D4A3D" fontFamily="'Manrope', sans-serif" fontSize="9.2" fontWeight="600">
            пр. Евразия · 6 мин на авто
          </text>
        </g>

        {/* Toward Парк Первого Президента & Центральная мечеть */}
        <g transform="translate(476, 68)">
          <rect x="0" y="0" width="194" height="58" rx="12" fill="rgba(255,253,249,0.94)" stroke="#C6DFC0" strokeWidth="1.3" />
          <text x="12" y="19" fill="#1E7A38" fontFamily="'Manrope', sans-serif" fontSize="10.5" fontWeight="800">
            ↗ Парк Первого Президента
          </text>
          <text x="12" y="35" fill="#2A1D15" fontFamily="'Manrope', sans-serif" fontSize="10" fontWeight="700">
            и Центральная мечеть
          </text>
          <text x="12" y="49" fill="#5D4A3D" fontFamily="'Manrope', sans-serif" fontSize="9.5" fontWeight="600">
            по пр. Абая · 5–7 мин
          </text>
        </g>

        {/* TARGET BUILDING 15/3 */}
        <rect x="338" y="218" width="88" height="54" rx="9" fill="#FFF2E8" stroke="#D61F26" strokeWidth="2.5" />
        <text x="382" y="249" fill="#B6171D" fontFamily="'Manrope', sans-serif" fontSize="13" fontWeight="800" textAnchor="middle">
          15/3
        </text>

        {/* Street & District Labels */}
        <g fill="#5A4636" fontFamily="'Manrope', sans-serif" fontWeight="700">
          <text x="412" y="410" fontSize="12.5" transform="rotate(-5 412 410)">
            пр. Абулхаир хана
          </text>
          <text x="96" y="206" fontSize="11.5" transform="rotate(-87 96 206)">
            ул. Циолковского
          </text>
          <text x="546" y="150" fontSize="11.5">
            ул. Астана
          </text>
          <text x="196" y="170" fontSize="10.5" fill="#8C745D" letterSpacing="0.05em">
            МКР. СЕВЕРО-ВОСТОК-2
          </text>
        </g>

        {/* Branded Crimson Ainusha Map Pin */}
        <g transform="translate(382, 230)">
          <circle r="38" fill="#D61F26" opacity="0.12" />
          <circle r="22" fill="#D61F26" opacity="0.2" />
          <g filter="url(#pinShadow)">
            <path
              d="M 0 -52 C -17 -52 -30 -39 -30 -22 C -30 -6 0 10 0 10 C 0 10 30 -6 30 -22 C 30 -39 17 -52 0 -52 Z"
              fill="#D61F26"
              stroke="#FFFFFF"
              strokeWidth="3"
            />
            <circle cx="0" cy="-23" r="11" fill="#FFFFFF" />
            <circle cx="0" cy="-23" r="5" fill="#D61F26" />
          </g>

          <g transform="translate(0, -78)">
            <rect x="-106" y="-22" width="212" height="40" rx="20" fill="#221610" />
            <text x="0" y="-5" fill="#FFFFFF" fontFamily="'Manrope', sans-serif" fontSize="13" fontWeight="700" textAnchor="middle">
              Магазин «Айнуша»
            </text>
            <text x="0" y="10" fill="#F7D26A" fontFamily="'Manrope', sans-serif" fontSize="10.5" fontWeight="600" textAnchor="middle">
              цокольный этаж · вход со двора
            </text>
          </g>
        </g>
      </svg>

      <div className="map-coords-chip">
        <span>{SHOP_INFO.lat.toFixed(4)}° N, {SHOP_INFO.lng.toFixed(4)}° E</span>
      </div>

      <div className="map-pin-badge">
        <span className="map-pin-dot" />
        <div className="map-pin-text">
          <strong>Айнуша · Магазин и цех</strong>
          <span>мкр. Северо-Восток-2, 15/3 · рядом ТЦ «Астана»</span>
        </div>
        <a
          href={SHOP_INFO.links.twoGis}
          target="_blank"
          rel="noreferrer"
          className="map-route-btn"
          aria-label="Построить маршрут в 2ГИС"
        >
          <Navigation size={14} />
          <span>Маршрут</span>
          <ExternalLink size={12} />
        </a>
      </div>
    </div>
  );
};
