import { type ReactNode, useState } from "react";

import { isEasyPin } from "./pin";
import { PinScreen } from "./PinScreen";

type ChoosePinProps = {
  title: string;
  body: string;
  onChosen: (pin: string) => void;
  children?: ReactNode;
};

export function ChoosePin({ title, body, onChosen, children }: ChoosePinProps) {
  const [first, setFirst] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const choose = (pin: string) => {
    if (isEasyPin(pin)) {
      setProblem("Esse PIN é fácil de adivinhar. Escolha outro.");
      return false;
    }
    setProblem(null);
    setFirst(pin);
    return true;
  };

  const repeat = (pin: string) => {
    if (pin !== first) {
      setFirst(null);
      setProblem("Os dois PINs não são iguais. Crie de novo.");
      return false;
    }
    onChosen(pin);
    return true;
  };

  return first === null ? (
    <PinScreen key="first" title={title} body={body} problem={problem} onPin={choose}>
      {children}
    </PinScreen>
  ) : (
    <PinScreen key="again" title="Digite de novo" body="Repita o PIN para confirmar." onPin={repeat}>
      {children}
    </PinScreen>
  );
}
