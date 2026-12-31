import { type EventSubscription, requireNativeModule, requireNativeView } from "expo";
import type { ComponentType } from "react";
import type { ViewProps } from "react-native";

type AppLockEvents = {
  onAway: () => void;
  onBack: (event: { errand: boolean }) => void;
};

type AppLockModule = {
  addListener: <Event extends keyof AppLockEvents>(
    event: Event,
    listener: AppLockEvents[Event],
  ) => EventSubscription;
  stretch: (pin: string, salt: string, rounds: number) => Promise<string>;
  lift: () => Promise<void>;
  bringBack: () => Promise<void>;
};

export const appLock = requireNativeModule<AppLockModule>("AppLock");

export const Curtain: ComponentType<ViewProps> = requireNativeView<ViewProps>("AppLock");
