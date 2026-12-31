# Working on Apiário

A phone app that holds the web tools of a company: Expo SDK 58, React Native 0.88, Reanimated, Gesture Handler, Skia and `react-native-webview`. `src` has the screens, `modules` the native modules of both phones, and `targets` the widgets and the other extensions of the iPhone.

Expo changes every release, so read the docs for this version before touching an Expo or EAS API: `https://docs.expo.dev/versions/v58.0.0/`.

## Rules

- Install native packages with `npx expo install <package>`, never with `pnpm add`.
- Never create or commit `ios/` or `android/`. Native behavior goes in `app.config.ts` and config plugins.
- Code, file names, logs and tests are in English. Only text people read on the screen is in Portuguese.
- No code comments.
- Do not run `pnpm typecheck` locally. CI runs it on the pull request.
- Animations run on the UI thread with Reanimated and respect reduced motion.
- Every touch target is at least 44 by 44, and every cell has an accessibility label and role.
- The app has one theme, dark.
- Nothing of one company in the code, the tests or the examples. It goes in `company.json`, and the example is `config/northwind.json`. See `docs/configuration.md`.
- The name on the screen is `APP_NAME`, in `app.config.ts`.
- No secrets in the repo. Tokens the app receives stay in `expo-secure-store`.
