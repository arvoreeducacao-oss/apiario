# The demo

What a person without an account sees.

"Ver demonstração" opens the seven tools with invented data. It is on the sign-in screen of each tool, and on the screen that says a tool did not open, while nobody has signed in. It needs no account, no network and no VPN. The review of the stores uses it, because only the accounts of the company get in. In the example company it is the only way in.

- `src/demo/content.ts` holds the screens as data, and `DemoTool` draws them in the place of the web view.
- `src/demo/widgets.ts` holds the widgets of Pólen that the home screen shows during the demonstration. The app hands them to the phone with `showSample`, and the phone shows them without reading anything from the network. Leaving the demonstration drops them.
- Nothing leaves the phone: the recorder of the demo keeps the microphone off, and the notices and recent pages are samples.
- The dictation works in the demo with a sample. Settings, Ditado and the first screen of the notes tool open a page with the steps and a field to try it. The app tells the keyboard about the demo with `showDemo`. The keyboard then keeps the microphone off and the bars still, says that the text is a sample, and writes the same sentence each time. A key from a real account wins over the demo.
- The choice stays until the person taps "Sair". Then the samples go away and the sign-in screen comes back.

A tool that gains something the stores should see gains it in the demo too. A tool of your own shows a line that says it has no demo.
