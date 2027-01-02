# Dictation

The person talks in any app and the text lands where the cursor is. The audio goes to the notes tool, which answers with clean text. On the iPhone this comes as a keyboard that also types. On Android it is a voice keyboard, and the person goes on typing in the keyboard they already use.

The setup is a page of the notes tool, because the dictation is hers. Settings, Ditado opens it, and the app lends it what it needs: see "The setup of the keyboard" in `docs/pages.md`.

## The keyboard of the iPhone

- It lives in `targets/keyboard`. The person adds it once in the settings of the iPhone, turns on full access and reaches it by the globe key. iOS does not tell the app that full access is on. The keyboard writes it down each time it opens, and the app looks for it every second while the page is on the screen.
- It looks like the keyboard of the iPhone. The measures in `KeyStyle.swift`, `KeyPopups.swift` and the table in `KeyGlyph` come from screenshots of iOS 26, at 402 and 440 points wide. On iOS 27 the emoji key has the filled face of `Grin.swift` and 123 is bigger. Before iOS 26 the keys follow the older look: gray action keys and words on the space and return keys.
- The keyboard of the system writes with SF Compact, which other apps cannot use. `KeyFace` narrows the system font, and gives it a little more weight, until each letter and sign matches.
- iOS does not give a keyboard the touches that land on a transparent point. The whole keyboard has a background nobody can see, so the gaps between the keys and the gaps of the mark work too.
- iOS puts its own globe and its own microphone under every keyboard. Since iOS 26 it also leaves 17 empty points on top, as soon as the keyboard of the system has been on the screen once. The keyboard gets the same measures with them and without them, and no setting takes them out. So the bar gives them back (`KeyStyle.strip`): it has 35 points instead of 52, and the whole keyboard ends with the height of the one of the system. What the person touches there is 35 points tall, and not the 44 of the rest of the app: iOS keeps what is above, and the first row of keys starts right below.
- The bar on top has the mark of the notes tool and three suggestions. Without suggestions, or in a field that refuses them, only the mark stays. The mark sits at the right end and starts the dictation. It is not a microphone because iOS keeps its own right below. On iOS 26 the fix that the space key is about to make sits in a lighter pill, like the one of the system.
- iOS does not lend its autocorrection to a keyboard, so this one has its own. `Speller.swift` weighs each word of its lists by where the fingers landed (`TypedWord.swift`), by how common the word is and by the word before, and the space key or a punctuation mark puts the best one in when it is clearly better than what was typed. A letter next to the right one, a missing, extra or swapped letter, a missing accent and two words typed together are fixed. Laughs, short words in capitals and names in the middle of a sentence stay. After a fix, the delete key takes the space out and the bar offers the typed word between quotes, like the bubble of the system. Touching it puts the typed word back or refuses the fix that is about to go in: the keyboard keeps that word and never fixes it again. Typing on keeps nothing. The names of the contacts and the text replacements come from iOS, in `Words.swift`.
- The keyboard corrects and suggests in Portuguese and English at the same time, without a key to choose. Each language is a `Tongue`, with its words (`words-pt.txt`) and the words that follow each one (`pairs-pt.txt`). The last ten words of the field say how likely each language is now, and a word of the less likely one costs more. A field that starts empty leans to Portuguese. That is why `to` becomes `tô` after `eu` and stays after `I want`.
- `node scripts/keyboard/words.mjs` makes the lists again, from the Android dictionaries and the sentences of Tatoeba. `scripts/keyboard/slips.tsv` has what must be fixed and what must stay, with the text before in the third column, and the CI runs it with `check.swift`.
- The key next to 123 opens the emojis, in `EmojiPad.swift`, with the measures of the iPhone panel. iOS does not let a keyboard open the one of the system. Holding an emoji offers its skin tones. The list in `EmojiList.swift` comes from `emoji-test.txt` of Unicode, without the ones an older iOS cannot draw. On iOS 27 the panel has the look of that version: bigger emojis in four rows, the icons of `TabIcon.swift` and the search on top. The search is in `EmojiSearch.swift` and `EmojiFinder.swift`. What the person types there stays in the keyboard, and the words in `EmojiWords.swift` are the Portuguese names and keywords of Unicode CLDR. Before iOS 27 there is no search.
- The keyboard sends nothing of what the person types. It keeps only the last emojis, their skin tones and up to 500 words the person refused to have fixed, on the phone. Only the audio of a dictation leaves the phone, and the file is erased when the text arrives, when the person cancels and when the keyboard closes.
- iOS does not let a keyboard record by itself. The recording happens in a web page nobody can see, in `EarPage.swift`, because WebKit captures the sound in a process of its own. The page asks for the microphone when the person touches the mark, sends the sound to `Ear.swift`, which writes the file, and stops by itself when the keyboard goes away. If iOS refuses the microphone, the bar shows the name of the error.

## The voice keyboard of Android

- `VoiceKeyboard`, in `modules/dictation/android`, is an input method with only a voice. The person turns it on once in the settings of the phone, and reaches it by the button of keyboards that Android puts below the keyboard.
- It starts to listen as soon as its board is on the screen, and not before, because Android gives the microphone only to a keyboard the person can see. The board, in `VoiceBoard.kt`, has the sound, the time, a button to go back and one to write.
- After the text goes in, or when the person goes back, the keyboard they had before returns by itself. If the board closes in the middle, the next field opens with that keyboard too, so the microphone does not open again without a choice. The exception is a board that closed as soon as it opened, which Chrome sometimes does when the keyboard changes: the next tap on the field listens.
- It does not listen on a password, in `SecretInput.kt`. When the field does not take the text, it goes to the clipboard.
- The microphone closes with the board, and the audio file is erased when the text arrives, when the person goes back and when the board closes.
- It reads one character, the one before the cursor, to know if the text needs a space. It keeps nothing and sends only the audio.
- There is no accessibility service. A microphone that floats above every keyboard would need one, and Google Play asks for a declaration to let an app use it.
- The input method runs in the process of the app, so the cover of `docs/pin.md` leaves its window alone.

## The key

`modules/dictation` gives the keyboard the address and the token of the notes tool, and signing out erases both.

- On the iPhone they stay in the keychain of the phone, in the group of the keyboard, which the app can reach too. The keyboard has no app group, so its identifier needs no capability at Apple. The first time a new install opens erases them, because the keychain outlives the app.
- On Android they stay sealed by a key of the Android Keystore, in `DictationStore.kt`.

## The server

`POST /api/app/dictation` of the notes tool takes a form with `audio`, `ms` and `language`, and `Authorization: Bearer` with the token of the app. It answers `{ "text": "..." }`, 401 when the token is no longer good and 422 when nobody spoke.
