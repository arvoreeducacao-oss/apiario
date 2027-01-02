import { requireOptionalNativeModule } from "expo";

export type DictationState = {
  microphone: "granted" | "denied" | "undetermined";
  keyboard: boolean;
  openAccess: boolean;
  signedIn: boolean;
};

type DictationModule = {
  state: () => DictationState;
  allowMicrophone: () => Promise<boolean>;
  save: (site: string, token: string) => void;
  clear: () => void;
  showDemo: (on: boolean) => void;
  openKeyboards?: () => void;
};

export const dictation = requireOptionalNativeModule<DictationModule>("Dictation");
