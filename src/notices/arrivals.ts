import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { hiveReplies } from "../../modules/hive-replies";
import { type NoticeTarget, readTarget } from "./notice";

function cameFromService({ trigger }: Notifications.NotificationRequest): boolean {
  return trigger !== null && "type" in trigger && trigger.type === "push";
}

async function show(
  { content }: Notifications.NotificationRequest,
  target: NoticeTarget,
): Promise<void> {
  const { id, ticket, quiet } = content.data ?? {};
  if (target.tool === "hive" && typeof id === "string") {
    const asked = await hiveReplies?.show?.({ id, url: target.url }).catch(() => false);
    if (asked) {
      return;
    }
  }
  if (typeof ticket === "string") {
    const shown = await hiveReplies
      ?.showTool?.({
        title: content.title ?? "",
        message: content.body ?? "",
        body: JSON.stringify(content.data),
      })
      .catch(() => false);
    if (shown || quiet === true) {
      return;
    }
  }
  await Notifications.scheduleNotificationAsync({
    content: { title: content.title, body: content.body, data: { ...target } },
    trigger: { channelId: target.tool },
  });
}

export function onNoticeArrival(land: (target: NoticeTarget) => void): () => void {
  const arrivals = Notifications.addNotificationReceivedListener(({ request }) => {
    const target = cameFromService(request) ? readTarget(request.content.data) : null;
    if (!target) {
      return;
    }
    land(target);
    if (Platform.OS === "android") {
      show(request, target).catch(() => undefined);
    }
  });
  return () => arrivals.remove();
}
