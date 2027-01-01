import type { ExpoConfig } from "expo/config";
import {
  AndroidConfig,
  type ConfigPlugin,
  withAndroidManifest,
  withGradleProperties,
  withPodfileProperties,
  withStringsXml,
} from "expo/config-plugins";

import { hasFile, isOwn, readCompany } from "./config/read-company";
import type { Company } from "./src/company/company";

type CompanyFile = Company & {
  app: {
    id: string;
    slug: string;
    scheme: string;
    owner?: string;
    easProjectId?: string;
    appleTeamId?: string;
    androidWidgetPackage?: string;
    twilioCalls?: boolean;
  };
};

const { app, ...company }: CompanyFile = readCompany();

const PROJECT_NAME = "Apiario";
const APP_NAME = "Apiário";
const BACKGROUND = "#0B0705";
const APP_GROUP = `group.${app.id}`;
const APP_KEYCHAIN = [app.appleTeamId, app.id].filter(Boolean).join(".");
const KEYBOARD_KEYCHAIN = `${APP_KEYCHAIN}.keyboard`;
const FIREBASE_FILE = "./google-services.json";

const firebaseFile =
  process.env.GOOGLE_SERVICES_JSON ??
  (isOwn || hasFile(FIREBASE_FILE) ? FIREBASE_FILE : undefined);

const withAndroidLabel: ConfigPlugin = (config) =>
  withStringsXml(config, (strings) => {
    strings.modResults = AndroidConfig.Strings.setStringItem(
      [{ $: { name: "app_name" }, _: APP_NAME }],
      strings.modResults,
    );
    return strings;
  });

const withShareTargets: ConfigPlugin = (config) =>
  withAndroidManifest(config, (manifest) => {
    const door = AndroidConfig.Manifest.getMainActivityOrThrow(manifest.modResults);
    Object.assign(door, {
      "meta-data": [
        { $: { "android:name": "android.app.shortcuts", "android:resource": "@xml/share_targets" } },
      ],
    });
    return manifest;
  });

const TWILIO = { "apiario.twilio": String(app.twilioCalls ?? false) };

const GRADLE_SETTINGS: Record<string, string> = {
  ...TWILIO,
  "apiario.notices": company.notices,
  "apiario.tools": company.tools.map(({ id }) => id).join(" "),
  ...(app.androidWidgetPackage ? { "apiario.widgetPackage": app.androidWidgetPackage } : {}),
};

const withGradleSettings: ConfigPlugin = (config) =>
  withGradleProperties(config, (properties) => {
    properties.modResults = [
      ...properties.modResults.filter((one) => one.type !== "property" || !(one.key in GRADLE_SETTINGS)),
      ...Object.entries(GRADLE_SETTINGS).map(([key, value]) => ({ type: "property" as const, key, value })),
    ];
    return properties;
  });

const withPodSettings: ConfigPlugin = (config) =>
  withPodfileProperties(config, (properties) => {
    Object.assign(properties.modResults, TWILIO);
    return properties;
  });

const config: ExpoConfig = {
  name: PROJECT_NAME,
  slug: app.slug,
  scheme: app.scheme,
  owner: app.owner,
  version: "1.8.2",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "dark",
  backgroundColor: BACKGROUND,
  ios: {
    bundleIdentifier: app.id,
    appleTeamId: app.appleTeamId,
    supportsTablet: false,
    usesBroadcastPushNotifications: true,
    entitlements: {
      "com.apple.security.application-groups": [APP_GROUP],
      "keychain-access-groups": [APP_KEYCHAIN, KEYBOARD_KEYCHAIN],
      "com.apple.developer.usernotifications.communication": true,
    },
    privacyManifests: {
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
          NSPrivacyAccessedAPITypeReasons: ["CA92.1", "1C8F.1"],
        },
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryFileTimestamp",
          NSPrivacyAccessedAPITypeReasons: ["C617.1"],
        },
      ],
    },
    infoPlist: {
      CFBundleDisplayName: APP_NAME,
      Apiario: {
        scheme: app.scheme,
        notices: company.notices,
        tools: company.tools.map(({ id }) => id).join(" "),
        keyboardKeychain: KEYBOARD_KEYCHAIN,
      },
      ITSAppUsesNonExemptEncryption: false,
      NSMicrophoneUsageDescription:
        "O microfone grava as reuniões no ZumZum, escreve o que você dita, leva a sua voz às salas da Revoada e às ligações das ferramentas, e ouve você quando um chat do Hive liga.",
      NSCameraUsageDescription:
        "A câmera lê o QR code que conecta o seu Hive e mostra você nas salas da Revoada.",
      NSSpeechRecognitionUsageDescription:
        "O que você fala na ligação vira texto e vai para o chat do Hive que ligou.",
      NSPhotoLibraryUsageDescription:
        "O Apiário só lê as fotos que você escolhe enviar às ferramentas, como ao Pólen.",
      UIBackgroundModes: ["audio", "voip"],
      NSSupportsLiveActivities: true,
      NSUserActivityTypes: ["INSendMessageIntent"],
    },
  },
  android: {
    package: app.id,
    googleServicesFile: firebaseFile,
    allowBackup: false,
    permissions: ["android.permission.CAMERA", "android.permission.MODIFY_AUDIO_SETTINGS"],
    adaptiveIcon: {
      backgroundColor: BACKGROUND,
      foregroundImage: "./assets/icon-foreground.png",
      backgroundImage: "./assets/icon-background.png",
      monochromeImage: "./assets/icon-monochrome.png",
    },
  },
  extra: {
    company,
    eas: { projectId: app.easProjectId },
  },
  plugins: [
    "expo-dev-client",
    "@bacons/apple-targets",
    ["expo-secure-store", { configureAndroidBackup: false }],
    ["expo-camera", { recordAudioAndroid: false }],
    [
      "expo-local-authentication",
      { faceIDPermission: "O rosto confirma que é você quando você cria o PIN do Apiário." },
    ],
    [
      "expo-notifications",
      { icon: "./assets/notification-icon.png", color: "#F08A43" },
    ],
    [
      "expo-splash-screen",
      {
        backgroundColor: BACKGROUND,
        image: "./assets/splash.png",
        imageWidth: 160,
      },
    ],
    [
      "expo-font",
      {
        fonts: [
          "node_modules/@expo-google-fonts/figtree/400Regular/Figtree_400Regular.ttf",
          "node_modules/@expo-google-fonts/figtree/500Medium/Figtree_500Medium.ttf",
          "node_modules/@expo-google-fonts/figtree/600SemiBold/Figtree_600SemiBold.ttf",
          "node_modules/@expo-google-fonts/figtree/700Bold/Figtree_700Bold.ttf",
          "node_modules/@expo-google-fonts/figtree/800ExtraBold/Figtree_800ExtraBold.ttf",
        ],
      },
    ],
  ],
};

export default withPodSettings(withGradleSettings(withShareTargets(withAndroidLabel(config))));
