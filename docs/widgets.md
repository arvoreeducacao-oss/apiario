# Widgets

The home screen widgets of both phones, and the live activity of the Hive on the iPhone.

Both phones have the same five: a widget the person asked Pólen for, the apps honeycomb, ask Pólen, record a meeting and the notices that wait for the person.

- Android draws them in Kotlin, in `modules/home-widgets/android`, and the person changes the look inside the app.
- iOS draws them in SwiftUI, in `targets/widgets`, and the person changes the look by holding the widget. `targets/notices` is the service extension that keeps each push for the widget, even with the app closed.

## The widget the person asked Pólen for

- The person asks for it in a Pólen chat and allows it once. Pólen reads the numbers every 15 minutes, seals them with the public key of each phone and leaves the boxes on Ferrão. The app fetches them with `GET /widgets/v1/boxes` and opens them on the phone, so nobody on the way reads them.
- `src/widgets/widgetPhone.ts` gives Ferrão the key of the phone after the person signs in, and takes it back when they sign out. The key and the token stay in the keychain on iOS, and behind a key of the Android Keystore on Android. Both are other keys than the ones of the Hive.
- A widget is a list of pieces for three sizes: text, number, progress, ring, split, bars, next, list and button. The faces are in `targets/widgets/PolenFace.swift` and `PolenPieces.kt`. A phone skips a piece it does not know, so Pólen may send new ones before the app learns them.
- The last boxes stay on the phone. With no connection the widget shows them with the time of the reading, and it also shows the time when the reading is older than 45 minutes.
- On Android the page asks the app to put the new widget on the home screen with the message `polen-widget-on-phone`. iOS has no such call, so the page shows the steps.
- Android redraws it with the light or dark look of the phone at each reading, not at the moment the look changes, because the widget is a picture.

The iPhone also has three for the Hive:

- **Hive agora** shows the chats that are open on the screen of the person's computer, in the same order, after the ones that wait for an answer. A chat off that screen shows up only when it waits. Each row has the state, the title and since when, and a tap opens that chat. The line with the question or the last step appears only for a chat that waits, and for every chat in the large size, which also shows the plan ("3 de 5"). The answers are on the notices, not here. With "Cor do app" it follows the light or dark look of the phone. On the lock screen it shows counts only: no chat name and no question.
- The **live activity** of the Hive sits on the lock screen and in the Dynamic Island while chats wait or work. See below.
- **Novo chat no Hive** opens a new chat, already listening. It is a widget, a lock screen circle, a Control Center control and a shortcut.
- They read `GET /sync/board` of the person's own Hive with the key `modules/hive-replies` keeps, and open what is sealed on the phone. The code they share with the notices lives in `targets/notices/shared`; the other folders link to it.
- iOS decides when a widget may refresh. A question refreshes it at once, because its push does, and so does leaving the app. Otherwise it is every 15 minutes or so. The time in each row counts by itself, and after 25 minutes without a refresh the widget says when it last looked.

## The live activity of the Hive

- It needs iOS 17.2. The Hive starts it from outside, with the app closed, when a chat waits or a chat on the screen of the computer starts to work, and takes it away five minutes after the last chat stops.
- `modules/hive-replies` tells the Hive where to push: the token that starts a card and the token of the card on the screen. It follows them from the launch of the app in native code, because the web side waits for the PIN. It also tells when the person dismissed the card, and which build is speaking: a new build tells the Hive that the card left with the update, so it puts another one up. If two cards arrive, only the newest stays.
- The way is Hive, then Ferrão (`POST /v1/live`), then Apple. The content is sealed on the computer and opened in `targets/widgets/HiveCard.swift`, so nobody on the way reads it.
- The card has a key of its own, `CardKey.hive`, kept in a file of the app group. iOS does not let a live activity read the keychain while it draws, and the simulator does not show that. The key opens the cards of this phone and nothing else: the key that signs and opens the chats stays in the keychain. If the card cannot be opened, it says "Toque para ver seus chats".
- Each cell of the honeycomb is a request on the board of the chat. The one of the moment fills at each step of the plan; the green ones are done, the bright outlines are in line and the faint ones are texture. A chat with no board draws the steps of its plan.
- When a chat asks something, the cell takes the whole card, with the question and up to two short answers. A longer list shows the first answer and a way to the chat. The island opens by itself with the same. Anyone who sees the lock screen reads the question, unless the phone hides previews; to answer, iOS asks for the face or the code first.
- An answer runs `AnswerOnCard` in the app, with no screen: `HiveCardAnswers` sends it with the key of the phone, writes on the card what became of it and takes the notice of that question away.
- iOS gives a live activity about two seconds of movement at each update and nothing in between, so the liquid moves only when something changes. With the screen always on and dimmed, the card stays dark.
- With no word from the Hive for 45 minutes, the card says so and stops the clock.
