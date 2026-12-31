import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

export function useKeyboardUp(): boolean {
  const [up, setUp] = useState(false);

  useEffect(() => {
    const rising = Keyboard.addListener("keyboardWillShow", () => setUp(true));
    const falling = Keyboard.addListener("keyboardWillHide", () => setUp(false));
    return () => {
      rising.remove();
      falling.remove();
    };
  }, []);

  return up;
}
