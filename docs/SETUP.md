# Browser setup

## What catalog apps do

- GitHub Activity asks users to paste a profile link into the app's settings in the BUSY Bar web interface. The same Apps tab accepts the `.tgz` upload. [GitHub Activity](https://apps.busy.app/apps/app.avachadev.ghactivity) · [BUSY app management](https://docs.busy.app/bar/apps-and-integrations/manage-apps)
- Tasks for Notion shows the web interface address on the rear display during first run. Users configure it in that interface, then the wheel browses the data it loads. [Tasks for Notion](https://apps.busy.app/apps/app.avachadev.notiontasks)
- Hoops keeps sports data requests small by loading one game's detail at a time. That approach is relevant when FC Clubs starts loading completed matches. [Hoops catalog submission](https://github.com/busy-app/busy-apps-catalog/pull/199)

## FC Clubs Bar flow

After uploading the app, open the FC Clubs setup page. Search for a club by name or paste its official EA Clubs overview link. Confirm the club, then choose one favorite player from its roster. Copy the setup value into **Club setup** in the same BUSY Apps tab used for upload, then start or restart the app. A club change requires a new favorite from that club.

BUSY's built-in app settings are generated from a schema. A dedicated page can add search results and a roster picker outside that form. The checked EA endpoint returned JSON to a server request and HTTP 403 when the request carried an outside web origin. The setup page should use a server-side EA request. [BUSY app settings](https://docs.busy.app/bar/dev/js-apps/build#settings)

The setup value contains the chosen club name, edition, platform, club ID, and favorite player name. The versioned value fits the 255-byte limit of a BUSY settings string. The Bar reads it on startup and displays the saved selection on the rear screen. [BUSY settings schema](https://developer.busy.app/javascript-applications-settings-schema.html)
