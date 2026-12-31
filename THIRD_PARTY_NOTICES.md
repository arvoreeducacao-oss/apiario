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

## Twilio Voice SDK, only if you turn it on

The build downloads the Twilio Voice SDK when `app.twilioCalls` is `true` in `company.json`. It is not open source: it comes under the [Twilio Terms of Service](https://www.twilio.com/legal/tos). Without it, a tool still places and receives calls through its own server.
