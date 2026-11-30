import type { ClubRecord, PlayerStats } from "@shared/ea-discovery";
import type { ClubSetup } from "@shared/setup-value";

export type Pending<T> = { state: "loading" | "unavailable" } | { state: "ready"; data: T };
export type Overview = {
  selection: ClubSetup;
  club: Pending<ClubRecord>;
  players: Pending<PlayerStats[]>;
  page: number;
};

type Font = "tiny" | "small" | "normal" | "bold" | "global";
const white = "#FFFFFFFF";
const muted = "#B8B8B8FF";
const amber = "#FFD88BFF";
const green = "#BEF377FF";
const blue = "#B8DCFFFF";
const coral = "#FFA993FF";

function rear(id: string, text: string, y: number, font: Font, color = white) {
  return { id, text, font, color, x: 6, y, width: 136, align: "top_left" as const, type: "text" as const, display: "back" as const };
}

function frontText(
  id: string, text: string, x: number, y: number, width: number | undefined, font: Font, color: string,
  align: "top_left" | "top_mid" | "center" = "top_mid",
) {
  return { id, text, x, y, width, font, color, align, type: "text" as const, display: "front" as const };
}

function frontStatus(text: string) {
  return frontText("status", text, 36, 8, undefined, "bold", amber, "center");
}

function frontName(name: string, width: number, color = white) {
  const text = name.toUpperCase().replace(/[^\x20-\x7e]/g, "?");
  return frontText("front-name", text, 2, 0, width, "tiny", color, "top_left");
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
  return [frontStatus("SETUP"), rear("title", heading, 8, "bold"),
    ...lines.map((line, index) => rear(`help-${index}`, line, 27 + 11 * index, "small"))];
}

function clubFront({ wins, draws, losses }: ClubRecord) {
  const columns = [
    { label: "W", value: wins, color: green, x: 12 },
    { label: "D", value: draws, color: blue, x: 36 },
    { label: "L", value: losses, color: coral, x: 60 },
  ];
  return columns.flatMap(({ label, value, color, x }) => [
    frontText(`record-label-${label}`, label, x, 0, 22, "tiny", color),
    frontText(`record-value-${label}`, compact(value), x, 5, 22, "bold", color),
  ]);
}

function featuredStat(player: PlayerStats) {
  switch (player.position) {
    case "forward": return { short: "SHOT", label: "Shot conversion", value: player.shotSuccess };
    case "midfielder": return { short: "PASS", label: "Pass success", value: player.passSuccess };
    case "defender": return { short: "TKL", label: "Tackle success", value: player.tackleSuccess };
  }
}

function playerScreen(player: PlayerStats, view: Overview) {
  const featured = featuredStat(player);
  const favorite = player.name === view.selection.favorite;
  const front = [frontName(player.name, featured ? 46 : 68, favorite ? green : white)];
  if (player.position === "goalkeeper") {
    front.push(frontText("played", `GP ${compact(player.played)}`, 2, 7, 68, "small", white, "top_left"));
  } else {
    front.push(
      frontText("goals", `G${compact(player.goals)}`, 2, 7, 22, "small", white, "top_left"),
      frontText("assists", `A${compact(player.assists)}`, 26, 7, 20, "small", white, "top_left"),
    );
  }
  if (featured) {
    front.push(
      frontText("rate-label", featured.short, 50, 0, 21, "tiny", green, "top_left"),
      frontText("rate-value", rate(featured.value), 50, 7, 21, "small", green, "top_left"),
    );
  }

  const details = featured ? `${featured.label} ${rate(featured.value)}` : `Played ${shown(player.played)}`;
  const role = player.position?.toUpperCase() ?? "PLAYER";
  const title = favorite ? `FAVORITE  ${role}` : role;
  return [...front, rear("title", player.name, 5, nameFont(player.name)),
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
    return [...clubFront(club.data), title,
      rear("line-1", `Wins ${wins}   Draws ${draws}   Losses ${losses}`, 22, "small"),
      rear("subtitle", "FAVORITE", 39, "small", muted), favorite, rear("hint", hint, 67, "small", muted)];
  }

  const loading = club.state === "loading";
  return [frontName(selection.club.name, 68),
    frontText("status", loading ? "LOADING EA" : "EA UNAVAILABLE", 2, 7, 68, "small", amber, "top_left"), title,
    rear("line-1", loading ? "Loading club stats..." : "EA club stats unavailable", 22, "small"),
    rear("subtitle", "FAVORITE", 39, "small", muted), favorite, rear("hint", hint, 67, "small", muted)];
}
