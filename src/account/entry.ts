import { type ToolId, TOOLS } from "@/tools/tools";

export type Entry = {
  uri: string;
  method?: "POST";
  body?: string;
  headers?: Record<string, string>;
};

const REFUSAL_FIELDS = ["auth_error", "conta", "error"];

export function needsAccount(tool: ToolId): boolean {
  return tool !== "hive";
}

export function formEntry(tool: ToolId, url: string, token: string): Entry | null {
  const { door } = TOOLS[tool];
  if (!door) {
    return null;
  }
  const page = new URL(url);
  const fields = new URLSearchParams({
    credential: token,
    [door.returnField]: `${page.pathname}${page.search}`,
  });
  return {
    uri: `${page.origin}${door.path}${page.hash}`,
    method: "POST",
    body: fields.toString(),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  };
}

export function hashAfter({ method, uri }: Entry): string {
  return method === "POST" ? new URL(uri).hash : "";
}

export const putHashScript = (hash: string) =>
  `(function put(left){if(!location.hash){location.hash=${JSON.stringify(hash)}}else if(left){setTimeout(put,100,left-1)}})(50);true;`;

export function isDoorClosed({ method }: Entry, status: number): boolean {
  return method === "POST" && (status === 404 || status === 503);
}

export function isLoginPage(tool: ToolId, url: string): boolean {
  const loginPage = TOOLS[tool].door?.loginPage;
  if (!loginPage || !URL.canParse(url)) {
    return false;
  }
  const { pathname, searchParams } = new URL(url);
  return pathname === loginPage && !REFUSAL_FIELDS.some((name) => searchParams.has(name));
}
