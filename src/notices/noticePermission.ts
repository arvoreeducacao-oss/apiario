import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { createChannels } from "./device";

export type NoticePermission = "unknown" | "granted" | "askable" | "blocked";

type PermissionResponse = Awaited<
  ReturnType<typeof Notifications.getPermissionsAsync>
>;

function toPermission({ granted, canAskAgain }: PermissionResponse): NoticePermission {
  if (granted) {
    return "granted";
  }
  return canAskAgain ? "askable" : "blocked";
}

export function useNoticePermission(): {
  permission: NoticePermission;
  ask: () => Promise<NoticePermission>;
} {
  const [permission, setPermission] = useState<NoticePermission>("unknown");

  useEffect(() => {
    const refresh = () => {
      Notifications.getPermissionsAsync()
        .then((response) => setPermission(toPermission(response)))
        .catch(() => undefined);
    };
    refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refresh();
      }
    });
    return () => subscription.remove();
  }, []);

  const ask = useCallback(async () => {
    await createChannels();
    const next = toPermission(await Notifications.requestPermissionsAsync());
    setPermission(next);
    return next;
  }, []);

  return { permission, ask };
}
