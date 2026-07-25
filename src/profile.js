export function normalizeProfile(companyName, profile) {
  if (!profile || typeof profile !== "object" || Object.keys(profile).length === 0) {
    return emptyProfile(companyName);
  }

  const industries = Array.isArray(profile.industries)
    ? profile.industries
    : splitList(profile.industry ?? profile.categories);

  const website = profile.website ?? profile.url ?? null;
  // This RapidAPI endpoint does not return logos — derive one from the website domain.
  const logoUrl =
    profile.logo ??
    profile.logo_url ??
    profile.image ??
    profile.image_url ??
    logoFromWebsite(website);

  return {
    searchedName: companyName,
    found: true,
    summary: profile.about ?? profile.summary ?? profile.short_description ?? null,
    description:
      profile.long_description ??
      profile.description ??
      profile.about ??
      profile.summary ??
      null,
    foundedYear:
      profile.founded_year ??
      profile.foundedYear ??
      profile.founded ??
      profile.year_founded ??
      null,
    industries,
    location: profile.location ?? profile.headquarters ?? profile.country ?? null,
    size: profile.size ?? profile.employee_count ?? profile.employees ?? null,
    website,
    logoUrl,
    fundingUsd:
      profile.funding?.value_usd ??
      profile.funding?.usd ??
      profile.funding_usd ??
      profile.total_funding_usd ??
      null
  };
}

function emptyProfile(companyName) {
  return {
    searchedName: companyName,
    found: false,
    summary: null,
    description: null,
    foundedYear: null,
    industries: [],
    location: null,
    size: null,
    website: null,
    logoUrl: null,
    fundingUsd: null
  };
}

function logoFromWebsite(website) {
  if (!website) return null;

  try {
    const host = new URL(website.startsWith("http") ? website : `https://${website}`).hostname;
    return `https://logo.clearbit.com/${host}`;
  } catch {
    return null;
  }
}

export function scoreProfile(profile) {
  const rules = [
    ["website", 15, "Website", "Website is available"],
    ["location", 15, "Location", "Location is available"],
    ["size", 15, "Company size", "Company size is available"],
    ["description", 20, "Description", "Description is available"],
    ["fundingUsd", 15, "Funding data", "Funding data is available"]
  ];

  let score = 0;
  const reasons = [];
  const missing = [];

  for (const [field, points, label, reason] of rules) {
    if (profile[field]) {
      score += points;
      reasons.push(reason);
    } else {
      missing.push(label);
    }
  }

  if (profile.industries.length > 0) {
    score += 20;
    reasons.push("Industry data is available");
  } else {
    missing.push("Industry data");
  }

  return {
    score,
    maxScore: 100,
    grade: score >= 80 ? "strong" : score >= 55 ? "usable" : score >= 30 ? "thin" : "very thin",
    reasons,
    missing
  };
}

function splitList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
