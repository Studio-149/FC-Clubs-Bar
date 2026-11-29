import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseClubOverviewLink } from "../shared/ea-discovery.ts";
import { decodeSetupValue, encodeSetupValue } from "../shared/setup-value.ts";

const ref = parseClubOverviewLink("https://www.ea.com/games/ea-sports-fc/clubs/overview?clubId=19&platform=common-gen5");
const selection = { club: { ...ref, name: 'Köln "United"' }, favorite: "Játékos 🌟" };
const schema = JSON.parse(readFileSync(new URL("../src/appmeta/settings.json", import.meta.url), "utf8"));

test("the paste value round-trips club identity and favorite without losing Unicode", () => {
  const encoded = encodeSetupValue(selection);
  assert.ok(encoded);
  assert.deepEqual(decodeSetupValue(` ${encoded} `), selection);
  assert.equal(Buffer.byteLength(encoded) <= schema.fields.club_setup.max_length, true);
});

test("the paste value uses the device limit in bytes", () => {
  const bare = encodeSetupValue({ ...selection, favorite: "x" });
  const fits = "x".repeat(schema.fields.club_setup.max_length - Buffer.byteLength(bare) + 1);
  assert.equal(Buffer.byteLength(encodeSetupValue({ ...selection, favorite: fits })), schema.fields.club_setup.max_length);
  assert.equal(encodeSetupValue({ ...selection, favorite: `${fits}x` }), undefined);
  assert.equal(encodeSetupValue({ ...selection, favorite: "🌟".repeat(60) }), undefined);
});

test("malformed or unsupported setup values need a fresh copy", () => {
  const fields = JSON.parse(encodeSetupValue(selection));
  for (const value of ["", "19", "[", JSON.stringify([2, ...fields.slice(1)]), JSON.stringify([...fields.slice(0, 5), ""])]) {
    assert.equal(decodeSetupValue(value), undefined);
  }
});
