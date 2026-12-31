import test from "node:test";
import assert from "node:assert/strict";
import {
  CAMBODIA_PROVINCES,
  buildCambodiaSearchQuery,
  buildProvinceSearchQuery,
} from "./cambodiaProvinces";

test("CAMBODIA_PROVINCES includes all 25 provinces and capital with unique IDs", () => {
  assert.equal(CAMBODIA_PROVINCES.length, 25);
  const ids = new Set(CAMBODIA_PROVINCES.map((p) => p.id));
  assert.equal(ids.size, 25);
  assert.ok(CAMBODIA_PROVINCES.every((p) => p.name.length > 0 && p.khmerName.length > 0));
});

test("buildProvinceSearchQuery distinguishes capital from provinces", () => {
  const pp = CAMBODIA_PROVINCES.find((p) => p.id === "phnom-penh")!;
  const bt = CAMBODIA_PROVINCES.find((p) => p.id === "battambang")!;
  assert.equal(buildProvinceSearchQuery(pp), "Phnom Penh, Cambodia");
  assert.equal(buildProvinceSearchQuery(bt), "Battambang Province, Cambodia");
});

test("buildCambodiaSearchQuery scopes district, commune, and village queries inside province", () => {
  assert.equal(
    buildCambodiaSearchQuery({
      query: "Banteay Srei",
      provinceName: "Siem Reap",
      level: "district",
    }),
    "Banteay Srei, district, Siem Reap, Cambodia"
  );
  assert.equal(
    buildCambodiaSearchQuery({
      query: "Boeung Keng Kang 1",
      provinceName: "Phnom Penh",
      level: "commune",
    }),
    "Boeung Keng Kang 1, commune, Phnom Penh, Cambodia"
  );
  assert.equal(
    buildCambodiaSearchQuery({
      query: "Phum Prek",
      provinceName: "Kampot",
      level: "village",
    }),
    "Phum Prek, village, Kampot, Cambodia"
  );
});
