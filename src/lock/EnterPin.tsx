import { useEffect, useState } from "react";
import { BackHandler } from "react-native";

import { RoundButton } from "@/panels/RoundButton";

import { forgotPin, unlock } from "./lock";
import { PinScreen } from "./PinScreen";
import { QuietButton } from "./QuietButton";
import { Step } from "./Step";
import { useAttempt } from "./useAttempt";

export function EnterPin() {
  const [forgot, setForgot] = useState(false);
  const { attempt, problem, waiting } = useAttempt(unlock);

  useEffect(() => {
    if (!forgot) {
      return;
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setForgot(false);
      return true;
    });
    return () => subscription.remove();
  }, [forgot]);

  if (forgot) {
    return (
      <Step
        title="Criar outro PIN?"
        body="Este celular sai de todas as ferramentas. Você cria outro PIN e entra de novo com o Google da empresa."
      >
        <RoundButton kind="quiet" label="Voltar" onPress={() => setForgot(false)} />
        <RoundButton kind="main" label="Criar outro" onPress={() => void forgotPin()} />
      </Step>
    );
  }

  return (
    <PinScreen title="Digite seu PIN" problem={problem} disabled={waiting} onPin={attempt}>
      <QuietButton label="Esqueci o PIN" onPress={() => setForgot(true)} />
    </PinScreen>
  );
}
