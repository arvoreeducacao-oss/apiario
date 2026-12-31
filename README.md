<p align="center"><img src="assets/logo.png" alt="" width="96"></p>

<h1 align="center">Apiário</h1>

<p align="center"><b>One phone app for every tool your team uses.</b></p>

<p align="center"><a href="../../releases/download/demo/demo.mp4"><img src="assets/cover.webp" width="720" alt="Watch the Apiário video"></a></p>

- **Every tool, one touch away.** The home is a honeycomb. Each cell opens a web tool inside the app, with one sign-in for all of them.
- **What a web page cannot do alone.** Notices you answer without opening the app, meetings recorded with the screen locked, calls, widgets, and sharing from any other app.
- **Closed by default.** The app asks for a PIN each time it comes back, and nothing loads before it.
- **Your company in one file.** The name, the tools and the addresses are configuration. Any web page can be a tool.

For iPhone and Android. The screens are in Brazilian Portuguese.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer, [pnpm](https://pnpm.io) 10, and [Xcode](https://docs.expo.dev/get-started/set-up-your-environment/) for the iPhone or [Android Studio](https://docs.expo.dev/get-started/set-up-your-environment/) for Android. Then:

```sh
pnpm install
pnpm ios
```

For Android, use `pnpm android`. The first build takes some minutes.

The app creates a PIN only on a phone with a screen lock. In the iPhone simulator, turn on **Features > Face ID > Enrolled**, and answer the question with **Matching Face**. In the Android emulator, set a screen lock in the settings.

Then touch any tool and choose **Ver demonstração**: the app opens with invented data, with no account and no server.

## Make it yours

Copy `config/northwind.json` to `company.json` and change the values. [Every field is explained here](docs/configuration.md).

## Learn more

[Notices](docs/notices.md) · [Widgets](docs/widgets.md) · [Calls](docs/calls.md) · [What the app gives a page](docs/pages.md) · [The PIN](docs/pin.md) · [The demo](docs/demo.md) · [Builds](docs/builds.md) · [Working on Apiário](AGENTS.md)

## License

[Apache-2.0](LICENSE)
