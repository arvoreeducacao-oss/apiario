import { buildPace, distanceAt } from "./pace";
import { type Route, buildRoute } from "./route";

const PHONES = [
  [360, 640],
  [412, 892],
  [440, 956],
] as const;

function pointsOf({ start, legs }: Route) {
  return [
    start,
    ...legs.flatMap(({ curves }) => curves.map((curve) => ({ x: curve[4], y: curve[5] }))),
  ];
}

describe("the line of the opening", () => {
  it.each(PHONES)("stays on a %i by %i screen after it comes in", (width, height) => {
    const [start, , ...rest] = pointsOf(buildRoute(width, height));
    expect(start?.y).toBeGreaterThan(height);
    for (const { x, y } of rest) {
      expect(x).toBeGreaterThan(8);
      expect(x).toBeLessThan(width - 8);
      expect(y).toBeGreaterThan(24);
      expect(y).toBeLessThan(height - 24);
    }
  });

  it("ends on the dot of the mark", () => {
    const route = buildRoute(412, 892);
    expect(pointsOf(route).at(-1)).toEqual({ x: route.dot.x, y: route.dot.y });
  });
});

describe("the pace of the opening", () => {
  const pace = buildPace(
    [
      { name: "flight", from: 0, to: 600 },
      { name: "bee", from: 600, to: 1200 },
      { name: "mark", from: 1200, to: 1700 },
    ],
    3000,
  );

  it("starts at the beginning and stops at the end", () => {
    expect(distanceAt(pace, -10)).toBe(0);
    expect(distanceAt(pace, 3000)).toBeCloseTo(1700);
    expect(distanceAt(pace, 9000)).toBeCloseTo(1700);
  });

  it("never goes back and slows down to land", () => {
    const steps = Array.from({ length: 61 }, (_, at) => distanceAt(pace, at * 50));
    const speeds = steps.slice(1).map((distance, at) => distance - (steps[at] as number));
    expect(Math.min(...speeds)).toBeGreaterThan(0);
    expect(speeds.at(-1)).toBeLessThan((speeds[10] as number) / 2);
  });
});
