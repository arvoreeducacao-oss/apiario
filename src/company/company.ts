import Constants from "expo-constants";

export type SignInDoor = { path: string; returnField: string; loginPage?: string };

export type CompanyTool = {
  id: string;
  url?: string;
  otherHosts?: readonly string[];
  name?: string;
  color?: string;
  background?: string;
  signIn?: SignInDoor;
};

export type Company = {
  name: string;
  userAgent: string;
  signIn: {
    domains: readonly string[];
    google?: { android: string; ios: string };
  };
  notices: string;
  hives: string;
  privacyPage: string;
  tools: readonly CompanyTool[];
};

export const company = Constants.expoConfig?.extra?.company as Company;
