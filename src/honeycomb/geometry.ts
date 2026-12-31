export type Point = { x: number; y: number };

export type Size = { width: number; height: number };

export const CELL: Size = { width: 104, height: 116 };

export const CELL_CORNER = 14;

const STEP: Point = { x: 112, y: 97 };

export type CellSlot =
  | "topLeft"
  | "topRight"
  | "left"
  | "center"
  | "right"
  | "bottomLeft"
  | "bottomRight";

export const SLOT_OFFSETS: Record<CellSlot, Point> = {
  topLeft: { x: -STEP.x / 2, y: -STEP.y },
  topRight: { x: STEP.x / 2, y: -STEP.y },
  left: { x: -STEP.x, y: 0 },
  center: { x: 0, y: 0 },
  right: { x: STEP.x, y: 0 },
  bottomLeft: { x: -STEP.x / 2, y: STEP.y },
  bottomRight: { x: STEP.x / 2, y: STEP.y },
};

export const HONEYCOMB: Size = {
  width: STEP.x * 2 + CELL.width,
  height: STEP.y * 2 + CELL.height,
};

function vertices({ width, height }: Size): Point[] {
  return [
    { x: width / 2, y: 0 },
    { x: width, y: height / 4 },
    { x: width, y: (height * 3) / 4 },
    { x: width / 2, y: height },
    { x: 0, y: (height * 3) / 4 },
    { x: 0, y: height / 4 },
  ];
}

function towards(from: Point, to: Point, distance: number): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const ratio = Math.min(distance / length, 0.5);
  return {
    x: from.x + (to.x - from.x) * ratio,
    y: from.y + (to.y - from.y) * ratio,
  };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function hexagonPath(size: Size, corner: number, inset = 0): string {
  const inner = { width: size.width - inset * 2, height: size.height - inset * 2 };
  const points = vertices(inner).map((point) => ({
    x: point.x + inset,
    y: point.y + inset,
  }));
  const commands = points.map((vertex, index) => {
    const previous = points[(index + points.length - 1) % points.length] ?? vertex;
    const next = points[(index + 1) % points.length] ?? vertex;
    const start = towards(vertex, previous, corner);
    const end = towards(vertex, next, corner);
    const move = index === 0 ? "M" : "L";
    return `${move}${round(start.x)} ${round(start.y)}Q${round(vertex.x)} ${round(vertex.y)} ${round(end.x)} ${round(end.y)}`;
  });
  return `${commands.join("")}Z`;
}

export function hexagonPerimeter(size: Size, corner: number): number {
  const points = vertices(size);
  return points.reduce((total, vertex, index) => {
    const next = points[(index + 1) % points.length] ?? vertex;
    const previous = points[(index + points.length - 1) % points.length] ?? vertex;
    const side = Math.hypot(next.x - vertex.x, next.y - vertex.y);
    const start = towards(vertex, previous, corner);
    const end = towards(vertex, next, corner);
    const chord = Math.hypot(end.x - start.x, end.y - start.y);
    return total + side - corner * 2 + (chord + corner * 2) / 2;
  }, 0);
}

export function rubberBand(distance: number, limit: number): number {
  "worklet";
  const magnitude = Math.abs(distance);
  return Math.sign(distance) * limit * (1 - 1 / ((magnitude * 0.55) / limit + 1));
}

export function lensScale(distance: number, rest: number, reach: number): number {
  "worklet";
  if (distance <= rest) {
    return 1;
  }
  const progress = Math.min((distance - rest) / reach, 1);
  return 1 - 0.52 * progress * (2 - progress);
}
