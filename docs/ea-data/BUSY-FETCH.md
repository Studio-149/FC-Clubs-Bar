# Physical EA connection and firmware headers

## Capture the physical response

The physical Bar on firmware **1.5.1** returned HTTP 403 to direct overview requests. The prior Cloud session could not reach the user's USB-connected Bar. Run the next check from a computer connected to the Bar over USB. Open the **Bar's serial console** and enter this command there. The outbound request uses the Bar's network connection. [BUSY Bar CLI implementation](https://github.com/busy-app/busybar-firmware/blob/2847aa037360490a2e7806fcc5c03f2ac3544bb3/applications/system/fetch_cli/fetch_cli.c#L264-L275)

```text
fetch -v -H "Accept-Encoding: identity" -H "Referer: https://www.ea.com/" https://proclubs.ea.com/api/fc/clubs/overallStats?platform=common-gen5&clubIds=12927
```

Record the HTTP status, server and content type when present, and whether the body contains stats JSON or an error page. Remove cookies and any credentials before sharing the output. The CLI uses the firmware transport without the JavaScript app marker, which helps compare the physical requests. Testing header replacement requires firmware support and a follow-up direct club and roster check. [JavaScript fetch marker](https://github.com/busy-app/busybar-firmware/blob/2847aa037360490a2e7806fcc5c03f2ac3544bb3/applications/services/js_runner/js_fetch_ext_header.h)

## Reproduce the header behavior

BUSY Bar firmware 1.5.1 emits default `User-Agent` and `Accept` fields before app-supplied headers. The 1.5.1 emulator verified both defaults and both added values using a raw-header echo server. `User-Agent` describes a single client. Adding `application/json` to `Accept` leaves the default `*/*` in effect. [Firmware header sender](https://github.com/busy-app/busybar-firmware/blob/2847aa037360490a2e7806fcc5c03f2ac3544bb3/lib/fetch/fetch.c#L232-L259) · [HTTP field lines](https://www.rfc-editor.org/rfc/rfc9110.html#section-5.2)

1. Start a Node HTTP server that prints `request.rawHeaders`.

   ```js
   import { createServer } from "node:http";

   createServer((request, response) => {
     console.log(request.rawHeaders);
     response.writeHead(200, { "Content-Type": "text/plain", "Content-Length": 2 });
     response.end("OK");
   }).listen(8087);
   ```

2. Run this in a BUSY Bar JS test app on firmware 1.5.1. Use the server's LAN address on a physical Bar. On the emulator, grant the local test port and use `127.0.0.1`.

   ```js
   async function check() {
     const url = "http://SERVER_ADDRESS:8087";
     const baseline = await fetch(`${url}/default`);
     await baseline.text();
     const custom = await fetch(`${url}/custom`, {
       headers: { "User-Agent": "ExampleBarApp/1.0", Accept: "application/json" },
     });
     await custom.text();
   }

   void check().catch(console.error);
   ```

3. Expect one of each header in the baseline and two of each in the custom request. A firmware change could use the app value when present and the existing default when omitted. Compare field names case-insensitively and verify both requests after the change.

The Cloud replay succeeded with the default and custom formats. Duplicate headers are a reproducible firmware behavior. The EA rejection still needs a controlled test on the physical Bar.
