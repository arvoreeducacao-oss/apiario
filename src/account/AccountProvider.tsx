import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { ToolId } from "@/tools/tools";

import { freshToken, loadPerson, signIn, signOut, WrongAccount } from "./account";
import { type Entry, formEntry } from "./entry";
import { SignInCanceled, signInReady } from "./google";
import type { Person } from "./idToken";
import { openZumZumSession, SignedOut } from "./zumzum";

export type SignInResult = "in" | "canceled" | "wrong-account" | "failed";

type Account = {
  ready: boolean;
  person: Person | null;
  signIn: () => Promise<SignInResult>;
  signOut: () => Promise<void>;
  enter: (tool: ToolId, url: string) => Promise<Entry | null>;
};

const AccountContext = createContext<Account | null>(null);

async function enter(tool: ToolId, url: string): Promise<Entry | null> {
  if (tool === "zumzum") {
    try {
      await openZumZumSession();
      return { uri: url };
    } catch (error) {
      if (error instanceof SignedOut) {
        return null;
      }
      throw error;
    }
  }
  const token = await freshToken();
  return token ? formEntry(tool, url, token) : null;
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [person, setPerson] = useState<Person | null>(null);

  useEffect(() => {
    loadPerson().then(setPerson);
  }, []);

  const start = useCallback(async (): Promise<SignInResult> => {
    try {
      setPerson(await signIn());
      return "in";
    } catch (error) {
      if (error instanceof SignInCanceled) {
        return "canceled";
      }
      return error instanceof WrongAccount ? "wrong-account" : "failed";
    }
  }, []);

  const leave = useCallback(async () => {
    await signOut();
    setPerson(null);
  }, []);

  const account = useMemo<Account>(
    () => ({ ready: signInReady, person, signIn: start, signOut: leave, enter }),
    [leave, person, start],
  );

  return <AccountContext value={account}>{children}</AccountContext>;
}

export function useAccount(): Account {
  const account = useContext(AccountContext);
  if (!account) {
    throw new Error("useAccount needs an AccountProvider");
  }
  return account;
}
