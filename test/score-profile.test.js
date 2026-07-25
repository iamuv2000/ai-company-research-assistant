import test from "node:test";
import assert from "node:assert/strict";
import { scoreProfile } from "../src/profile.js";

test("scores a complete profile as strong", () => {
  const score = scoreProfile({
    website: "https://example.com",
    industries: ["SaaS"],
    location: "New York",
    size: "101-250",
    description: "A company description.",
    fundingUsd: 5000000
  });

  assert.equal(score.score, 100);
  assert.equal(score.grade, "strong");
  assert.deepEqual(score.missing, []);
});

test("tracks missing fields", () => {
  const score = scoreProfile({
    website: null,
    industries: [],
    location: "New York",
    size: null,
    description: "A company description.",
    fundingUsd: null
  });

  assert.equal(score.score, 35);
  assert.equal(score.grade, "thin");
  assert.deepEqual(score.missing, [
    "Website",
    "Company size",
    "Funding data",
    "Industry data"
  ]);
});
