# Browser setup

## Review flow

1. Install the `.tgz` through **Apps** in the BUSY web interface. If the app is installed, use **Update app** to keep its settings.
2. Run `npm run setup` from the app repository with Node 24. Open `http://127.0.0.1:4173` on that same computer. `FC_CLUBS_SETUP_PORT` changes the port if needed.
3. Search by club name and choose the matching club. You can also paste its official EA Sports FC Clubs overview link. Both paths show the roster so you can select one favorite.
4. Click **Copy value** and paste it into **Club setup** under **Apps → FC Clubs Bar**. If the browser clipboard is unavailable, the page selects the value for you to copy. Start or restart the app.

To switch clubs or favorites, repeat the selection and replace the saved value. The Bar stores one club and one favorite. [BUSY app management](https://docs.busy.app/bar/apps-and-integrations/manage-apps)

## Settings and compatibility

The dedicated page runs on loopback and uses its Node server for EA requests. The browser calls that server's `/api/search` and `/api/roster` routes. Testing found that EA could return HTTP 403 to a browser request with an outside origin. The BUSY Apps tab uses the firmware's schema-generated settings form. [BUSY app settings](https://docs.busy.app/bar/dev/js-apps/build#settings)

`club_setup` is versioned JSON with six fields in order. The first is the format version (`1`), then the edition (`fc27`), platform (`common-gen5`), club ID as a string, club name, and favorite player name. The encoder validates the same format as the Bar's decoder against the firmware's **255 UTF-8 byte** limit. Selections saved since 0.1.0 use this format. If the value exceeds the limit, the page asks you to choose another player. [Settings schema](../src/appmeta/settings.json) · [Setup codec](../shared/setup-value.ts) · [BUSY settings schema](https://developer.busy.app/javascript-applications-settings-schema.html)

## Local EA helper

Setup and the helper are separate programs. Setup finds the club and creates the setting. The helper supplies the two overview responses while the Bar app is running. Use it when direct requests fail on the Bar.

```sh
node --use-env-proxy scripts/ea-relay.mjs
```

Use the printed private IPv4 address with a port in **EA relay**, then restart the app. The helper listens on port `4174` by default. `FC_CLUBS_RELAY_PORT` changes it. If the computer has multiple addresses, use one on the Bar's network. With **EA relay** set, the app sends its overview requests to that address. Clear the setting and restart to make a direct check.

| Symptom | Check |
| --- | --- |
| Search misses a club | Try its official FC27 current-gen overview link. Search combines the all-time and current-season results, and EA can return partial results. |
| `Check club setup` | Copy the entire value again from the setup page and restart the app. |
| `Check EA relay` | Paste the helper's full `http://` address including the port, or clear the setting, then restart. |
| `EA HTTP 403` in direct mode | This was reproduced on a physical Bar running firmware 1.5.1. The local EA helper was the working route on that Bar. |
| `EA TIMEOUT` or `NETWORK ERROR` with a relay set | Confirm the helper is running on the same local network and the saved address still matches its output. Press OK on the club error screen to retry. |

## Catalog references

- GitHub Activity uses the BUSY Apps tab for upload and profile settings. [GitHub Activity](https://apps.busy.app/apps/app.avachadev.ghactivity)
- Tasks for Notion shows the setup address on the rear display and lets the wheel browse the loaded data. [Tasks for Notion](https://apps.busy.app/apps/app.avachadev.notiontasks)
- Hoops loads one game's detail at a time to keep sports responses small. [Hoops catalog submission](https://github.com/busy-app/busy-apps-catalog/pull/199)
