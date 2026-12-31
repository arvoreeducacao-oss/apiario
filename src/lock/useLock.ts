import { useEffect, useSyncExternalStore } from "react";

import { currentLock, type LockView, prepareLock, subscribeToLock } from "./lock";

export function useLock(): LockView {
  useEffect(() => {
    void prepareLock();
  }, []);
  return useSyncExternalStore(subscribeToLock, currentLock);
}
