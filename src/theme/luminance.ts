export function parseCssColor(value: string): [number, number, number] | null {
  const hex = /^#([0-9a-f]{6})$/i.exec(value.trim());
  if (hex?.[1]) {
    const code = Number.parseInt(hex[1], 16);
    return [(code >> 16) & 255, (code >> 8) & 255, code & 255];
  }
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+))?\s*\)$/i.exec(
    value.trim(),
  );
  if (!rgb || (rgb[4] !== undefined && Number(rgb[4]) < 1)) {
    return null;
  }
  return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
}

export function toHex([red, green, blue]: [number, number, number]): string {
  return `#${[red, green, blue]
    .map((channel) => Math.min(channel, 255).toString(16).padStart(2, "0"))
    .join("")}`;
}

export function isLight(color: string): boolean {
  const channels = parseCssColor(color);
  if (!channels) {
    return false;
  }
  const [red, green, blue] = channels;
  return (red * 299 + green * 587 + blue * 114) / 1000 > 150;
}
