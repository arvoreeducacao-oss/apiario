# Calls

A chat can call the person, a tool can ring the phone, and a room can stay on the lock screen.

## A chat calls

A chat of the Hive can call the person, now or at an hour they asked for. Only the iPhone rings as a call. Android shows the ordinary notice, with the line and the answers.

- The Hive keeps the hour and rings with the computer off. The way is Hive, then Ferrão, then a VoIP push. The push carries no words: the phone reads the line from the Hive with the key `modules/hive-replies` keeps.
- `modules/hive-replies/ios/calls` does all of it in native code, because the phone rings before the web side is up. `HiveCalls` answers for PushKit and CallKit. iOS takes the app down when a VoIP push does not become a call, so every push reports one, and the ones that came late, found a call in progress or are not for this phone end at once.
- `NoticesProvider` gives Ferrão the token that rings, next to the token of the notices. With the notices off, nobody calls.
- When the person picks up, `CallTalk` says the line, listens, and sends each sentence to the chat after a pause of a second and a half. What the chat answers during the call is said too. The voice and the recognition follow the language of the line, Portuguese or English. The recognition stays on the phone when the phone can do it.
- A call with nobody talking hangs up after 30 seconds, or after four minutes when the chat is still working on what the person said.
- A call the person did not take leaves a notice with the line and the answers. The call does not go to the recents of the phone.
- A meeting that is being recorded waits while a call is on, and comes back when CallKit lets the audio go (`CallMicrophone` tells, `MicrophoneLoan` in `modules/meeting-recorder` listens). If the phone does not let it come back from the background, a notice asks the person to open the app.
- `src/calls` draws the call over the app, even over the PIN, because the phone already says it aloud. It shows only what the call says.
- The person hangs up, or 30 seconds of silence do, or the chat does: it writes a `hung_up` note, and the phone ends the call after the last words are heard.
- "Testar", in the settings, rings a call that talks to nobody but the phone. It also asks for the microphone and the speech recognition, which iOS does not ask for on a locked screen.
- The simulator has no call screen, so there the call is picked up at once. Start the app with `SIMCTL_CHILD_HIVE_RING=<url of the notice>` to make one come in. `SIMCTL_CHILD_HIVE_HEARS=<sound file>` speaks for the person.

## A call of a tool

Any tool can ring the phone, and its page can place a call. The system draws the call, and it goes on with the phone locked. It needs an iPhone, or Android 14 or newer. The app knows nothing about the tool: the tool gives the name to show and the voice line.

- `CallDesk`, in `modules/hive-replies/ios/desk`, is the only one that talks to CallKit and PushKit. It keeps one call at a time, of a Hive (`HiveCall`) or of a tool (`ToolCall`).
- To ring, the tool asks Ferrão. The push brings the tool and a ticket. With the ticket the phone asks Ferrão for the name, looks every two seconds whether the call still rings, and takes the line when the person answers. The line comes out once, so only one phone gets it.
- A line is `{ kind: "twilio", token, params }` or `{ kind: "socket", url, token }`. `ToolLine` is what a call asks of its line. `TwilioLine` is the only file that knows Twilio.
- In a `socket` line, the sound goes through the server of the tool, so the call goes on with the page closed. `SocketLine` opens `url`, which must be `wss` and of the host of the page, with `Authorization: Bearer <token>`. After a drop it tries again for 20 seconds with the same token. A 401, 403, 404, 409 or 410 ends the call.
  - Sound travels in binary messages, 16-bit mono PCM: 16 kHz from the phone, 24 kHz to the phone. `CallSound` takes the echo out.
  - The server tells `{ "type": "answered" }`, `{ "type": "show", "shown": { } }`, `{ "type": "quiet" }`, which throws away the sound not played yet, and `{ "type": "end" }`. After each return it tells `answered` and the last `show` again.
  - The phone tells `{ "type": "muted", "on" }` and `{ "type": "page", "message": { } }`. It hangs up with the close code 1000.
- `PAGE_CALL_SCRIPT`, in `src/toolview/pageCall.ts`, gives the page of each tool, but not the Hive, `window.toolsAppCall`. The page hears `toolsappcallready` when it arrives. Without it, the page uses the line of the browser.
- `place({ id, title, subtitle, line })` answers `placed`, `busy`, `microphone` or `failed`. The page also asks to `hangUp`, `mute`, `speaker`, `press` and `openSettings`. In a `socket` line, `send(message)` takes an object to the server, and what the server shows comes in `view.shown`.
- `toolsappcall` tells the state at each change, and `view` keeps the last one: `arriving`, `connecting`, `ringing`, `answered`, `returning` or `ended`. An ended call says why in `ended` and stays in `view` until the next one.
- A page sees only the calls of its own tool. When the person takes a call and comes to the app, the app opens the address the tool gave.
- The simulator has no call screen, so there a call is picked up at once.
- On Android the same work is in `calls`, in `modules/hive-replies/android`. `CallDesk` talks to the Telecom of the system, which keeps the call and the sound alive with the app closed. `CallNotice` is the notice that rings and stays during the call, and `CallActivity` is the screen over the locked phone. Ferrão rings by the token of the notices, with a message that only has the tool, the ticket and the hour.
- Android asks for the microphone when the page places the first call, or when the person answers one. On an older Android there is no `window.toolsAppCall`.

## The card of a call in Revoada

While the person is in a room of Revoada, a live activity shows it on the lock screen and in the Dynamic Island: the room, who is in it, the time, the microphone and the way out. The page tells the state, and the app only draws it.

- `PAGE_ROOM_SCRIPT`, in `src/toolview/pageRoom.ts`, gives the page of Revoada `window.toolsAppRoom`. The page hears `toolsapproomready` when it arrives. On Android it does not exist.
- `show({ title, people, since, muted, connected })` draws the card, and the page calls it again at each change. `people` has the names of the others, and `since` is a time in milliseconds. `leave()` takes the card away.
- `toolsapproomcontrol` tells what the person touched on the card: `microphone` or `leave`. The page acts, and tells the new state.
- The card goes away when the page closes, when it loads again and when the app ends. If the app stops with no goodbye, the card says "Sem sinal" after two and a half minutes (`LiveRoom` in `modules/room-card`).
