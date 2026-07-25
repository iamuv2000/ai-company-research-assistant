import { existsSync, readFileSync } from "node:fs";

loadDotEnv();

export function getConfig(env = process.env) {
  return {
    rapidApiKey: env.RAPIDAPI_KEY ?? "",
    openAiApiKey: env.OPENAI_API_KEY ?? "",
    openAiModel: env.OPENAI_MODEL ?? "gpt-5",
    outputDir: env.BRIEF_OUTPUT_DIR ?? "briefs"
  };
}

function loadDotEnv() {
  if (!existsSync(".env")) return;

  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const i = trimmed.indexOf("=");
    if (i === -1) continue;

    const key = trimmed.slice(0, i).trim();
    const value = trimmed.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}
