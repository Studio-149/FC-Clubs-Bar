export const eaOrigin = "https://proclubs.ea.com";
const eaApi = `${eaOrigin}/api/fc`;
const edition = "fc27";
const platform = "common-gen5";

export type ClubRef = {
  edition: typeof edition;
  platform: typeof platform;
  clubId: string;
};

export type Club = ClubRef & { name: string };
export type ReadEaJson = (url: string) => Promise<unknown>;
export type ClubRecord = { wins: number; draws: number; losses: number };
export type Position = "forward" | "midfielder" | "defender" | "goalkeeper";
export type PlayerStats = {
  name: string;
  position?: Position;
  played?: number;
  goals?: number;
  assists?: number;
  shotSuccess?: number;
  passSuccess?: number;
  tackleSuccess?: number;
};

const searchRoutes = ["allTimeLeaderboard", "currentSeasonLeaderboard"] as const;
type SearchRoute = (typeof searchRoutes)[number];

function clubRef(clubId: string): ClubRef {
  return { edition, platform, clubId };
}

function validClubId(value: unknown): string | undefined {
  const text = typeof value === "number" && Number.isSafeInteger(value) ? String(value) : value;
  return typeof text === "string" && /^[1-9][0-9]*$/.test(text) ? text : undefined;
}

export function clubRefFromId(value: unknown): ClubRef | undefined {
  const clubId = validClubId(value);
  return clubId ? clubRef(clubId) : undefined;
}

function record(value: unknown): Record<string, unknown> | undefined {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return undefined;
  return value as Record<string, unknown>;
}

function nonemptyText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.trim() || undefined;
}

function number(value: unknown): number | undefined {
  if (typeof value === "string" && /^\d+(?:\.\d+)?$/.test(value.trim())) value = Number(value);
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function count(value: unknown): number | undefined {
  const parsed = number(value);
  return Number.isSafeInteger(parsed) ? parsed : undefined;
}

function percent(value: unknown): number | undefined {
  const parsed = number(value);
  return parsed !== undefined && parsed <= 100 ? parsed : undefined;
}

function position(value: unknown): Position | undefined {
  const parsed = nonemptyText(value)?.toLowerCase();
  if (parsed === "forward" || parsed === "midfielder" || parsed === "defender" || parsed === "goalkeeper") return parsed;
}

export function parseClubOverviewLink(input: string): ClubRef {
  const query = /^https:\/\/(?:www\.)?ea\.com\/games\/ea-sports-fc\/clubs\/overview\/?\?([^#]+)(?:#.*)?$/.exec(input.trim())?.[1];
  if (!query) throw new Error("Paste an official EA Sports FC Clubs overview link.");

  const fields = new Map<string, string>();
  for (const entry of query.split("&")) {
    const separator = entry.indexOf("=");
    if (separator < 0) continue;
    const key = entry.slice(0, separator);
    if (key !== "clubId" && key !== "platform") continue;
    if (fields.has(key)) throw new Error("The EA club link repeats a required field.");
    try {
      fields.set(key, decodeURIComponent(entry.slice(separator + 1)));
    } catch {
      throw new Error("Copy the full club overview link from EA.");
    }
  }

  const clubId = validClubId(fields.get("clubId"));
  if (!clubId) throw new Error("The EA overview link is missing a valid club identifier.");
  if (fields.get("platform") !== platform) {
    throw new Error("Use an FC27 club overview link for current-gen platforms.");
  }
  return clubRef(clubId);
}

export async function searchClubs(
  read: ReadEaJson,
  name: string,
): Promise<{ clubs: Club[]; unavailable: SearchRoute[] }> {
  const query = name.trim();
  if (!query) throw new Error("Enter a club name to search.");

  const clubs = new Map<string, Club>();
  const unavailable: SearchRoute[] = [];
  let lastError: unknown;
  // One response at a time keeps the same search usable in the Bar runtime.
  for (const route of searchRoutes) {
    try {
      const url = `${eaApi}/${route}/search?platform=${platform}&clubName=${encodeURIComponent(query)}`;
      const rows = await read(url);
      if (!Array.isArray(rows)) throw new Error("EA returned an unexpected club search response.");

      let validRows = 0;
      for (const value of rows) {
        const row = record(value);
        const clubId = validClubId(row?.clubId);
        const clubName = nonemptyText(row?.clubName);
        if (!clubId || !clubName) continue;
        if (row?.platform !== undefined && row.platform !== platform) continue;
        validRows++;
        if (!clubs.has(clubId)) clubs.set(clubId, { ...clubRef(clubId), name: clubName });
      }
      if (rows.length && !validRows) throw new Error("EA returned club search results without valid identities.");
    } catch (error) {
      unavailable.push(route);
      lastError = error;
    }
  }
  if (unavailable.length === searchRoutes.length) {
    throw lastError instanceof Error ? lastError : new Error("EA club search is unavailable.");
  }
  return { clubs: Array.from(clubs.values()), unavailable };
}

export async function loadClub(read: ReadEaJson, ref: ClubRef): Promise<Club> {
  const data = await read(`${eaApi}/clubs/info?platform=${ref.platform}&clubIds=${encodeURIComponent(ref.clubId)}`);
  const row = record(record(data)?.[ref.clubId]);
  const name = nonemptyText(row?.name);
  if (validClubId(row?.clubId) !== ref.clubId || !name) {
    throw new Error("EA did not return the club named by this link.");
  }
  return { ...ref, name };
}

export async function loadClubRecord(read: ReadEaJson, ref: ClubRef): Promise<ClubRecord> {
  const rows = await read(`${eaApi}/clubs/overallStats?platform=${ref.platform}&clubIds=${encodeURIComponent(ref.clubId)}`);
  if (!Array.isArray(rows)) throw new Error("EA returned an unexpected club stats response.");
  const row = record(rows.find((value) => validClubId(record(value)?.clubId) === ref.clubId));
  const wins = count(row?.wins);
  const draws = count(row?.ties);
  const losses = count(row?.losses);
  if (wins === undefined || draws === undefined || losses === undefined) {
    throw new Error("EA did not return a complete record for this club.");
  }
  return { wins, draws, losses };
}

export async function loadPlayerStats(read: ReadEaJson, ref: ClubRef): Promise<PlayerStats[]> {
  const data = await read(`${eaApi}/members/stats?platform=${ref.platform}&clubId=${encodeURIComponent(ref.clubId)}`);
  const rows = record(data)?.members;
  if (!Array.isArray(rows)) throw new Error("EA returned an unexpected roster response.");

  const players = new Map<string, PlayerStats>();
  for (const value of rows) {
    const row = record(value);
    const name = nonemptyText(row?.name);
    if (!name || players.has(name)) continue;
    players.set(name, {
      name,
      position: position(row?.favoritePosition),
      played: count(row?.gamesPlayed),
      goals: count(row?.goals),
      assists: count(row?.assists),
      shotSuccess: percent(row?.shotSuccessRate),
      passSuccess: percent(row?.passSuccessRate),
      tackleSuccess: percent(row?.tackleSuccessRate),
    });
  }
  if (rows.length && !players.size) throw new Error("EA returned roster entries without player names.");
  return Array.from(players.keys()).sort().map((name) => players.get(name)!);
}

export async function loadRoster(read: ReadEaJson, ref: ClubRef): Promise<string[]> {
  return (await loadPlayerStats(read, ref)).map((player) => player.name);
}
