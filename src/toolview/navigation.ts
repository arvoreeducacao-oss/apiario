import { TOOLS, TOOL_ORDER, type ToolId } from "@/tools/tools";

export type Destination =
  | { kind: "stay" }
  | { kind: "login" }
  | { kind: "tool"; tool: ToolId }
  | { kind: "external" };

const GOOGLE_LOGIN_HOST = "accounts.google.com";
const ACCESS_LOGIN_DOMAIN = ".cloudflareaccess.com";

const asksForLogin = (host: string): boolean =>
  host === GOOGLE_LOGIN_HOST || host.endsWith(ACCESS_LOGIN_DOMAIN);

function parse(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

export function isSameHost(one: string, other: string): boolean {
  const host = parse(one)?.host;
  return host !== undefined && host === parse(other)?.host;
}

export function toolForHost(host: string): ToolId | null {
  return (
    TOOL_ORDER.find((id) => {
      const { url, otherHosts } = TOOLS[id];
      return (url !== null && parse(url)?.host === host) || otherHosts.includes(host);
    }) ?? null
  );
}

export function homeOf(tool: ToolId, address: string): string {
  const { url, otherHosts } = TOOLS[tool];
  const target = parse(address);
  if (!url || !target || !otherHosts.includes(target.host)) {
    return address;
  }
  return `${new URL(url).origin}${target.pathname}${target.search}${target.hash}`;
}

export function destinationFor(
  url: string,
  current: ToolId,
  currentHost: string,
): Destination {
  const target = parse(url);
  if (!target) {
    return { kind: "external" };
  }
  if (["about:", "blob:", "data:"].includes(target.protocol)) {
    return { kind: "stay" };
  }
  if (target.protocol !== "https:" && target.host !== currentHost) {
    return { kind: "external" };
  }
  if (asksForLogin(target.host)) {
    return { kind: "login" };
  }
  if (target.host === currentHost) {
    return { kind: "stay" };
  }
  const tool = toolForHost(target.host);
  if (tool === current && homeOf(current, url) === url) {
    return { kind: "stay" };
  }
  return tool ? { kind: "tool", tool } : { kind: "external" };
}

export function parseHiveLink(text: string): string | null {
  const link = parse(text.trim());
  if (!link || link.protocol !== "https:" || !link.host) {
    return null;
  }
  const code = link.searchParams.get("code");
  const query = code ? `?code=${encodeURIComponent(code)}` : "";
  return `https://${link.host}/phone/${query}`;
}

export function parseHiveQrCode(data: string): string | null {
  const link = parse(data.trim());
  return link?.pathname === "/phone/" && link.searchParams.get("code")
    ? parseHiveLink(data)
    : null;
}

export function parseHiveAddress(text: string): string | null {
  const link = parse(text);
  if (!link || link.protocol !== "https:" || !link.host) {
    return null;
  }
  return `https://${link.host}/phone/`;
}
