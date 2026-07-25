#!/usr/bin/env node

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { getConfig } from "./config.js";
import { createCompanyService } from "./services/company.js";
import { normalizeProfile, scoreProfile } from "./profile.js";
import { generateBrief } from "./brief.js";

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  await main();
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || (!args.file && args.names.length === 0)) {
    printHelp();
    process.exit(args.help ? 0 : 1);
  }

  if (!["openai", "template"].includes(args.provider)) {
    throw new Error(`Unknown brief provider "${args.provider}". Use "openai" or "template".`);
  }

  const config = getConfig();
  const outputDir = args.out ?? config.outputDir;
  const companies = args.file
    ? await readCompaniesFromCsv(args.file)
    : [args.names.join(" ")];

  const companyService = createCompanyService(args.mock ? "mock" : "rapidapi", config);

  for (const name of companies) {
    console.log(`Looking up ${name}...`);

    const raw = await companyService.lookup(name);
    const profile = normalizeProfile(name, raw);

    if (!profile.found) {
      throw new Error(`No profile found for ${name}`);
    }

    const score = scoreProfile(profile);

    console.log(`Generating brief for ${name}...`);
    const brief = await generateBrief(profile, score, config, args.provider);
    const path = await saveBrief(name, brief, outputDir);

    if (args.json) {
      const jsonPath = join(outputDir, `${slugify(name)}.json`);
      await writeFile(jsonPath, JSON.stringify({ profile, score }, null, 2));
      console.log(`Saved ${jsonPath}`);
    }

    console.log(`Saved ${path}`);
  }
}

function parseArgs(argv) {
  const options = {
    names: [],
    file: null,
    out: null,
    mock: false,
    provider: "openai",
    json: false,
    help: false
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--file") options.file = argv[++i];
    else if (arg === "--out") options.out = argv[++i];
    else if (arg === "--provider") options.provider = argv[++i];
    else if (arg === "--mock") options.mock = true;
    else if (arg === "--json") options.json = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else options.names.push(arg);
  }

  return options;
}

function printHelp() {
  console.log(`AI Company Research Assistant

Usage:
  node src/cli.js "Ramp"
  node src/cli.js "Ramp" --mock --provider template
  node src/cli.js --file examples/companies.csv --mock --provider template

Options:
  --file <path>          Read company names from a CSV file
  --out <dir>            Output directory for generated briefs
  --mock                 Use local mock profiles (no API key)
  --provider <name>      openai or template
  --json                 Also save profile + score JSON
  -h, --help             Show help
`);
}

export async function readCompaniesFromCsv(filePath) {
  const lines = (await readFile(filePath, "utf8"))
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const rows = /^company(,|$)/i.test(lines[0] ?? "") ? lines.slice(1) : lines;

  return rows
    .map((line) => {
      if (!line.startsWith('"')) return (line.split(",")[0] ?? "").trim();

      let value = "";
      for (let i = 1; i < line.length; i += 1) {
        if (line[i] === '"' && line[i + 1] === '"') {
          value += '"';
          i += 1;
        } else if (line[i] === '"') {
          break;
        } else {
          value += line[i];
        }
      }
      return value.trim();
    })
    .filter(Boolean);
}

async function saveBrief(companyName, brief, outputDir) {
  await mkdir(outputDir, { recursive: true });
  const filePath = join(outputDir, `${slugify(companyName)}.html`);
  await writeFile(filePath, brief);
  return filePath;
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
