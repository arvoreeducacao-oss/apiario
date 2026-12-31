import * as Notifications from "expo-notifications";

import { type NoticeTarget, readOpens, readTarget } from "./notice";

function pageOf({
  actionIdentifier,
  notification,
}: Notifications.NotificationResponse): NoticeTarget | null {
  const { data } = notification.request.content;
  return actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER
    ? readTarget(data)
    : readOpens(data, actionIdentifier);
}

export function openedByNotice(): boolean {
  const response = Notifications.getLastNotificationResponse();
  return response !== null && pageOf(response) !== null;
}

export function onNoticeTap(open: (target: NoticeTarget) => void): () => void {
  let last: string | null = null;

  const follow = (response: Notifications.NotificationResponse | null) => {
    const target = response && pageOf(response);
    if (!target || response.notification.request.identifier === last) {
      return;
    }
    last = response.notification.request.identifier;
    Notifications.clearLastNotificationResponse();
    open(target);
  };

  const early = setTimeout(() => follow(Notifications.getLastNotificationResponse()), 0);
  const taps = Notifications.addNotificationResponseReceivedListener(follow);
  return () => {
    clearTimeout(early);
    taps.remove();
  };
}
