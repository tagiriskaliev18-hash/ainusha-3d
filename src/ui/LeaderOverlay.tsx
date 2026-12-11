import React from 'react';
import type { PlacedCallout } from '../scene/leaderLayout';

interface LeaderOverlayProps {
  callouts: PlacedCallout[];
  isMobile: boolean;
}

export const LeaderOverlay: React.FC<LeaderOverlayProps> = ({ callouts, isMobile }) => {
  if (callouts.length === 0) return null;

  if (isMobile) {
    const primary = callouts[0];
    return (
      <div className="mobile-callout-pill" aria-live="polite">
        <span className="mobile-callout-dot" />
        <div className="mobile-callout-text">
          <strong>{primary.label}</strong>
          <span>{primary.note}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="leader-layer" aria-hidden="true">
      <svg className="leader-svg" width="100%" height="100%">
        {callouts.map((c) => {
          const lineEndX = c.side === 'left' ? c.labelX + 8 : c.labelX - 8;
          return (
            <g key={c.id}>
              <polyline
                className="leader-line"
                points={`${c.anchorX},${c.anchorY} ${c.elbowX},${c.labelY} ${lineEndX},${c.labelY}`}
              />
              <circle className="leader-anchor-ring" cx={c.anchorX} cy={c.anchorY} r={5.5} />
              <circle className="leader-anchor-dot" cx={c.anchorX} cy={c.anchorY} r={2.4} />
            </g>
          );
        })}
      </svg>

      {callouts.map((c) => (
        <div
          key={c.id}
          className={`leader-card leader-card--${c.side}`}
          style={{
            top: `${c.labelY}px`,
            left: c.side === 'left' ? `${Math.max(20, c.labelX - 228)}px` : `${c.labelX}px`,
          }}
        >
          <span className="leader-card-title">{c.label}</span>
          <span className="leader-card-note">{c.note}</span>
        </div>
      ))}
    </div>
  );
};
