import { STOPPED, tick } from "./clock";

const run = (frames: readonly number[]) => frames.reduce(tick, STOPPED);

describe("the clock of the opening", () => {
  it("waits for the screen to draw without stalls", () => {
    expect(run([0, 400, 16, 16, 300, 16, 16, 16]).elapsed).toBe(0);
    expect(run([0, 400, 16, 16, 16, 16, 16]).elapsed).toBe(16);
  });

  it("starts anyway on a slow phone", () => {
    expect(run([500, 500, 500, 50]).elapsed).toBeGreaterThan(0);
  });

  it("slows down instead of skipping when a frame is late", () => {
    const started = run([16, 16, 16, 16, 16]);
    expect(tick(started, 900).elapsed - started.elapsed).toBeLessThan(60);
  });
});
