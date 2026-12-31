import * as LocalAuthentication from "expo-local-authentication";
import { AppState } from "react-native";

import { appLock } from "../../modules/app-lock";
import { leavePhone } from "./leavePhone";
import { isEasyPin, isPin } from "./pin";
import {
  type Attempt,
  forgetPin,
  type Protection,
  readProtection,
  savePin,
  spendTries,
  tryPin,
} from "./pinStore";

export type LockStatus = "loading" | "new" | "locked" | "open" | "erasing";

export type LockView = {
  status: LockStatus;
  entered: boolean;
  changing: boolean;
  erased: boolean;
};

export type CreateOutcome = "saved" | "not-confirmed" | "no-phone-lock" | "failed";

const RETRY_MS = 1000;
const MOST_READS = 5;

const listeners = new Set<() => void>();
let view: LockView = { status: "loading", entered: false, changing: false, erased: false };
let pardonable = false;
let prepared: Promise<void> | null = null;

function show(next: Partial<LockView>): void {
  view = { ...view, ...next };
  for (const listener of listeners) {
    listener();
  }
}

export function currentLock(): LockView {
  return view;
}

export function subscribeToLock(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function open(): void {
  void appLock.bringBack();
  show({ status: "open", entered: true, erased: false });
}

function lock(): void {
  if (view.status === "open") {
    show({ status: "locked", changing: false });
  }
}

function handleAway(): void {
  pardonable = view.status === "open" && !view.changing;
  lock();
}

function handleBack({ errand }: { errand: boolean }): void {
  const pardoned = errand && pardonable && view.status === "locked";
  pardonable = false;
  if (pardoned) {
    open();
  } else {
    lock();
  }
  if (errand) {
    requestAnimationFrame(() => requestAnimationFrame(() => void appLock.lift()));
  }
}

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, RETRY_MS));

async function erase(): Promise<void> {
  if (view.status === "erasing") {
    return;
  }
  show({ status: "erasing", entered: false, changing: false });
  await spendTries().catch(() => undefined);
  for (;;) {
    try {
      await leavePhone();
      await forgetPin();
      break;
    } catch {
      await pause();
    }
  }
  show({ status: "new", erased: true });
}

async function findProtection(): Promise<Protection> {
  let failures = 0;
  while (failures < MOST_READS) {
    try {
      return await readProtection();
    } catch {
      failures += AppState.currentState === "active" ? 1 : 0;
      await pause();
    }
  }
  return "over";
}

export function prepareLock(): Promise<void> {
  prepared ??= (async () => {
    appLock.addListener("onAway", handleAway);
    appLock.addListener("onBack", handleBack);
    const protection = await findProtection();
    if (protection === "over") {
      await erase();
      return;
    }
    show({ status: protection === "pin" ? "locked" : "new" });
  })();
  return prepared;
}

export async function unlock(pin: string): Promise<Attempt> {
  const attempt = await tryPin(pin);
  if (attempt.kind === "over") {
    await erase();
  } else if (attempt.kind === "right" && view.status === "locked") {
    open();
  }
  return attempt;
}

export function forgotPin(): Promise<void> {
  return erase();
}

export async function hasPhoneLock(): Promise<boolean> {
  const level = await LocalAuthentication.getEnrolledLevelAsync();
  return level !== LocalAuthentication.SecurityLevel.NONE;
}

export async function createPin(pin: string): Promise<CreateOutcome> {
  if (view.status !== "new" || !isPin(pin) || isEasyPin(pin)) {
    return "failed";
  }
  try {
    if (!(await hasPhoneLock())) {
      return "no-phone-lock";
    }
    const { success } = await LocalAuthentication.authenticateAsync({
      promptMessage: "Confirme que é você",
      cancelLabel: "Cancelar",
      fallbackLabel: "Usar a senha do celular",
    });
    if (!success) {
      return "not-confirmed";
    }
    await savePin(pin);
  } catch {
    return "failed";
  }
  open();
  return "saved";
}

export function startChange(): void {
  show({ changing: view.status === "open" });
}

export function endChange(): void {
  show({ changing: false });
}

export async function checkForChange(pin: string): Promise<Attempt> {
  const attempt = await tryPin(pin);
  if (attempt.kind === "over") {
    await erase();
  }
  return attempt;
}

export async function changePin(current: string, next: string): Promise<boolean> {
  if (view.status !== "open" || !isPin(next) || isEasyPin(next)) {
    return false;
  }
  if ((await tryPin(current)).kind !== "right") {
    return false;
  }
  await savePin(next);
  endChange();
  return true;
}
