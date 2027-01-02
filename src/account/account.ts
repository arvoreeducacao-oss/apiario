import * as SecureStore from "expo-secure-store";

import { dictation } from "@/dictation/access";

import { chooseAccount, forgetGoogle, renewCredential } from "./google";
import { type Credential, isCompanyAccount, isUsable, type Person, readCredential } from "./idToken";

export class WrongAccount extends Error {}

const PERSON = "account";
const ZUMZUM_TOKEN = "zumzum-token";

let current: Credential | null = null;
let renewing: Promise<string | null> | null = null;

function accept(token: string): Credential {
  const credential = readCredential(token);
  if (!credential) {
    throw new Error("Google sent a token the app cannot read");
  }
  if (!isCompanyAccount(credential.person)) {
    throw new WrongAccount();
  }
  current = credential;
  return credential;
}

export async function loadPerson(): Promise<Person | null> {
  const stored = await SecureStore.getItemAsync(PERSON).catch(() => null);
  if (!stored) {
    return null;
  }
  try {
    const { email, name } = JSON.parse(stored) as Partial<Person>;
    return email && name ? { email, name } : null;
  } catch {
    return null;
  }
}

export async function signIn(): Promise<Person> {
  try {
    const { person } = accept(await chooseAccount());
    await SecureStore.setItemAsync(PERSON, JSON.stringify(person));
    return person;
  } catch (error) {
    if (error instanceof WrongAccount) {
      await forgetGoogle();
    }
    throw error;
  }
}

async function renew(): Promise<string | null> {
  const person = await loadPerson();
  if (!person) {
    return null;
  }
  const { token, person: renewed } = accept(await renewCredential());
  return renewed.email === person.email ? token : null;
}

export function freshToken(): Promise<string | null> {
  if (current && isUsable(current, Date.now())) {
    return Promise.resolve(current.token);
  }
  renewing ??= renew()
    .catch(() => null)
    .finally(() => {
      renewing = null;
    });
  return renewing;
}

export function readZumZumToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ZUMZUM_TOKEN).catch(() => null);
}

export async function saveZumZumToken(token: string | null): Promise<void> {
  await (token
    ? SecureStore.setItemAsync(ZUMZUM_TOKEN, token)
    : SecureStore.deleteItemAsync(ZUMZUM_TOKEN));
}

export async function signOut(): Promise<void> {
  current = null;
  dictation?.clear();
  await Promise.allSettled([
    SecureStore.deleteItemAsync(PERSON),
    SecureStore.deleteItemAsync(ZUMZUM_TOKEN),
    forgetGoogle(),
  ]);
}
