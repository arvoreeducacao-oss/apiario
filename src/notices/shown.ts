import * as Notifications from "expo-notifications";

import { type NoticeTarget, readTarget } from "./notice";

export function dismissShown(seen: (target: NoticeTarget) => boolean): void {
  Notifications.getPresentedNotificationsAsync()
    .then((shown) =>
      Promise.all(
        shown.map(({ request }) => {
          const target = readTarget(request.content.data);
          return target && seen(target)
            ? Notifications.dismissNotificationAsync(request.identifier)
            : undefined;
        }),
      ),
    )
    .catch(() => undefined);
}
