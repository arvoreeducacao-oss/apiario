# What the app gives a page

Each tool is a web page. The app lends it things a page cannot do alone.

## The recorder and the ZumZum page

The app records, keeps, seals and sends the audio. The page of ZumZum may draw the recording, and only asks.

- `PAGE_RECORDER_SCRIPT`, in `src/toolview/pageRecorder.ts`, gives the page `window.toolsAppRecorder`. The page hears `toolsapprecorderready` when it arrives.
- The page calls `take()` to say it draws the recording. From then on the app does not open its panel over ZumZum, does not show the time over it, and leaves the record button to the page. A page that never calls it keeps the panel of the app.
- `start()` answers with one word, such as `started`, `not-allowed`, `no-key`, `offline` or `canceled`. The page also asks to `pause`, `resume`, `stop`, `retry`, `discard` and `openSettings`.
- `toolsapprecorder` tells the state at each change, and `toolsapprecorderlevel` tells the voice level ten times a second while the page is on the screen.
- The sign-in, the check of a new key and the question before the audio is deleted are always of the app. The page never receives the key.
- Only the host of ZumZum is heard. A new page starts without the recording, and calls `take()` again.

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

## Share with Pólen

Both phones list Pólen in the share sheet for text, links, photos and files. The app opens a new chat with everything in the message box, and nothing is sent until the person sends it.

- `modules/share-inbox` keeps what was shared on the phone until the page takes it, for one hour at most. On Android it also holds the activity in the share sheet. On iOS the share sheet runs `targets/share`.
- Up to 10 files go at a time, each one up to 30 MB. Photos the page cannot read, or above 5 MB, become a JPEG first.
- `src/share` gives it to the page in pieces.
