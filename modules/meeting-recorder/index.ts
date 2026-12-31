import { type EventSubscription, requireNativeModule } from "expo";
import { PermissionsAndroid, Platform } from "react-native";

export type RecorderState = "recording" | "paused" | "stopped";

export type RecorderStatus = {
  id: string;
  mime: string;
  startedAt: number;
  state: RecorderState;
  recordedMs: number;
  runningSince: number | null;
  muted: boolean;
  failure: "could-not-start" | "interrupted" | null;
};

export type DeliveryStep = "sending" | "sent" | "held";

type RecorderEvents = "onChange" | "onTick";

type MeetingRecorderModule = {
  isSupported: () => boolean;
  status: () => RecorderStatus | null;
  level: () => number;
  start: (id: string) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  stop: () => Promise<void>;
  release: () => Promise<void>;
  read: (id: string, offset: number, length: number) => Promise<Uint8Array>;
  remove: (id: string) => Promise<void>;
  tell?: (id: string, step: DeliveryStep, sentBytes: number) => Promise<void>;
  requestPermission: () => Promise<boolean>;
  addListener: (
    event: RecorderEvents,
    listener: (status: RecorderStatus) => void,
  ) => EventSubscription;
};

const MeetingRecorder = requireNativeModule<MeetingRecorderModule>("MeetingRecorder");

async function requestAndroidPermission(): Promise<boolean> {
  const { RECORD_AUDIO, POST_NOTIFICATIONS } = PermissionsAndroid.PERMISSIONS;
  const wanted = Number(Platform.Version) >= 33 ? [RECORD_AUDIO, POST_NOTIFICATIONS] : [RECORD_AUDIO];
  const answers = await PermissionsAndroid.requestMultiple(wanted);
  return answers[RECORD_AUDIO] === PermissionsAndroid.RESULTS.GRANTED;
}

export const recorder = {
  isSupported: () => MeetingRecorder.isSupported(),
  status: () => MeetingRecorder.status(),
  level: () => MeetingRecorder.level(),
  start: (id: string) => MeetingRecorder.start(id),
  pause: () => MeetingRecorder.pause(),
  resume: () => MeetingRecorder.resume(),
  stop: () => MeetingRecorder.stop(),
  release: () => MeetingRecorder.release(),
  read: (id: string, offset: number, length: number) => MeetingRecorder.read(id, offset, length),
  remove: (id: string) => MeetingRecorder.remove(id),
  tell: (id: string, step: DeliveryStep, sentBytes = 0) => {
    MeetingRecorder.tell?.(id, step, sentBytes).catch(() => undefined);
  },
  requestPermission: () =>
    Platform.OS === "android" ? requestAndroidPermission() : MeetingRecorder.requestPermission(),
  onChange: (listener: (status: RecorderStatus) => void) =>
    MeetingRecorder.addListener("onChange", listener),
  onTick: (listener: (status: RecorderStatus) => void) =>
    MeetingRecorder.addListener("onTick", listener),
};
