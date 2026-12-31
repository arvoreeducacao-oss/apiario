import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";

import { toBase64Url, utf8 } from "@/bytes/bytes";
import { company } from "@/company/company";

import { googleCredential } from "../../modules/google-credential";

export class SignInCanceled extends Error {}

type Tokens = { id_token?: unknown; refresh_token?: unknown };

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REFRESH_TOKEN = "google-refresh-token";
const IOS_CLIENT_SUFFIX = ".apps.googleusercontent.com";

const { google } = company.signIn;
const clientId = (Platform.OS === "ios" ? google?.ios : google?.android) ?? "";

export const signInReady = clientId !== "";

const randomText = () => toBase64Url(Crypto.getRandomBytes(32));

async function askGoogle(fields: Record<string, string>): Promise<string> {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, ...fields }).toString(),
  });
  const tokens = (await response.json()) as Tokens;
  if (!response.ok || typeof tokens.id_token !== "string") {
    throw new Error(`Google answered ${response.status}`);
  }
  if (typeof tokens.refresh_token === "string") {
    await SecureStore.setItemAsync(REFRESH_TOKEN, tokens.refresh_token);
  }
  return tokens.id_token;
}

async function chooseOnApple(): Promise<string> {
  const scheme = `com.googleusercontent.apps.${clientId.replace(IOS_CLIENT_SUFFIX, "")}`;
  const redirectUri = `${scheme}:/oauth2redirect`;
  const verifier = randomText();
  const state = randomText();
  const digest = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, new Uint8Array(utf8(verifier)));
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    code_challenge: toBase64Url(new Uint8Array(digest)),
    code_challenge_method: "S256",
    state,
  });
  const result = await WebBrowser.openAuthSessionAsync(`${AUTHORIZE_URL}?${query}`, redirectUri);
  if (result.type !== "success") {
    throw new SignInCanceled();
  }
  const answer = new URL(result.url).searchParams;
  const code = answer.get("code");
  if (!code || answer.get("state") !== state) {
    throw answer.get("error") === "access_denied"
      ? new SignInCanceled()
      : new Error("Google came back without a code");
  }
  return askGoogle({
    grant_type: "authorization_code",
    code,
    code_verifier: verifier,
    redirect_uri: redirectUri,
  });
}

async function renewOnApple(): Promise<string> {
  const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN);
  if (!refreshToken) {
    throw new Error("no refresh token");
  }
  return askGoogle({ grant_type: "refresh_token", refresh_token: refreshToken });
}

async function askAndroid(action: "choose" | "renew"): Promise<string> {
  if (!googleCredential) {
    throw new Error("the Google module is missing");
  }
  try {
    return await googleCredential[action](clientId, randomText());
  } catch (error) {
    const code = (error as { code?: unknown }).code;
    throw code === "ERR_SIGN_IN_CANCELED" ? new SignInCanceled() : error;
  }
}

export function chooseAccount(): Promise<string> {
  return Platform.OS === "ios" ? chooseOnApple() : askAndroid("choose");
}

export function renewCredential(): Promise<string> {
  return Platform.OS === "ios" ? renewOnApple() : askAndroid("renew");
}

export async function forgetGoogle(): Promise<void> {
  await Promise.allSettled([SecureStore.deleteItemAsync(REFRESH_TOKEN), googleCredential?.forget()]);
}
