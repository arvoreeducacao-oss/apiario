import {
  PaintStyle,
  type SkCanvas,
  type SkColor,
  type SkContourMeasure,
  type SkPaint,
  type Skia as SkiaApi,
  StrokeCap,
  StrokeJoin,
} from "@shopify/react-native-skia";

import { type Pace, type Stretch, buildPace, distanceAt } from "./pace";
import { type LegName, type Route, buildRoute } from "./route";

export const TRAVEL_MS = 2900;

const LEAN = 0.56;
const TAIL = 640;
const TAIL_STEPS = 40;
const TAIL_END = 1.2;
const HEAD = "#79C0F1";
const LINE = "#FFFFFF";

type Hue = { at: number; color: readonly [number, number, number] };

export type Scene = {
  route: Route;
  line: SkContourMeasure;
  pace: Pace;
  length: number;
  body: number;
  gap: number;
  mark: number;
  hues: readonly Hue[];
  lineColor: SkColor;
  headColor: SkColor;
  stroke: SkPaint;
  fill: SkPaint;
};

function channels(color: string): readonly [number, number, number] {
  const value = Number.parseInt(color.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

export function buildScene(Skia: typeof SkiaApi, width: number, height: number): Scene {
  const route = buildRoute(width, height);
  const builder = Skia.PathBuilder.Make().moveTo(route.start.x, route.start.y);
  const measure = () => {
    const contour = Skia.ContourMeasureIter(builder.build(), false, 2).next();
    if (!contour) {
      throw new Error("The opening line is empty");
    }
    return contour;
  };
  let from = 0;
  const stretches: Stretch[] = [];
  for (const { name, curves } of route.legs) {
    for (const [ax, ay, bx, by, x, y] of curves) {
      builder.cubicTo(ax, ay, bx, by, x, y);
    }
    const to = measure().length();
    stretches.push({ name, from, to });
    from = to;
  }
  const line = measure();
  const reach = (name: LegName) => stretches.find((stretch) => stretch.name === name) as Stretch;
  const mark = reach("mark");
  const rest = reach("rest");

  const stroke = Skia.Paint();
  stroke.setAntiAlias(true);
  stroke.setStyle(PaintStyle.Stroke);
  stroke.setStrokeCap(StrokeCap.Round);
  stroke.setStrokeJoin(StrokeJoin.Round);
  const fill = Skia.Paint();
  fill.setAntiAlias(true);

  return {
    route,
    line,
    pace: buildPace(stretches, TRAVEL_MS),
    length: line.length(),
    body: mark.to - mark.from,
    gap: rest.to - rest.from,
    mark: mark.from,
    hues: stretches.map(({ from: start, to }, at) => ({
      at: (start + to) / 2,
      color: channels(route.legs[at]?.trail ?? HEAD),
    })),
    lineColor: Skia.Color(LINE),
    headColor: Skia.Color(HEAD),
    stroke,
    fill,
  };
}

function clamp(value: number): number {
  "worklet";
  return Math.min(Math.max(value, 0), 1);
}

function smooth(value: number): number {
  "worklet";
  const x = clamp(value);
  return x * x * (3 - 2 * x);
}

function mix(from: number, to: number, share: number): number {
  "worklet";
  return from + (to - from) * share;
}

function hueAt(hues: readonly Hue[], distance: number): readonly [number, number, number] {
  "worklet";
  let next = 1;
  while (next < hues.length - 1 && (hues[next] as Hue).at < distance) {
    next++;
  }
  const from = hues[next - 1] as Hue;
  const to = hues[next] as Hue;
  const share = clamp((distance - from.at) / (to.at - from.at));
  return [
    mix(from.color[0], to.color[0], share),
    mix(from.color[1], to.color[1], share),
    mix(from.color[2], to.color[2], share),
  ];
}

export function paintScene(canvas: SkCanvas, scene: Scene, elapsed: number): void {
  "worklet";
  const { line, stroke, fill, route, hues } = scene;
  const head = distanceAt(scene.pace, elapsed);
  const growth = smooth((head - scene.mark) / (scene.length - scene.mark));
  const size = LEAN + (1 - LEAN) * growth;
  const width = route.markStroke * size;
  const front = head - scene.gap * size;
  const back = front - scene.body;
  const step = (TAIL * (1 - growth)) / TAIL_STEPS;

  for (let at = TAIL_STEPS; at > 0 && step > 0.1; at--) {
    const near = back - (at - 1) * step;
    if (near <= 0) {
      continue;
    }
    const share = at / TAIL_STEPS;
    const [red, green, blue] = hueAt(hues, near);
    const tint = smooth(share * 3);
    stroke.setColor(
      Float32Array.of(mix(1, red, tint), mix(1, green, tint), mix(1, blue, tint), 1),
    );
    stroke.setStrokeWidth(mix(width, TAIL_END, share));
    canvas.drawPath(line.getSegment(Math.max(near - step, 0), near, true), stroke);
  }

  if (front > 0) {
    stroke.setStrokeWidth(width);
    stroke.setColor(scene.lineColor);
    canvas.drawPath(line.getSegment(Math.max(back, 0), front, true), stroke);
  }

  const [tip] = line.getPosTan(head);
  const settle = elapsed - scene.pace.duration;
  const beat = settle > 0 ? 1 + 0.16 * Math.sin(clamp(settle / 320) * Math.PI) : 1;
  fill.setColor(scene.headColor);
  canvas.drawCircle(tip.x, tip.y, route.dot.radius * size * beat, fill);
}
