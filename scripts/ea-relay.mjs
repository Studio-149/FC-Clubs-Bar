import { createServer } from "node:http";
import { isIPv4 } from "node:net";
import { networkInterfaces } from "node:os";

const port = Number(process.env.FC_CLUBS_RELAY_PORT ?? 4174);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Set FC_CLUBS_RELAY_PORT to a valid port.");

const maxBodyBytes = 32 * 1024;
// Match the request headers used by the FC Clubs iOS provider client.
const eaHeaders = {
  Accept: "application/json",
  Referer: "https://www.ea.com/",
  "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
};
const routes = new Map([
  ["/api/fc/clubs/overallStats", "clubIds"],
  ["/api/fc/members/stats", "clubId"],
]);

function isPrivate(address) {
  if (!isIPv4(address)) return false;
  const [a, b] = address.split(".").map(Number);
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

const addresses = [...new Set(Object.values(networkInterfaces()).flat()
  .filter((entry) => !entry.internal && isPrivate(entry.address)).map((entry) => entry.address))];
const hosts = new Set(["127.0.0.1", ...addresses]);

function send(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  response.end(body);
}

const server = createServer(async (request, response) => {
  const peer = request.socket.remoteAddress;
  if ((peer !== "127.0.0.1" && !isPrivate(peer)) || !hosts.has(request.headers.host?.split(":")[0])) {
    send(response, 403, '{"error":"Use the helper address on your local network."}');
    return;
  }
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    send(response, 405, '{"error":"Use a GET request."}');
    return;
  }

  const url = URL.parse(request.url, "http://localhost");
  const key = routes.get(url?.pathname);
  if (!key) {
    send(response, 404, '{"error":"This path is unavailable."}');
    return;
  }
  const id = url.searchParams.get(key);
  if (url.searchParams.size !== 2 || url.searchParams.get("platform") !== "common-gen5" || !/^[1-9]\d*$/.test(id ?? "")) {
    send(response, 400, '{"error":"Choose a current-gen club."}');
    return;
  }

  const deadline = AbortSignal.timeout(3_800);
  try {
    const target = new URL(url.pathname, "https://proclubs.ea.com");
    target.search = new URLSearchParams({ platform: "common-gen5", [key]: id });
    const upstream = await fetch(target, {
      headers: eaHeaders,
      redirect: "error",
      signal: deadline,
    });
    if (!upstream.ok) {
      await upstream.body?.cancel().catch(() => {});
      console.error(`EA ${url.pathname}: HTTP ${upstream.status}`);
      send(response, upstream.status, JSON.stringify({ error: `EA returned HTTP ${upstream.status}.` }));
      return;
    }
    if (Number(upstream.headers.get("content-length")) > maxBodyBytes) {
      await upstream.body?.cancel().catch(() => {});
      throw new Error("EA response is too large for the Bar");
    }
    if (!upstream.body || !/^application\/json\b/i.test(upstream.headers.get("content-type") ?? "")) {
      await upstream.body?.cancel().catch(() => {});
      throw new Error("Unexpected EA response");
    }

    // The decoded body can be larger than its advertised size after decompression.
    const chunks = [];
    let length = 0;
    for await (const chunk of upstream.body) {
      length += chunk.byteLength;
      if (length > maxBodyBytes) throw new Error("EA response is too large for the Bar");
      chunks.push(chunk);
    }
    send(response, 200, Buffer.concat(chunks, length));
  } catch (error) {
    if (deadline.aborted) {
      console.error(`EA ${url.pathname}: request timed out`);
      send(response, 504, '{"error":"EA did not respond in time."}');
      return;
    }
    const cause = error.cause?.code ? ` (${error.cause.code})` : "";
    console.error(`EA ${url.pathname}: ${error.message}${cause}`);
    send(response, 502, '{"error":"The helper could not read the EA response."}');
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log("FC Clubs EA helper v2");
  console.log("Paste the address for your Bar's Wi-Fi network in the app's EA relay setting.");
  for (const address of addresses) console.log(`http://${address}:${port}`);
  if (!addresses.length) console.log("Connect this computer to your local network and restart the helper.");
});
