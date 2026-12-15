// Soft neo-brutalist scene kit: flat fills, 2px dark outlines, rounded joins.
export const STROKE = '#1E1E1E';
export const MUTE = '#9A9A96';
export const PAPER = '#FFFFFF';
export const C1 = '#FCEFB4';
export const C2 = '#D5E7FA';
export const C3 = '#E5DCFA';
export const LINE = 2.5; // ~2px on screen

/** Flat background for a world. */
export function Paper({ fill = PAPER }: { id?: string; fill?: string }) {
  return <rect width={768} height={970} fill={fill} />;
}

export const INK = STROKE;
