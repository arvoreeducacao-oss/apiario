import * as Haptics from "expo-haptics";

let enabled = true;

export function setVibration(value: boolean): void {
  enabled = value;
}

function run(feedback: () => Promise<void>): void {
  if (enabled) {
    feedback().catch(() => undefined);
  }
}

export function vibrateTap(): void {
  run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

export function vibrateHold(): void {
  run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
}

export function vibrateSelection(): void {
  run(() => Haptics.selectionAsync());
}

export function vibrateWrong(): void {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
}

export function vibrateDone(): void {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}
