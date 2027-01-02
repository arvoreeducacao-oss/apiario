import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  BackHandler,
  Keyboard,
  Linking,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { useAccount } from "@/account/AccountProvider";
import { onAnsweredCall } from "@/calls/toolCalls";
import { continuePages, pageToRemember } from "@/data/recents";
import type { RecentPage } from "@/data/types";
import { demoAddress } from "@/demo/content";
import { DemoTool } from "@/demo/DemoTool";
import { dictation, dictationPage } from "@/dictation/access";
import { vibrateHold, vibrateSelection } from "@/feedback/haptics";
import { type HomeGeometry, HomeScreen, type Notice } from "@/home/HomeScreen";
import { slotOf } from "@/home/places";
import { CELL, type Point, SLOT_OFFSETS } from "@/honeycomb/geometry";
import type { WaitingByTool } from "@/honeycomb/Honeycomb";
import type { CellFrame } from "@/honeycomb/HoneycombCell";
import { readWaiting } from "@/notices/inbox";
import { type NoticeTarget, pageOfNotice } from "@/notices/notice";
import { onNoticeTap } from "@/notices/taps";
import { ArrangePanel } from "@/panels/ArrangePanel";
import type { PanelHandle } from "@/panels/Panel";
import { SearchPanel } from "@/panels/SearchPanel";
import { SettingsPanel } from "@/panels/SettingsPanel";
import { startAsPerson } from "@/recorder/questions";
import { RecordChip } from "@/recorder/RecordChip";
import { RecordPanel } from "@/recorder/RecordPanel";
import { canRecord, type RecordedMeeting } from "@/recorder/recordings";
import { isRecording, useRecordings } from "@/recorder/useRecordings";
import type { ChangePreferences, Preferences } from "@/settings/preferences";
import { onShared, type Shared, shareAddress, talkAddress } from "@/share/shared";
import { isLight, parseCssColor, toHex } from "@/theme/luminance";
import { colors } from "@/theme/theme";
import { isTool, TOOLS, type ToolId } from "@/tools/tools";
import { toolForHost } from "@/toolview/navigation";
import type { PageColors } from "@/toolview/pageColors";
import { recordingPage } from "@/toolview/pageRecorder";
import type { PageReport } from "@/toolview/pageReporter";
import { ToolView, type ToolViewHandle } from "@/toolview/ToolView";
import type { FailedStart } from "@/toolview/usePageRecorder";
import { type Asked, askHive, askPolen, onAsked } from "@/widgets/asked";
import { useWidgetPhone } from "@/widgets/useWidgetPhone";
import { useWidgetState } from "@/widgets/useWidgetState";
import { WidgetsGuide } from "@/widgets/WidgetsGuide";
import { WidgetsPanel } from "@/widgets/WidgetsPanel";

import { homeWidgets, pinnedWidgets } from "../../modules/home-widgets";
import { Bloom, type BloomOrigin } from "./Bloom";
import { MENU_CELL, type MenuCell, menuCells, menuCenterAt } from "./geometry";
import { HoldGuide, MenuCaption } from "./HoldGuide";
import { LiquidMenu } from "./LiquidMenu";
import { type Session, closeSession, openSession } from "./sessions";
import { ToolLayer } from "./ToolLayer";
import { useHold } from "./useHold";
import { useKeyboardHeight } from "./useKeyboardHeight";

const GROW = { duration: 500, easing: Easing.bezier(0.32, 0, 0.12, 1) };
const SHRINK = { duration: 440, easing: Easing.bezier(0.3, 0, 0.1, 1) };
const MENU_SPRING = { damping: 17, stiffness: 95, mass: 0.7 };
const CHIP_SPACE = 84;
const KEEPS_PAGE_AWAY: readonly string[] = ["offline", "signed-out"];
const PAGE_TELLS_WITHIN_MS = 8000;

function frameOrigin(frame: CellFrame): BloomOrigin {
  return {
    x: frame.x + frame.width / 2,
    y: frame.y + frame.height / 2,
    width: frame.width,
  };
}

type ShellProps = {
  covered: boolean;
  locked: boolean;
  waiting: WaitingByTool | null;
  notice: Notice | null;
  recentPages: RecentPage[];
  preferences: Preferences;
  hiveAddress: string | null;
  enteredTools: readonly ToolId[];
  pageColors: PageColors;
  menuTaught: boolean;
  demo: boolean;
  onDemo: (demo: boolean) => void;
  onMenuLearned: () => void;
  onEntered: (tool: ToolId) => void;
  onNoticeLanded: (notice: Notice) => void;
  onToolOpened: (tool: ToolId, url: string | null) => void;
  onPage: (tool: ToolId, page: PageReport) => void;
  onPageColor: (tool: ToolId, color: string) => void;
  onPreferences: ChangePreferences;
  onForgetPages: () => void;
  onHiveLink: (link: string | null) => void;
  onSignOut: () => Promise<void>;
};

export function Shell({
  covered,
  locked,
  waiting,
  notice,
  recentPages,
  preferences,
  hiveAddress,
  enteredTools,
  pageColors: lastColors,
  menuTaught,
  demo,
  onDemo,
  onMenuLearned,
  onEntered,
  onNoticeLanded,
  onToolOpened,
  onPage,
  onPageColor,
  onPreferences,
  onForgetPages,
  onHiveLink,
  onSignOut,
}: ShellProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const keyboard = useKeyboardHeight();
  const recordings = useRecordings();
  const { person, signIn } = useAccount();

  const [sessions, setSessions] = useState<Session[]>([]);
  const [front, setFront] = useState<ToolId | null>(null);
  const [bloomTool, setBloomTool] = useState<ToolId>("polen");
  const [back, setBack] = useState<ToolId | null>(null);
  const [grown, setGrown] = useState(false);
  const [settled, setSettled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuAt, setMenuAt] = useState<{ center: Point; finger: Point }>(() => ({
    center: { x: width / 2, y: height / 2 },
    finger: { x: width / 2, y: height / 2 },
  }));
  const [panel, setPanel] = useState<"search" | "settings" | null>(null);
  const [arranging, setArranging] = useState(false);
  const [widgets, setWidgets] = useState<{ target: number | null } | null>(null);
  const [recordOpen, setRecordOpen] = useState(false);
  const [failedStart, setFailedStart] = useState<FailedStart | null>(null);
  const [recordFailure, setRecordFailure] = useState<FailedStart | null>(null);
  const [pageRecords, setPageRecords] = useState(false);
  const [ready, setReady] = useState<Partial<Record<ToolId, boolean>>>({});
  const [pageColors, setPageColors] = useState(lastColors);

  const views = useRef<Partial<Record<ToolId, ToolViewHandle | null>>>({});
  const reports = useRef<Partial<Record<ToolId, PageReport>>>({});
  const homeGeometry = useRef<HomeGeometry | null>(null);
  const panelHandle = useRef<PanelHandle>(null);
  const arrangeHandle = useRef<PanelHandle>(null);
  const widgetsHandle = useRef<PanelHandle>(null);
  const recordHandle = useRef<PanelHandle>(null);
  const move = useRef(0);
  const closing = useRef(false);

  const origin = useSharedValue<BloomOrigin>({
    x: width / 2,
    y: height / 2,
    width: CELL.width,
  });
  const bloom = useSharedValue(0);
  const covering = useSharedValue(0);
  const reveal = useSharedValue(0);
  const menu = useSharedValue(0);
  const hover = useSharedValue(-1);
  const barHeight = useSharedValue(0);

  const screen = useMemo(() => ({ width, height }), [width, height]);
  const edges = useMemo(
    () => ({ top: insets.top, bottom: insets.bottom }),
    [insets.top, insets.bottom],
  );
  const pageColor = (tool: ToolId) => pageColors[tool] ?? TOOLS[tool].page;
  const places = preferences.home;
  const cells = useMemo(() => menuCells(places), [places]);
  const offsets = useMemo(() => cells.map(({ offset }) => offset), [cells]);
  const homePages = useMemo(() => continuePages(recentPages), [recentPages]);
  const overHome = arranging || widgets !== null;
  const drawsRecording = pageRecords && front === "zumzum";

  useWidgetState(places, recordings);
  useWidgetPhone(person !== null, demo);

  useEffect(() => dictation?.showDemo(demo), [demo]);

  const homeAddress = useCallback(
    (tool: ToolId) => (tool === "hive" ? hiveAddress : TOOLS[tool].url),
    [hiveAddress],
  );

  const lastAddress = useCallback((tool: ToolId) => {
    const report = reports.current[tool];
    return report ? (pageToRemember(tool, report, 0)?.url ?? null) : null;
  }, []);

  const closePanel = useCallback(() => setPanel(null), []);

  const openArrange = useCallback(() => setArranging(true), []);

  const openWidgets = useCallback(() => setWidgets({ target: null }), []);

  const openRecorder = useCallback(() => {
    setRecordFailure(null);
    setRecordOpen(true);
  }, []);

  const forgetFailedStart = useCallback(() => setFailedStart(null), []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    hover.set(-1);
    menu.set(withTiming(0, { duration: reducedMotion ? 0 : 220 }));
  }, [hover, menu, reducedMotion]);

  const openMenuAt = useCallback(
    (finger: Point) => {
      Keyboard.dismiss();
      if (front) {
        views.current[front]?.putKeyboardAway();
      }
      vibrateHold();
      setMenuAt({ center: menuCenterAt(finger, screen, edges), finger });
      setMenuOpen(true);
      menu.set(0);
      requestAnimationFrame(() =>
        menu.set(reducedMotion ? withTiming(1, { duration: 0 }) : withSpring(1, MENU_SPRING)),
      );
    },
    [edges, front, menu, reducedMotion, screen],
  );

  const finishOpening = useCallback((mine: number) => {
    if (mine !== move.current) {
      return;
    }
    setGrown(true);
    setPanel(null);
    setArranging(false);
    setWidgets(null);
  }, []);

  const openTool = useCallback(
    (tool: ToolId, from: BloomOrigin, url: string | null = null) => {
      if (!isTool(tool)) {
        return;
      }
      closeMenu();
      Keyboard.dismiss();
      if (front && front !== tool) {
        views.current[front]?.putKeyboardAway();
      }
      onToolOpened(tool, url);
      const stays = tool === front && !closing.current;
      if (stays && !url) {
        return;
      }
      const start = lastAddress(tool) ?? homeAddress(tool);
      setSessions((current) => openSession(current, tool, url, start));
      if (stays) {
        return;
      }
      const report = reports.current[tool];
      if (report && !url) {
        onPage(tool, report);
      }
      setBack(closing.current ? null : front);
      move.current += 1;
      closing.current = false;
      const mine = move.current;
      setFront(tool);
      setBloomTool(tool);
      setGrown(false);
      setSettled(false);
      origin.set(from);
      reveal.set(0);
      covering.set(1);
      bloom.set(0);
      bloom.set(
        withTiming(1, reducedMotion ? { duration: 0 } : GROW, (finished) => {
          if (finished) {
            scheduleOnRN(finishOpening, mine);
          }
        }),
      );
    },
    [
      bloom,
      closeMenu,
      covering,
      finishOpening,
      front,
      homeAddress,
      lastAddress,
      onPage,
      onToolOpened,
      origin,
      reducedMotion,
      reveal,
    ],
  );

  const continuePage = (page: RecentPage, frame: CellFrame) =>
    openTool(
      page.tool,
      frameOrigin(frame),
      lastAddress(page.tool) === page.url ? null : page.url,
    );

  const openPage = (tool: ToolId, url: string | null) =>
    openTool(tool, { x: width / 2, y: height / 2, width: CELL.width }, url);

  const openDictation = () =>
    openPage("zumzum", demo ? demoAddress("zumzum", "dictation") : dictationPage());

  const openDemoRecorder = () => openPage("zumzum", demoAddress("zumzum", "record"));

  const followRecording = () => {
    if (demo) {
      openDemoRecorder();
    } else if (front === "zumzum" && !pageRecords) {
      openRecorder();
    } else {
      openPage("zumzum", isRecording(recordings) && !pageRecords ? recordingPage() : null);
    }
  };

  const recordNow = async (meeting?: RecordedMeeting) => {
    setFailedStart(null);
    openPage("zumzum", recordingPage());
    const result = await startAsPerson(signIn, meeting).catch(() => "failed" as const);
    if (result === "started") {
      vibrateHold();
    } else if (result !== "canceled") {
      setFailedStart({ problem: result, meeting });
    }
  };

  useEffect(() => {
    if (!failedStart) {
      return;
    }
    const pageIsComing = pageRecords || !KEEPS_PAGE_AWAY.includes(failedStart.problem);
    const timer = setTimeout(
      () => {
        setFailedStart(null);
        setRecordFailure(failedStart);
        setRecordOpen(true);
      },
      pageIsComing ? PAGE_TELLS_WITHIN_MS : 0,
    );
    return () => clearTimeout(timer);
  }, [failedStart, pageRecords]);

  const leaveRecorder = () => {
    if (front !== "zumzum" || pageRecords) {
      setRecordOpen(false);
      openPage("zumzum", front === "zumzum" ? null : recordingPage());
    }
  };

  const openTapped = useEffectEvent((target: NoticeTarget) => {
    setRecordOpen(false);
    openPage(target.tool, pageOfNotice(target, hiveAddress));
  });

  useEffect(
    () => (locked ? undefined : onNoticeTap((target) => openTapped(target))),
    [locked],
  );

  useEffect(
    () => (locked ? undefined : onAnsweredCall((target) => openTapped(target))),
    [locked],
  );

  const finishClosing = useCallback((mine: number) => {
    if (mine !== move.current) {
      return;
    }
    closing.current = false;
    setFront(null);
    setBack(null);
    setGrown(false);
    setSettled(false);
  }, []);

  const closeTool = useCallback(() => {
    closeMenu();
    if (!front) {
      return;
    }
    Keyboard.dismiss();
    views.current[front]?.putKeyboardAway();
    const home = homeGeometry.current;
    if (home) {
      const offset = SLOT_OFFSETS[slotOf(places, front) ?? "center"];
      origin.set({
        x: home.center.x + offset.x * home.unit,
        y: home.center.y + offset.y * home.unit,
        width: CELL.width * home.unit,
      });
    }
    move.current += 1;
    closing.current = true;
    const mine = move.current;
    setBack(null);
    setSettled(false);
    covering.set(1);
    reveal.set(withTiming(0, { duration: reducedMotion ? 0 : 130 }));
    bloom.set(
      withTiming(0, reducedMotion ? { duration: 0 } : SHRINK, (finished) => {
        if (finished) {
          covering.set(0);
          scheduleOnRN(finishClosing, mine);
        }
      }),
    );
  }, [
    bloom,
    closeMenu,
    covering,
    finishClosing,
    front,
    origin,
    places,
    reducedMotion,
    reveal,
  ]);

  const followWidget = useEffectEvent((asked: Asked) => {
    setRecordOpen(false);
    switch (asked.kind) {
      case "home":
        return;
      case "tool":
        openPage(asked.tool, null);
        return;
      case "talk":
        openPage(asked.tool, talkAddress(asked.tool, asked.talk, hiveAddress));
        return;
      case "notice": {
        const notice = readWaiting(homeWidgets?.notices() ?? []).find(({ id }) => id === asked.id);
        if (notice) {
          openTapped(notice);
        }
        return;
      }
      case "ask":
        openPage("polen", askPolen(asked.dictate));
        return;
      case "hive":
        openPage("hive", askHive(asked.page, hiveAddress));
        return;
      case "record":
        if (demo) {
          openDemoRecorder();
          return;
        }
        if (canRecord()) {
          if (asked.start && !isRecording(recordings)) {
            void recordNow(asked.meeting);
          } else {
            followRecording();
          }
        }
        return;
      case "notices":
        closeTool();
        setPanel("settings");
        return;
      case "page": {
        const tool = toolForHost(new URL(asked.url).host);
        if (tool) {
          openPage(tool, asked.url);
        } else {
          Linking.openURL(asked.url).catch(() => undefined);
        }
        return;
      }
      case "widgets":
        closeTool();
        setWidgets({ target: null });
        return;
      case "configure":
        closeTool();
        setWidgets({ target: asked.id });
    }
  });

  useEffect(
    () => (locked ? undefined : onAsked((asked) => followWidget(asked))),
    [locked],
  );

  const openShared = useEffectEvent((shared: Shared) => {
    setRecordOpen(false);
    openPage(shared.tool, shareAddress(shared, hiveAddress));
  });

  useEffect(
    () => (locked ? undefined : onShared((shared) => openShared(shared))),
    [locked],
  );

  useEffect(() => {
    if (locked) {
      Keyboard.dismiss();
    }
  }, [locked]);

  const frontReady = front !== null && ready[front] === true;

  useEffect(() => {
    if (!grown || !frontReady) {
      return;
    }
    reveal.set(
      withTiming(1, { duration: reducedMotion ? 0 : 240 }, (finished) => {
        if (finished) {
          covering.set(0);
          scheduleOnRN(setSettled, true);
        }
      }),
    );
  }, [covering, frontReady, grown, reducedMotion, reveal]);

  useEffect(() => {
    if (locked) {
      return;
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (recordOpen) {
        recordHandle.current?.close();
        return true;
      }
      if (menuOpen) {
        closeMenu();
        return true;
      }
      if (widgets && !front) {
        widgetsHandle.current?.close();
        return true;
      }
      if (arranging && !front) {
        arrangeHandle.current?.close();
        return true;
      }
      if (panel && !front) {
        panelHandle.current?.close();
        return true;
      }
      if (!front) {
        return false;
      }
      if (!views.current[front]?.goBack()) {
        closeTool();
      }
      return true;
    });
    return () => subscription.remove();
  }, [
    arranging,
    closeMenu,
    closeTool,
    front,
    locked,
    menuOpen,
    panel,
    recordOpen,
    widgets,
  ]);

  useAnimatedReaction(
    () => hover.get(),
    (current, previous) => {
      if (previous !== null && current !== previous && current >= 0) {
        scheduleOnRN(vibrateSelection);
      }
    },
  );

  const selectFromMenu = ({ target, offset }: MenuCell) => {
    if (!menuTaught) {
      onMenuLearned();
    }
    if (target === "home") {
      closeTool();
      return;
    }
    openTool(target, {
      x: menuAt.center.x + offset.x,
      y: menuAt.center.y + offset.y,
      width: MENU_CELL.width,
    });
  };

  const handleRelease = (index: number, slid: boolean) => {
    const cell = cells[index];
    if (cell) {
      selectFromMenu(cell);
    } else if (slid) {
      closeMenu();
    }
  };

  const { gesture: hold, leaveToPage } = useHold({
    enabled: front !== null && !locked && !recordOpen,
    screen,
    edges,
    offsets,
    barHeight,
    hover,
    onHold: openMenuAt,
    onRelease: handleRelease,
  });

  const openMenuInMiddle = () => openMenuAt({ x: width / 2, y: height / 2 });

  const handleReady = useCallback((tool: ToolId) => {
    setReady((current) => (current[tool] ? current : { ...current, [tool]: true }));
  }, []);

  const handleBackground = useCallback((tool: ToolId, color: string) => {
    setPageColors((current) =>
      current[tool] === color ? current : { ...current, [tool]: color },
    );
  }, []);

  const leaveDemo = () => {
    closeTool();
    setSessions([]);
    setReady({});
    setPageColors({});
    onDemo(false);
  };

  const handlePage = useCallback(
    (tool: ToolId, page: PageReport) => {
      reports.current[tool] = page;
      if (tool === front) {
        onPage(tool, page);
      }
      const channels = parseCssColor(page.background);
      if (channels) {
        handleBackground(tool, toHex(channels));
        onPageColor(tool, toHex(channels));
      }
    },
    [front, handleBackground, onPage, onPageColor],
  );

  const handleDropped = useCallback((tool: ToolId) => {
    setSessions((current) => closeSession(current, tool));
    setReady((current) => ({ ...current, [tool]: false }));
  }, []);

  const homeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(bloom.get(), [0, 0.8], [1, 0.35], "clamp"),
    transform: [{ scale: interpolate(bloom.get(), [0, 1], [1, 0.93], "clamp") }],
  }));

  const bloomStyle = useAnimatedStyle(() => ({
    opacity:
      covering.get() * interpolate(bloom.get(), [0, 0.05], [0, 1], "clamp"),
  }));

  const inside = demo || (front === "hive" ? hiveAddress !== null : person !== null);
  const teaching =
    !menuTaught && inside && front !== null && grown && !locked && !recordOpen;

  const statusLight =
    !locked && front !== null && settled && !menuOpen && isLight(pageColor(front));

  return (
    <View style={styles.root}>
      <StatusBar style={statusLight ? "dark" : "light"} />
      <Animated.View
        accessibilityElementsHidden={
          front !== null || panel !== null || overHome || recordOpen
        }
        importantForAccessibility={
          front || panel || overHome || recordOpen ? "no-hide-descendants" : "auto"
        }
        style={[styles.layer, homeStyle]}
      >
        <HomeScreen
          covered={covered}
          active={
            !covered && !locked && front === null && panel === null && !overHome && !recordOpen
          }
          places={places}
          waiting={waiting}
          notice={notice}
          recentPages={homePages}
          onNoticeLanded={onNoticeLanded}
          onGeometry={(geometry) => {
            homeGeometry.current = geometry;
          }}
          onOpenTool={(tool, frame) => openTool(tool, frameOrigin(frame))}
          onOpenPage={continuePage}
          onSearch={() => setPanel("search")}
          onSettings={() => setPanel("settings")}
          onArrange={openArrange}
          recordings={recordings}
          onRecord={followRecording}
        />
      </Animated.View>
      <View
        accessibilityElementsHidden={overHome}
        importantForAccessibility={overHome ? "no-hide-descendants" : "auto"}
        pointerEvents="box-none"
        style={styles.layer}
      >
        {panel === "search" ? (
          <SearchPanel
            ref={panelHandle}
            pages={recentPages}
            waiting={waiting}
            keyboard={keyboard}
            onOpenTool={(tool, frame) => openTool(tool, frameOrigin(frame))}
            onOpenPage={continuePage}
            onArrange={openArrange}
            onClosed={closePanel}
          />
        ) : null}
        {panel === "settings" ? (
          <SettingsPanel
            ref={panelHandle}
            preferences={preferences}
            recentCount={recentPages.length}
            hiveAddress={hiveAddress}
            demo={demo}
            onLeaveDemo={leaveDemo}
            onPreferences={onPreferences}
            onForgetPages={onForgetPages}
            onDisconnectHive={() => {
              handleDropped("hive");
              delete reports.current.hive;
              onHiveLink(null);
            }}
            onSignOut={async () => {
              setSessions([]);
              setReady({});
              setPageColors({});
              reports.current = {};
              await onSignOut();
            }}
            onArrange={openArrange}
            onWidgets={homeWidgets ? openWidgets : undefined}
            onDictation={dictation && (person || demo) ? openDictation : undefined}
            onClosed={closePanel}
          />
        ) : null}
      </View>
      {arranging ? (
        <ArrangePanel
          ref={arrangeHandle}
          places={places}
          onPlaces={(home) => onPreferences((current) => ({ ...current, home }))}
          onClosed={() => setArranging(false)}
        />
      ) : null}
      {widgets && !pinnedWidgets ? (
        <WidgetsGuide ref={widgetsHandle} onClosed={() => setWidgets(null)} />
      ) : null}
      {widgets && pinnedWidgets ? (
        <WidgetsPanel
          key={widgets.target}
          ref={widgetsHandle}
          target={widgets.target}
          places={places}
          onAskPolen={() => openPage("polen", askPolen(false))}
          onClosed={() => setWidgets(null)}
        />
      ) : null}
      <GestureDetector gesture={hold}>
        <View
          onMagicTap={front ? openMenuInMiddle : undefined}
          onAccessibilityEscape={front ? closeTool : undefined}
          pointerEvents={front ? "auto" : "none"}
          style={[styles.layer, styles.tools]}
        >
          <Animated.View pointerEvents="none" style={[styles.layer, styles.bloom, bloomStyle]}>
            <Bloom
              tool={bloomTool}
              cellColor={TOOLS[bloomTool].tone.bottom}
              pageColor={pageColor(bloomTool)}
              origin={origin}
              progress={bloom}
            />
          </Animated.View>
          {[...sessions]
            .sort((a, b) => a.tool.localeCompare(b.tool))
            .map(({ tool, url, visit }) => {
              const isFront = tool === front;
              const isBack = tool === back && !settled;
              const typing = isFront && keyboard > 0;
              return (
                <ToolLayer
                  key={tool}
                  place={isFront ? "front" : isBack ? "back" : "away"}
                  reveal={reveal}
                  accessibilityElementsHidden={!isFront || menuOpen || recordOpen}
                  importantForAccessibility={
                    isFront && !menuOpen && !recordOpen ? "auto" : "no-hide-descendants"
                  }
                  pointerEvents={isFront && settled ? "auto" : "none"}
                  backgroundColor={pageColor(tool)}
                  paddingTop={demo ? insets.top : 0}
                  paddingBottom={typing ? keyboard : demo ? insets.bottom : 0}
                >
                  {demo ? (
                    <DemoTool
                      key={`${visit}-${url}`}
                      ref={(handle) => {
                        views.current[tool] = handle;
                      }}
                      tool={tool}
                      address={url}
                      onReady={handleReady}
                      onBackground={handleBackground}
                      onLeave={leaveDemo}
                    />
                  ) : (
                    <ToolView
                      ref={(handle) => {
                        views.current[tool] = handle;
                      }}
                      tool={tool}
                      url={url}
                      visit={visit}
                      shown={isFront}
                      settled={isFront && settled && !locked}
                      barHeight={barHeight}
                      typing={typing}
                      top={insets.top}
                      foot={insets.bottom}
                      color={pageColor(tool)}
                      entered={enteredTools.includes(tool)}
                      onEntered={onEntered}
                      onReady={handleReady}
                      onDropped={handleDropped}
                      onPage={handlePage}
                      onBackground={handleBackground}
                      onRecord={canRecord() ? openRecorder : undefined}
                      onRecorderTaken={setPageRecords}
                      failedStart={failedStart}
                      onFailedStartTold={forgetFailedStart}
                      onPageHold={leaveToPage}
                      onDemo={() => onDemo(true)}
                      onOpenTool={openPage}
                      onHiveLink={(link) => {
                        setSessions((current) => openSession(current, "hive", link));
                        onHiveLink(link);
                      }}
                    />
                  )}
                </ToolLayer>
              );
            })}
          {teaching && !menuOpen ? <HoldGuide tool={front} onOpen={openMenuInMiddle} /> : null}
        </View>
      </GestureDetector>
      <View
        accessibilityElementsHidden={recordOpen}
        importantForAccessibility={recordOpen ? "no-hide-descendants" : "auto"}
        pointerEvents={front ? "box-none" : "none"}
        style={[styles.layer, styles.controls]}
      >
        <LiquidMenu
          center={menuAt.center}
          source={menuAt.finger}
          screen={screen}
          cells={cells}
          current={front}
          waiting={waiting}
          open={menuOpen}
          progress={menu}
          hover={hover}
          onSelect={selectFromMenu}
          onDismiss={closeMenu}
        />
        {teaching && menuOpen ? <MenuCaption center={menuAt.center} edges={edges} /> : null}
        {front && !menuOpen && keyboard === 0 && isRecording(recordings) && !drawsRecording ? (
          <RecordChip
            floating
            recordings={recordings}
            onPress={followRecording}
            style={[styles.chip, { bottom: insets.bottom + CHIP_SPACE }]}
          />
        ) : null}
      </View>
      {recordOpen ? (
        <View style={[styles.layer, styles.recorder]}>
          <RecordPanel
            ref={recordHandle}
            recordings={recordings}
            failed={recordFailure?.problem}
            meeting={recordFailure?.meeting}
            onStarted={leaveRecorder}
            onOpenMeeting={(path) => {
              setRecordOpen(false);
              openPage("zumzum", `${TOOLS.zumzum.url}${path}`);
            }}
            onClosed={() => setRecordOpen(false)}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  layer: { ...StyleSheet.absoluteFill },
  tools: { zIndex: 2 },
  bloom: { zIndex: 2 },
  controls: { zIndex: 4 },
  chip: { position: "absolute", right: 12 },
  recorder: { zIndex: 5 },
});
