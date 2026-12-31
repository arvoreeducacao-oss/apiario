import { company } from "@/company/company";
import { TOOL_ORDER, type ToolId } from "@/tools/tools";
import { toolForHost } from "@/toolview/navigation";

export type NoticeTarget = { tool: ToolId; url: string };

export type NoticeChoices = Record<ToolId, boolean>;

function hostPattern(hosts: string): RegExp {
  const parts = hosts.split("*").map((part) => part.replaceAll(".", "\\."));
  return new RegExp(`^${parts.join("[a-z0-9-]+")}$`);
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

const HIVE_HOST = hostPattern(company.hives);

export function readTarget(data: unknown): NoticeTarget | null {
  const { tool: sender, url } = asRecord(data);
  if (typeof url !== "string" || !URL.canParse(url)) {
    return null;
  }
  const { protocol, host } = new URL(url);
  if (protocol !== "https:") {
    return null;
  }
  const tool = HIVE_HOST.test(host) ? "hive" : toolForHost(host);
  return tool && tool === sender ? { tool, url } : null;
}

export function readOpens(data: unknown, action: string): NoticeTarget | null {
  const { tool, opens } = asRecord(data);
  return readTarget({ tool, url: asRecord(opens)[action] });
}

export function pageOfNotice(
  { tool, url }: NoticeTarget,
  hiveAddress: string | null,
): string | null {
  if (tool !== "hive") {
    return url;
  }
  return hiveAddress && new URL(hiveAddress).host === new URL(url).host ? url : null;
}

export function readChoices(body: unknown): NoticeChoices {
  const tools = asRecord(asRecord(body).tools);
  return Object.fromEntries(
    TOOL_ORDER.flatMap((tool) => {
      const choice = tools[tool];
      return typeof choice === "boolean" ? [[tool, choice]] : [];
    }),
  );
}
