import {
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Linking, Platform, StyleSheet, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";

import { useAccount } from "@/account/AccountProvider";
import {
  type Entry,
  hashAfter,
  isDoorClosed,
  isLoginPage,
  needsAccount,
  putHashScript,
} from "@/account/entry";
import { tryCall } from "@/calls/calls";
import { company } from "@/company/company";
import { dictation } from "@/dictation/access";
import {
  ASK_HIVE_CODE_SCRIPT,
  needsHiveKey,
  readHiveMessage,
  takeHiveKey,
} from "@/notices/hiveKey";
import { filesWaiting, giveShared, shareEventOf } from "@/share/shared";
import { keepTalks, readTalks } from "@/share/talks";
import { isLight } from "@/theme/luminance";
import { colors } from "@/theme/theme";
import { ToolIcon } from "@/tools/ToolIcon";
import { TOOLS, type ToolId } from "@/tools/tools";
import { addToHome, readNewWidget, widgetAddingScript } from "@/widgets/widgetPhone";

import { hiveCalls } from "../../modules/hive-replies/calls";
import { toolCalls } from "../../modules/hive-replies/tool-calls";
import { InsetShield } from "../../modules/inset-shield";
import { KeyboardLook } from "../../modules/keyboard-look";
import { roomCard } from "../../modules/room-card";
import { SystemBar } from "../../modules/system-bar";
import { Browser, type BrowserHandle } from "./Browser";
import { HiveConnect, type HiveConnectHandle } from "./HiveConnect";
import { destinationFor, homeOf, isSameHost } from "./navigation";
import { Notice } from "./Notice";
import { PAGE_BAR_SCRIPT, readBarRequest } from "./pageBar";
import { PAGE_CALL_SCRIPT, readCallRequest } from "./pageCall";
import { pageDictationScript, readDictationRequest } from "./pageDictation";
import { PAGE_EDGES_SCRIPT, readEdgesRequest } from "./pageEdges";
import { feel, PAGE_HAPTIC_SCRIPT, readPageTouch } from "./pageHaptic";
import { isPageHold, PAGE_HOLD_SCRIPT } from "./pageHold";
import { KEYBOARD_AWAY_SCRIPT, PAGE_KEYBOARD_SCRIPT, readKeyboardRequest } from "./pageKeyboard";
import { PAGE_RECORDER_SCRIPT, readRecorderRequest } from "./pageRecorder";
import {
  type PageReport,
  isBlockedByAccess,
  readPageReport,
  reportPageScript,
} from "./pageReporter";
import { PAGE_ROOM_SCRIPT, readRoomRequest } from "./pageRoom";
import { answeringTrial, PAGE_TRIAL_SCRIPT, readTrialRequest } from "./pageTrial";
import { isRecordRequest, RECORD_BUTTON_SCRIPT } from "./recordButton";
import { SignIn } from "./SignIn";
import { ToolBar } from "./ToolBar";
import { usePageBar } from "./usePageBar";
import { usePageCall } from "./usePageCall";
import { usePageDictation } from "./usePageDictation";
import { usePageOpen } from "./usePageOpen";
import { type FailedStart, usePageRecorder } from "./usePageRecorder";
import { usePageRoom } from "./usePageRoom";

export type ToolViewHandle = { goBack: () => boolean; putKeyboardAway: () => void };

const BLUR_SCRIPT = "document.activeElement && document.activeElement.blur && document.activeElement.blur();true;";

const EARLY_SCRIPTS = [
  SystemBar ? PAGE_BAR_SCRIPT : "",
  Platform.OS === "ios" ? PAGE_EDGES_SCRIPT : "",
].join("");

const DICTATION_SCRIPT = pageDictationScript(Platform.OS === "android" ? "android" : "ios");

type ToolViewProps = {
  ref?: Ref<ToolViewHandle>;
  tool: ToolId;
  url: string | null;
  visit: number;
  shown: boolean;
  settled: boolean;
  barHeight: SharedValue<number>;
  typing: boolean;
  top: number;
  foot: number;
  color: string;
  entered: boolean;
  onEntered: (tool: ToolId) => void;
  onReady: (tool: ToolId) => void;
  onDropped: (tool: ToolId) => void;
  onPage: (tool: ToolId, page: PageReport) => void;
  onBackground: (tool: ToolId, color: string) => void;
  onOpenTool: (tool: ToolId, url: string) => void;
  onHiveLink: (url: string) => void;
  onPageHold: () => void;
  onDemo: () => void;
  onRecord?: () => void;
  failedStart: FailedStart | null;
  onFailedStartTold: () => void;
  onRecorderTaken?: (taken: boolean) => void;
};

type Status = "web" | "entering" | "sign-in" | "refused" | "unavailable" | "failed";

const PAINT_LIMIT_MS = 4000;
const ENTRY_PAUSE_MS = 30_000;

export function ToolView({
  ref,
  tool,
  url: address,
  visit,
  shown,
  settled,
  barHeight,
  typing,
  top,
  foot,
  color,
  entered,
  onEntered,
  onReady,
  onDropped,
  onPage,
  onBackground,
  onOpenTool,
  onHiveLink,
  onPageHold,
  onDemo,
  onRecord,
  failedStart,
  onFailedStartTold,
  onRecorderTaken,
}: ToolViewProps) {
  const { ready, person, enter } = useAccount();
  const web = useRef<BrowserHandle>(null);
  const {
    loaded: { url, turn },
    leave: leavePage,
    follow: followOpening,
  } = usePageOpen(web, { url: address ? homeOf(tool, address) : null, visit }, () =>
    filesWaiting(tool),
  );
  const connect = useRef<HiveConnectHandle>(null);
  const canGoBack = useRef(false);
  const lastPage = useRef(url);
  const lastEntry = useRef(-ENTRY_PAUSE_MS);
  const fallback = useRef<ReturnType<typeof setTimeout>>(undefined);
  const askedHiveKey = useRef(false);
  const hashToPut = useRef("");
  const [outside, setOutside] = useState(ready && !entered && needsAccount(tool));
  const [status, setStatus] = useState<Status>("web");
  const [entry, setEntry] = useState<{ url: string; source: Entry } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [whole, setWhole] = useState(false);
  const [plainKeyboard, setPlainKeyboard] = useState(true);
  const { name } = TOOLS[tool];
  const record = tool === "zumzum" ? onRecord : undefined;
  const pageOpen = status === "web" && !outside;
  const look = isLight(color) ? "light" : "dark";
  const edged = whole && pageOpen;
  const {
    bar,
    up,
    height,
    follow: followBar,
    choose,
    measure,
  } = usePageBar(web, { open: pageOpen, foot });
  const spaced = {
    paddingTop: edged ? 0 : top,
    paddingBottom: edged || bar || typing ? 0 : foot,
  };
  const followRecorder = usePageRecorder(
    web,
    { open: pageOpen, shown, failed: failedStart, onTold: onFailedStartTold },
    record && onRecorderTaken,
  );
  const trials = hiveCalls !== null && tool === "hive";
  const calls = toolCalls !== null && tool !== "hive";
  const followCall = usePageCall(web, tool, calls && pageOpen);
  const rooms = roomCard !== null && tool === "revoada";
  const followRoom = usePageRoom(web, rooms && pageOpen);
  const dictates = dictation !== null && tool === "zumzum";
  const followDictation = usePageDictation(web, { open: dictates && pageOpen, shown });

  useImperativeHandle(ref, () => ({
    goBack: () => {
      if (!url) {
        return connect.current?.goBack() ?? false;
      }
      if (status === "web" && canGoBack.current) {
        web.current?.goBack();
        return true;
      }
      return false;
    },
    putKeyboardAway: () => web.current?.injectJavaScript(BLUR_SCRIPT),
  }));

  useEffect(() => () => clearTimeout(fallback.current), []);

  useEffect(() => {
    if (!settled || height === 0) {
      return;
    }
    barHeight.set(height);
    return () => barHeight.set(0);
  }, [barHeight, height, settled]);

  const settle = useCallback(
    (next: Status) => {
      if (next === "sign-in" || next === "refused") {
        keepTalks(tool, []);
      }
      setStatus(next);
      onBackground(tool, colors.bar);
      onReady(tool);
    },
    [onBackground, onReady, tool],
  );

  const open = useCallback(
    (source: Entry | null, current: string) => {
      if (!source) {
        settle("sign-in");
        return;
      }
      lastEntry.current = Date.now();
      hashToPut.current = hashAfter(source);
      setEntry({ url: current, source });
      setAttempt((count) => count + 1);
      setOutside(false);
      setStatus("web");
      onEntered(tool);
    },
    [onEntered, settle, tool],
  );

  useEffect(() => {
    if (!outside || !url) {
      return;
    }
    let dropped = false;
    enter(tool, url).then(
      (source) => {
        if (!dropped) {
          open(source, url);
        }
      },
      () => {
        if (!dropped) {
          settle("failed");
        }
      },
    );
    return () => {
      dropped = true;
    };
  }, [enter, open, outside, settle, tool, url]);

  const enterAgain = () => {
    if (!url) {
      return;
    }
    setStatus("entering");
    enter(tool, lastPage.current ?? url).then(
      (source) => open(source, url),
      () => settle("failed"),
    );
  };

  const justEntered = () => Date.now() - lastEntry.current < ENTRY_PAUSE_MS;

  const handleSignedOut = () => {
    if (!ready) {
      settle("unavailable");
    } else if (justEntered()) {
      settle("refused");
    } else {
      enterAgain();
    }
  };

  const drop = () => onDropped(tool);

  const retry = () => {
    if (outside) {
      enterAgain();
      return;
    }
    setStatus("web");
    setAttempt((count) => count + 1);
  };

  if (!url) {
    return (
      <View
        style={[styles.fill, spaced]}
        onLayout={() => {
          onBackground(tool, colors.bar);
          onReady(tool);
        }}
      >
        <HiveConnect ref={connect} shown={shown} onConnect={onHiveLink} />
      </View>
    );
  }

  const source = entry?.url === url ? entry.source : { uri: url };

  const follow = (target: string): boolean => {
    const destination = destinationFor(target, tool, new URL(source.uri).host);
    switch (destination.kind) {
      case "stay":
        return true;
      case "login":
        handleSignedOut();
        return false;
      case "tool":
        onOpenTool(destination.tool, target);
        return false;
      case "external":
        Linking.openURL(target).catch(() => undefined);
        return false;
    }
  };

  const handlePage = (page: PageReport) => {
    if (isBlockedByAccess(page)) {
      settle("failed");
      return;
    }
    if (ready && isLoginPage(tool, page.url)) {
      if (!justEntered()) {
        enterAgain();
        return;
      }
    } else {
      lastPage.current = page.url;
    }
    onPage(tool, page);
    if (page.painted) {
      if (hashToPut.current) {
        web.current?.injectJavaScript(putHashScript(hashToPut.current));
        hashToPut.current = "";
      }
      onReady(tool);
    }
  };

  const handleHive = (data: string, host: string) => {
    const message = readHiveMessage(data);
    if (message?.type === "hive-app-ready") {
      if (!askedHiveKey.current && needsHiveKey(host, message.audience)) {
        askedHiveKey.current = true;
        web.current?.injectJavaScript(ASK_HIVE_CODE_SCRIPT);
      }
    } else if (message && askedHiveKey.current) {
      void takeHiveKey(host, message.code);
    }
  };

  const handleShare = (data: string, from: string): boolean => {
    const event = shareEventOf(data);
    if (!event || !isSameHost(from, source.uri)) {
      return false;
    }
    void giveShared(tool, event, (script) => web.current?.injectJavaScript(script));
    return true;
  };

  const handleOpening = (data: string, from: string): boolean =>
    isSameHost(from, source.uri) && followOpening(data);

  const handleTalks = (data: string, from: string): boolean => {
    const talks = readTalks(data);
    if (!talks || !isSameHost(from, source.uri)) {
      return false;
    }
    keepTalks(tool, talks);
    return true;
  };

  const handlePolen = (data: string) => {
    const widget = readNewWidget(data);
    if (widget && addToHome(widget)) {
      web.current?.injectJavaScript(widgetAddingScript(widget));
    }
  };

  const handleBar = (data: string, from: string): boolean => {
    const request = readBarRequest(data);
    if (!request || (request.do !== "arrive" && !isSameHost(from, source.uri))) {
      return false;
    }
    followBar(request);
    return true;
  };

  const handleRecorder = (data: string, from: string): boolean => {
    const request = readRecorderRequest(data);
    if (!request || (request.do !== "arrive" && !isSameHost(from, source.uri))) {
      return false;
    }
    followRecorder(request);
    return true;
  };

  const handleCall = (data: string, from: string): boolean => {
    const request = readCallRequest(data, from);
    if (!request || (request.do !== "arrive" && !isSameHost(from, source.uri))) {
      return false;
    }
    followCall(request);
    return true;
  };

  const handleTrial = (data: string, from: string): boolean => {
    const ask = readTrialRequest(data);
    if (ask === null || !isSameHost(from, source.uri)) {
      return false;
    }
    void tryCall()
      .then((hears) => (hears ? "rings" : "deaf"))
      .catch(() => "failed" as const)
      .then((heard) => web.current?.injectJavaScript(answeringTrial(ask, heard)));
    return true;
  };

  const handleRoom = (data: string, from: string): boolean => {
    const request = readRoomRequest(data);
    if (!request || (request.do !== "arrive" && !isSameHost(from, source.uri))) {
      return false;
    }
    followRoom(request);
    return true;
  };

  const handleDictation = (data: string, from: string): boolean => {
    const request = readDictationRequest(data);
    if (!request || !isSameHost(from, source.uri)) {
      return false;
    }
    followDictation(request);
    return true;
  };

  return (
    <View style={[styles.fill, spaced]}>
      <View style={styles.fill}>
        {outside || status === "entering" ? null : (
          <InsetShield style={styles.fill}>
            <KeyboardLook style={styles.fill} look={look}>
              <Browser
                key={`${turn}-${attempt}`}
                ref={web}
                source={source}
                style={styles.web}
                containerStyle={styles.web}
                applicationNameForUserAgent={company.userAgent}
                sharedCookiesEnabled
                thirdPartyCookiesEnabled
                domStorageEnabled
                allowsBackForwardNavigationGestures
                allowsInlineMediaPlayback
                mediaPlaybackRequiresUserAction={false}
                mediaCapturePermissionGrantType="grantIfSameHostElsePrompt"
                contentInsetAdjustmentBehavior="never"
                keyboardDisplayRequiresUserAction={false}
                hideKeyboardAccessoryView={plainKeyboard}
                setSupportMultipleWindows={false}
                webviewDebuggingEnabled={__DEV__}
                injectedJavaScriptBeforeContentLoaded={
                  dictates ? EARLY_SCRIPTS + DICTATION_SCRIPT : EARLY_SCRIPTS
                }
                injectedJavaScript={[
                  PAGE_HOLD_SCRIPT,
                  PAGE_HAPTIC_SCRIPT,
                  PAGE_KEYBOARD_SCRIPT,
                  Platform.OS === "ios" ? KEYBOARD_AWAY_SCRIPT : "",
                  calls ? PAGE_CALL_SCRIPT : "",
                  rooms ? PAGE_ROOM_SCRIPT : "",
                  trials ? PAGE_TRIAL_SCRIPT : "",
                  record ? PAGE_RECORDER_SCRIPT + RECORD_BUTTON_SCRIPT : "",
                  reportPageScript(tool),
                ].join("")}
                originWhitelist={["*"]}
                onShouldStartLoadWithRequest={(request) =>
                  request.isTopFrame === false || follow(request.url)
                }
                onNavigationStateChange={(state) => {
                  canGoBack.current = state.canGoBack;
                }}
                onMessage={(event) => {
                  const { data, url: from } = event.nativeEvent;
                  const page = readPageReport(data);
                  const touch = readPageTouch(data);
                  const keyboard = readKeyboardRequest(data);
                  const edges = readEdgesRequest(data);
                  if (page) {
                    handlePage(page);
                  } else if (touch) {
                    feel(touch);
                  } else if (keyboard) {
                    setPlainKeyboard(keyboard.plain);
                  } else if (edges) {
                    setWhole(edges.whole);
                  } else if (isPageHold(data)) {
                    onPageHold();
                  } else if (
                    handleBar(data, from) ||
                    handleShare(data, from) ||
                    handleOpening(data, from) ||
                    handleTalks(data, from)
                  ) {
                    return;
                  } else if (trials && handleTrial(data, from)) {
                    return;
                  } else if (tool === "hive") {
                    handleHive(data, new URL(source.uri).host);
                  } else if (calls && handleCall(data, from)) {
                    return;
                  } else if (rooms && handleRoom(data, from)) {
                    return;
                  } else if (dictates && handleDictation(data, from)) {
                    return;
                  } else if (record && handleRecorder(data, from)) {
                    return;
                  } else if (record && isRecordRequest(data)) {
                    record();
                  } else if (tool === "polen") {
                    handlePolen(data);
                  }
                }}
                onLoadStart={leavePage}
                onLoadEnd={() => {
                  fallback.current = setTimeout(() => onReady(tool), PAINT_LIMIT_MS);
                }}
                onHttpError={(event) => {
                  const { statusCode } = event.nativeEvent;
                  if (statusCode === 401 && needsAccount(tool)) {
                    handleSignedOut();
                  } else if (isDoorClosed(source, statusCode) && justEntered()) {
                    settle("unavailable");
                  }
                }}
                onError={() => settle("failed")}
                onRenderProcessGone={shown ? retry : drop}
                onContentProcessDidTerminate={shown ? () => web.current?.reload() : drop}
              />
            </KeyboardLook>
          </InsetShield>
        )}
        {status === "failed" ? (
          <Notice
            icon={<ToolIcon tool={tool} size={64} />}
            title={`Não deu para abrir: ${name}`}
            body={`Confira a internet e a VPN da ${company.name} neste celular e tente de novo.`}
            action="Tentar de novo"
            onAction={retry}
            other={person ? undefined : { label: "Ver demonstração", onPress: onDemo }}
          />
        ) : null}
        {status === "sign-in" ? <SignIn tool={tool} onSignedIn={enterAgain} onDemo={onDemo} /> : null}
        {status === "refused" ? (
          <Notice
            icon={<ToolIcon tool={tool} size={64} />}
            title={`Sua conta não entrou: ${name}`}
            body={
              person
                ? `A ferramenta não abriu para ${person.email}. Peça acesso a quem cuida dela.`
                : "Peça acesso a quem cuida desta ferramenta."
            }
            action="Tentar de novo"
            onAction={enterAgain}
          />
        ) : null}
        {status === "unavailable" ? (
          <Notice
            icon={<ToolIcon tool={tool} size={64} />}
            title={`O login do app ainda não abre: ${name}`}
            body="Por enquanto, use esta ferramenta pelo navegador do celular."
            action="Abrir no navegador"
            onAction={() => void Linking.openURL(url).catch(() => undefined)}
          />
        ) : null}
      </View>
      {bar && settled ? (
        <ToolBar
          bar={bar}
          up={up}
          look={look}
          onChoose={choose}
          onCover={measure}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  web: { flex: 1, backgroundColor: "transparent" },
});
