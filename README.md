# FC Clubs Bar

FC Clubs Bar is a BUSY Bar companion for club and player statistics and manually timed Clubs sessions.

## Club setup

Search EA for a club by name and let the user confirm a match. An official EA Clubs overview link is the fallback. The Bar remembers one club and one favorite player selected from its roster. Users can browse the whole squad and see the favorite's position-appropriate statistics.

The preferred setup lets users search and select in a dedicated browser view. [Setup research](docs/SETUP.md) covers the catalog examples and ways the page could save the selection.

## Sessions

- Use the physical Start/Pause button to start and end a session.
- Check completed league, playoff, and friendly matches about once a minute while the app is open.
- Show the club's wins, draws, and losses and the players' position-appropriate stats. Outside a session, show overall club and player stats.
- Offer a setting for an automatic follow-up check after End to reconcile late results from within the session.

## First milestone

Start with live EA club search and roster data. The development check uses the FC27 `common-gen5` contract. It resolves the official overview link, loads the roster, and checks that a name search returns the same club. Run it with Node 24.

```sh
node scripts/check-ea.mjs '<official EA Clubs overview link>'
```

If your network requires an HTTP proxy, add `--use-env-proxy` after `node` on a current Node 24 release.

[EA data intake](docs/ea-data/README.md) lists the evidence already available and where to add captures. [Open questions](docs/ea-data/QUESTIONS.md) records the remaining product and data choices.

## Backlog

1. Consider refreshing the last session summary on demand. Holding OK is a candidate gesture.
2. Import the selected club or player from the FC Clubs mobile app after the first release.
