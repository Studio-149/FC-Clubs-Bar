# Browser setup

## What catalog apps do

- GitHub Activity asks users to paste a profile link into the app's settings in the BUSY Bar web interface. The same Apps tab accepts the `.tgz` upload. [GitHub Activity](https://apps.busy.app/apps/app.avachadev.ghactivity) · [BUSY app management](https://docs.busy.app/bar/apps-and-integrations/manage-apps)
- Tasks for Notion shows the web interface address on the rear display during first run. Users configure it in that interface, then the wheel browses the data it loads. [Tasks for Notion](https://apps.busy.app/apps/app.avachadev.notiontasks)
- Hoops keeps sports data requests small by loading one game's detail at a time. That approach is relevant when FC Clubs starts loading completed matches. [Hoops catalog submission](https://github.com/busy-app/busy-apps-catalog/pull/199)

## FC Clubs Bar flow

After uploading the app, open the FC Clubs setup page. Search for a club by name or paste its official EA Clubs overview link. Confirm the club, then choose one favorite player from its roster. A club change requires a new favorite from that club.

BUSY's built-in app settings are generated from a schema. A dedicated page can add search results and a roster picker outside that form. The checked EA endpoint returned JSON to a server request and HTTP 403 when the request carried an outside web origin. The setup page should use a server-side EA request. [BUSY app settings](https://docs.busy.app/bar/dev/js-apps/build#settings)

Two ways to save the selection are under consideration.

| Save option | What the user does |
| --- | --- |
| One paste into the Apps tab | Copy the selection from the setup page, paste it into FC Clubs Bar settings in the same tab used for upload, then start or restart the app. |
| Direct Save to Bar | Connect over USB or Wi-Fi and save from the setup page. Firmware 1.5.1 exposes a local settings write API. The live browser-to-device connection needs testing. |

The recommendation for v1 is one paste. It uses the catalog's existing install and settings flow and keeps all searching and selection in the browser. Direct Save also needs a reachable Bar. Wi-Fi API access uses the user's device authentication. [1.5.1 settings API](https://github.com/busy-app/busybar-firmware/blob/2847aa037360490a2e7806fcc5c03f2ac3544bb3/applications/services/web_server/openapi/apps.yaml#L223) · [BUSY HTTP API](https://docs.busy.app/bar/dev/http-api)
