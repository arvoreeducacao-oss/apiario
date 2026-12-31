import { useState } from "react";
import { StyleSheet, Text } from "react-native";

import { type SignInResult, useAccount } from "@/account/AccountProvider";
import { company } from "@/company/company";
import { ToolIcon } from "@/tools/ToolIcon";
import { TOOLS, type ToolId } from "@/tools/tools";
import { fonts } from "@/theme/theme";

import { Notice } from "./Notice";

const PROBLEMS: Partial<Record<SignInResult, string>> = {
  canceled:
    `O login não terminou. Só a conta da ${company.name} entra. Se ela não aparece na lista, adicione a conta neste celular.`,
  "wrong-account": `Essa conta não é da empresa. Escolha a conta da ${company.name}.`,
  failed: "O Google não respondeu. Confira a internet e tente de novo.",
};

type SignInProps = { tool: ToolId; onSignedIn: () => void; onDemo: () => void };

export function SignIn({ tool, onSignedIn, onDemo }: SignInProps) {
  const { signIn } = useAccount();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setProblem(null);
    const result = await signIn();
    setBusy(false);
    if (result === "in") {
      onSignedIn();
    } else {
      setProblem(PROBLEMS[result] ?? null);
    }
  };

  return (
    <Notice
      icon={<ToolIcon tool={tool} size={64} />}
      title={`Entre para abrir: ${TOOLS[tool].name}`}
      body="Você entra uma vez, com o Google da empresa, e todas as ferramentas abrem."
      action="Entrar com Google"
      busy={busy}
      onAction={start}
      other={{ label: "Ver demonstração", onPress: onDemo }}
    >
      {problem ? (
        <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.5} style={styles.problem}>
          {problem}
        </Text>
      ) : null}
    </Notice>
  );
}

const styles = StyleSheet.create({
  problem: { fontFamily: fonts.medium, fontSize: 15, textAlign: "center", color: "#FFB1A6" },
});
