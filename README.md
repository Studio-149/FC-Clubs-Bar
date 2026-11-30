# FC Clubs Bar

FC Clubs Bar is a BUSY Bar companion for club and player statistics and manually timed Clubs sessions.

## Try club setup

Use Node 24. Build the BUSY Bar package and start the local setup page from this repository.

```sh
npm ci
npm run build
npm run setup
```

1. Upload `dist/dev.studio149.fcclubsbar.tgz` in the **Apps** tab of the BUSY Bar web interface.
2. Open `http://127.0.0.1:4173` on the computer running the setup page. Search by club name or paste an official EA Clubs overview link. Choose the club and a favorite player, then click **Copy value**.
3. Open **Apps → FC Clubs Bar** in the BUSY web interface. Replace the contents of **Club setup** with the copied value, then start or restart the app.

The setup page reads live EA data for FC27 on `common-gen5`. It runs on your computer and hands one setting to the Bar. Set `FC_CLUBS_SETUP_PORT` to use a different local port. [Setup design](docs/SETUP.md) · [BUSY app management](https://docs.busy.app/bar/apps-and-integrations/manage-apps)

## Club and player overview

The Bar fetches the club's W/D/L record and current roster from EA when the app starts. The front shows wins, draws, and losses in separate columns. Turn the wheel clockwise to open the favorite first, then browse the squad and return to the club. The front player page shows the player's name, goals, assists, and a position-specific percentage where available. The rear has room for full labels and the favorite indicator. Short Back exits.

Press the wheel once to see matches and win rate for the club, or appearances and goals plus assists per match for a player. Press it again to return to the overview. Turning the wheel opens the next overview. Club matches and win rate use the displayed W/D/L record. Player details appear when EA supplies appearances.

The front fills the display edge to edge with gradients based on the FC Clubs iOS Electric Blue theme. Wins are teal, draws are indigo, and losses are red. Goals are magenta, assists are mint, and the progress bar uses the player's position color.

The current build uses the same **Club setup** value as version 0.1.0. Upload a newer package through **Update app** in the BUSY Apps tab to carry the selection forward. To download a review build, sign in to GitHub, open the latest successful run, and download the `.tgz` under **Artifacts**. [Review builds](https://github.com/Studio-149/FC-Clubs-Bar/actions/workflows/review-package.yml)

## If the Bar cannot reach EA

EA returned HTTP 403 to direct requests on the tested physical Bar running firmware 1.5.1. EA helper v2 loaded the stats on that Bar. [Hardware test results](docs/ea-data/README.md#available-evidence)

Press OK on the club error screen to retry. For a persistent connection error, download `ea-relay-v2.mjs` from the same GitHub build and run it using Node 24 on a computer on the Bar's Wi-Fi network.

```sh
node --use-env-proxy ea-relay-v2.mjs
```

Paste the address printed by the helper into **EA relay** in the BUSY Apps tab and restart FC Clubs Bar. The helper fetches the club record and roster from EA while it runs. Clear **EA relay** and restart to connect directly again.

## Planned session tracking

- Use the physical Start/Pause button to start and end a session.
- Check completed league, playoff, and friendly matches about once a minute while the app is open.
- Show the club's wins, draws, and losses and the players' position-appropriate stats. Outside a session, show overall club and player stats.
- Offer a setting for an automatic follow-up check after End to reconcile late results from within the session.

## Verify EA discovery

The development check resolves an official overview link, loads the roster, and checks that a name search returns the same club.

```sh
node scripts/check-ea.mjs '<official EA Clubs overview link>'
```

If your network requires an HTTP proxy, add `--use-env-proxy` after `node` on a current Node 24 release.

[EA data intake](docs/ea-data/README.md) lists the evidence already available and where to add captures. [Open questions](docs/ea-data/QUESTIONS.md) records the remaining product and data choices.

## Backlog

1. Consider refreshing the last session summary on demand. Holding OK is a candidate gesture.
2. Import the selected club or player from the FC Clubs mobile app after the first release.
