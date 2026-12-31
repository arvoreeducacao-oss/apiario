import {
  BEE,
  type Curve,
  type Drawing,
  HONEY_POT,
  MARK,
  MARK_BOX,
  MARK_DOT,
  MARK_STROKE,
  type Placement,
  type Point,
  POLEN,
  SKEP,
  place,
  placeDrawing,
} from "./drawings";

export type Stop = Point & { heading: number; arc?: number };

export type Route = {
  start: Point;
  legs: readonly Leg[];
  dot: Point & { radius: number };
  markScale: number;
  markStroke: number;
};

export type Leg = { name: LegName; trail: string; curves: readonly Curve[] };

export type LegName = "flight" | "polen" | "skep" | "bee" | "pot" | "mark" | "rest";

const MARK_WIDTH = 136;
const MARK_LIFT = 30;
const FIGURE_WIDTH = 0.29;
const QUARTER = 0.5523;
const LOOSENESS = 0.42;
const OUTSIDE = 40;
const TURN = 62;
const RADIANS = Math.PI / 180;

function through(from: Stop, to: Stop): Curve {
  const reach =
    from.arc && to.arc
      ? from.arc * QUARTER
      : Math.hypot(to.x - from.x, to.y - from.y) * LOOSENESS;
  return [
    from.x + Math.cos(from.heading * RADIANS) * reach,
    from.y + Math.sin(from.heading * RADIANS) * reach,
    to.x - Math.cos(to.heading * RADIANS) * reach,
    to.y - Math.sin(to.heading * RADIANS) * reach,
    to.x,
    to.y,
  ];
}

function fly(stops: readonly Stop[]): Curve[] {
  return stops.slice(1).map((stop, at) => through(stops[at] as Stop, stop));
}

function endOf({ curves }: Drawing): Point {
  const last = curves[curves.length - 1] as Curve;
  return { x: last[4], y: last[5] };
}

function loop(entry: Point, heading: number, radius: number, side: 1 | -1): Stop[] {
  const normal = (heading + 90 * side) * RADIANS;
  const center = {
    x: entry.x + Math.cos(normal) * radius,
    y: entry.y + Math.sin(normal) * radius,
  };
  return [0, 1, 2, 3, 4].map((quarter) => {
    const turned = heading + 90 * side * quarter;
    const out = (turned - 90 * side) * RADIANS;
    return {
      x: center.x + Math.cos(out) * radius,
      y: center.y + Math.sin(out) * radius,
      heading: turned,
      arc: radius,
    };
  });
}

function at(point: Point, heading: number): Stop {
  return { x: point.x, y: point.y, heading };
}

export function buildRoute(width: number, height: number): Route {
  const unit = (width * FIGURE_WIDTH) / 100;
  const markScale = MARK_WIDTH / MARK_BOX.width;
  const markAt: Placement = {
    x: width / 2 + (50 - MARK_BOX.x) * markScale,
    y: height / 2 - MARK_LIFT + (50 - MARK_BOX.y) * markScale,
    scale: markScale,
  };
  const mark = placeDrawing(MARK, markAt);
  const dot = place(MARK_DOT, markAt);

  const polenAt = { x: width * 0.76, y: height * 0.8, scale: unit * 1.1 };
  const potAt = { x: width * 0.25, y: height * 0.8, scale: unit * 1.05, turn: -4 };
  const beeAt = { x: width * 0.26, y: height * 0.2, scale: unit * 1.15, turn: 32 };
  const skepAt = {
    x: width * 0.76,
    y: height * 0.21,
    scale: unit * 1.05,
    turn: 5,
  };

  const polen = placeDrawing(POLEN, polenAt);
  const pot = placeDrawing(HONEY_POT, potAt);
  const bee = placeDrawing(BEE, beeAt);
  const skep = placeDrawing(SKEP, skepAt);

  const start = { x: width * 0.42, y: height + OUTSIDE };

  return {
    start,
    legs: [
      {
        name: "flight",
        trail: "#8BE59A",
        curves: fly([
          at(start, -88),
          at({ x: width * 0.5, y: height * 0.9 }, -70),
          at(polen.start, -31),
        ]),
      },
      { name: "polen", trail: "#F2B533", curves: polen.curves },
      {
        name: "flight",
        trail: "#FFD3B0",
        curves: fly([
          at(endOf(polen), -73),
          at({ x: width * 0.68, y: height * 0.685 }, 182),
          at(pot.start, 95),
        ]),
      },
      { name: "pot", trail: "#F08A43", curves: pot.curves },
      {
        name: "flight",
        trail: "#8BE59A",
        curves: fly([
          at(endOf(pot), -50),
          at({ x: width * 0.13, y: height * 0.64 }, -110),
          ...loop({ x: width * 0.17, y: height * 0.5 }, -80, width * 0.055, -1),
          at(bee.start, -70),
        ]),
      },
      { name: "bee", trail: "#FFC21A", curves: bee.curves },
      {
        name: "flight",
        trail: "#FFA867",
        curves: fly([
          at(endOf(bee), 20),
          ...loop({ x: width * 0.5, y: height * 0.245 }, -20, width * 0.05, -1),
          at(skep.start, -60),
        ]),
      },
      { name: "skep", trail: "#AFC1FE", curves: skep.curves },
      {
        name: "flight",
        trail: "#79C0F1",
        curves: fly([
          at(endOf(skep), -85),
          at({ x: width * 0.935, y: height * 0.235 }, 90),
          at({ x: width * 0.72, y: mark.start.y - TURN }, 182),
          at({ x: width * 0.355, y: mark.start.y - TURN * 0.46 }, 95),
          at(mark.start, 0),
        ]),
      },
      { name: "mark", trail: "#79C0F1", curves: mark.curves },
      {
        name: "rest",
        trail: "#79C0F1",
        curves: [[endOf(mark).x + 1, dot.y, dot.x - 1, dot.y, dot.x, dot.y]],
      },
    ],
    dot: { ...dot, radius: MARK_DOT.radius * markScale },
    markScale,
    markStroke: MARK_STROKE * markScale,
  };
}
