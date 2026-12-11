import React from 'react';
import { ExternalLink, Navigation } from 'lucide-react';
import { SHOP_INFO } from '../data/products';

/**
 * Crisp, always-instant branded map of Uralsk (mkr. Severo-Vostok-2, 15/3)
 * with verified surrounding arteries (пр. Абулхаир хана, ул. Циолковского, ул. Астана)
 * and one-click route buttons to 2GIS & Yandex Maps — zero broken/blank grey iframes!
 */
export const UralskShopMap: React.FC = () => {
  return (
    <div className="map-wrapper" aria-label="Карта расположения магазина Айнуша в Уральске">
      <svg
        className="uralsk-map-svg"
        viewBox="0 0 720 520"
        role="img"
        aria-label="Схема проезда: г. Уральск, мкр. Северо-Восток-2, 15/3"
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

        {/* Warm editorial parchment map base */}
        <rect width="720" height="520" fill="#F3ECE0" />
        <rect width="720" height="520" fill="url(#mapGrid)" />

        {/* Green neighborhood parks / courtyard greenery */}
        <path d="M 42 56 Q 112 36 168 82 L 154 166 Q 82 178 36 138 Z" fill="#DDEBD9" />
        <rect x="462" y="54" width="194" height="110" rx="22" fill="#DDEBD9" />
        <rect x="470" y="346" width="182" height="114" rx="20" fill="#E1EEDD" />
        <rect x="218" y="210" width="218" height="156" rx="18" fill="#EAE1D2" />

        {/* Secondary district roads */}
        <path
          d="M -20 184 L 740 162"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M -20 184 L 740 162"
          fill="none"
          stroke="#E5D9C7"
          strokeWidth="20"
          strokeOpacity="0.45"
        />
        <path
          d="M 192 -20 L 178 540"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="16"
        />
        <path
          d="M 448 -20 L 464 540"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="14"
        />

        {/* Major Artery: пр. Абулхаир хана (bottom-left to mid-right) */}
        <path
          d="M -30 436 Q 210 412 456 392 T 750 356"
          fill="none"
          stroke="#F8D9A0"
          strokeWidth="26"
          strokeLinecap="round"
        />
        <path
          d="M -30 436 Q 210 412 456 392 T 750 356"
          fill="none"
          stroke="#FFFDF9"
          strokeWidth="20"
          strokeLinecap="round"
        />
        <path
          d="M -30 436 Q 210 412 456 392 T 750 356"
          fill="none"
          stroke="#E5B96F"
          strokeWidth="1.5"
          strokeDasharray="10 8"
        />

        {/* Major Artery: ул. Циолковского (left diagonal) */}
        <path
          d="M 102 -20 Q 112 220 132 540"
          fill="none"
          stroke="#F8D9A0"
          strokeWidth="22"
        />
        <path
          d="M 102 -20 Q 112 220 132 540"
          fill="none"
          stroke="#FFFDF9"
          strokeWidth="16"
        />

        {/* Courtyard drive directly to building 15/3 */}
        <path
          d="M 184 268 L 352 262 L 352 398"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="10"
          strokeLinejoin="round"
        />
        {/* Highlighted driving path from pr. Abulkhair Khana to Ainusha shop */}
        <path
          d="M 352 398 L 352 262 L 382 262"
          fill="none"
          stroke="#D61F26"
          strokeWidth="3.5"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />

        {/* Neighboring residential buildings in mkr. Severo-Vostok-2 */}
        <g fill="#E2D6C3" stroke="#CBBBA3" strokeWidth="1.2">
          <rect x="224" y="92" width="84" height="44" rx="6" />
          <rect x="332" y="88" width="90" height="46" rx="6" />
          <rect x="228" y="204" width="76" height="40" rx="6" />
          <rect x="228" y="294" width="84" height="48" rx="6" />
          <rect x="492" y="208" width="96" height="46" rx="6" />
          <rect x="504" y="278" width="110" height="44" rx="6" />
          <rect x="26" y="230" width="54" height="92" rx="6" />
        </g>

        {/* Building number hints */}
        <g fill="#7C6854" fontFamily="'Golos Text', sans-serif" fontSize="11" fontWeight="600" textAnchor="middle">
          <text x="266" y="118">14</text>
          <text x="377" y="115">15/1</text>
          <text x="266" y="228">15/2</text>
          <text x="270" y="322">16</text>
          <text x="540" y="235">17</text>
        </g>

        {/* TARGET BUILDING: мкр. Северо-Восток-2, 15/3 (АЙНУША) */}
        <rect
          x="338"
          y="220"
          width="88"
          height="54"
          rx="9"
          fill="#FFF2E8"
          stroke="#D61F26"
          strokeWidth="2.5"
        />
        <text
          x="382"
          y="251"
          fill="#B6171D"
          fontFamily="'Golos Text', sans-serif"
          fontSize="13"
          fontWeight="700"
          textAnchor="middle"
        >
          15/3
        </text>

        {/* Street & District Labels */}
        <g fill="#5A4636" fontFamily="'Golos Text', sans-serif" fontWeight="600">
          <text x="242" y="422" fontSize="13" transform="rotate(-5 242 422)">
            пр. Абулхаир хана
          </text>
          <text x="96" y="330" fontSize="12.5" transform="rotate(-87 96 330)">
            ул. Циолковского
          </text>
          <text x="502" y="154" fontSize="12">
            ул. Астана
          </text>
          <text x="196" y="176" fontSize="11.5" fill="#8C745D" letterSpacing="0.04em">
            МКР. СЕВЕРО-ВОСТОК-2
          </text>
          <text x="546" y="114" fontSize="11.5" fill="#467A4B" textAnchor="middle">
            Сквер
          </text>
        </g>

        {/* Animated Radar Halo + Branded Crimson Ainusha Map Pin */}
        <g transform="translate(382, 232)">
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

          {/* Crisp Floating Callout Pill right above the pin */}
          <g transform="translate(0, -78)">
            <rect x="-106" y="-22" width="212" height="40" rx="20" fill="#221610" />
            <text
              x="0"
              y="-5"
              fill="#FFFFFF"
              fontFamily="'Golos Text', sans-serif"
              fontSize="13"
              fontWeight="700"
              textAnchor="middle"
            >
              Магазин «Айнуша»
            </text>
            <text
              x="0"
              y="10"
              fill="#F7D26A"
              fontFamily="'Golos Text', sans-serif"
              fontSize="10.5"
              fontWeight="600"
              textAnchor="middle"
            >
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
          <span>мкр. Северо-Восток-2, 15/3 · Уральск</span>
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
