import { isEasyPin, isPin, MOST_TRIES, sayTriesLeft, sayWait, waitAfter } from "./pin";

it("takes six digits and nothing else", () => {
  expect(isPin("402917")).toBe(true);
  for (const text of ["", "40291", "4029178", "40291a", "402 17", "٤٠٢٩١٧"]) {
    expect(isPin(text)).toBe(false);
  }
});

it("refuses the PINs people guess first", () => {
  for (const pin of ["000000", "123456", "654321", "890123", "121212", "112211", "123123"]) {
    expect(isEasyPin(pin)).toBe(true);
  }
  for (const pin of ["402917", "135790", "770412"]) {
    expect(isEasyPin(pin)).toBe(false);
  }
});

it("waits longer after each wrong PIN from the fifth on", () => {
  const waits = Array.from({ length: MOST_TRIES }, (_, failures) => waitAfter(failures));
  expect(waits.slice(0, 5)).toEqual([0, 0, 0, 0, 0]);
  expect(waits.slice(5)).toEqual([30_000, 60_000, 300_000, 900_000, 3_600_000]);
});

it("says the wait in words", () => {
  expect(sayWait(0)).toBe("1 segundo");
  expect(sayWait(29_400)).toBe("30 segundos");
  expect(sayWait(60_000)).toBe("1 minuto");
  expect(sayWait(61_000)).toBe("2 minutos");
});

it("says how many tries are left only when they get few", () => {
  expect(sayTriesLeft(7)).toBeNull();
  expect(sayTriesLeft(6)).toContain("Restam 6 tentativas");
  expect(sayTriesLeft(1)).toContain("Última tentativa");
});
