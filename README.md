# FC Clubs Bar

FC Clubs Bar shows the club record and squad statistics for one EA Sports FC27 club on BUSY Bar. The review build supports club-name search, official EA overview links, and one saved favorite player on current-gen platforms.

**Paused as of 1 December 2026.** The current review build is **0.3.4** on [`one-paste-setup`](https://github.com/Studio-149/FC-Clubs-Bar/tree/one-paste-setup). Manual session tracking remains planned. The working connection on the physical Bar used the local EA helper. [Verification and next steps](docs/DEVELOPMENT.md#status-at-pause)

## Install and configure

Download `dev.studio149.fcclubsbar.tgz` from the latest successful review build on GitHub Actions, or build it locally. To build the package and open the local setup page, use Node 24 and run these commands from the review branch. [Review builds](https://github.com/Studio-149/FC-Clubs-Bar/actions/workflows/review-package.yml)

```sh
npm ci
npm run build
npm run setup
```

1. Upload the `.tgz` in **Apps** in the BUSY Bar web interface. The local build writes it to `dist/dev.studio149.fcclubsbar.tgz`. Use **Update app** for an existing installation to keep its saved club and favorite.
2. Open `http://127.0.0.1:4173` on the computer running `npm run setup`. Search for the club or paste its official EA overview link. Choose a favorite from the roster and click **Copy value**.
3. In **Apps → FC Clubs Bar**, paste the value into **Club setup**, then start or restart the app.

You can close the setup page after saving. FC Clubs Bar reads its settings at startup. [Setup and troubleshooting](docs/SETUP.md)

## Club and player overview

The front uses the full color display for wins, draws, and losses or a player's goals, assists, and featured percentage. The rear shows fuller labels and the favorite indicator. The palette follows the FC Clubs iOS Electric Blue theme.

| Control | Action |
| --- | --- |
| Wheel | Browse the club and squad. Turning clockwise from the club opens the favorite first if that player is still in the roster. |
| Short OK | Toggle details. The club shows matches and win rate. Players with appearance data show games played and goals plus assists per game. On the club error screen, OK retries stats that failed to load. |
| Short Back | Exit. |

## If the Bar cannot reach EA

EA returned HTTP 403 to direct requests on the tested physical Bar running firmware 1.5.1. EA helper v2 loaded the stats on that Bar. Use the helper from the same GitHub Actions build or run `scripts/ea-relay.mjs` directly from the repository. [EA connection evidence](docs/ea-data/README.md#available-evidence)

Run the downloaded helper with Node 24 on a computer on the same local network as the Bar.

```sh
node --use-env-proxy ea-relay-v2.mjs
```

Paste its printed address into **EA relay** in the BUSY Apps tab and restart FC Clubs Bar. Leave the helper running while the Bar needs it. Clear **EA relay** and restart to use direct EA requests again. [Helper details](docs/SETUP.md#local-ea-helper)

## Development and handoff

The [development guide](docs/DEVELOPMENT.md) covers the code, build, verification, and deferred work. The [EA data intake](docs/ea-data/README.md) records endpoints and physical-device evidence. [Open questions](docs/ea-data/QUESTIONS.md) lists decisions to revisit if work resumes.
