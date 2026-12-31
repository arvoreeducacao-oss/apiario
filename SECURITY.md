# Security

Apiário signs people in, keeps keys on the phone and records audio, so we take reports seriously.

## Report a vulnerability

Use **Report a vulnerability** in the Security tab of this repository. It opens a private conversation with the maintainers. Please do not open a public issue or pull request for it.

Tell us what an attacker can do, the steps to reproduce it and the version or commit you tested. We credit you in the fix, unless you prefer otherwise.

## Supported versions

Fixes go to `main` and to the next release. Older releases do not get separate fixes.

## What to expect from the design

- Tokens and keys stay in the keychain on iOS and behind the Android Keystore on Android. They never go to a log.
- The PIN is never stored. The phone keeps only a stretched form of it, and the tenth wrong try signs the phone out.
- Chat text, answers and widgets are sealed for the phone. The push services never read them.
- A page can only use the native pieces lent to its own tool, and only from the address in the configuration.
