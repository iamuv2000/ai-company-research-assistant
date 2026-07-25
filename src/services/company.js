const RAPIDAPI_URL = "https://crunchbase4.p.rapidapi.com/company";
const RAPIDAPI_HOST = "crunchbase4.p.rapidapi.com";

const MOCKS = {
  ramp: {
    about:
      "Ramp is a finance automation platform for corporate cards, expense management, bill payments, procurement, and accounting workflows.",
    long_description:
      "Ramp helps businesses manage spend, automate finance operations, and improve visibility across expenses, vendors, and payments.",
    founded_year: "2019",
    industries: ["Finance", "FinTech", "SaaS", "Expense Management"],
    location: "New York, New York, United States",
    size: "1001-5000",
    website: "https://ramp.com",
    logo: "https://logo.clearbit.com/ramp.com",
    funding: { currency: "USD", value_usd: 1900000000 }
  },
  stripe: {
    about: "Stripe builds payment infrastructure for internet businesses and platforms.",
    long_description:
      "Stripe provides APIs and financial infrastructure for payments, billing, fraud prevention, issuing, treasury, and online commerce.",
    founded_year: "2010",
    industries: ["Payments", "FinTech", "Developer APIs", "SaaS"],
    location: "San Francisco, California, United States",
    size: "5001-10000",
    website: "https://stripe.com",
    logo: "https://logo.clearbit.com/stripe.com",
    funding: { currency: "USD", value_usd: 2200000000 }
  },
  notion: {
    about: "Notion is a connected workspace for docs, projects, knowledge, and collaboration.",
    long_description:
      "Notion combines documents, wikis, project management, databases, and AI features for teams and individuals.",
    founded_year: "2016",
    industries: ["Productivity", "Collaboration", "SaaS", "Knowledge Management"],
    location: "San Francisco, California, United States",
    size: "501-1000",
    website: "https://notion.so",
    logo: "https://logo.clearbit.com/notion.so",
    funding: { currency: "USD", value_usd: 343000000 }
  }
};

/**
 * Company lookup providers.
 * Add another case here when you want a non-RapidAPI source.
 */
export function createCompanyService(provider, config = {}) {
  if (provider === "mock") {
    return {
      name: "mock",
      async lookup(companyName) {
        const key = companyName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        return (
          MOCKS[key] ?? {
            about: `${companyName} is an example company profile used for local demo mode.`,
            long_description:
              "This mock profile lets you run the project without API keys.",
            founded_year: null,
            industries: ["Software", "Business Tools"],
            location: "Unknown",
            size: null,
            website: null,
            funding: null
          }
        );
      }
    };
  }

  if (provider === "rapidapi") {
    if (!config.rapidApiKey) {
      throw new Error("Missing RAPIDAPI_KEY. Add it to .env, or run with --mock.");
    }

    return {
      name: "rapidapi",
      async lookup(companyName) {
        const response = await fetch(RAPIDAPI_URL, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "X-RapidAPI-Key": config.rapidApiKey,
            "X-RapidAPI-Host": RAPIDAPI_HOST
          },
          body: JSON.stringify({ name: companyName })
        });

        if (!response.ok) {
          throw new Error(`Company lookup failed: ${response.status} ${await response.text()}`);
        }

        const data = await response.json();
        const profile = data.company ?? data.result ?? data;

        if (!profile || typeof profile !== "object" || Array.isArray(profile)) {
          return null;
        }

        return Object.keys(profile).length > 0 ? profile : null;
      }
    };
  }

  throw new Error(`Unknown company provider "${provider}". Use "rapidapi" or "mock".`);
}
