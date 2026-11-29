import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { clubRefFromId, loadClub, loadRoster, parseClubOverviewLink, searchClubs } from "../shared/ea-discovery.ts";
import { encodeSetupValue } from "../shared/setup-value.ts";
import { readEaJson } from "./ea-http.mjs";

const host = "127.0.0.1";
const port = Number(process.env.FC_CLUBS_SETUP_PORT ?? 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Set FC_CLUBS_SETUP_PORT to a valid port.");

const files = new Map(await Promise.all([
  ["/", "../web/index.html", "text/html; charset=utf-8"],
  ["/setup.css", "../web/setup.css", "text/css; charset=utf-8"],
  ["/setup.js", "../web/setup.js", "text/javascript; charset=utf-8"],
  ["/club-icon.png", "../src/appmeta/icon_front_8x8.png", "image/png"],
].map(async ([route, path, type]) => {
  const body = await readFile(new URL(path, import.meta.url));
  return [route, { type, body }];
})));

function json(response, status, data) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(data));
}

async function sendSearch(url, response) {
  const name = url.searchParams.get("name")?.trim();
  if (!name || name.length > 120) {
    json(response, 400, { error: "Enter a club name up to 120 characters long." });
    return;
  }

  const { clubs, unavailable } = await searchClubs(readEaJson, name);
  json(response, 200, { clubs, partial: unavailable.length > 0 });
}

function requestedClub(url) {
  const link = url.searchParams.get("link");
  if (link !== null) return parseClubOverviewLink(link);
  const ref = clubRefFromId(url.searchParams.get("club"));
  if (!ref) throw new Error("Choose a club from the search results.");
  return ref;
}

async function sendRoster(url, response) {
  let ref;
  try {
    ref = requestedClub(url);
  } catch (error) {
    json(response, 400, { error: error.message });
    return;
  }

  const club = await loadClub(readEaJson, ref);
  const roster = await loadRoster(readEaJson, ref);
  const players = roster.map((name) => ({ name, setupValue: encodeSetupValue({ club, favorite: name }) ?? null }));
  json(response, 200, { club, players });
}

const server = createServer(async (request, response) => {
  let url;
  try {
    url = new URL(request.url, `http://${host}:${port}`);
  } catch {
    json(response, 400, { error: "Invalid request URL." });
    return;
  }
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    json(response, 405, { error: "Use a GET request." });
    return;
  }

  const file = files.get(url.pathname);
  if (file) {
    response.writeHead(200, {
      "Content-Type": file.type,
      "Content-Security-Policy": "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(file.body);
    return;
  }

  try {
    if (url.pathname === "/api/search") await sendSearch(url, response);
    else if (url.pathname === "/api/roster") await sendRoster(url, response);
    else json(response, 404, { error: "Page unavailable." });
  } catch (error) {
    console.error(`EA ${url.pathname}: ${error.message}`);
    json(response, 502, { error: "EA data is unavailable right now. Try again in a moment." });
  }
});

server.listen(port, host, () => console.log(`FC Clubs Bar setup is ready at http://${host}:${port}`));
