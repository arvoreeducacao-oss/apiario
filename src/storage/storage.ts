import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

import { readStoredPages } from "@/data/recents";
import type { RecentPage } from "@/data/types";
import { type Preferences, readPreferences } from "@/settings/preferences";
import { TOOL_ORDER, type ToolId } from "@/tools/tools";
import { parseHiveAddress } from "@/toolview/navigation";
import { type PageColors, readPageColors } from "@/toolview/pageColors";

const RECENT_PAGES = "recent-pages";
const PREFERENCES = "preferences";
const HIVE_ADDRESS = "hive-address";
const ENTERED_TOOLS = "entered-tools";
const PAGE_COLORS = "page-colors";
const MENU_TAUGHT = "hold-menu-learned";
const DEMO = "demo";

export type StoredState = {
  recentPages: RecentPage[] | null;
  preferences: Preferences;
  hiveAddress: string | null;
  enteredTools: ToolId[];
  pageColors: PageColors;
  menuTaught: boolean;
  demo: boolean;
};

const ignore = () => undefined;

export async function loadStoredState(): Promise<StoredState> {
  const [pages, preferences, hiveAddress, enteredTools, pageColors, menuTaught, demo] = await Promise.all([
    AsyncStorage.getItem(RECENT_PAGES).catch(() => null),
    AsyncStorage.getItem(PREFERENCES).catch(() => null),
    SecureStore.getItemAsync(HIVE_ADDRESS).catch(() => null),
    AsyncStorage.getItem(ENTERED_TOOLS).catch(() => null),
    AsyncStorage.getItem(PAGE_COLORS).catch(() => null),
    AsyncStorage.getItem(MENU_TAUGHT).catch(() => null),
    AsyncStorage.getItem(DEMO).catch(() => null),
  ]);
  return {
    recentPages: pages === null ? null : readStoredPages(pages),
    preferences: readPreferences(preferences),
    hiveAddress: hiveAddress ? parseHiveAddress(hiveAddress) : null,
    enteredTools: TOOL_ORDER.filter((tool) => enteredTools?.split(",").includes(tool)),
    pageColors: readPageColors(pageColors),
    menuTaught: menuTaught === "yes",
    demo: demo === "yes",
  };
}

export function saveRecentPages(pages: readonly RecentPage[]): void {
  AsyncStorage.setItem(RECENT_PAGES, JSON.stringify(pages)).catch(ignore);
}

export function savePreferences(preferences: Preferences): void {
  AsyncStorage.setItem(PREFERENCES, JSON.stringify(preferences)).catch(ignore);
}

export function saveHiveAddress(address: string | null): void {
  const saved = address
    ? SecureStore.setItemAsync(HIVE_ADDRESS, address)
    : SecureStore.deleteItemAsync(HIVE_ADDRESS);
  saved.catch(ignore);
}

export async function forgetVisits(): Promise<void> {
  await Promise.all([
    AsyncStorage.multiRemove([RECENT_PAGES, ENTERED_TOOLS, PAGE_COLORS, DEMO]),
    SecureStore.deleteItemAsync(HIVE_ADDRESS),
  ]);
}

export function saveEnteredTools(tools: readonly ToolId[]): void {
  AsyncStorage.setItem(ENTERED_TOOLS, tools.join(",")).catch(ignore);
}

export function savePageColors(colors: PageColors): void {
  AsyncStorage.setItem(PAGE_COLORS, JSON.stringify(colors)).catch(ignore);
}

export function saveMenuTaught(): void {
  AsyncStorage.setItem(MENU_TAUGHT, "yes").catch(ignore);
}

export function saveDemo(demo: boolean): void {
  const saved = demo ? AsyncStorage.setItem(DEMO, "yes") : AsyncStorage.removeItem(DEMO);
  saved.catch(ignore);
}
