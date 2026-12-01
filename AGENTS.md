# FC Clubs Bar

Start each BUSY task with [the current BUSY agent instructions](https://go.busy.app/agents). Verify the intended firmware API before adding device calls.

Read the [development handoff](docs/DEVELOPMENT.md) for the review build status, verification and remaining work.

- Node 24 runs the browser setup server and build tools. `src/main.ts` and the shared modules it imports run in the Bar's embedded JerryScript. Keep Node and browser APIs out of those modules.
- Keep the app independently buildable with the locked dependencies. Run `npm ci`, `npm test`, `npm run typecheck`, and `npm run build`.
- The native app reads its own `Club setup` field through `AppsSettingsGet` on startup. Keep the encoded value compatible with the firmware's 255-byte string limit. User edits happen in the BUSY Apps tab.
- Draw for the 72×16 front and 160×80 rear, leaving 12 rear pixels for the firmware status area. Use one input listener, short taps, and defer removal of the last listener until its callback returns. Keep display requests and remote network requests sequential.
- If the Studio 149 Lab is available, use its pinned emulator and `scripts/emulator.mjs smoke` for an isolated check. Exercise changed setup behavior as well. Keep generated packages, emulator state, and screenshots out of Git. Report emulator and physical-device results separately.
