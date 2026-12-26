// Measurements of the trimmed cabinet render (public/images/professional/archive/cabinet.webp),
// used by the archive asset build script before the two-drawer crop in FilingCabinet.
export const cabinetFrame = { width: 738, height: 1505 };

/** Drawer fronts, in pixels of the trimmed frame. */
export const drawerBoxes = [
  { top: 112, height: 330 },
  { top: 450, height: 319 },
  { top: 778, height: 314 },
  { top: 1101, height: 316 },
].map((row) => ({ ...row, left: 37, width: 664 }));

/** The cream label card on each drawer, as a share of that drawer's box (all four match within 1%). */
export const labelCard = { left: 0.378, top: 0.256, width: 0.247, height: 0.184 };

/** A drawer box as CSS percentages of the cabinet frame. */
export function drawerPercent({ left, top, width, height }) {
  const x = (value) => `${((value / cabinetFrame.width) * 100).toFixed(3)}%`;
  const y = (value) => `${((value / cabinetFrame.height) * 100).toFixed(3)}%`;
  return { left: x(left), top: y(top), width: x(width), height: y(height) };
}
