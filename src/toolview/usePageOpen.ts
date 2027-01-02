import { type RefObject, useEffect, useEffectEvent, useState } from "react";

import type { BrowserHandle } from "./Browser";
import {
  type Loaded,
  loadedAfter,
  openingScript,
  opensInPage,
  readPageNews,
} from "./pageOpen";

type Asked = { url: string | null; visit: number };

type PageOpening = {
  loaded: Loaded;
  leave: () => void;
  follow: (data: string) => boolean;
};

const ANSWERS_WITHIN_MS = 2000;

export function usePageOpen(
  web: RefObject<BrowserHandle | null>,
  asked: Asked,
  files: () => number,
): PageOpening {
  const { url, visit } = asked;
  const [loaded, setLoaded] = useState<Loaded>({ url, turn: 0 });
  const [served, setServed] = useState(asked);
  const [opens, setOpens] = useState(false);

  const waits = url !== served.url || visit !== served.visit;
  const inPage = waits && opensInPage(opens, loaded, url);

  if (waits && !inPage) {
    setServed(asked);
    setLoaded(loadedAfter(loaded, url));
    setOpens(false);
  }

  const askPage = useEffectEvent(() => {
    if (url) {
      web.current?.injectJavaScript(openingScript(url, files()));
    }
  });

  useEffect(() => {
    if (!inPage) {
      return;
    }
    askPage();
    const late = setTimeout(() => setOpens(false), ANSWERS_WITHIN_MS);
    return () => clearTimeout(late);
  }, [inPage, url, visit]);

  return {
    loaded,
    leave: () => setOpens(false),
    follow: (data) => {
      const news = readPageNews(data);
      if (news?.kind === "opens") {
        setOpens(true);
      } else if (news && inPage && news.url === url) {
        setServed(asked);
      }
      return news !== null;
    },
  };
}
