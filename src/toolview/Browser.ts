import type { ComponentType, Ref } from "react";
import { WebView } from "react-native-webview";
import type {
  AndroidWebViewProps,
  IOSWebViewProps,
} from "react-native-webview/lib/WebViewTypes";

export type BrowserHandle = Pick<WebView, "goBack" | "injectJavaScript" | "reload">;

type BrowserProps = IOSWebViewProps &
  Omit<AndroidWebViewProps, keyof IOSWebViewProps> & {
    ref?: Ref<BrowserHandle>;
  };

export const Browser = WebView as unknown as ComponentType<BrowserProps>;
