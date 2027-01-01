import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { TOOLS, TOOL_ORDER } from "@/tools/tools";

import { hiveReplies } from "../../modules/hive-replies";
import { hiveCalls } from "../../modules/hive-replies/calls";
import { toolCalls } from "../../modules/hive-replies/tool-calls";
import { toolCards } from "../../modules/hive-replies/tool-cards";
import type { NoticeChoices } from "./notice";
import { forgetDevice, saveDevice } from "./service";

const PUSH_TOKEN = "notices-push-token";

let turn: Promise<unknown> = Promise.resolve();
let current: string | null = null;

function inTurn<Result>(task: () => Promise<Result>): Promise<Result> {
  const result = turn.then(task, task);
  turn = result.catch(() => undefined);
  return result;
}

function linkedToken(): Promise<string | null> {
  return SecureStore.getItemAsync(PUSH_TOKEN).catch(() => null);
}

export async function createChannels(): Promise<void> {
  if (Platform.OS !== "android") {
    return;
  }
  await Promise.all(
    TOOL_ORDER.map((tool) =>
      Notifications.setNotificationChannelAsync(tool, {
        name: TOOLS[tool].name,
        importance: AndroidImportance.HIGH,
        lightColor: TOOLS[tool].tone.trace,
      }),
    ),
  );
}

export function linkDevice(): Promise<NoticeChoices> {
  return inTurn(async () => {
    await createChannels();
    const { data } = await Notifications.getDevicePushTokenAsync();
    const pushToken = String(data);
    current = pushToken;
    const previousToken = await linkedToken();
    const callToken = await hiveCalls?.token().catch(() => null);
    const cards = await toolCards?.phone().catch(() => null);
    const choices = await saveDevice({
      pushToken,
      platform: Platform.OS === "ios" ? "ios" : "android",
      readsNotices: hiveReplies !== null,
      ...(Constants.expoConfig?.version ? { appVersion: Constants.expoConfig.version } : {}),
      ...(previousToken && previousToken !== pushToken ? { previousToken } : {}),
      ...(callToken ? { callToken } : {}),
      takesCalls: toolCalls !== null && (Platform.OS === "android" || Boolean(callToken)),
      ...(cards ? { cardToken: cards.token, cardKey: cards.key } : {}),
    });
    await SecureStore.setItemAsync(PUSH_TOKEN, pushToken);
    return choices;
  });
}

export function unlinkDevice(): Promise<void> {
  return inTurn(async () => {
    const pushToken = await linkedToken();
    await Promise.allSettled([
      ...(pushToken ? [forgetDevice(pushToken)] : []),
      Notifications.unregisterForNotificationsAsync(),
      toolCards?.leave(),
    ]);
    current = null;
    await SecureStore.deleteItemAsync(PUSH_TOKEN);
  });
}

export function isNewToken(pushToken: string): Promise<boolean> {
  return inTurn(async () => pushToken !== current);
}
