export const PIN_LENGTH = 6;
export const MOST_TRIES = 10;

const WARN_UNDER = 6;

const MINUTE = 60_000;
const WAITS: Record<number, number> = {
  5: 0.5 * MINUTE,
  6: MINUTE,
  7: 5 * MINUTE,
  8: 15 * MINUTE,
  9: 60 * MINUTE,
};

export function waitAfter(failures: number): number {
  return WAITS[failures] ?? 0;
}

export function isPin(text: string): boolean {
  return new RegExp(`^\\d{${PIN_LENGTH}}$`).test(text);
}

export function isEasyPin(pin: string): boolean {
  const digits = [...pin].map(Number);
  const steps = digits.slice(1).map((digit, index) => (digit - (digits[index] ?? 0) + 10) % 10);
  const inRow = steps.every((step) => step === steps[0]) && [0, 1, 9].includes(steps[0] ?? 0);
  return inRow || new Set(digits).size < 3 || pin.slice(0, 3) === pin.slice(3);
}

export function sayTriesLeft(left: number): string | null {
  if (left > WARN_UNDER) {
    return null;
  }
  return left === 1
    ? "Última tentativa. Se errar, este celular sai das ferramentas."
    : `Restam ${left} tentativas. Depois, este celular sai das ferramentas.`;
}

export function sayWait(milliseconds: number): string {
  const seconds = Math.max(Math.ceil(milliseconds / 1000), 1);
  if (seconds < 60) {
    return seconds === 1 ? "1 segundo" : `${seconds} segundos`;
  }
  const minutes = Math.ceil(seconds / 60);
  return minutes === 1 ? "1 minuto" : `${minutes} minutos`;
}
