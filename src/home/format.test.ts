import { formatToday, formatVisit, greeting, waitingSentence } from "./format";

const NOW = new Date(2026, 11, 22, 9, 41);

describe("home text", () => {
  it("writes the date like the design", () => {
    expect(formatToday(NOW)).toBe("Terça, 22 de dezembro");
  });

  it("greets by the hour", () => {
    expect(greeting(new Date(2026, 11, 22, 8))).toBe("Bom dia");
    expect(greeting(new Date(2026, 11, 22, 12))).toBe("Boa tarde");
    expect(greeting(new Date(2026, 11, 22, 18))).toBe("Boa noite");
    expect(greeting(new Date(2026, 11, 22, 2))).toBe("Boa noite");
  });

  it("covers zero, one and many", () => {
    expect(waitingSentence(0)).toBe("Nada esperando você");
    expect(waitingSentence(1)).toBe("1 esperando você");
    expect(waitingSentence(12)).toBe("12 esperando você");
  });

  it("shows the hour today, ontem yesterday and the date before that", () => {
    expect(formatVisit(new Date(2026, 11, 22, 9, 5), NOW)).toBe("9:05");
    expect(formatVisit(new Date(2026, 11, 21, 23, 59), NOW)).toBe("ontem");
    expect(formatVisit(new Date(2026, 11, 3, 10), NOW)).toBe("03/12");
  });
});
