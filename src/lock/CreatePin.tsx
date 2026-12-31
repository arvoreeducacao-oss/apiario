import { useEffect, useState } from "react";
import { AppState, Linking, Platform } from "react-native";

import { RoundButton } from "@/panels/RoundButton";

import { ChoosePin } from "./ChoosePin";
import { type CreateOutcome, createPin, hasPhoneLock } from "./lock";
import { Step } from "./Step";

const PROBLEMS: Partial<Record<CreateOutcome, string>> = {
  "not-confirmed": "O celular não confirmou que é você.",
  failed: "Não deu para salvar o PIN. Tente de novo.",
};

const openPhoneSettings = () =>
  Linking.sendIntent("android.settings.SECURITY_SETTINGS").catch(() => Linking.openSettings());

export function CreatePin({ erased }: { erased: boolean }) {
  const [phoneLock, setPhoneLock] = useState(true);
  const [pin, setPin] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    const look = () => {
      hasPhoneLock().then(setPhoneLock, () => undefined);
    };
    look();
    const visits = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        look();
      }
    });
    return () => visits.remove();
  }, []);

  const save = async (chosen: string) => {
    setPin(chosen);
    setBusy(true);
    setProblem(null);
    const outcome = await createPin(chosen);
    setBusy(false);
    setPhoneLock(outcome !== "no-phone-lock");
    setProblem(PROBLEMS[outcome] ?? null);
  };

  if (!phoneLock) {
    return (
      <Step
        title="Proteja o celular primeiro"
        body="O Apiário só abre em celular com bloqueio de tela. Ative a senha, a digital ou o rosto nos ajustes do celular."
      >
        {Platform.OS === "android" ? (
          <RoundButton kind="main" label="Abrir ajustes" onPress={() => void openPhoneSettings()} />
        ) : null}
      </Step>
    );
  }

  if (pin !== null) {
    return (
      <Step
        title="Confirme que é você"
        body="Use o bloqueio de tela do celular para salvar o PIN."
        problem={problem}
      >
        <RoundButton kind="main" label="Confirmar" busy={busy} onPress={() => void save(pin)} />
      </Step>
    );
  }

  return erased ? (
    <ChoosePin
      title="Crie outro PIN"
      body="Este celular saiu das ferramentas. Depois do PIN, entre com o Google."
      onChosen={(chosen) => void save(chosen)}
    />
  ) : (
    <ChoosePin
      title="Crie seu PIN"
      body="São 6 números. Você digita toda vez que abrir o Apiário."
      onChosen={(chosen) => void save(chosen)}
    />
  );
}
