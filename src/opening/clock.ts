export type Clock = {
  elapsed: number;
  waited: number;
  calm: number;
};

const CALM_FRAMES = 4;
const CALM_FRAME_MS = 34;
const LONGEST_WAIT_MS = 800;
const LONGEST_STEP_MS = 50;

export const STOPPED: Clock = { elapsed: 0, waited: 0, calm: 0 };

export function tick(clock: Clock, frame: number): Clock {
  "worklet";
  if (clock.elapsed === 0 && clock.calm < CALM_FRAMES && clock.waited < LONGEST_WAIT_MS) {
    return {
      elapsed: 0,
      waited: clock.waited + frame,
      calm: frame > 0 && frame < CALM_FRAME_MS ? clock.calm + 1 : 0,
    };
  }
  return { ...clock, elapsed: clock.elapsed + Math.min(frame, LONGEST_STEP_MS) };
}
