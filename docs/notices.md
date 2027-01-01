# Notices

The app takes notices from a small service of your own. The tools tell the service what happened, and the service sends the push to Apple and Google. Ferrão is the name of ours, and the other documents use it. This page has what the app asks of it, so you can write one.

Without a service the app works, with no notices, no calls and no Pólen widget.

## What the app asks

The address is `notices` in the [configuration](configuration.md). The first four carry the Google ID token of the person in `Authorization: Bearer`.

| Request | What it is for |
|---|---|
| `PUT /v1/device` | Keeps the phone: `pushToken`, `platform`, `appVersion`, `previousToken`, `callToken`, `takesCalls`, `readsNotices`, `cardToken`, `cardKey`. Answers `{ "tools": { "polen": true } }`, the choices of the person |
| `DELETE /v1/device` | Forgets the phone: `pushToken` |
| `PUT /v1/preferences/:tool` | Turns the notices of a tool on or off: `enabled` |
| `PUT /v1/widgets/phone` | Keeps the public `key` of the phone for the Pólen widget. Answers `{ "token" }` |
| `GET /widgets/v1/boxes` | The sealed widgets, with the token of the line above |
| `DELETE /widgets/v1/phone` | Forgets that key |
| `GET /notices/v1/notice` | The private part of a notice, with its ticket |
| `POST /notices/v1/answer` | The answer: `action` and `text`, with the ticket |
| `GET /calls/v1/ring` | Who is calling, with the ticket of the call |
| `POST /calls/v1/answer` | Takes the call. Answers `{ "line" }` once |

A push carries `tool`, `url` and `id`. The app opens `url` only if its host is one of that tool. `ticket` is there when the notice has a private part.

## A notice with answers

A tool can say in a notice who wrote and what, and take the answer from the notice, with the app closed. The app knows nothing about the tool: the tool gives the words and the buttons to Ferrão.

- The push carries the plain words and a ticket. With the ticket the phone asks Ferrão for the private part. Without an answer from Ferrão, the plain notice shows. Neither Apple nor Google sees the private part, and a locked phone shows only the plain words.
- On iOS, `ToolNotice` and `ToolNoticeLook`, in `targets/notices/shared`, bring the words and draw the buttons, and `ToolAnswers`, in `modules/hive-replies/ios`, sends the answer. On Android the same work is in `ToolNotice`, `ToolNoticeCard` and `ToolAnswerReceiver`.
- A button writes a reply, answers with one touch, or opens a page of the tool. The first two need the phone unlocked. `icon` is `call`, `done` or `reply`, and only the iPhone draws it.
- When the tool refuses the answer, the notice comes back with what the person wrote, and the person can try again. When nobody knows whether it went out, the notice comes back without the buttons, so the person looks before sending it twice.
- A newer notice of the same page takes the place of the older one. A quiet one makes no sound and does not count as one more in the inbox.
- `readsNotices`, which the app tells Ferrão with the token of the phone, says that this version knows how to do this.

## A notice that is a card

On iOS 18 and later a notice with an hour can be a card with a button on the lock screen and in the Dynamic Island, in the place of the ordinary notice. Today it is the meeting that is about to start: ZumZum gives the name and the hours, and the button opens the app already recording. That recording has the name of the meeting and its event of the calendar, so ZumZum knows who was invited.

- `cardToken` is the token that lets Ferrão start a card with the app closed, and `cardKey` the public key that seals what is on it. `ToolCardFollower`, in `modules/hive-replies/ios`, gives both. A phone that sends none gets the ordinary notice.
- The attributes are `{ id, tool }` and the state is `{ box }`. The box is X25519, HKDF-SHA256 with the info `tool-card-v1`, and AES-256-GCM. Inside there is `{ title, startsAt, endsAt, url }`, with the hours in seconds. Apple carries the plain words of the notice and never the name of the meeting.
- The key is `CardKey.tools`, in a file of the app group, for the same reason as the one of the Hive: a live activity cannot read the keychain while it draws.
- Each card has a channel at Apple, and Ferrão ends the card there at its hour. The app ends it before that when a recording starts, and when the person signs out.
- The card shows the hours and not a countdown, because iOS draws it again only when an update comes.
