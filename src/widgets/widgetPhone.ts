import { saveWidgetPhone, SERVICE, ServiceRefusal } from "@/notices/service";

import { homeWidgets, type KeptWidget, pinnedWidgets } from "../../modules/home-widgets";
import { defaultLook } from "./look";

export type NewWidget = { id: string; title: string };

export function widgetAddingScript({ id }: NewWidget): string {
  return `window.dispatchEvent(new CustomEvent("polen-widget-adding",{detail:{id:${JSON.stringify(id)}}}));true;`;
}

const READS = 12;
const READ_PAUSE_MS = 5000;

let linking: Promise<void> | null = null;

async function register(): Promise<string> {
  const key = homeWidgets?.widgetsKey();
  if (!key) {
    throw new Error("This phone has no key for the widgets");
  }
  return saveWidgetPhone(key);
}

async function link(): Promise<void> {
  if (!homeWidgets || homeWidgets.widgetsLinked()) {
    return;
  }
  const token = await register().catch(async (error: unknown) => {
    if (!(error instanceof ServiceRefusal) || error.status !== 409) {
      throw error;
    }
    await homeWidgets?.unlinkWidgets();
    return register();
  });
  homeWidgets.linkWidgets(token, SERVICE);
}

export function linkWidgetPhone(): Promise<void> {
  linking ??= link().finally(() => {
    linking = null;
  });
  return linking;
}

export async function forgetWidgetPhone(): Promise<void> {
  await linking?.catch(() => undefined);
  await homeWidgets?.unlinkWidgets().catch(() => undefined);
}

export async function readWidgets(): Promise<KeptWidget[]> {
  await linkWidgetPhone();
  return (await homeWidgets?.readWidgets()) ?? [];
}

export function readNewWidget(data: string): NewWidget | null {
  try {
    const message = JSON.parse(data) as Record<string, unknown> | null;
    return message?.type === "polen-widget-on-phone" &&
      typeof message.id === "string" &&
      typeof message.title === "string"
      ? { id: message.id, title: message.title }
      : null;
  } catch {
    return null;
  }
}

export function addToHome({ id, title }: NewWidget): boolean {
  void waitForReading(id).catch(() => undefined);
  return pinnedWidgets?.canAdd()
    ? pinnedWidgets.add("polen", JSON.stringify({ ...defaultLook("polen"), widget: id, title }))
    : false;
}

async function waitForReading(id: string): Promise<void> {
  for (let turn = 0; turn < READS; turn += 1) {
    const widgets = await readWidgets();
    if (widgets.find((widget) => widget.id === id)?.read) {
      return;
    }
    await new Promise((next) => setTimeout(next, READ_PAUSE_MS));
  }
}
