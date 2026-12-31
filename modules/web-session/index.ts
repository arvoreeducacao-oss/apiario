import { requireNativeModule } from "expo";

type WebSessionModule = { clear: () => Promise<void> };

const WebSession = requireNativeModule<WebSessionModule>("WebSession");

export function clearWebSession(): Promise<void> {
  return WebSession.clear();
}
