import type { DictationState } from "../../modules/dictation";

export type Step = { label: string; detail: string; done: boolean };

export function dictationSteps({ microphone, keyboard, openAccess }: DictationState): Step[] {
  return [
    {
      label: "Microfone",
      detail: microphone === "granted" ? "Permitido" : "Libere em Microfone",
      done: microphone === "granted",
    },
    {
      label: "Teclado do ZumZum",
      detail: keyboard ? "Ligado" : "Toque em Teclados e ligue o ZumZum",
      done: keyboard,
    },
    {
      label: "Acesso Total",
      detail: openAccess
        ? "Permitido"
        : keyboard
          ? "Com ele ligado, segure o globo aqui embaixo e escolha ZumZum"
          : "Ligue em Teclados, junto com o ZumZum",
      done: openAccess,
    },
  ];
}
