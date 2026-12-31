import type { HiveCall } from "../../modules/hive-replies/calls";

export function stateLine({ phase, muted, hears }: HiveCall, typing = false): string {
  switch (phase) {
    case "speaking":
      return "Falando";
    case "sending":
      return "Passando para o chat";
    case "waiting":
      return "O chat está respondendo";
    case "listening":
      if (typing) {
        return "Microfone em pausa";
      }
      if (muted) {
        return "Seu microfone está mudo";
      }
      return hears ? "Pode falar" : "Toque em uma resposta ou digite";
  }
}
