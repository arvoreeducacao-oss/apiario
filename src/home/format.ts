const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export function formatToday(now: Date): string {
  return `${WEEKDAYS[now.getDay()]}, ${now.getDate()} de ${MONTHS[now.getMonth()]}`;
}

export function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) {
    return "Bom dia";
  }
  return hour >= 12 && hour < 18 ? "Boa tarde" : "Boa noite";
}

export function waitingSentence(total: number): string {
  return total === 0 ? "Nada esperando você" : `${total} esperando você`;
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function formatVisit(visited: Date, now: Date): string {
  const days = Math.round((startOfDay(now) - startOfDay(visited)) / 86_400_000);
  if (days <= 0) {
    return `${visited.getHours()}:${String(visited.getMinutes()).padStart(2, "0")}`;
  }
  if (days === 1) {
    return "ontem";
  }
  const day = String(visited.getDate()).padStart(2, "0");
  const month = String(visited.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}`;
}
