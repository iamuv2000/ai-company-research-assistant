import test from "node:test";
import assert from "node:assert/strict";
import { normalizeProfile } from "../src/profile.js";

test("normalizes a company profile with fallback fields", () => {
  const profile = normalizeProfile("ExampleCo", {
    summary: "A useful software company.",
    industry: "SaaS, Automation",
    headquarters: "Austin, Texas",
    employees: "51-100",
    url: "https://example.com",
    total_funding_usd: 12000000
  });

  assert.equal(profile.searchedName, "ExampleCo");
  assert.equal(profile.summary, "A useful software company.");
  assert.deepEqual(profile.industries, ["SaaS", "Automation"]);
  assert.equal(profile.location, "Austin, Texas");
  assert.equal(profile.size, "51-100");
  assert.equal(profile.website, "https://example.com");
  assert.equal(profile.logoUrl, "https://logo.clearbit.com/example.com");
  assert.equal(profile.fundingUsd, 12000000);
});

test("returns a safe empty profile when lookup fails", () => {
  const profile = normalizeProfile("MissingCo", null);

  assert.equal(profile.found, false);
  assert.deepEqual(profile.industries, []);
  assert.equal(profile.logoUrl, null);
  assert.equal(profile.fundingUsd, null);
});
