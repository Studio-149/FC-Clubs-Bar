# Open questions

These are checkpoints for a future restart of the project. The review build targets FC27 on `common-gen5`, with one saved club and favorite.

## Club setup

- Where should the dedicated setup page run if a public release proceeds? The review flow uses a local browser page. [Setup design](../SETUP.md)
- Does a future release need any editions or platforms beyond the verified FC27 current-gen data path?

## Sessions and device testing

- Should the automatic late-result follow-up be enabled by default? How soon after End should it check, and how long should it keep checking?
- What is returning the 403 to the physical Bar? Capture its direct response first, then test on-device header replacement if BUSY supports it. [Hardware diagnostic](BUSY-FETCH.md)
- Is a manual refresh of the last session summary useful? Holding OK is a candidate interaction.

## EA examples

- Can you share one nonempty FC27 friendly response and, if available, a forfeit where you know what the game displayed as the result?
- Can you note when a match ended and when it first appeared in EA's response? Use the same match for both observations so we can check which timestamp to use for the session boundary.
