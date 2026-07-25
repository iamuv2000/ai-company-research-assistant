/**
 * Generate a self-contained HTML research brief.
 * provider: "openai" | "template"
 */
export async function generateBrief(profile, score, config, provider = "openai") {
  const sections =
    provider === "template"
      ? buildTemplateSections(profile, score)
      : await buildOpenAiSections(profile, score, config);

  return renderHtml(profile, score, sections);
}

async function buildOpenAiSections(profile, score, config) {
  if (!config.openAiApiKey) {
    throw new Error("Missing OPENAI_API_KEY. Add it to .env, or use --provider template.");
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.openAiApiKey}`
    },
    body: JSON.stringify({
      model: config.openAiModel,
      store: false,
      input: `You are creating an internal company research brief.

Use only the structured company profile and score data below.
Do not invent facts. If something is missing, put it in gaps or questions.
Keep the tone practical and cautious.

Company profile:
${JSON.stringify(profile, null, 2)}

Profile completeness score:
${JSON.stringify(score, null, 2)}

Return ONLY valid JSON (no markdown fences) with this shape:
{
  "snapshot": "2-4 sentence company snapshot",
  "signals": ["short signal", "short signal"],
  "marketContext": "1-3 sentences on buyer/market context",
  "gaps": ["missing data point"],
  "questions": ["question to verify"],
  "nextStep": "one concrete next step"
}`
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI brief generation failed: ${response.status} ${await response.text()}`);
  }

  const text = extractResponseText(await response.json());
  return parseSectionsJson(text);
}

function buildTemplateSections(profile, score) {
  return {
    snapshot:
      profile.description ??
      profile.summary ??
      "No company description was available from the lookup.",
    signals: [
      `Profile completeness: ${score.score}/${score.maxScore} (${score.grade})`,
      `Industries: ${profile.industries.length ? profile.industries.join(", ") : "Not available"}`,
      `Location: ${profile.location ?? "Not available"}`,
      `Website: ${profile.website ?? "Not available"}`,
      `Company size: ${profile.size ?? "Not available"}`,
      `Funding: ${formatMoney(profile.fundingUsd)}`
    ],
    marketContext:
      "This company may be worth reviewing if its industry, location, size, or funding signals match your target market. Treat the profile as a first-pass research object, not final truth.",
    gaps:
      score.missing.length > 0
        ? score.missing
        : ["No major profile gaps from the configured rules"],
    questions: [
      "Is the company still active in the same market category?",
      "Are there recent product, hiring, funding, or leadership changes?",
      "Does the company match the actual use case you care about?"
    ],
    nextStep:
      "Review the company website and recent sources before using this brief in outreach, investment notes, or internal research."
  };
}

function renderHtml(profile, score, sections) {
  const name = escapeHtml(profile.searchedName);
  const grade = escapeHtml(score.grade);
  const initial = escapeHtml((profile.searchedName ?? "?").trim().charAt(0).toUpperCase() || "?");
  const logo = profile.logoUrl
    ? `<div class="logo-wrap"><img class="logo" src="${escapeAttr(profile.logoUrl)}" alt="${name} logo" width="76" height="76" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='grid';" /><div class="logo-fallback" style="display:none" aria-hidden="true">${initial}</div></div>`
    : `<div class="logo-wrap"><div class="logo-fallback" aria-hidden="true">${initial}</div></div>`;
  const website = profile.website
    ? `<a href="${escapeAttr(profile.website)}" target="_blank" rel="noreferrer">${escapeHtml(profile.website.replace(/^https?:\/\//, ""))}</a>`
    : "Not available";
  const industries = profile.industries.length
    ? profile.industries.map((item) => `<li>${escapeHtml(item)}</li>`).join("")
    : "<li>Not available</li>";

  const metaItems = [
    ["Completeness", `${score.score}/${score.maxScore} · <span class="grade">${grade}</span>`],
    ["Location", escapeHtml(profile.location ?? "Not available")],
    ["Size", escapeHtml(profile.size ?? "Not available")],
    ["Website", website],
    ["Funding", escapeHtml(formatMoney(profile.fundingUsd))]
  ]
    .map(
      ([label, value]) =>
        `<div class="meta-item"><span class="meta-label">${label}</span><span class="meta-value">${value}</span></div>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${name} — Research Brief</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Figtree:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --ink: #152018;
      --muted: #5a675e;
      --paper: #eef3ef;
      --panel: rgba(255, 255, 255, 0.55);
      --line: rgba(21, 32, 24, 0.12);
      --accent: #1f6f5b;
      --accent-soft: #d7efe6;
      --warn: #8a5a12;
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      min-height: 100vh;
      color: var(--ink);
      font-family: "Figtree", sans-serif;
      background:
        radial-gradient(1200px 600px at 10% -10%, #d9ebe3 0%, transparent 55%),
        radial-gradient(900px 500px at 100% 0%, #dfe8f2 0%, transparent 50%),
        linear-gradient(180deg, #f4f7f5 0%, var(--paper) 100%);
      padding: 2rem 1.25rem 3rem;
    }

    .wrap {
      width: min(860px, 100%);
      margin: 0 auto;
      padding: 2.5rem 2.75rem 3rem;
      border: 1px solid var(--line);
      background: rgba(255, 255, 255, 0.72);
      backdrop-filter: blur(12px);
      box-shadow: 0 24px 60px rgba(21, 32, 24, 0.08);
    }

    .hero {
      animation: rise 0.7s ease both;
    }

    .hero-top {
      display: flex;
      align-items: center;
      gap: 1.5rem;
    }

    .logo-wrap {
      flex: 0 0 auto;
    }

    .logo {
      display: block;
      width: 4.75rem;
      height: 4.75rem;
      object-fit: contain;
      border: 1px solid var(--line);
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.95);
      padding: 0.65rem;
    }

    .logo-fallback {
      display: grid;
      place-items: center;
      width: 4.75rem;
      height: 4.75rem;
      border: 1px solid var(--line);
      border-radius: 14px;
      background: var(--accent-soft);
      color: var(--accent);
      font-family: "Fraunces", serif;
      font-size: 1.65rem;
      font-weight: 700;
    }

    .hero-copy {
      min-width: 0;
    }

    .eyebrow {
      display: block;
      margin: 0 0 0.5rem;
      color: var(--accent);
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.16em;
      text-transform: uppercase;
    }

    h1 {
      margin: 0;
      font-family: "Fraunces", serif;
      font-size: clamp(2.4rem, 7vw, 3.75rem);
      font-weight: 700;
      line-height: 1;
      letter-spacing: -0.03em;
    }

    .lede {
      margin: 1.75rem 0 0;
      color: var(--muted);
      font-size: 1.05rem;
      line-height: 1.7;
    }

    .meta {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 0.75rem;
      margin-top: 2rem;
      padding-top: 2rem;
      border-top: 1px solid var(--line);
      animation: rise 0.7s ease 0.12s both;
    }

    .meta-item {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      padding: 0.85rem 1rem;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.65);
    }

    .meta-label {
      color: var(--muted);
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .meta-value {
      color: var(--ink);
      font-size: 0.95rem;
      line-height: 1.45;
      word-break: break-word;
    }

    .grade {
      color: var(--accent);
      font-weight: 600;
    }

    .grid {
      display: grid;
      gap: 2rem;
      margin-top: 2.5rem;
    }

    section {
      padding: 1.75rem 0 0;
      border-top: 1px solid var(--line);
      animation: rise 0.75s ease both;
    }

    section:nth-child(1) { animation-delay: 0.18s; }
    section:nth-child(2) { animation-delay: 0.26s; }
    section:nth-child(3) { animation-delay: 0.34s; }
    section:nth-child(4) { animation-delay: 0.42s; }
    section:nth-child(5) { animation-delay: 0.5s; }
    section:nth-child(6) { animation-delay: 0.58s; }

    h2 {
      margin: 0 0 1rem;
      font-family: "Fraunces", serif;
      font-size: 1.3rem;
      font-weight: 500;
      letter-spacing: -0.02em;
    }

    p, li {
      color: var(--ink);
      font-size: 1rem;
      line-height: 1.7;
    }

    p { margin: 0; }

    ul {
      margin: 0;
      padding-left: 1.25rem;
    }

    ul:not(.tags) > li + li { margin-top: 0.55rem; }

    .tags {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.55rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .tags li {
      margin: 0;
      padding: 0.5rem 0.9rem;
      border: 1px solid var(--line);
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.8);
      font-size: 0.88rem;
      line-height: 1.3;
    }

    .next {
      padding: 1.35rem 1.5rem;
      border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
      border-radius: 14px;
      background: linear-gradient(135deg, var(--accent-soft), rgba(255,255,255,0.85));
    }

    .next h2 {
      margin-bottom: 0.75rem;
      color: var(--accent);
    }

    footer {
      margin-top: 2.5rem;
      padding-top: 1.5rem;
      border-top: 1px solid var(--line);
      color: var(--muted);
      font-size: 0.85rem;
      animation: rise 0.7s ease 0.66s both;
    }

    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }

    @keyframes rise {
      from { opacity: 0; transform: translateY(14px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @media (max-width: 640px) {
      body { padding: 1rem 0.75rem 2rem; }
      .wrap { padding: 1.75rem 1.35rem 2rem; }
      .hero-top { align-items: flex-start; }
      .meta { grid-template-columns: 1fr 1fr; }
    }
  </style>
</head>
<body>
  <main class="wrap">
    <header class="hero">
      <div class="hero-top">
        ${logo}
        <div class="hero-copy">
          <p class="eyebrow">Company research brief</p>
          <h1>${name}</h1>
        </div>
      </div>
      <p class="lede">${escapeHtml(sections.snapshot)}</p>
    </header>

    <div class="meta">${metaItems}</div>

    <div class="grid">
      <section>
        <h2>Industries</h2>
        <ul class="tags">${industries}</ul>
      </section>

      <section>
        <h2>Useful signals</h2>
        <ul>${listHtml(sections.signals)}</ul>
      </section>

      <section>
        <h2>Buyer / market context</h2>
        <p>${escapeHtml(sections.marketContext)}</p>
      </section>

      <section>
        <h2>Data gaps</h2>
        <ul>${listHtml(sections.gaps)}</ul>
      </section>

      <section>
        <h2>Questions to verify</h2>
        <ul>${listHtml(sections.questions)}</ul>
      </section>

      <section class="next">
        <h2>Suggested next step</h2>
        <p>${escapeHtml(sections.nextStep)}</p>
      </section>
    </div>

    <footer>Generated for first-pass research. Verify before outreach or decisions.</footer>
  </main>
</body>
</html>`;
}

function listHtml(items) {
  const list = Array.isArray(items) ? items : [String(items ?? "")];
  return list.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
}

function parseSectionsJson(text) {
  const cleaned = text.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/, "");
  const data = JSON.parse(cleaned);

  return {
    snapshot: String(data.snapshot ?? ""),
    signals: asStringArray(data.signals),
    marketContext: String(data.marketContext ?? ""),
    gaps: asStringArray(data.gaps),
    questions: asStringArray(data.questions),
    nextStep: String(data.nextStep ?? "")
  };
}

function asStringArray(value) {
  if (Array.isArray(value)) return value.map(String);
  if (!value) return [];
  return [String(value)];
}

function extractResponseText(data) {
  if (data.output_text) return data.output_text;

  const parts = [];
  for (const item of data.output ?? []) {
    for (const content of item.content ?? []) {
      if (content.type === "output_text" && content.text) parts.push(content.text);
    }
  }

  if (parts.length === 0) {
    throw new Error("OpenAI response did not include output text.");
  }

  return parts.join("\n");
}

function formatMoney(value) {
  if (!value) return "Not available";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("'", "&#39;");
}
