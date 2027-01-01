# Builds

The `ios` and `android` folders are generated and never committed. `app.config.ts` and the modules in `modules/` and `targets/` say what goes into them.

## On your computer

`pnpm ios` and `pnpm android` build a development client and install it on the simulator, the emulator or the connected phone. After that, `pnpm start` is enough, until something native changes.

## For other people

The profiles in `eas.json` are for [EAS Build](https://docs.expo.dev/build/introduction/):

```sh
npx eas-cli build --profile preview --platform android
```

`preview` gives an APK. `production` gives what the stores take. `.easignore` is `.gitignore` without its first lines, so `company.json` goes to EAS even though git ignores it. CI checks that the two match. `production` and `team` stop when `company.json` is missing, so the example company never reaches a store.

Apple reads the compiled app and refuses a build with no purpose string for something the code mentions, even in a library. The photo text in `app.config.ts` is there for that: the app never asks for the photo library.

## The five parts of the iPhone app

The app has four extensions: widgets, notices, share and keyboard. Each part has its own identifier and its own profile. All but the keyboard use one app group, `group.` and the `app.id`. The identifier of the app needs App Groups, Push Notifications with the broadcast capability, and Communication Notifications, which lets a notice show the initials of who wrote. The widgets, the notices and the share need App Groups. The keyboard needs nothing: what it reads is in its own keychain, in `targets/keyboard/shared/DictationAccess.swift`. The extensions read the scheme and the notices address from the Info.plist of the app, in `targets/widgets/_shared/AppSettings.swift`.

## Checks

`pnpm lint`, `pnpm typecheck` and `pnpm test` run on every pull request. A pull request that touches native code also compiles the Kotlin of the modules, or the iPhone app with its extensions for the simulator.
