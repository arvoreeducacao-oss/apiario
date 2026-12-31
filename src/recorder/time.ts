export type Clock = { recordedMs: number; runningSince: number | null };

export function elapsed({ recordedMs, runningSince }: Clock, now: number): number {
  return runningSince === null ? recordedMs : recordedMs + Math.max(now - runningSince, 0);
}

export function formatElapsed(milliseconds: number): string {
  const total = Math.floor(milliseconds / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(total % 60)}`
    : `${pad(minutes)}:${pad(total % 60)}`;
}

export function sayElapsed(milliseconds: number): string {
  const total = Math.floor(milliseconds / 60_000);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const parts = [
    hours > 0 ? `${hours} ${hours === 1 ? "hora" : "horas"}` : "",
    minutes > 0 ? `${minutes} ${minutes === 1 ? "minuto" : "minutos"}` : "",
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" e ") : "menos de 1 minuto";
}
