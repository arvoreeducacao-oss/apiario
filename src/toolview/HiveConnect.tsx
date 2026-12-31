import { useCameraPermissions } from "expo-camera";
import { type Ref, useImperativeHandle, useState } from "react";
import { Linking, StyleSheet, Text, TextInput } from "react-native";

import { ToolIcon } from "@/tools/ToolIcon";
import { colors, fonts } from "@/theme/theme";

import { HiveScanner } from "./HiveScanner";
import { parseHiveLink } from "./navigation";
import { Notice } from "./Notice";

export type HiveConnectHandle = { goBack: () => boolean };

type HiveConnectProps = {
  ref?: Ref<HiveConnectHandle>;
  shown: boolean;
  onConnect: (url: string) => void;
};

type Step = "start" | "scan" | "no-camera" | "link";

export function HiveConnect({ ref, shown, onConnect }: HiveConnectProps) {
  const [, requestCamera] = useCameraPermissions();
  const [step, setStep] = useState<Step>("start");
  const [text, setText] = useState("");
  const [refused, setRefused] = useState(false);

  useImperativeHandle(ref, () => ({
    goBack: () => {
      if (step === "start") {
        return false;
      }
      setStep("start");
      return true;
    },
  }));

  const scan = () => {
    requestCamera().then(
      ({ granted }) => setStep(granted ? "scan" : "no-camera"),
      () => setStep("no-camera"),
    );
  };

  const connect = () => {
    const link = parseHiveLink(text);
    if (link) {
      onConnect(link);
    } else {
      setRefused(true);
    }
  };

  if (step === "scan") {
    return shown ? (
      <HiveScanner onFound={onConnect} onClose={() => setStep("start")} />
    ) : null;
  }

  if (step === "link") {
    return (
      <Notice
        icon={<ToolIcon tool="hive" size={64} />}
        title="Cole o link do Hive"
        body="No Hive do computador, abra a “portaria” e clique em “parear um aparelho”. Copie o link que aparece com o código e cole aqui."
        action="Conectar"
        onAction={connect}
        other={{ label: "Escanear o QR code", onPress: scan }}
      >
        <TextInput
          accessibilityLabel="Link do Hive"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          maxFontSizeMultiplier={1.5}
          onChangeText={(value) => {
            setText(value);
            setRefused(false);
          }}
          onSubmitEditing={connect}
          placeholder="https://"
          placeholderTextColor={colors.textFaint}
          returnKeyType="go"
          style={[styles.input, refused && styles.refused]}
          value={text}
        />
        {refused ? (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            Esse link não abre o Hive. Ele começa com https://
          </Text>
        ) : null}
      </Notice>
    );
  }

  const blocked = step === "no-camera";

  return (
    <Notice
      icon={<ToolIcon tool="hive" size={64} />}
      title={blocked ? "A câmera está bloqueada" : "Conecte o seu Hive"}
      body={
        blocked
          ? "Libere a câmera deste app nos ajustes do celular, ou cole o link do Hive."
          : "No Hive do computador, abra a “portaria” e clique em “parear um aparelho”. Depois, escaneie o QR code que aparece."
      }
      action={blocked ? "Abrir ajustes" : "Escanear o QR code"}
      onAction={blocked ? () => void Linking.openSettings() : scan}
      other={{ label: "Colar o link", onPress: () => setStep("link") }}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    alignSelf: "stretch",
    minHeight: 52,
    marginTop: 8,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.text,
  },
  refused: { borderColor: "#FF8A7A" },
  error: { fontFamily: fonts.medium, fontSize: 14, color: "#FFB1A6" },
});
