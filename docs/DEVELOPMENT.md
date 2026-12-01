# Development and handoff

## Status at pause

Work paused on **1 December 2026** at review build **0.3.4**. Club search, official EA link setup, the saved favorite, and the club and squad displays are implemented. Session tracking remains planned. The app ID is `dev.studio149.fcclubsbar` and the review branch is `one-paste-setup`. [Review branch](https://github.com/Studio-149/FC-Clubs-Bar/tree/one-paste-setup)

The physical Bar on firmware **1.5.1** displayed live EA stats with app **0.3.1** and **EA helper v2**. The tested direct requests from **0.3.1** and **0.3.2** both received HTTP 403. The cause of the 403 is open. The relay in this review build retains the same two routes and upstream headers. [EA connection evidence](ea-data/README.md#available-evidence)

## Code map

| Files | Runtime and responsibility |
| --- | --- |
| [`src/main.ts`](../src/main.ts), [`shared/device.ts`](../shared/device.ts) | JerryScript on the Bar. Read settings, handle inputs, fetch the two overview responses in order, and draw the active screen. |
| [`src/overview-screen.ts`](../src/overview-screen.ts) | Pure display construction. Use the 72×16 front for compact stats and the 160×80 rear for labels and guidance. The right edge of the rear is reserved for BUSY status icons. |
| [`shared/ea-discovery.ts`](../shared/ea-discovery.ts), [`shared/setup-value.ts`](../shared/setup-value.ts) | Shared by Node and the Bar. Model the FC27 `common-gen5` identity, validate EA responses and URLs, and serialize settings. Keep these modules compatible with JerryScript. |
| [`scripts/serve-setup.mjs`](../scripts/serve-setup.mjs), [`web/`](../web) | Node serves the local browser page. The page shows EA search results and the player picker and hands the user one value to paste. |
| [`scripts/ea-http.mjs`](../scripts/ea-http.mjs), [`scripts/check-ea.mjs`](../scripts/check-ea.mjs) | Node transport for setup and a live check of an official EA link, its roster, and its club-name search results. |
| [`scripts/ea-relay.mjs`](../scripts/ea-relay.mjs) | Standalone Node helper. It accepts the club record and roster routes for `common-gen5` from local clients, uses the FC Clubs iOS client headers upstream, and caps the decoded body at 32 KiB. |
| [`src/appmeta/`](../src/appmeta/), [review build workflow](../.github/workflows/review-package.yml) | App identity, settings schema, icons, and artifact definitions. CI builds the `.tgz` and uploads the standalone helper as `ea-relay-v2.mjs`. |

## Runtime behavior

- The app reads settings once at launch. A valid `club_setup` opens the club overview. If `ea_relay` is filled in, both data requests use that origin. A restart is required after editing either setting. Keep the six-field setup format and schema version compatible with existing installs. [Settings format](SETUP.md#settings-and-compatibility)
- Overall record loads before roster stats. Each result can independently be loading, ready, or unavailable. Short OK on the club error view retries unavailable data, while ready data is reused. Turning the wheel opens the favorite first if still present, then the other players in name order. The app holds results for the current run.
- Drawing uses stable element IDs. It clears elements that leave the screen and combines redraws queued while a draw is in flight. Back schedules removal of the final input listener after the callback returns.
- The app manifest requests a 192 KiB JS heap. The direct reader rejects declared response sizes above 32 KiB before calling the firmware's JSON parser. The helper counts bytes as it reads them and emits a bounded response with `Content-Length`. The direct reader's size check depends on the header, so larger or chunked EA payloads need their own memory and parser checks before adding match requests.
- The club record uses EA's `ties` field for draws. Club detail derives matches and win rate from W/D/L. Player detail divides goals plus assists by games played when all inputs exist and appearances are positive. Overview uses EA's supplied shot, pass, and tackle percentages by broad position. Missing values display as `-` and zero stays visible as zero.

## Build and verify

Use Node 24. The app builds from its own lockfile and repository. For a release or review build, keep the versions in `package.json`, `package-lock.json`, and `src/appmeta/manifest.json` in sync.

```sh
npm ci
npm test
npm run typecheck
npm run build
```

Run the Lab's pinned smoke check from the Lab checkout when available. It exercises packaging, launch, input and exit on its 1.4.1 emulator. Use the 1.5.1 emulator for the setup upgrade, relay, and data card scenarios. A hardware test must use the physical Bar's own network connection. [Official BUSY guidance](https://go.busy.app/agents) · [Emulator](https://github.com/busy-app/busybar-emulator)

```sh
node scripts/emulator.mjs smoke /absolute/path/to/FC-Clubs-Bar
```

For discovery, pass a real FC27 current-gen overview link to the CLI. This check uses the computer's network, so it proves only the computer-side data path.

```sh
node --use-env-proxy scripts/check-ea.mjs '<official EA Clubs overview link>'
```

### Review build 0.3.4 verification

| Check | Result |
| --- | --- |
| Node 24.22.3 | Clean install, all six tests, typecheck, and package build passed. |
| Live setup in Chromium | Name search and EA link both loaded the example club and roster. The generated setting was copied, and changing clubs cleared the old selection and copy status. |
| Lab emulator 1.4.1 (API 27.15.0) | The package installed, opened the setup screen, handled input, and exited on Back. |
| Emulator 1.5.1 (API 27.16.0) | An update from 0.3.0 retained the saved club and favorite. After OK retried a failed connection, the relay loaded live EA club and favorite cards. The wheel, details, and Back worked. A controlled HTTP 403 stayed visible in the app logs for both requests. |
| Relay response limits | A local test served JSON and passed through 403, accepted exactly 32 KiB, and cancelled a stream that exceeded the cap. |

The hardware evidence at pause is from 0.3.1 with helper v2. The 0.3.4 verification above used emulators and the local browser. [EA connection evidence](ea-data/README.md#available-evidence)

## If work resumes

1. Close the direct-connection investigation on physical firmware. Capture the Bar's HTTP response and run a controlled direct check before choosing a supported data path for a public release. Use the local helper to reproduce the known working hardware path. [Hardware diagnostic and firmware reproduction](ea-data/BUSY-FETCH.md)
2. Implement manual **Start/Pause** session boundaries. A session should check completed league, playoff, and friendly matches about once a minute while the app is open. Keep the manual end time fixed if an optional automatic follow-up finds a late result. Validate completion times, forfeits, duplicate and corrected results, and restart recovery with bounded data.
3. Confirm the late-result setting and manual summary refresh interaction. Holding OK was a candidate for manual refresh. [Open questions](ea-data/QUESTIONS.md)
4. Consider importing the club and favorite from the FC Clubs mobile app after the first release.
