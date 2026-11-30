# EA data intake

## Available evidence

- The FC Clubs mobile repository has its [EA API map](https://github.com/btutal/fcclubsapp/blob/251ca4cc841875c171dc83162d84f37d99c0d812/docs/API_MAP.md), [provider client](https://github.com/btutal/fcclubsapp/blob/251ca4cc841875c171dc83162d84f37d99c0d812/ios/fcclubsapp/Networking/ProClubsAPIClient.swift), and [sanitized FC27 captures](https://github.com/btutal/fcclubsapp/tree/251ca4cc841875c171dc83162d84f37d99c0d812/ios/fcclubsappTests/Fixtures/ProviderContracts/FC27Candidate/observed/common-gen5).
- The live check resolved the [Mature Play FC overview link](https://www.ea.com/games/ea-sports-fc/clubs/overview?clubId=12927&platform=common-gen5), returned eight player names, and found the same club through both leaderboard search routes.
- A separate live check loaded overall stats and one match each from `leagueMatch` and `playoffMatch`. `friendlyMatch` returned an empty array for the example club. Match completion timing and forfeit interpretation still need validation.
- The native discovery probe built, loaded four sanitized EA captures through a test server, and exited cleanly on Back in the Lab's BUSY 1.4.1 emulator. The direct probe reached the five-second network timeout in this environment. The physical test target is firmware 1.5.1.
- The physical Bar loaded the saved club and reported EA unavailable. The 1.5.1 emulator timed out on both direct requests and loaded the live Mature Play FC record and roster through the local EA helper. After starting a stopped helper, pressing OK on the emulator recovered the stats.
- The Bar reached the helper on the physical test network. Both upstream requests returned HTTP 403 to the helper. The first helper build reported those responses as 502. A curl check on the same Mac ended with an HTTP/2 stream error before any status arrived. The revised helper uses the FC Clubs iOS provider headers and passes through EA's HTTP status.
- The hardware retest confirmed that FC Clubs Bar v0.3.1 displayed live favorite-player stats on a physical BUSY Bar running firmware 1.5.1 with EA helper v2 on the Mac.
- The physical Bar received HTTP 403 on direct connections with v0.3.1 and v0.3.2. The v0.3.2 experiment supplied the EA headers used by helper v2. A local echo server on the 1.5.1 emulator captured two User-Agent field lines, the firmware default followed by the app value. The review build uses the app's original request format and routes requests through **EA relay** when configured. [Firmware request headers](https://github.com/busy-app/busybar-firmware/blob/2847aa037360490a2e7806fcc5c03f2ac3544bb3/lib/fetch/fetch.c#L232-L259)

## What to add here

The live discovery check can run with the overview link alone. Add these files to this folder if you have the relevant captures.

| Filename | Contents |
| --- | --- |
| `fc27.postman_collection.json` | Optional request definitions for club search, club info, overall stats, members, and league, playoff, and friendly matches. Include method, URL, and query parameters. |
| `fc27-friendly-match.json` | One nonempty `friendlyMatch` response. |
| `fc27-forfeit-match.json` | A match that ended early, with the outcome seen in-game written down separately. |
| `match-timing.md` | When a match ended in-game and when it first appeared in EA's completed-match response. Include the date and time zone. |

This repository is public. Share sanitized examples and leave out auth tokens, cookies, Postman environment secrets, and private data. Keep the original field names and value types. If you pseudonymize an ID or player name, use the same replacement across related files.

Put answers and any capture notes in [QUESTIONS.md](QUESTIONS.md), or reply in the Codex chat.
