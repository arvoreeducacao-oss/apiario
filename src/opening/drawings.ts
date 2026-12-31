export type Point = { x: number; y: number };

export type Curve = readonly [number, number, number, number, number, number];

export type Drawing = {
  start: Point;
  curves: readonly Curve[];
};

export type Placement = {
  x: number;
  y: number;
  scale: number;
  turn?: number;
  mirrored?: boolean;
};

export const MARK_BOX = { x: 183, y: 198, width: 153 } as const;
export const MARK_STROKE = 18;
export const MARK_DOT = { x: 233.5, y: 267, radius: 20.7 } as const;

export const MARK: Drawing = {
  start: { x: 170, y: 122 },
  curves: [
    [178, 122, 188, 122, 196, 122],
    [206, 122, 214, 130, 214, 140],
    [214, 150, 206, 158, 196, 158],
    [180, 158, 165, 158, 149, 158],
    [139, 158, 131, 166, 131, 176],
    [131, 186, 139, 194, 149, 194],
    [174, 194, 199, 194, 224, 194],
    [234, 194, 242, 202, 242, 212],
    [242, 222, 234, 230, 224, 230],
    [191, 230, 159, 230, 126, 230],
    [116, 230, 108, 238, 108, 248.5],
    [108, 259, 116, 267, 126, 267],
    [148, 267, 170, 267, 192, 267],
  ],
};

export const BEE: Drawing = {
  start: { x: 100, y: 64 },
  curves: [
    [93, 74, 84, 80, 74, 82],
    [67, 83.5, 59, 84, 52, 83],
    [32, 81, 14, 74, 14, 58],
    [14, 47, 22, 40, 32, 38],
    [30, 27, 24, 19, 13, 19],
    [24, 19, 31, 27, 34, 37.5],
    [39, 36, 44, 36, 48, 36.5],
    [33, 27, 25, 9, 35, 2],
    [46, -5, 54, 16, 51, 36.5],
    [56, 17, 70, 0, 80, 8],
    [89, 16, 74, 32, 55, 37.5],
    [48, 50, 47, 69, 52, 83],
    [59, 84, 67, 83.5, 74, 82],
    [68, 70, 68, 55, 74, 43],
    [68, 40, 62, 38, 55, 37.5],
    [62, 38, 68, 40, 74, 43],
    [84, 47, 93, 54, 100, 64],
  ],
};

export const SKEP: Drawing = {
  start: { x: 12, y: 65 },
  curves: [
    [13, 56, 16, 48, 20, 41],
    [26, 27, 36, 17, 50, 17],
    [64, 17, 74, 27, 80, 41],
    [60, 45, 40, 45, 20, 41],
    [40, 45, 60, 45, 80, 41],
    [84, 48, 87, 56, 88, 65],
    [64, 69, 36, 69, 12, 65],
    [11, 73, 10, 81, 10, 90],
    [20, 91, 30, 91, 40, 90],
    [40, 72, 60, 72, 60, 90],
    [70, 91, 80, 91, 90, 90],
    [90, 81, 89, 73, 88, 65],
  ],
};

export const POLEN: Drawing = {
  start: { x: 18, y: 80 },
  curves: [
    [30, 72, 50, 68, 58, 54],
    [66, 40, 56, 26, 45, 32],
    [34, 38, 40, 58, 56, 58],
    [68, 58, 72, 42, 74, 36],
  ],
};

export const HONEY_POT: Drawing = {
  start: { x: 78, y: 37 },
  curves: [
    [88, 37, 88, 24, 78, 24],
    [59, 24, 41, 24, 22, 24],
    [12, 24, 12, 37, 22, 37],
    [22, 52, 33, 52, 34, 43],
    [35, 37, 44, 37, 45, 46],
    [46, 67, 59, 67, 60, 47],
    [61, 38, 68, 38, 69, 44],
    [70, 51, 78, 50, 78, 37],
    [100, 50, 100, 95, 70, 95],
    [57, 95, 43, 95, 30, 95],
    [0, 95, 0, 50, 22, 37],
  ],
};

export function toPath({ start, curves }: Drawing): string {
  return `M${start.x} ${start.y}${curves.map((curve) => `C${curve.join(" ")}`).join("")}`;
}

export function place({ x, y }: Point, placement: Placement): Point {
  const { scale, turn = 0, mirrored = false } = placement;
  const angle = (turn * Math.PI) / 180;
  const across = (x - 50) * scale * (mirrored ? -1 : 1);
  const down = (y - 50) * scale;
  return {
    x: placement.x + across * Math.cos(angle) - down * Math.sin(angle),
    y: placement.y + across * Math.sin(angle) + down * Math.cos(angle),
  };
}

export function placeDrawing(drawing: Drawing, placement: Placement): Drawing {
  return {
    start: place(drawing.start, placement),
    curves: drawing.curves.map(([ax, ay, bx, by, x, y]) => {
      const a = place({ x: ax, y: ay }, placement);
      const b = place({ x: bx, y: by }, placement);
      const end = place({ x, y }, placement);
      return [a.x, a.y, b.x, b.y, end.x, end.y];
    }),
  };
}
