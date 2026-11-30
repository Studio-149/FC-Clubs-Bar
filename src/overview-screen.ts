import type { DisplayDrawParams } from "@busy-app/busy-lib";
import type { ClubRecord, PlayerStats } from "@shared/ea-discovery";
import type { ClubSetup } from "@shared/setup-value";

export type Pending<T> = { state: "loading" } | { state: "unavailable"; reason: string } | { state: "ready"; data: T };
export type Overview = {
  selection: ClubSetup;
  club: Pending<ClubRecord>;
  players: Pending<PlayerStats[]>;
  page: number;
  details: boolean;
};

type Font = "tiny" | "small" | "normal" | "bold" | "global";
type ScreenElements = NonNullable<DisplayDrawParams["elements"]>;
type Gradient = readonly [string, string];
const frontWidth = 72;
const white = "#FFFFFFFF";
const muted = "#B8B8B8FF";

// The metric colors follow the FC Clubs iOS Electric Blue theme.
const theme = {
  accent: "#3BADF7FF",
  ice: "#C6EDFFFF",
  track: "#222A56FF",
  magenta: "#E36BD9FF",
  mint: "#42FAC2FF",
  amber: "#FFC254FF",
  lavender: "#A3B6FFFF",
  coral: "#FF7290FF",
};

const fills = {
  blue: ["#285DBAFF", "#173A80FF"],
  teal: ["#187D67FF", "#13544CFF"],
  indigo: ["#4A58ACFF", "#32387DFF"],
  red: ["#B04060FF", "#81264BFF"],
  pink: ["#A34693FF", "#682B63FF"],
  cyan: ["#247BA9FF", "#1B4C76FF"],
  amber: ["#9C611CFF", "#653E18FF"],
} as const;

function rear(id: string, text: string, y: number, font: Font, color = white) {
  return { id, text, font, color, x: 6, y, width: 136, align: "top_left" as const, type: "text" as const, display: "back" as const, z_index: 3 };
}

function frontText(
  id: string, text: string, x: number, y: number, width: number | undefined, font: Font, color: string,
  align: "top_left" | "top_mid" | "center" = "top_mid",
) {
  return { id, text, x, y, width, font, color, align, type: "text" as const, display: "front" as const, z_index: 3 };
}

function card(id: string, x: number, width: number, [top, bottom]: Gradient, layer = 1) {
  return { id, x, y: 0, width, height: 16, radius: 0, fill: "gradient_v" as const,
    fill_colors: [top, bottom], border_width: 0, align: "top_left" as const,
    type: "rectangle" as const, display: "front" as const, z_index: layer };
}

function background(fill: Gradient) {
  return card("front-background", 0, frontWidth, fill, 0);
}

function strip(id: string, x: number, y: number, width: number, color: string, display: "front" | "back" = "front") {
  return { id, x, y, width, height: 1, fill: "solid" as const, fill_colors: [color], border_width: 0,
    align: "top_left" as const, type: "rectangle" as const, display, z_index: 2 };
}

function progress(id: string, x: number, y: number, width: number, value: number, color: string, display: "front" | "back" = "front") {
  const track = display === "front" ? theme.track : "#333333FF";
  const filled = Math.round(width * value / 100);
  const elements: ScreenElements = [];
  if (filled > 0) elements.push(strip(id, x, y, filled, color, display));
  if (filled < width) elements.push(strip(`${id}-track`, x + filled, y, width - filled, track, display));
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

function currentPlayer(view: Overview): PlayerStats | undefined {
  return view.players.state === "ready" ? view.players.data[view.page - 1] : undefined;
}

export function hasDetails(view: Overview): boolean {
  return view.page === 0 ? view.club.state === "ready" : currentPlayer(view)?.played !== undefined;
}

export function messageScreen(heading: string, lines: string[]): ScreenElements {
  return [background(fills.blue),
    frontText("status", "SETUP", 36, 8, undefined, "bold", white, "center"), rear("title", heading, 8, "bold"),
    ...lines.map((line, index) => rear(`help-${index}`, line, 27 + 11 * index, "small"))];
}

function clubFront({ wins, draws, losses }: ClubRecord) {
  const columnWidth = frontWidth / 3;
  const columns = [
    { label: "W", value: wins, color: theme.mint },
    { label: "D", value: draws, color: theme.lavender },
    { label: "L", value: losses, color: theme.coral },
  ];
  return [background(fills.red),
    card("record-wins", 0, columnWidth, fills.teal),
    card("record-draws", columnWidth, columnWidth, fills.indigo),
    ...columns.flatMap(({ label, value, color }, index) => {
      const x = index * columnWidth;
      const center = x + columnWidth / 2;
      const text = compact(value);
      const wide = text.length > 3;
      return [frontText(`record-label-${label}`, label, center, 0, undefined, "tiny", white),
        frontText(`record-value-${label}`, text, center, wide ? 7 : 5, undefined, wide ? "small" : "bold", white),
        strip(`record-accent-${label}`, x, 15, columnWidth, color)];
    })];
}

function featuredStat(player: PlayerStats) {
  switch (player.position) {
    case "forward": return { short: "SHOT", label: "Shot conversion", value: player.shotSuccess, color: theme.magenta, fill: fills.pink };
    case "midfielder": return { short: "PASS", label: "Pass success", value: player.passSuccess, color: theme.mint, fill: fills.teal };
    case "defender": return { short: "TKL", label: "Tackle success", value: player.tackleSuccess, color: theme.accent, fill: fills.cyan };
  }
}

function playerScreen(player: PlayerStats, view: Overview) {
  const featured = featuredStat(player);
  const percentage = rate(featured?.value);
  const favorite = player.name === view.selection.favorite;
  const front: ScreenElements = [background(fills.blue),
    frontName(player.name, featured ? 40 : 64, favorite ? theme.ice : white)];
  if (player.position === "goalkeeper") {
    front.push(frontText("played", `GP ${compact(player.played)}`, 4, 7, 65, "small", theme.amber, "top_left"));
  } else {
    front.push(
      frontText("goals", `G${compact(player.goals)}`, 4, 7, 20, "small", theme.magenta, "top_left"),
      frontText("assists", `A${compact(player.assists)}`, 24, 7, 20, "small", theme.mint, "top_left"),
    );
  }
  if (featured) {
    const x = 46;
    const width = frontWidth - x;
    const center = x + width / 2;
    const widePercentage = percentage.length > 3;
    front.push(
      card("rate-card", x, width, featured.fill),
      frontText("rate-label", featured.short, center, 0, undefined, "tiny", white),
      frontText("rate-value", percentage, center, widePercentage ? 7 : 5, undefined, widePercentage ? "small" : "bold", white),
    );
    if (featured.value !== undefined) front.push(...progress("front-progress", x, 15, width, featured.value, featured.color));
  }

  const details = featured ? `${featured.label} ${percentage}` : `Played ${shown(player.played)}`;
  const role = player.position?.toUpperCase() ?? "PLAYER";
  const title = favorite ? `FAVORITE  ${role}` : role;
  const meter = featured?.value === undefined ? [] : progress("rear-progress", 6, 63, 136, featured.value, muted, "back");
  return [...front, rear("title", player.name, 5, nameFont(player.name)),
    rear("subtitle", title, 20, "small", muted),
    rear("line-1", `Goals ${shown(player.goals)}   Assists ${shown(player.assists)}`, 34, "normal"),
    rear("line-2", details, 50, "normal"), ...meter,
    rear("hint", player.played === undefined ? "Wheel to browse" : "OK for player stats", 67, "small", muted)];
}

type DetailTile = { label: string; value: string; fill: Gradient; accent: string };

function detailTiles(left: DetailTile, right: DetailTile): ScreenElements {
  const width = frontWidth / 2;
  return [background(left.fill), card("detail-right", width, width, right.fill),
    ...[left, right].flatMap(({ label, value, accent }, index) => {
      const x = index * width;
      const center = x + width / 2;
      const wide = value.length > 4;
      return [frontText(`detail-label-${index}`, label, center, 0, undefined, "tiny", white),
        frontText(`detail-value-${index}`, value, center, wide ? 7 : 5, undefined, wide ? "small" : "bold", white),
        strip(`detail-accent-${index}`, x, 15, width, accent)];
    })];
}

function clubDetailScreen(name: string, { wins, draws, losses }: ClubRecord): ScreenElements {
  const matches = wins + draws + losses;
  const winRate = rate(matches > 0 ? (wins / matches) * 100 : undefined);
  return [...detailTiles(
    { label: "MATCHES", value: compact(matches), fill: fills.cyan, accent: theme.accent },
    { label: "WIN RATE", value: winRate, fill: fills.teal, accent: theme.mint },
  ), rear("title", name, 5, nameFont(name)),
  rear("line-1", `Matches played ${matches}`, 23, "normal"),
  rear("line-2", `Win rate ${winRate}`, 40, "normal"),
  rear("hint", "OK for club record", 67, "small", muted)];
}

function playerDetailScreen({ name, played, goals, assists }: PlayerStats): ScreenElements {
  const perMatch = played && goals !== undefined && assists !== undefined ? (goals + assists) / played : undefined;
  const contribution = perMatch?.toFixed(2) ?? "-";
  const frontContribution = perMatch !== undefined && perMatch >= 1000 ? compact(Math.round(perMatch)) : contribution;
  return [...detailTiles(
    { label: "PLAYED", value: compact(played), fill: fills.amber, accent: theme.amber },
    { label: "G+A/GM", value: frontContribution, fill: fills.pink, accent: theme.magenta },
  ), rear("title", name, 5, nameFont(name)),
  rear("line-1", `Matches played ${shown(played)}`, 23, "normal"),
  rear("line-2", `Goals + assists / game ${contribution}`, 40, "small"),
  rear("hint", "OK for overview", 67, "small", muted)];
}

export function overviewScreen(view: Overview): ScreenElements {
  const current = currentPlayer(view);
  if (current) return view.details ? playerDetailScreen(current) : playerScreen(current, view);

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
    if (view.details) return clubDetailScreen(selection.club.name, club.data);
    const { wins, draws, losses } = club.data;
    return [...clubFront(club.data), title,
      rear("line-1", `Wins ${wins}   Draws ${draws}   Losses ${losses}`, 22, "small"),
      rear("details-hint", "OK for club stats", 32, "tiny", muted),
      rear("subtitle", "FAVORITE", 39, "small", muted), favorite, rear("hint", hint, 67, "small", muted)];
  }

  const loading = club.state === "loading";
  return [background(fills.blue), frontName(selection.club.name, 65),
    frontText("status", loading ? "LOADING EA" : club.reason, 4, 7, 65, "small", loading ? theme.ice : theme.amber, "top_left"), title,
    rear("line-1", loading ? "Loading club stats..." : club.reason, 22, "small"),
    ...(!loading ? [rear("retry-hint", "OK to retry", 32, "tiny", muted)] : []),
    rear("subtitle", "FAVORITE", 39, "small", muted), favorite, rear("hint", hint, 67, "small", muted)];
}
