export interface ProjectedAnchorInput {
  id: string;
  label: string;
  note: string;
  side: 'left' | 'right';
  /** Screen pixel coordinates projected from 3D world anchor */
  screenX: number;
  screenY: number;
  /** NDC z coordinate (-1..1 is inside frustum, >1 is behind camera) */
  ndcZ: number;
}

export interface PlacedCallout {
  id: string;
  label: string;
  note: string;
  side: 'left' | 'right';
  anchorX: number;
  anchorY: number;
  labelX: number;
  labelY: number;
  elbowX: number;
  visible: boolean;
}

export interface LayoutBounds {
  width: number;
  height: number;
  topMargin?: number;
  bottomMargin?: number;
  sideMargin?: number;
  minGap?: number;
}

/**
 * Pure 2D column-separation layout solver for 3D leader-line callouts:
 * - Hides points behind camera (ndcZ > 1 or ndcZ < -1)
 * - Places cards strictly in reserved left/right margins so they NEVER cover the 3D model
 * - Sorts each column top-to-bottom by projected anchor Y
 * - Resolves vertical collisions with minimum gap & clamps within safe top/bottom viewport rails
 */
export function solveLeaderLayout(
  inputs: ProjectedAnchorInput[],
  bounds: LayoutBounds,
): PlacedCallout[] {
  const topMargin = bounds.topMargin ?? 108;
  const bottomMargin = bounds.bottomMargin ?? 190;
  const sideMargin = bounds.sideMargin ?? Math.max(24, Math.min(48, bounds.width * 0.032));
  const minGap = bounds.minGap ?? 74;

  const usableMaxY = Math.max(topMargin + 40, bounds.height - bottomMargin);

  const visibleInputs = inputs.filter(
    (item) =>
      Number.isFinite(item.screenX) &&
      Number.isFinite(item.screenY) &&
      item.ndcZ >= -1 &&
      item.ndcZ <= 1,
  );

  const solveColumn = (colItems: ProjectedAnchorInput[], side: 'left' | 'right'): PlacedCallout[] => {
    const sorted = [...colItems].sort((a, b) => a.screenY - b.screenY);
    const ys = sorted.map((item) => Math.max(topMargin, Math.min(usableMaxY, item.screenY)));

    // Forward pass: push overlapping cards downward
    for (let i = 1; i < ys.length; i++) {
      if (ys[i] - ys[i - 1] < minGap) {
        ys[i] = ys[i - 1] + minGap;
      }
    }

    // Backward pass: clamp bottom and push upward cleanly if overflowed
    if (ys.length > 0 && ys[ys.length - 1] > usableMaxY) {
      ys[ys.length - 1] = usableMaxY;
      for (let i = ys.length - 2; i >= 0; i--) {
        if (ys[i + 1] - ys[i] < minGap) {
          ys[i] = Math.max(topMargin, ys[i + 1] - minGap);
        }
      }
    }

    const cardWidth = Math.min(242, Math.max(176, bounds.width * 0.165));
    const labelX = side === 'left' ? sideMargin + cardWidth : bounds.width - sideMargin - cardWidth;

    return sorted.map((item, idx) => {
      const ly = ys[idx];
      const elbowX =
        side === 'left'
          ? Math.min(item.screenX - 18, labelX + 28)
          : Math.max(item.screenX + 18, labelX - 28);

      return {
        id: item.id,
        label: item.label,
        note: item.note,
        side,
        anchorX: item.screenX,
        anchorY: item.screenY,
        labelX,
        labelY: ly,
        elbowX,
        visible: true,
      };
    });
  };

  const leftCol = solveColumn(
    visibleInputs.filter((i) => i.side === 'left'),
    'left',
  );
  const rightCol = solveColumn(
    visibleInputs.filter((i) => i.side === 'right'),
    'right',
  );

  return [...leftCol, ...rightCol];
}
