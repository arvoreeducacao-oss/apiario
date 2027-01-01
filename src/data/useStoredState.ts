import { useCallback, useEffect, useState } from "react";

import { demoRecentPages } from "@/demo/content";
import { setVibration } from "@/feedback/haptics";
import {
  type ChangePreferences,
  DEFAULT_PREFERENCES,
  type Preferences,
} from "@/settings/preferences";
import {
  loadStoredState,
  saveDemo,
  saveEnteredTools,
  saveHiveAddress,
  savePreferences,
  saveMenuTaught,
  savePageColors,
  saveRecentPages,
} from "@/storage/storage";
import type { ToolId } from "@/tools/tools";
import { forgetHiveKey } from "@/notices/hiveKey";
import { keepTalks } from "@/share/talks";
import { parseHiveAddress } from "@/toolview/navigation";
import type { PageColors } from "@/toolview/pageColors";
import { forgetWidgetPhone } from "@/widgets/widgetPhone";

import { clearWebSession } from "../../modules/web-session";
import { pageToRemember, rememberPage } from "./recents";
import { SAMPLE_DATA_ENABLED, sampleRecentPages } from "./sample";
import type { RecentPage } from "./types";

type StoredStateControls = {
  loaded: boolean;
  recentPages: RecentPage[];
  preferences: Preferences;
  hiveAddress: string | null;
  enteredTools: ToolId[];
  pageColors: PageColors;
  menuTaught: boolean;
  demo: boolean;
  changeDemo: (demo: boolean) => void;
  learnMenu: () => void;
  rememberEntry: (tool: ToolId) => void;
  rememberColor: (tool: ToolId, color: string) => void;
  rememberVisit: (tool: ToolId, page: { title: string; heading: string; url: string }) => void;
  forgetPages: () => void;
  changePreferences: ChangePreferences;
  changeHiveLink: (link: string | null) => void;
  signOut: () => Promise<void>;
};

export function useStoredState(): StoredStateControls {
  const [loaded, setLoaded] = useState(false);
  const [recentPages, setRecentPages] = useState<RecentPage[]>([]);
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [hiveAddress, setHiveAddress] = useState<string | null>(null);
  const [enteredTools, setEnteredTools] = useState<ToolId[]>([]);
  const [pageColors, setPageColors] = useState<PageColors>({});
  const [menuTaught, setMenuTaught] = useState(false);
  const [demoPages, setDemoPages] = useState<RecentPage[] | null>(null);

  useEffect(() => {
    loadStoredState().then((stored) => {
      setRecentPages(
        stored.recentPages ??
          (SAMPLE_DATA_ENABLED ? sampleRecentPages(Date.now()) : []),
      );
      setPreferences(stored.preferences);
      setHiveAddress(stored.hiveAddress);
      setEnteredTools(stored.enteredTools);
      setPageColors(stored.pageColors);
      setMenuTaught(stored.menuTaught);
      setDemoPages(stored.demo ? demoRecentPages(Date.now()) : null);
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded) {
      saveRecentPages(recentPages);
    }
  }, [loaded, recentPages]);

  useEffect(() => {
    setVibration(preferences.vibration);
    if (loaded) {
      savePreferences(preferences);
    }
  }, [loaded, preferences]);

  useEffect(() => {
    if (loaded) {
      saveEnteredTools(enteredTools);
    }
  }, [enteredTools, loaded]);

  useEffect(() => {
    if (loaded) {
      savePageColors(pageColors);
    }
  }, [loaded, pageColors]);

  const rememberEntry = useCallback((tool: ToolId) => {
    setEnteredTools((current) => (current.includes(tool) ? current : [...current, tool]));
  }, []);

  const rememberColor = useCallback((tool: ToolId, color: string) => {
    setPageColors((current) =>
      current[tool] === color ? current : { ...current, [tool]: color },
    );
  }, []);

  const rememberVisit = useCallback(
    (tool: ToolId, page: { title: string; heading: string; url: string }) => {
      const visited = pageToRemember(tool, page, Date.now());
      if (visited) {
        setRecentPages((current) => rememberPage(current, visited));
      }
    },
    [],
  );

  const forgetPages = useCallback(() => setRecentPages([]), []);

  const changeDemo = useCallback((demo: boolean) => {
    setDemoPages(demo ? demoRecentPages(Date.now()) : null);
    saveDemo(demo);
  }, []);

  const learnMenu = useCallback(() => {
    setMenuTaught(true);
    saveMenuTaught();
  }, []);

  const changePreferences = useCallback<ChangePreferences>(
    (change) => setPreferences(change),
    [],
  );

  const changeHiveLink = useCallback((link: string | null) => {
    const address = link ? parseHiveAddress(link) : null;
    setHiveAddress(address);
    saveHiveAddress(address);
    keepTalks("hive", []);
    if (!address) {
      void forgetHiveKey();
    }
    setRecentPages((current) =>
      current.filter(({ tool, url }) => tool !== "hive" || (address && url.startsWith(address))),
    );
  }, []);

  const signOut = useCallback(async () => {
    setRecentPages([]);
    setEnteredTools([]);
    setPageColors({});
    setHiveAddress(null);
    saveHiveAddress(null);
    changeDemo(false);
    await Promise.all([forgetHiveKey(), forgetWidgetPhone(), clearWebSession()]);
  }, [changeDemo]);

  return {
    loaded,
    recentPages: demoPages ?? recentPages,
    preferences,
    hiveAddress,
    enteredTools,
    pageColors,
    menuTaught,
    demo: demoPages !== null,
    changeDemo,
    learnMenu,
    rememberEntry,
    rememberColor,
    rememberVisit,
    forgetPages,
    changePreferences,
    changeHiveLink,
    signOut,
  };
}
