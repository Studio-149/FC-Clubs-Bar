import type { ClubRecord, PlayerStats } from "@shared/ea-discovery";
import type { ClubSetup } from "@shared/setup-value";

export type Pending<T> = { state: "loading" | "unavailable" } | { state: "ready"; data: T };
export type Overview = {
  selection: ClubSetup;
  club: Pending<ClubRecord>;
  players: Pending<PlayerStats[]>;
  page: number;
};

type Font = "small" | "normal" | "bold" | "global";
const white = "#FFFFFFFF";
const muted = "#B8B8B8FF";
const amber = "#FFD88BFF";
const green = "#BEF377FF";

function rear(id: string, text: string, y: number, font: Font, color = white) {
  return { id, text, font, color, x: 6, y, width: 136, align: "top_left" as const, type: "text" as const, display: "back" as const };
}

function front(text: string, color = green) {
  return { id: "front", text, color, font: "small" as const, align: "center" as const, type: "text" as const, x: 36, y: 8 };
}

function nameFont(text: string): Font {
  return /[^\x20-\x7e]/.test(text) ? "global" : "bold";
}

function shown(value: number | undefined): string {
  return value === undefined ? "-" : String(value);
}

function compact(value: number | undefined): string {
  if (value === undefined || value < 1000) return shown(value);
  if (value >= 1_000_000) return `${Math.floor(value / 1_000_000)}M`;
  return `${Math.floor(value / 1000)}K`;
}

function rate(value: number | undefined): string {
  return value === undefined ? "-" : `${Math.round(value)}%`;
}

export function messageScreen(heading: string, lines: string[]) {
  return [front("SETUP", amber), rear("title", heading, 8, "bold"),
    ...lines.map((line, index) => rear(`help-${index}`, line, 27 + 11 * index, "small"))];
}

function playerScreen(player: PlayerStats, view: Overview) {
  const featured = player.position === "forward" ? { label: "Shot conversion", value: player.shotSuccess }
    : player.position === "midfielder" ? { label: "Pass success", value: player.passSuccess }
      : player.position === "defender" ? { label: "Tackle success", value: player.tackleSuccess }
        : undefined;
  let headline = `G${compact(player.goals)} A${compact(player.assists)}`;
  if (player.position === "goalkeeper") headline = `GP ${compact(player.played)}`;
  else if (player.position === "defender") headline = `TKL ${rate(player.tackleSuccess)}`;

  const details = featured ? `${featured.label} ${rate(featured.value)}` : `Played ${shown(player.played)}`;
  const role = player.position?.toUpperCase() ?? "PLAYER";
  const title = player.name === view.selection.favorite ? `FAVORITE  ${role}` : role;
  return [front(headline), rear("title", player.name, 5, nameFont(player.name)),
    rear("subtitle", title, 20, "small", muted),
    rear("line-1", `Goals ${shown(player.goals)}   Assists ${shown(player.assists)}`, 34, "normal"),
    rear("line-2", details, 50, "normal"),
    rear("hint", "Wheel to browse", 67, "small", muted)];
}

export function overviewScreen(view: Overview) {
  const current = view.players.state === "ready" ? view.players.data[view.page - 1] : undefined;
  if (current) return playerScreen(current, view);

  const { club, players, selection } = view;
  const title = rear("title", selection.club.name, 5, nameFont(selection.club.name));
  const favorite = rear("line-2", selection.favorite, 50, nameFont(selection.favorite));
  let hint = "Loading players...";
  if (players.state === "unavailable") hint = "EA roster unavailable";
  else if (players.state === "ready") {
    if (players.data[0]?.name === selection.favorite) hint = "Wheel right for favorite";
    else hint = players.data.length ? "Wheel for players" : "EA lists no players";
  }

  if (club.state === "ready") {
    const { wins, draws, losses } = club.data;
    return [front(`W${compact(wins)} D${compact(draws)} L${compact(losses)}`), title,
      rear("line-1", `W ${wins}   D ${draws}   L ${losses}`, 22, "normal"),
      rear("subtitle", "FAVORITE", 39, "small", muted), favorite, rear("hint", hint, 67, "small", muted)];
  }

  const loading = club.state === "loading";
  return [front(loading ? "LOADING" : "EA ERROR", amber), title,
    rear("line-1", loading ? "Loading club stats..." : "EA club stats unavailable", 22, "small"),
    rear("subtitle", "FAVORITE", 39, "small", muted), favorite, rear("hint", hint, 67, "small", muted)];
}
