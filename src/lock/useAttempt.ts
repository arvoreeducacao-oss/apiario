import { useEffect, useState } from "react";

import { sayTriesLeft, sayWait } from "./pin";
import { type Attempt, readStanding } from "./pinStore";

function describe(attempt: Attempt): string | null {
  return attempt.kind === "wrong" || attempt.kind === "wait"
    ? (sayTriesLeft(attempt.left) ?? "PIN errado. Tente de novo.")
    : null;
}

export function useAttempt(check: (pin: string) => Promise<Attempt>) {
  const [problem, setProblem] = useState<string | null>(null);
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const waiting = until !== null && until > now;

  useEffect(() => {
    void readStanding().then((found) => {
      setNow(Date.now());
      setUntil(found.until);
      setProblem((current) => current ?? sayTriesLeft(found.left));
    });
  }, []);

  useEffect(() => {
    if (!waiting) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [waiting]);

  const attempt = async (pin: string): Promise<boolean> => {
    try {
      const outcome = await check(pin);
      setProblem(describe(outcome));
      if (outcome.kind === "wait") {
        setNow(Date.now());
        setUntil(outcome.until);
      }
      return outcome.kind === "right";
    } catch {
      setProblem("Não deu para conferir o PIN. Tente de novo.");
      return false;
    }
  };

  return {
    attempt,
    waiting,
    problem: waiting ? `Muitos PINs errados. Espere ${sayWait(until - now)}.` : problem,
  };
}
