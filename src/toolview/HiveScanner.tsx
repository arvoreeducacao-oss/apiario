import { type BarcodeScanningResult, CameraView } from "expo-camera";
import { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { vibrateDone } from "@/feedback/haptics";
import { RoundButton } from "@/panels/RoundButton";
import { colors, fonts } from "@/theme/theme";

import { parseHiveQrCode } from "./navigation";

const QR_ONLY = { barcodeTypes: ["qr" as const] };
const FRAME = 232;

const HINTS = {
  looking: "Aponte para o QR code que o Hive mostra no computador.",
  "other-code": "Esse QR code não é do Hive. No computador, clique em “parear um aparelho”.",
  "no-camera": "A câmera não abriu. Volte e cole o link do Hive.",
};

type HiveScannerProps = { onFound: (link: string) => void; onClose: () => void };

export function HiveScanner({ onFound, onClose }: HiveScannerProps) {
  const found = useRef(false);
  const [hint, setHint] = useState<keyof typeof HINTS>("looking");

  const read = ({ data }: BarcodeScanningResult) => {
    if (found.current) {
      return;
    }
    const link = parseHiveQrCode(data);
    if (!link) {
      setHint("other-code");
      return;
    }
    found.current = true;
    vibrateDone();
    onFound(link);
  };

  return (
    <View onAccessibilityEscape={onClose} style={styles.root}>
      <View style={styles.view}>
        <CameraView
          accessibilityLabel="Câmera"
          barcodeScannerSettings={QR_ONLY}
          onBarcodeScanned={read}
          onMountError={() => setHint("no-camera")}
          style={StyleSheet.absoluteFill}
        />
        <View pointerEvents="none">
          <Svg width={FRAME} height={FRAME} viewBox="0 0 232 232">
            <Path
              fill="none"
              stroke={colors.text}
              strokeWidth={5}
              strokeLinecap="round"
              d="M3 51V27A24 24 0 0 1 27 3h24M181 3h24a24 24 0 0 1 24 24v24M229 181v24a24 24 0 0 1-24 24h-24M51 229H27a24 24 0 0 1-24-24v-24"
            />
          </Svg>
        </View>
      </View>
      <View style={styles.foot}>
        <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.5} style={styles.hint}>
          {HINTS[hint]}
        </Text>
        <View style={styles.actions}>
          <RoundButton label="Cancelar" kind="quiet" onPress={onClose} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: colors.bar },
  view: { flex: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  foot: { gap: 16, paddingTop: 20, paddingBottom: 12, paddingHorizontal: 24 },
  hint: {
    minHeight: 46,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
    color: colors.text,
  },
  actions: { flexDirection: "row" },
});
