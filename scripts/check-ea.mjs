import {
  loadClub,
  loadRoster,
  parseClubOverviewLink,
  searchClubs,
} from "../src/ea-discovery.mts";

async function readEaJson(url) {
  const response = await fetch(url, {
    headers: { Accept: "application/json", Referer: "https://www.ea.com/" },
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`EA returned HTTP ${response.status} for ${new URL(url).pathname}.`);
  }
  return response.json();
}

async function check(overviewLink) {
  const ref = parseClubOverviewLink(overviewLink);
  const club = await loadClub(readEaJson, ref);
  const roster = await loadRoster(readEaJson, club);
  console.log(`${club.name} (${club.edition}, ${club.platform})`);
  console.log(`Roster: ${roster.length} player names`);

  const { clubs, unavailable } = await searchClubs(readEaJson, club.name);
  if (!clubs.some((result) => result.clubId === club.clubId)) {
    throw new Error("EA name search did not return the club from the overview link.");
  }
  console.log(`Name search: ${clubs.length} unique club(s), including the linked club`);
  if (unavailable.length) console.log(`Unavailable search route(s): ${unavailable.join(", ")}`);
}

const [overviewLink, ...extraArgs] = process.argv.slice(2);
if (!overviewLink || extraArgs.length) {
  console.error("Usage: node scripts/check-ea.mjs '<official EA Clubs overview link>'");
  process.exitCode = 2;
} else {
  try {
    await check(overviewLink);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
