import { type RefObject, useEffect, useRef } from "react";

import { roomCard } from "../../modules/room-card";
import type { BrowserHandle } from "./Browser";
import { askingControl, faceOf, type RoomRequest } from "./pageRoom";

export function usePageRoom(
  web: RefObject<BrowserHandle | null>,
  open: boolean,
): (request: RoomRequest) => void {
  const room = useRef<string | null>(null);

  useEffect(() => {
    if (!open || !roomCard) {
      return;
    }
    const controls = roomCard.addListener("onRoomControl", (asked) => {
      if (asked.room === room.current) {
        web.current?.injectJavaScript(askingControl(asked.control));
      }
    });
    return () => {
      controls.remove();
      leave(room);
    };
  }, [open, web]);

  return (request: RoomRequest) => {
    if (request.do !== "show") {
      leave(room);
      return;
    }
    room.current ??= Date.now().toString(36);
    void roomCard?.show(room.current, faceOf(request.room)).catch(() => undefined);
  };
}

function leave(room: RefObject<string | null>): void {
  if (room.current !== null) {
    void roomCard?.end(room.current).catch(() => undefined);
    room.current = null;
  }
}
