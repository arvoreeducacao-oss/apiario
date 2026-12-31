import { elapsed, formatElapsed, sayElapsed } from "./time";

it("counts only while the recorder runs", () => {
  expect(elapsed({ recordedMs: 5000, runningSince: null }, 99_000)).toBe(5000);
  expect(elapsed({ recordedMs: 5000, runningSince: 90_000 }, 99_000)).toBe(14_000);
  expect(elapsed({ recordedMs: 5000, runningSince: 99_500 }, 99_000)).toBe(5000);
});

it("shows hours only when there are hours", () => {
  expect(formatElapsed(0)).toBe("00:00");
  expect(formatElapsed(754_900)).toBe("12:34");
  expect(formatElapsed(3_723_000)).toBe("1:02:03");
});

it("says the time in words", () => {
  expect(sayElapsed(20_000)).toBe("menos de 1 minuto");
  expect(sayElapsed(60_000)).toBe("1 minuto");
  expect(sayElapsed(3_600_000)).toBe("1 hora");
  expect(sayElapsed(7_320_000)).toBe("2 horas e 2 minutos");
});
