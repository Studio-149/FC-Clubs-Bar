import { device } from "@shared/device";
import { loadClubRecord, loadPlayerStats, type PlayerStats } from "@shared/ea-discovery";
import { decodeSetupValue, type ClubSetup } from "@shared/setup-value";
import manifest from "./appmeta/manifest.json";
import settings from "./appmeta/settings.json";
import { hasDetails, messageScreen, overviewScreen, type Overview, type Pending } from "./overview-screen";

type SetupScreen =
  | { kind: "configured"; selection: ClubSetup }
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
    if (selection) return { kind: "configured", selection };
    return { kind: "message", heading: "Check club setup", lines: ["Copy the value again", "from the FC Clubs setup page", "Paste it and restart"] };
  } catch {
    return { kind: "message", heading: "Setup unavailable", lines: ["Restart FC Clubs Bar", "to read your settings"] };
  }
}

const maxEaBodyBytes = 32 * 1024;

async function readEa(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { Accept: "application/json", Referer: "https://www.ea.com/" } });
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
    console.warn(`${manifest.id} ${label}: ${String(error)}`);
    return { state: "unavailable" };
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
    } else if (event.key === "ok" && event.action === "short" && overview && hasDetails(overview)) {
      overview.details = !overview.details;
      redraw();
    } else if (event.key === "encoder" && overview?.players.state === "ready" && overview.players.data.length) {
      const pages = overview.players.data.length + 1;
      overview.page = (overview.page + event.delta + pages) % pages;
      overview.details = false;
      redraw();
    }
  });

  async function load(): Promise<void> {
    const setup = await readSetup();
    if (stopped) return;
    if (setup.kind === "message") {
      message = setup;
      redraw();
      return;
    }

    const selection = setup.selection;
    const view: Overview = { selection, club: { state: "loading" }, players: { state: "loading" }, page: 0, details: false };
    overview = view;
    redraw();
    view.club = await receive("club stats", () => loadClubRecord(readEa, selection.club));
    if (stopped) return;
    redraw();
    view.players = await receive("player stats", async () => favoriteFirst(await loadPlayerStats(readEa, selection.club), selection.favorite));
    redraw();
  }

  void load().catch((error: unknown) => console.error(`${manifest.id}: ${String(error)}`));
}

main();
