import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseClubOverviewLink } from "../shared/ea-discovery.ts";
import { decodeSetupValue, encodeSetupValue, parseRelayAddress } from "../shared/setup-value.ts";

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

test("the optional relay address uses one private IPv4 origin", () => {
  assert.equal(parseRelayAddress(" http://10.0.100.10:4174/ "), "http://10.0.100.10:4174");
  assert.equal(parseRelayAddress("http://172.31.0.10:4174"), "http://172.31.0.10:4174");
  for (const address of ["", "http://127.0.0.1:4174", "http://172.32.0.1:4174", "http://192.168.01.1:4174", "http://192.168.0.256:4174", "http://192.168.0.1:65536", "http://192.168.0.1:4174/stats", "http://192.168.0.1:4174@outside.example"]) {
    assert.equal(parseRelayAddress(address), undefined);
  }
});
