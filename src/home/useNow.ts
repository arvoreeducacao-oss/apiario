import { useEffect, useState } from "react";
import { AppState } from "react-native";

export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        setNow(new Date());
      }
    });
    return () => subscription.remove();
  }, []);

  return now;
}
