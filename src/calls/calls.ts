import { type HiveCall, hiveCalls } from "../../modules/hive-replies/calls";

let call: HiveCall | null = null;
const listeners = new Set<() => void>();

function take(next: HiveCall | null): void {
  call = next;
  listeners.forEach((listener) => listener());
}

hiveCalls?.addListener("onCall", (told) => take(told.call ?? null));
hiveCalls?.current().then(
  (now) => (now && !call ? take(now) : undefined),
  () => undefined,
);

export const currentCall = (): HiveCall | null => call;

export function subscribeToCall(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const REHEARSAL =
  "Esta é uma ligação de teste. Fale alguma coisa, e eu repito o que ouvi.";

export async function tryCall(): Promise<boolean> {
  if (!hiveCalls) {
    return false;
  }
  const hears = await hiveCalls.allow();
  void hiveCalls.rehearse("Apiário", REHEARSAL).catch(() => undefined);
  return hears;
}
