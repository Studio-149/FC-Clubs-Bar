# EA data intake

The review build reads public FC27 `common-gen5` data. The FC Clubs mobile repository records the [EA API map](https://github.com/btutal/fcclubsapp/blob/251ca4cc841875c171dc83162d84f37d99c0d812/docs/API_MAP.md), [provider client](https://github.com/btutal/fcclubsapp/blob/251ca4cc841875c171dc83162d84f37d99c0d812/ios/fcclubsapp/Networking/ProClubsAPIClient.swift), and [sanitized FC27 captures](https://github.com/btutal/fcclubsapp/tree/251ca4cc841875c171dc83162d84f37d99c0d812/ios/fcclubsappTests/Fixtures/ProviderContracts/FC27Candidate/observed/common-gen5).

## Endpoints

All paths are relative to `https://proclubs.ea.com/api/fc`. Requests include `platform=common-gen5`.

| Request | Identity or search parameter | Use |
| --- | --- | --- |
| `/allTimeLeaderboard/search`, `/currentSeasonLeaderboard/search` | `clubName` | The setup page combines and deduplicates results from both. |
| `/clubs/info` | `clubIds` | Resolve the club in an official overview link or a search result. |
| `/clubs/overallStats` | `clubIds` | Load wins, ties, and losses for the selected club. |
| `/members/stats` | `clubId` | Load the roster and player overview. |
| `/clubs/matches` | `clubIds`, `matchType` | Data source proposed for sessions. Live testing found league and playoff results. The example club had an empty friendly response. |

## Available evidence

| Environment | Result |
| --- | --- |
| Node live discovery | Resolved the Mature Play FC link, returned eight player names, and found the same club through both leaderboard search routes. |
| Native discovery probe on emulator 1.4.1 | Loaded four sanitized EA captures through a test server and exited on Back. Direct EA requests in that Cloud environment reached the five-second timeout. |
| Physical Bar, firmware 1.5.1, direct | App 0.3.1 and the 0.3.2 custom-header experiment both received HTTP 403. |
| Physical Bar, firmware 1.5.1, with the local helper | The first helper got upstream HTTP 403 and returned 502. Helper v2 used the FC Clubs iOS request headers and passed through upstream error statuses. The user confirmed live favorite-player statistics on app 0.3.1 with helper v2. |
| Emulator 1.5.1 with the local helper | The overview displayed live club and roster data. OK recovered after the helper was started following an initial connection failure. |
| Request comparison | The 1.5.1 emulator sent two `User-Agent` and two `Accept` lines with the 0.3.2-style request. Both Bar request formats and five variants returned expected data for both endpoints through the Cloud workspace's proxy. The physical Bar's 403 cause remains open. |

The example link is [Mature Play FC on EA](https://www.ea.com/games/ea-sports-fc/clubs/overview?clubId=12927&platform=common-gen5). [Hardware diagnostic and firmware reproduction](BUSY-FETCH.md)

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
