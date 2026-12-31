import { type EventSubscription, requireOptionalNativeModule } from "expo";

export type RoomControl = "microphone" | "leave";

export type RoomFace = {
  title: string;
  people: string;
  since: number;
  muted: boolean;
  connected: boolean;
};

type RoomCardModule = {
  show: (id: string, face: RoomFace) => Promise<void>;
  end: (id: string) => Promise<void>;
  addListener: (
    event: "onRoomControl",
    listener: (asked: { room: string; control: RoomControl }) => void,
  ) => EventSubscription;
};

export const roomCard = requireOptionalNativeModule<RoomCardModule>("RoomCard");
