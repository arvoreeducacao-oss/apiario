import { Alert } from "react-native";

import type { SignInResult } from "@/account/AccountProvider";

import { discardRecording, startRecording, type StartOutcome } from "./recordings";
import { type OwnerKey, safetyCode } from "./seal";

export type StartResult = Exclude<StartOutcome, { changedKey: OwnerKey }> | "canceled";

function confirmKey(owner: OwnerKey): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      "A chave da sua conta mudou",
      `Confira se este código é o mesmo que o ZumZum do computador mostra:\n\n${safetyCode(owner)}`,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
        { text: "É o mesmo, gravar", onPress: () => resolve(true) },
      ],
      { onDismiss: () => resolve(false) },
    );
  });
}

export async function startAsPerson(
  signIn: () => Promise<SignInResult>,
  confirmed?: OwnerKey,
): Promise<StartResult> {
  const outcome = await startRecording(confirmed);
  if (outcome === "signed-out") {
    const result = await signIn();
    if (result === "in") {
      return startAsPerson(signIn);
    }
    return result === "canceled" ? "canceled" : "signed-out";
  }
  if (typeof outcome === "object") {
    const { changedKey } = outcome;
    return (await confirmKey(changedKey)) ? startAsPerson(signIn, changedKey) : "canceled";
  }
  return outcome;
}

export function askDiscard(id: string): void {
  Alert.alert("Apagar esta gravação?", "O áudio existe só neste celular.", [
    { text: "Cancelar", style: "cancel" },
    { text: "Apagar", style: "destructive", onPress: () => void discardRecording(id) },
  ]);
}
