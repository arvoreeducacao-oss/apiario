# What the app gives a page

Each tool is a web page. The app lends it things a page cannot do alone.

## The recorder and the ZumZum page

The app records, keeps, seals and sends the audio. The page of ZumZum may draw the recording, and only asks.

- `PAGE_RECORDER_SCRIPT`, in `src/toolview/pageRecorder.ts`, gives the page `window.toolsAppRecorder`. The page hears `toolsapprecorderready` when it arrives.
- The page calls `take()` to say it draws the recording. From then on the app does not open its panel over ZumZum, does not show the time over it, and leaves the record button to the page. A page that never calls it keeps the panel of the app.
- The record button of a widget and of the card of a meeting starts the recording at once, and opens ZumZum at `?view=recording`, where the page draws it. When it does not start, the page says why, and the panel of the app shows only if the page does not draw it.
- Each recording the page hears about has `title`, the name of the meeting of the calendar it started from, or `null`.
- A page that calls `take({ problems: true })` also draws why a recording of the widget did not start. It hears `toolsapprecorderproblem` with the word of the problem, and `start({ again: true })` tries again with the same meeting. With no connection or no account the page may not open, so the panel of the app says it at once. In the other cases the app waits 8 seconds for the page before it shows its panel.
- `start()` answers with one word, such as `started`, `not-allowed`, `no-key`, `offline` or `canceled`. The page also asks to `pause`, `resume`, `stop`, `retry`, `discard` and `openSettings`.
- `toolsapprecorder` tells the state at each change, and `toolsapprecorderlevel` tells the voice level ten times a second while the page is on the screen.
- The sign-in, the check of a new key and the question before the audio is deleted are always of the app. The page never receives the key.
- Only the host of ZumZum is heard. A new page starts without the recording, and calls `take()` again.

## The setup of the keyboard

The app brings the keyboards of `docs/dictation.md`, and the page of ZumZum draws what is missing to use them. `pageDictationScript`, in `src/toolview/pageDictation.ts`, gives the page `window.toolsAppDictation` before the page starts. An app without the keyboard does not give it.

- `phone` is `ios` or `android`. `version` is 1 on the iPhone and 2 on Android, because a page that knows only version 1 draws the steps of the iPhone.
- `open()` says the setup is on the screen. The app then gives the keyboard its key, asks for the microphone and looks at the state every second. `close()` ends it.
- `view` is `null` until the first answer. Then it has `microphone` (`granted`, `denied` or `undetermined`), `keyboard`, `openAccess` and `connected`. Android has no full access, so there `openAccess` is always `true`. `connected` is `null` while the app brings the key and `false` when it could not. Calling `open()` again tries again.
- `toolsappdictation` tells each change, and `toolsappdictationready` tells that the object arrived.
- `openSettings()` opens the settings of the app. On Android, with the microphone on and the keyboard off, it opens the list of keyboards of the phone.
- The page never receives the key, and only the host of ZumZum is heard.

## The trial call of the Hive

Where the phone can ring, `PAGE_TRIAL_SCRIPT`, in `src/toolview/pageTrial.ts`, gives the page of the Hive `window.toolsAppTrialCall`. The page hears `toolsapptrialcallready` when it arrives.

- `ring()` rings a call that talks to nobody but the phone, and answers `rings`, `deaf` when the microphone or the speech is not allowed, or `failed`. Each call asks for the microphone and the speech recognition, which iOS does not ask for on a locked screen.
- Only the host of the person's own Hive is heard.

## The bottom bar

On iOS 26 the app lends a page the tab bar of the system, with its Liquid Glass and the lens that follows the finger. The page names the places, and the app only draws and answers. Any tool can use it.

- `PAGE_BAR_SCRIPT`, in `src/toolview/pageBar.ts`, gives the page `window.toolsAppBar` before the page starts, with `version: 2`. On an older iPhone and on Android it does not exist. In an older app it says `version: 1`, a short capsule. In both cases the page draws its own bar.
- `show({ items, active, action })` draws up to five places and one round button apart from them. Each has `id`, `label` and `icon`, which is the text of an SVG. Only its shape is used, and the app gives the color. A place may also have `iconOn`, for when it is chosen, and `badge`.
- `active` moves the mark. The system always marks one place, so `null` leaves it where it is.
- `active` and `action` may be missing. `systemBarOf` leaves them out of what goes to Swift, because Expo refuses a whole view prop with a `null` inside it, and says nothing.
- A mistake in the request never takes the bar away in silence. The app draws the places it can read, and writes what it could not to the log, in `src/toolview/pageBar.ts` and in `modules/system-bar/ios/BarRequest.swift`.
- `toolsappbar` tells the page the `id` the person touched, also when that place is already open.
- `hide()` puts the bar away. The bar is above the page, so the page hides it before it opens a sheet, a menu or a conversation. The keyboard hides it alone.
- From the first `show()`, the page goes down to the foot of the screen. `--tools-app-foot` on the root element tells how much of the foot the app covers, with the bar, without it and with the keyboard.
- A touch that starts on the bar belongs to its lens, and never opens the menu of the tools. A long touch anywhere else on the page still opens it.
- The bar is drawn only when the tool is fully on the screen. The system never forms the glass of a view that is born inside a transparent one.
- `modules/system-bar` holds a `UITabBarController` with nothing but its bar. A touch outside the glass goes to the page. `src/toolview/barIcon.ts` turns the SVG into a picture.

## The edges and the keyboard

- A page with `<meta name="tools-app" content="edge-to-edge">` in its head fills the whole iPhone screen, under the clock and the home indicator. It keeps its own things clear of both with `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`. The app reads the tag in `src/toolview/pageEdges.ts`, before the page is drawn.
- `viewport-fit=cover` alone does not count. Pages that say it for the browser may still have a header that ignores the clock.
- Any other page, and every page on Android, stays between two margins. The app paints them with the color at the top of the page, and starts with the last one it saw in that tool.
- The iPhone keyboard comes without the grey bar on top. A page that needs its arrows and its button asks with `window.toolsAppKeyboard.plain(false)`, from `src/toolview/pageKeyboard.ts`. The page hears `toolsappkeyboardready` when it arrives.
- Without the bar, the keyboard closes when the person drags the page down or touches it outside the field. A touch on a button or a link does not close it. A list of options and a date have their own way to confirm.

## Share with a tool

The share sheet of both phones takes text, links, photos, audio, video and files to a tool: to a conversation that is already going, or to a new one. Nothing is sent or saved until the person says so on the page of that tool.

| Shared | Tools that take it |
|---|---|
| Audio | ZumZum, Pólen, Hive, Revoada |
| Photo | Pólen, Hive, Própolis, Revoada |
| Text, link, video, any other file | Pólen, Hive, Revoada |

| Tool | New | Already going |
|---|---|---|
| ZumZum | `/share` | |
| Pólen | `/?compose=share` | `/c/<talk>?compose=share` |
| Hive | `/phone/?new=share&share=<files>` | `/phone/?open=<talk>&share=<files>` |
| Própolis | `/new?share=1` | `/r/<talk>?share=1` |
| Revoada | `/#share=<id>` | `/#share=<id>&to=<talk>` |

- Only the tools of `company.json` show up. The pages of each one are `sharePage`, `talkPage` and `openTalkPage`, in `src/tools/tools.ts`.
- The app is one target in the share sheet, and a drawer asks where it goes: the recent conversations of every tool that takes what was shared, a search, and a bar that starts something new. It is `targets/share` on iOS and `ShareActivity`, in `modules/share-inbox`, on Android. `Destination` says which tool takes what. With a single tool and no conversation to choose, it goes straight there.
- The phone also shows some conversations in its own share sheet, and choosing one there skips the drawer. On iOS the phone opens the drawer anyway, so it stays invisible, and it only shows if the app takes long to open or if something goes wrong. On iOS the app donates an `INSendMessageIntent`, and on Android it pushes a sharing shortcut. Android also lists these shortcuts when the person holds the icon of the app, and there they open the conversation, in the `openTalkPage` of the tool. Both happen when a page tells its newest conversations and when the person shares into one.
- `modules/share-inbox` keeps what was shared on the phone until the page takes it, for one hour at most.
- Up to 10 files go at a time. A photo may have 100 MB, audio and video 96 MB, and any other file 30 MB. Photos a page cannot read, or above 5 MB, become a JPEG first. Each page still refuses what is too much for it.
- Revoada takes the `id` after the `#` because a new address there would end a call. Only what comes after the `#` changes, so the page stays.

The page asks, and `src/share` answers in pieces:

1. The page listens to `toolsappshared` and posts `{"type":"tools-app-share-ready"}` through `window.ReactNativeWebView`.
2. Each piece comes in the `detail` of the event: `{kind:"text",text}`, `{kind:"file",name,mime}`, then `{kind:"chunk",base64}` with up to 512 KB of that file, as many as it takes.
3. `{kind:"end"}` closes it. When nothing waits for that tool, `end` comes alone.

Only the host of the tool the person chose is heard. Pólen asks with `polen-share-ready` and hears `polen-shared-content`, with the same pieces.

## Open an address without loading the page again

The app opens an address of a tool for what was shared, for a notice, for a call and for a widget. When the page of that tool is already loaded, it can go there by itself, so the person does not see it load again.

1. The page posts `{"type":"tools-app-opens"}` when it can take an address.
2. The app sends `toolsappopen` with `{url, files}` in the `detail`. `files` is how many shared files wait for that tool, so the page can keep their place. The files come as always, when the page asks for them.
3. The page opens the address and posts `{"type":"tools-app-opened","url":"..."}` with the same `url`. When it cannot open it, it says nothing.

With no answer in 2 seconds the app loads the address. It also loads it when the page never said `tools-app-opens`, when the host is another one and after each new load of the page. `src/toolview/usePageOpen.ts` holds these rules.

## The recent conversations of a tool

What the drawer lists comes from the pages. A page posts the conversations the person may share into, each time they change:

```json
{
  "type": "tools-app-recents",
  "items": [
    { "id": "stand-plan", "title": "Stand plan", "at": 1767225600000, "state": "works" },
    { "id": "REQ-4", "title": "Broken sign at the door", "note": "REQ-4" }
  ]
}
```

- `id` is what goes in the `talkPage` of the tool. `at` is the last time something happened there, in milliseconds. `state` is `works` or `waits`, and `note` is a short line for when there is no state.
- Up to 30 are kept for each tool, only on the phone. The drawer shows the 8 newest of each, and the search looks at all of them. A conversation the person just shared into counts as new.
- A state older than five minutes is not shown. On iOS the drawer also reads the board of the person's own Hive, with the key `modules/hive-replies` keeps, so the chats of the Hive are always current.
- An empty list erases the conversations of that tool, here and in the share sheet of the phone. The app also erases them when the person leaves the tool, changes the Hive or signs out.
