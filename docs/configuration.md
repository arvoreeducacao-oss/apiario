# Configuration

Everything that belongs to one company lives in one file, `company.json`, at the root. Git ignores it. Without it, the app builds with `config/northwind.json`, a company that does not exist.

```sh
cp config/northwind.json company.json
```

Change the values, and build the app again. The native projects are generated from them.

## The company

| Field | What it is |
|---|---|
| `name` | The name the app says when it asks for the account or the VPN of the company |
| `userAgent` | What the app adds to the user agent of each page, so a tool knows it is inside the app |
| `signIn.domains` | The e-mail domains that get in |
| `signIn.google` | The Google client ids: `android` and `ios`. Without them, only the demo opens |
| `notices` | The address of the [notices service](notices.md) |
| `hives` | The hosts of the Hives, with `*` for the part that changes |
| `privacyPage` | The page the settings open |
| `tools` | The tools, in the order of the home |

## The app

These become part of the app on the phone. Choose them once: a phone treats another `id` as another app.

| Field | What it is |
|---|---|
| `app.id` | The bundle identifier and the Android package. The app group is `group.` and this |
| `app.scheme` | The scheme of the links that open the app |
| `app.slug`, `app.owner`, `app.easProjectId` | The project on [EAS](https://docs.expo.dev/eas/), only if you build there |
| `app.appleTeamId` | The team that signs the iPhone app. It also names the keychain the app shares with its keyboard |
| `app.androidWidgetPackage` | The package of the Android widget classes. Leave it out in a new app |
| `app.twilioCalls` | `true` downloads the Twilio Voice SDK, which is not open source. See [calls](calls.md) |

The version is in `app.config.ts`.

## The tools

The app knows seven tools: `hive`, `polen`, `zumzum`, `favo`, `colmeia`, `propolis` and `revoada`. Each one has its logo, its color and its way in. List the ones you have, with the `url` of each. The Hive has no `url`, because each person connects their own. `otherHosts` are other addresses of the same tool.

What needs a tool that is not in the list does not show up: no Pólen, no Pólen widget; no ZumZum, no recorder; and the share sheet offers only the tools of the list.

### Your own tool

Any web page can be a tool:

```json
{
  "id": "wiki",
  "name": "Wiki",
  "url": "https://wiki.northwind.example",
  "color": "#7BC47F",
  "background": "#121210"
}
```

The app draws the first letter of the name and a dot in the `color`. `background` is the color of the screen while the page loads. The home screen widgets know only the seven tools above.

If the tool can take the Google account the person already chose, say how with `signIn`:

```json
{ "signIn": { "path": "/auth/app", "returnField": "return_to", "loginPage": "/sign-in" } }
```

The app sends a form to `path` with `credential`, the Google ID token, and the page to open after it in `returnField`. The tool checks the token and starts its session. When a page sends the person to `loginPage`, the app does it again. Without `signIn`, the page opens as in a browser.

## Firebase

Android takes notices through Firebase. Put the `google-services.json` of your project at the root, or its path in `GOOGLE_SERVICES_JSON`. Git ignores the file. The example builds without it, and then Android has no notices. A build with `company.json` asks for it.

## Variables

| Variable | What it does |
|---|---|
| `EXPO_PUBLIC_NOTICES_URL` | Another notices service, such as one on your computer |
| `EXPO_PUBLIC_SAMPLE_DATA` | `1` starts the app with invented notices and recent pages |
| `GOOGLE_SERVICES_JSON` | The path of the Firebase file |
