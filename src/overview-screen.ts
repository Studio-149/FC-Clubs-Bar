import type { DisplayDrawParams } from "@busy-app/busy-lib";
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
type ScreenElements = NonNullable<DisplayDrawParams["elements"]>;
const white = "#FFFFFFFF";
const muted = "#B8B8B8FF";

// Electric Blue and the metric colors come from ClubsTheme and AppThemeTokens on iOS.
const theme = {
  accent: "#3BADF7FF",
  navy: "#081229FF",
  midnight: "#030814FF",
  deepSea: "#082E54FF",
  magenta: "#E36BD9FF",
  mint: "#42FAC2FF",
  amber: "#FFC254FF",
  slate: "#54638AFF",
  danger: "#E33B4FFF",
};

function rear(id: string, text: string, y: number, font: Font, color = white) {
  return { id, text, font, color, x: 6, y, width: 136, align: "top_left" as const, type: "text" as const, display: "back" as const, z_index: 2 };
}

function frontText(
  id: string, text: string, x: number, y: number, width: number | undefined, font: Font, color: string,
  align: "top_left" | "top_mid" | "center" = "top_mid",
) {
  return { id, text, x, y, width, font, color, align, type: "text" as const, display: "front" as const, z_index: 2 };
}

function card(id: string, x: number, width: number, top: string, bottom = theme.midnight) {
  return { id, x, y: 0, width, height: 16, radius: 2, fill: "gradient_v" as const,
    fill_colors: [top, bottom], border_width: 0, align: "top_left" as const,
    type: "rectangle" as const, display: "front" as const, z_index: 0 };
}

function tint(color: string) {
  return `${color.slice(0, 7)}70`;
}

function strip(id: string, x: number, y: number, width: number, color: string, display: "front" | "back" = "front") {
  return { id, x, y, width, height: 1, fill: "solid" as const, fill_colors: [color], border_width: 0,
    align: "top_left" as const, type: "rectangle" as const, display, z_index: 1 };
}

function progress(id: string, x: number, y: number, width: number, value: number, color: string, display: "front" | "back" = "front") {
  const track = display === "front" ? theme.navy : "#333333FF";
  const filled = Math.round(width * value / 100);
  const elements = [strip(`${id}-track`, x, y, width, track, display)];
  if (filled > 0) elements.push(strip(id, x, y, filled, color, display));
  return elements;
}

function frontName(name: string, width: number, color = white) {
  const text = name.toUpperCase().replace(/[^\x20-\x7e]/g, "?");
  return frontText("front-name", text, 4, 0, width, "tiny", color, "top_left");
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

export function messageScreen(heading: string, lines: string[]): ScreenElements {
  return [card("status-card", 1, 70, theme.deepSea),
    frontText("status", "SETUP", 36, 8, undefined, "bold", theme.accent, "center"), rear("title", heading, 8, "bold"),
    ...lines.map((line, index) => rear(`help-${index}`, line, 27 + 11 * index, "small"))];
}

function clubFront({ wins, draws, losses }: ClubRecord) {
  const columns = [
    { label: "W", value: wins, color: theme.mint, x: 1 },
    { label: "D", value: draws, color: theme.slate, x: 25 },
    { label: "L", value: losses, color: theme.danger, x: 49 },
  ];
  return columns.flatMap(({ label, value, color, x }) => [
    card(`record-card-${label}`, x, 22, tint(color)),
    frontText(`record-label-${label}`, label, x + 11, 0, undefined, "tiny", white),
    frontText(`record-value-${label}`, compact(value), x + 11, 5, undefined, "bold", white),
    strip(`record-accent-${label}`, x + 2, 14, 18, color),
  ]);
}

function featuredStat(player: PlayerStats) {
  switch (player.position) {
    case "forward": return { short: "SHOT", label: "Shot conversion", value: player.shotSuccess, color: theme.magenta };
    case "midfielder": return { short: "PASS", label: "Pass success", value: player.passSuccess, color: theme.mint };
    case "defender": return { short: "TKL", label: "Tackle success", value: player.tackleSuccess, color: theme.accent };
  }
}

function playerScreen(player: PlayerStats, view: Overview) {
  const featured = featuredStat(player);
  const percentage = rate(featured?.value);
  const favorite = player.name === view.selection.favorite;
  const front: ScreenElements = [card("player-card", 1, featured ? 44 : 70, theme.deepSea),
    frontName(player.name, featured ? 39 : 65, favorite ? theme.accent : white)];
  if (player.position === "goalkeeper") {
    front.push(frontText("played", `GP ${compact(player.played)}`, 4, 7, 65, "small", theme.amber, "top_left"));
  } else {
    front.push(
      frontText("goals", `G${compact(player.goals)}`, 4, 7, 20, "small", theme.magenta, "top_left"),
      frontText("assists", `A${compact(player.assists)}`, 24, 7, 20, "small", theme.mint, "top_left"),
    );
  }
  if (featured) {
    const widePercentage = percentage.length > 3;
    front.push(
      card("rate-card", 47, 24, tint(featured.color)),
      frontText("rate-label", featured.short, 59, 0, undefined, "tiny", white),
      frontText("rate-value", percentage, 59, widePercentage ? 7 : 5, undefined, widePercentage ? "small" : "bold", white),
    );
    if (featured.value !== undefined) front.push(...progress("front-progress", 49, 14, 20, featured.value, featured.color));
  }

  const details = featured ? `${featured.label} ${percentage}` : `Played ${shown(player.played)}`;
  const role = player.position?.toUpperCase() ?? "PLAYER";
  const title = favorite ? `FAVORITE  ${role}` : role;
  const meter = featured?.value === undefined ? [] : progress("rear-progress", 6, 63, 136, featured.value, muted, "back");
  return [...front, rear("title", player.name, 5, nameFont(player.name)),
    rear("subtitle", title, 20, "small", muted),
    rear("line-1", `Goals ${shown(player.goals)}   Assists ${shown(player.assists)}`, 34, "normal"),
    rear("line-2", details, 50, "normal"), ...meter,
    rear("hint", "Wheel to browse", 67, "small", muted)];
}

export function overviewScreen(view: Overview): ScreenElements {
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
  return [card("status-card", 1, 70, theme.deepSea), frontName(selection.club.name, 65),
    frontText("status", loading ? "LOADING EA" : "EA UNAVAILABLE", 4, 7, 65, "small", loading ? theme.accent : theme.amber, "top_left"), title,
    rear("line-1", loading ? "Loading club stats..." : "EA club stats unavailable", 22, "small"),
    rear("subtitle", "FAVORITE", 39, "small", muted), favorite, rear("hint", hint, 67, "small", muted)];
}
