import { requireOptionalNativeModule } from "expo";

type GoogleCredentialModule = {
  choose: (serverClientId: string, nonce: string) => Promise<string>;
  renew: (serverClientId: string, nonce: string) => Promise<string>;
  forget: () => Promise<void>;
};

export const googleCredential =
  requireOptionalNativeModule<GoogleCredentialModule>("GoogleCredential");
