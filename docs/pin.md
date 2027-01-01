# The PIN

What stands between the lock screen of the phone and the tools.

The person creates a six-digit PIN the first time they open the app, and the app asks for it every time it comes back to the screen. Nothing else mounts before the PIN is right: no login, page, notice or shared file. The widgets and the share drawer live outside the app, so they show the titles of recent conversations without it, like the notices of the phone do.

- `src/lock` holds the rules. The phone's own screen lock has to confirm the person before a PIN is created, so a phone without one cannot use the app.
- The PIN is never stored. `modules/app-lock` stretches it with PBKDF2 and `expo-secure-store` keeps the result on that phone only.
- A try counts before it is checked. The fifth wrong PIN starts a wait that grows, and the tenth signs the phone out of every tool, like "Esqueci o PIN" does.
- `modules/app-lock` also covers the app natively the moment it leaves the screen, because React Native stops drawing in the background. The cover leaves only when the lock is on the screen.
- Coming back from the camera or the file picker that the app itself opened does not ask for the PIN, for two minutes at most.
