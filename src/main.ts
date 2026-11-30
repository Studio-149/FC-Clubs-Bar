import { device } from "@shared/device";
import { eaOrigin, loadClubRecord, loadPlayerStats, type PlayerStats } from "@shared/ea-discovery";
import { decodeSetupValue, parseRelayAddress, type ClubSetup } from "@shared/setup-value";
import manifest from "./appmeta/manifest.json";
import settings from "./appmeta/settings.json";
import { hasDetails, messageScreen, overviewScreen, type Overview, type Pending } from "./overview-screen";

type SetupScreen =
  | { kind: "configured"; selection: ClubSetup; relay?: string }
  | { kind: "message"; heading: string; lines: string[] };

async function readSetup(): Promise<SetupScreen> {
  try {
    const { version, values } = await device.AppsSettingsGet({ app_id: manifest.id });
    if (version !== settings.version || typeof values.club_setup !== "string") throw new Error("Unknown settings");

    const value = values.club_setup.trim();
    if (!value) {
      return { kind: "message", heading: "Club setup", lines: ["Open Apps in BUSY web", "Choose FC Clubs Bar", "Paste your setup value", "Start or restart the app"] };
    }

    const selection = decodeSetupValue(value);
    if (!selection) {
      return { kind: "message", heading: "Check club setup", lines: ["Copy the value again", "from the FC Clubs setup page", "Paste it and restart"] };
    }
    const relayValue = typeof values.ea_relay === "string" ? values.ea_relay.trim() : "";
    const relay = parseRelayAddress(relayValue);
    if (relayValue && !relay) {
      console.warn(`${manifest.id}: Invalid EA relay fallback address`);
    }
    return { kind: "configured", selection, relay };
  } catch {
    return { kind: "message", heading: "Setup unavailable", lines: ["Restart FC Clubs Bar", "to read your settings"] };
  }
}

const maxEaBodyBytes = 32 * 1024;
const eaClientUserAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

async function readEa(url: string): Promise<unknown> {
  const headers: Record<string, string> = { "Accept-Encoding": "identity", Referer: "https://www.ea.com/" };
  if (url.startsWith(`${eaOrigin}/`)) {
    headers.Accept = "application/json";
    headers["User-Agent"] = eaClientUserAgent;
  }
  const response = await fetch(url, { headers });
  const length = Number(response.headers.get("content-length"));
  if (!response.ok || length > maxEaBodyBytes) {
    await response.body?.getReader().cancel();
    if (!response.ok) throw new Error(`EA HTTP ${response.status}`);
    throw new Error("EA response exceeds the overview size limit");
  }
  return response.json();
}

async function receive<T>(label: string, load: () => Promise<T>): Promise<Pending<T>> {
  try {
    return { state: "ready", data: await load() };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`${manifest.id} ${label}: ${reason}`);
    const status = /^EA HTTP \d{3}$/.test(reason) ? reason : undefined;
    if (status) return { state: "unavailable", reason: status };
    if (/timeout|timed out/i.test(reason)) return { state: "unavailable", reason: "EA TIMEOUT" };
    if (/tls|certificate/i.test(reason)) return { state: "unavailable", reason: "TLS ERROR" };
    if (/socket|network|connection|dns|resolv/i.test(reason)) return { state: "unavailable", reason: "NETWORK ERROR" };
    return { state: "unavailable", reason: "EA DATA ERROR" };
  }
}

function favoriteFirst(players: PlayerStats[], name: string): PlayerStats[] {
  const at = players.findIndex((player) => player.name === name);
  if (at > 0) players.unshift(...players.splice(at, 1));
  return players;
}

function main(): void {
  let stopped = false;
  let drawing = false;
  let redrawQueued = false;
  let drawn = new Set<string>();
  let message: Extract<SetupScreen, { kind: "message" }> | undefined;
  let overview: Overview | undefined;
  let relay: string | undefined;
  let fetching = false;

  async function draw(elements: ReturnType<typeof overviewScreen>): Promise<void> {
    const next = new Set(elements.map((element) => element.id));
    const removed = Array.from(drawn).filter((id) => !next.has(id));
    if (removed.length) {
      await device.DisplayClear({ application_name: manifest.id, element_ids: removed });
      for (const id of removed) drawn.delete(id);
    }
    if (stopped) return;
    await device.DisplayDraw({ application_name: manifest.id, priority: 50, elements });
    drawn = next;
  }

  function redraw(): void {
    if (stopped) return;
    if (drawing) {
      redrawQueued = true;
      return;
    }
    const elements = overview ? overviewScreen(overview) : message && messageScreen(message.heading, message.lines);
    if (!elements) return;
    drawing = true;
    void draw(elements)
      .catch((error: unknown) => console.error(`${manifest.id}: ${String(error)}`))
      .finally(() => {
        drawing = false;
        if (!redrawQueued) return;
        redrawQueued = false;
        redraw();
      });
  }

  const unbind = listen("input", (event) => {
    if (stopped) return;
    if (event.key === "back" && event.action === "short") {
      stopped = true;
      setTimeout(unbind, 0);
    } else if (event.key === "ok" && event.action === "short" && overview) {
      if (overview.page === 0 && overview.club.state === "unavailable") {
        void loadStats(overview);
      } else if (hasDetails(overview)) {
        overview.details = !overview.details;
        redraw();
      }
    } else if (event.key === "encoder" && overview?.players.state === "ready" && overview.players.data.length) {
      const pages = overview.players.data.length + 1;
      overview.page = (overview.page + event.delta + pages) % pages;
      overview.details = false;
      redraw();
    }
  });

  async function readStats(url: string): Promise<unknown> {
    try {
      return await readEa(url);
    } catch (directError) {
      if (!relay || stopped) throw directError;
      try {
        return await readEa(url.replace(eaOrigin, relay));
      } catch (relayError) {
        console.warn(`${manifest.id} EA relay fallback: ${String(relayError)}`);
        throw directError;
      }
    }
  }

  async function loadStats(view: Overview): Promise<void> {
    if (stopped || fetching) return;
    fetching = true;
    const { club, favorite } = view.selection;
    try {
      if (view.club.state !== "ready") {
        view.club = { state: "loading" };
        redraw();
        view.club = await receive("club stats", () => loadClubRecord(readStats, club));
      }
      if (stopped) return;
      if (view.players.state !== "ready") {
        view.players = { state: "loading" };
        redraw();
        view.players = await receive("player stats", async () => favoriteFirst(await loadPlayerStats(readStats, club), favorite));
      }
    } finally {
      fetching = false;
      redraw();
    }
  }

  async function load(): Promise<void> {
    const setup = await readSetup();
    if (stopped) return;
    if (setup.kind === "message") {
      message = setup;
      redraw();
      return;
    }

    relay = setup.relay;
    const view: Overview = { selection: setup.selection, club: { state: "loading" }, players: { state: "loading" }, page: 0, details: false };
    overview = view;
    await loadStats(view);
  }

  void load().catch((error: unknown) => console.error(`${manifest.id}: ${String(error)}`));
}

main();
