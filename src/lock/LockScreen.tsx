import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";

import { Aurora } from "@/home/Aurora";
import { colors } from "@/theme/theme";

import { Curtain } from "../../modules/app-lock";
import { CreatePin } from "./CreatePin";
import { EnterPin } from "./EnterPin";
import type { LockView } from "./lock";
import { Step } from "./Step";

function useReturns(): number {
  const [returns, setReturns] = useState(0);
  useEffect(() => {
    const visits = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        setReturns((times) => times + 1);
      }
    });
    return () => visits.remove();
  }, []);
  return returns;
}

export function LockScreen({ lock, covered }: { lock: LockView; covered: boolean }) {
  const returns = useReturns();
  return (
    <View
      accessibilityElementsHidden={covered}
      accessibilityViewIsModal={!covered}
      importantForAccessibility={covered ? "no-hide-descendants" : "auto"}
      style={styles.root}
    >
      <Curtain pointerEvents="none" style={StyleSheet.absoluteFill} />
      <StatusBar style="light" />
      <Aurora key={returns} active={false} />
      {lock.status === "new" ? <CreatePin erased={lock.erased} /> : null}
      {lock.status === "locked" ? <EnterPin /> : null}
      {lock.status === "erasing" ? (
        <Step title="Saindo das ferramentas" body="Espere um instante." />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: colors.background },
});
