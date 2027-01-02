# Third-party notices

Apiário includes material from the projects below, under the licenses that follow. The packages it downloads when you build it keep their own licenses.

## Phosphor Icons

The glyphs of the buttons (`src/panels/icons.tsx`, `src/shell/HomeIcon.tsx`), of the iPhone widgets (`targets/widgets/Assets.xcassets/icon-*`) and of the Android widgets and calls (`modules/*/android/src/main/res/drawable`) are paths from Phosphor Icons.

```text
MIT License

Copyright (c) 2020 Phosphor Icons

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Figtree

The Figtree font is copied into the iPhone widgets under the SIL Open Font License 1.1. The notice and the license text are in `targets/widgets/fonts/OFL.txt`.

## ios-keyboard-dictation

The way the iPhone keyboard records, through a web page (`targets/keyboard/EarPage.swift` and `Ear.swift`), follows [ios-keyboard-dictation](https://github.com/stephancill/ios-keyboard-dictation).

```text
MIT License

Copyright (c) 2026 Stephan Cilliers

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Unicode emoji data

The emojis of the iPhone keyboard (`targets/keyboard/EmojiList.swift`) come from `emoji-test.txt` of Unicode 16.0. The words of its search (`targets/keyboard/EmojiWords.swift`) come from the Portuguese annotations of Unicode CLDR 48.

```text
UNICODE LICENSE V3

COPYRIGHT AND PERMISSION NOTICE

Copyright © 1991-2027 Unicode, Inc.

NOTICE TO USER: Carefully read the following legal agreement. BY
DOWNLOADING, INSTALLING, COPYING OR OTHERWISE USING DATA FILES, AND/OR
SOFTWARE, YOU UNEQUIVOCALLY ACCEPT, AND AGREE TO BE BOUND BY, ALL OF THE
TERMS AND CONDITIONS OF THIS AGREEMENT. IF YOU DO NOT AGREE, DO NOT
DOWNLOAD, INSTALL, COPY, DISTRIBUTE OR USE THE DATA FILES OR SOFTWARE.

Permission is hereby granted, free of charge, to any person obtaining a
copy of data files and any associated documentation (the "Data Files") or
software and any associated documentation (the "Software") to deal in the
Data Files or Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, and/or sell
copies of the Data Files or Software, and to permit persons to whom the
Data Files or Software are furnished to do so, provided that either (a)
this copyright and permission notice appear with all copies of the Data
Files or Software, or (b) this copyright and permission notice appear in
associated Documentation.

THE DATA FILES AND SOFTWARE ARE PROVIDED "AS IS", WITHOUT WARRANTY OF ANY
KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF
THIRD PARTY RIGHTS.

IN NO EVENT SHALL THE COPYRIGHT HOLDER OR HOLDERS INCLUDED IN THIS NOTICE
BE LIABLE FOR ANY CLAIM, OR ANY SPECIAL INDIRECT OR CONSEQUENTIAL DAMAGES,
OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS,
WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION,
ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THE DATA
FILES OR SOFTWARE.

Except as contained in this notice, the name of a copyright holder shall
not be used in advertising or otherwise to promote the sale, use or other
dealings in these Data Files or Software without prior written
authorization of the copyright holder.
```

## Android dictionaries

The words of the iPhone keyboard (`words-pt.txt` and `words-en.txt`, in `targets/keyboard/assets`) come from the Brazilian Portuguese and American English dictionaries of the Android keyboard, LatinIME. `scripts/keyboard/words.mjs` leaves the rare ones out and changes how each word is weighed.

Copyright (c) 2008, The Android Open Source Project. Licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE).

## Tatoeba

How often each word appears, in the same two files, and which word follows another, in `pairs-pt.txt` and `pairs-en.txt`, were counted in the Portuguese and English sentences of [Tatoeba](https://tatoeba.org), by its contributors, under [CC BY 2.0 France](https://creativecommons.org/licenses/by/2.0/fr/). No sentence is included.

## Twilio Voice SDK, only if you turn it on

The build downloads the Twilio Voice SDK when `app.twilioCalls` is `true` in `company.json`. It is not open source: it comes under the [Twilio Terms of Service](https://www.twilio.com/legal/tos). Without it, a tool still places and receives calls through its own server.
