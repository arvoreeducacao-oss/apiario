import type { LegName } from "./route";

export type Stretch = { name: LegName; from: number; to: number };

export type Pace = {
  duration: number;
  distances: readonly number[];
};

const SAMPLES = 480;
const FRAMES = 240;
const BLEND = 60;
const BRAKE = 420;
const SLOWEST = 0.16;

const SPEED: Record<LegName, number> = {
  flight: 1.3,
  polen: 0.8,
  pot: 1,
  bee: 1,
  skep: 1.05,
  mark: 1.15,
  rest: 1.15,
};

function speedAt(stretches: readonly Stretch[], distance: number): number {
  let total = 0;
  let weight = 0;
  for (const { name, from, to } of stretches) {
    const gap = Math.max(from - distance, distance - to, 0);
    const share = Math.max(0, 1 - gap / BLEND);
    total += SPEED[name] * share;
    weight += share;
  }
  return total / weight;
}

export function buildPace(stretches: readonly Stretch[], duration: number): Pace {
  const length = stretches[stretches.length - 1]?.to ?? 0;
  const step = length / SAMPLES;
  const times = [0];
  for (let at = 1; at <= SAMPLES; at++) {
    const distance = (at - 0.5) * step;
    const left = Math.min(1, (length - distance) / BRAKE);
    const brake = SLOWEST + (1 - SLOWEST) * Math.sin((left * Math.PI) / 2);
    times.push((times[at - 1] as number) + step / (speedAt(stretches, distance) * brake));
  }
  const whole = times[SAMPLES] as number;
  const distances: number[] = [];
  let sample = 0;
  for (let frame = 0; frame <= FRAMES; frame++) {
    const time = (frame / FRAMES) * whole;
    while (sample < SAMPLES - 1 && (times[sample + 1] as number) < time) {
      sample++;
    }
    const before = times[sample] as number;
    const after = times[sample + 1] as number;
    distances.push((sample + (time - before) / (after - before)) * step);
  }
  return { duration, distances };
}

export function distanceAt({ duration, distances }: Pace, elapsed: number): number {
  "worklet";
  const last = distances.length - 1;
  const place = Math.min(Math.max(elapsed / duration, 0), 1) * last;
  const before = Math.min(Math.floor(place), last - 1);
  const from = distances[before] as number;
  return from + ((distances[before + 1] as number) - from) * (place - before);
}
