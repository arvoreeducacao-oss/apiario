import * as Notifications from "expo-notifications";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";

import { useAccount } from "@/account/AccountProvider";
import type { ChangePreferences, Preferences } from "@/settings/preferences";
import type { ToolId } from "@/tools/tools";

import { hiveCalls } from "../../modules/hive-replies/calls";
import { toolCards } from "../../modules/hive-replies/tool-cards";
import { onNoticeArrival } from "./arrivals";
import { isNewToken, linkDevice, unlinkDevice } from "./device";
import type { NoticeChoices } from "./notice";
import { type NoticePermission, useNoticePermission } from "./noticePermission";
import { saveChoice } from "./service";

const LINK_AGAIN_MS = 12 * 60 * 60 * 1000;

export type NoticeProblem = "sign-in" | "link" | ToolId;

type Notices = {
  on: boolean;
  permission: NoticePermission;
  problem: NoticeProblem | null;
  turn: (on: boolean) => Promise<void>;
  choose: (tool: ToolId, enabled: boolean) => Promise<void>;
  retry: () => void;
  leave: () => Promise<void>;
};

const NoticesContext = createContext<Notices | null>(null);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

type NoticesProviderProps = {
  preferences: Preferences;
  onPreferences: ChangePreferences;
  onArrived: (tool: ToolId) => void;
  children: ReactNode;
};

export function NoticesProvider({
  preferences,
  onPreferences,
  onArrived,
  children,
}: NoticesProviderProps) {
  const account = useAccount();
  const { permission, ask } = useNoticePermission();
  const [problem, setProblem] = useState<NoticeProblem | null>(null);
  const linkedAt = useRef(-Infinity);

  const email = account.person?.email ?? null;
  const on = preferences.notices && permission === "granted" && email !== null;

  const keepChoices = useCallback(
    (choices: NoticeChoices) =>
      onPreferences((current) => ({
        ...current,
        noticesByTool: { ...current.noticesByTool, ...choices },
      })),
    [onPreferences],
  );

  const link = useCallback(
    () =>
      linkDevice().then(
        (choices) => {
          linkedAt.current = Date.now();
          keepChoices(choices);
          setProblem((current) => (current === "link" ? null : current));
        },
        () => {
          linkedAt.current = -Infinity;
          setProblem("link");
        },
      ),
    [keepChoices],
  );

  useEffect(() => {
    if (!on) {
      return;
    }
    void link();
    const token = Notifications.addPushTokenListener(({ data }) => {
      isNewToken(String(data)).then((isNew) => (isNew ? link() : undefined));
    });
    const callToken = hiveCalls?.addListener("onCallToken", () => void link());
    const cardToken = toolCards?.addListener("onCardToken", () => void link());
    const state = AppState.addEventListener("change", (next) => {
      if (next === "active" && Date.now() - linkedAt.current > LINK_AGAIN_MS) {
        void link();
      }
    });
    return () => {
      token.remove();
      callToken?.remove();
      cardToken?.remove();
      state.remove();
    };
  }, [email, link, on]);

  const arrive = useEffectEvent(onArrived);

  useEffect(() => onNoticeArrival(({ tool }) => arrive(tool)), []);

  const { person, signIn } = account;

  const turn = useCallback(
    async (wanted: boolean) => {
      setProblem(null);
      if (!wanted) {
        onPreferences((current) => ({ ...current, notices: false }));
        await unlinkDevice();
        return;
      }
      if (!person) {
        const result = await signIn();
        if (result !== "in") {
          setProblem(result === "canceled" ? null : "sign-in");
          return;
        }
      }
      if (permission !== "granted" && (await ask()) !== "granted") {
        return;
      }
      onPreferences((current) => ({ ...current, notices: true }));
    },
    [ask, onPreferences, permission, person, signIn],
  );

  const choose = useCallback(
    async (tool: ToolId, enabled: boolean) => {
      setProblem((current) => (current === tool ? null : current));
      keepChoices({ [tool]: enabled });
      try {
        await saveChoice(tool, enabled);
      } catch {
        keepChoices({ [tool]: !enabled });
        setProblem(tool);
      }
    },
    [keepChoices],
  );

  const wantsNotices = preferences.notices;

  const leave = useCallback(async () => {
    setProblem(null);
    if (wantsNotices) {
      await unlinkDevice();
    }
  }, [wantsNotices]);

  const notices = useMemo<Notices>(
    () => ({
      on,
      permission,
      problem,
      turn,
      choose,
      retry: () => void (problem === "sign-in" ? turn(true) : link()),
      leave,
    }),
    [choose, leave, link, on, permission, problem, turn],
  );

  return <NoticesContext value={notices}>{children}</NoticesContext>;
}

export function useNotices(): Notices {
  const notices = useContext(NoticesContext);
  if (!notices) {
    throw new Error("useNotices needs a NoticesProvider");
  }
  return notices;
}
