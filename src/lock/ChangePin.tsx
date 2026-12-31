import { useEffect, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";

import { vibrateDone } from "@/feedback/haptics";
import { Aurora } from "@/home/Aurora";

import { ChoosePin } from "./ChoosePin";
import { changePin, checkForChange, endChange } from "./lock";
import { PinScreen } from "./PinScreen";
import { QuietButton } from "./QuietButton";
import { useAttempt } from "./useAttempt";

export function ChangePin() {
  const [current, setCurrent] = useState<string | null>(null);
  const { attempt, problem, waiting } = useAttempt(checkForChange);

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      endChange();
      return true;
    });
    return () => subscription.remove();
  }, []);

  const prove = async (pin: string) => {
    const right = await attempt(pin);
    if (right) {
      setCurrent(pin);
    }
    return right;
  };

  const save = async (proven: string, next: string) => {
    if (await changePin(proven, next)) {
      vibrateDone();
    } else {
      setCurrent(null);
    }
  };

  const cancel = <QuietButton label="Cancelar" onPress={endChange} />;

  return (
    <View accessibilityViewIsModal style={StyleSheet.absoluteFill}>
      <Aurora active={false} />
      {current === null ? (
        <PinScreen
          title="Digite o PIN atual"
          problem={problem}
          disabled={waiting}
          onPin={prove}
        >
          {cancel}
        </PinScreen>
      ) : (
        <ChoosePin
          title="Crie o novo PIN"
          body="São 6 números."
          onChosen={(next) => void save(current, next)}
        >
          {cancel}
        </ChoosePin>
      )}
    </View>
  );
}
