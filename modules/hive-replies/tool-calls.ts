import { type EventSubscription, requireOptionalNativeModule } from "expo";
import { PermissionsAndroid, Platform } from "react-native";

export type ToolCallState =
  | "arriving"
  | "connecting"
  | "ringing"
  | "answered"
  | "returning"
  | "ended";

export type ToolCall = {
  id: string;
  tool: string;
  title: string;
  subtitle: string;
  url?: string;
  arrived: boolean;
  state: ToolCallState;
  callSid?: string;
  startedAt?: number;
  endedAt?: number;
  muted: boolean;
  speaker: boolean;
  weak: boolean;
  ended?: "hungUp" | "declined" | "noAnswer" | "taken" | "gone" | "microphone" | "failed";
  code?: number;
  shown?: Record<string, unknown>;
};

export type ToolCallLine =
  | { kind: "twilio"; token: string; params: Record<string, string> }
  | { kind: "socket"; url: string; token: string };

type ToolCallsModule = {
  isSupported?: () => boolean;
  current: () => Promise<ToolCall | null>;
  place: (
    tool: string,
    id: string,
    title: string,
    subtitle: string,
    line: ToolCallLine,
  ) => Promise<"placed" | "busy" | "microphone">;
  hangUp: () => Promise<void>;
  mute: (muted: boolean) => Promise<void>;
  speaker: (on: boolean) => Promise<void>;
  press: (digits: string) => Promise<void>;
  send: (message: Record<string, unknown>) => Promise<void>;
  addListener: (
    event: "onToolCall",
    listener: (told: { call: ToolCall | null }) => void,
  ) => EventSubscription;
};

const ToolCalls = requireOptionalNativeModule<ToolCallsModule>("ToolCalls");

export const toolCalls = ToolCalls?.isSupported?.() === false ? null : ToolCalls;

export async function askForMicrophone(): Promise<void> {
  if (Platform.OS === "android") {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  }
}
