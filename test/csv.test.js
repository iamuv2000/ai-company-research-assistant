import test from "node:test";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { readCompaniesFromCsv } from "../src/cli.js";

test("reads company names from the first CSV column", async () => {
  const filePath = join(tmpdir(), `companies-${Date.now()}.csv`);
  await writeFile(filePath, 'company,notes\nRamp,finance\n"ACME, Inc.",quoted\n');

  const companies = await readCompaniesFromCsv(filePath);

  assert.deepEqual(companies, ["Ramp", "ACME, Inc."]);
});
