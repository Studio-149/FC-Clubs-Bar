import assert from "node:assert/strict";
import { test } from "node:test";
import { clubRefFromId, loadClubRecord, loadPlayerStats, loadRoster } from "../shared/ea-discovery.ts";

const club = clubRefFromId("19");

test("overall stats select the configured club and preserve zero results", async () => {
  const record = await loadClubRecord(async () => [
    { clubId: "20", wins: "99", ties: "88", losses: "77" },
    { clubId: "19", wins: "7", ties: "0", losses: 2 },
  ], club);
  assert.deepEqual(record, { wins: 7, draws: 0, losses: 2 });
  await assert.rejects(loadClubRecord(async () => [{ clubId: "19", wins: "7", losses: "2" }], club));
});

test("roster stats use published percentages and distinguish missing values from zero", async () => {
  const read = async () => ({ members: [
    { name: "River", favoritePosition: "Midfielder", goals: "0", assists: "4", passSuccessRate: "82.5" },
    { name: "Alex", favoritePosition: "Forward", gamesPlayed: "8", goals: "", shotSuccessRate: "0", tackleSuccessRate: "101" },
    { name: "River" },
  ] });
  const [alex, river] = await loadPlayerStats(read, club);
  assert.equal(alex.name, "Alex");
  assert.equal(alex.position, "forward");
  assert.equal(alex.played, 8);
  assert.equal(alex.goals, undefined);
  assert.equal(alex.shotSuccess, 0);
  assert.equal(alex.tackleSuccess, undefined);
  assert.equal(river.goals, 0);
  assert.equal(river.assists, 4);
  assert.equal(river.passSuccess, 82.5);
  assert.deepEqual(await loadRoster(read, club), ["Alex", "River"]);
});
