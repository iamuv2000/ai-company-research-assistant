# AI Company Research Assistant

A small Node.js POC CLI:

```txt
company name -> lookup service -> normalize + score -> AI brief -> HTML
```

## Requirements

- Node.js 20+

## Quick demo (no API keys)

```bash
npm run demo
```

## Real run

```bash
cp .env.example .env
# fill RAPIDAPI_KEY and OPENAI_API_KEY

node src/cli.js "Apple"
```

The first run needs two keys: one for the company lookup and one for the AI brief. Create a RapidAPI account, open the [company profile API listing](https://rapidapi.com/shake-chillies-shake-chillies-default/api/crunchbase4), subscribe to the available plan, and copy the key from the listing's **Code** or **Endpoints** playground into `.env` as `RAPIDAPI_KEY`. Add an OpenAI API key as `OPENAI_API_KEY` if you want AI-generated sections.

Offline brief (no OpenAI):

```bash
node src/cli.js "Apple" --provider template
```

Mock lookup + template brief:

```bash
node src/cli.js "Ramp" --mock --provider template
```

Batch:

```bash
node src/cli.js --file examples/companies.csv --mock --provider template
```

## Layout

```txt
src/
  cli.js                 entrypoint
  config.js              .env loader
  profile.js             normalize + score
  brief.js               OpenAI or template → HTML brief
  services/
    company.js           RapidAPI + mock lookup (swap/add providers here)
```

## Env

| Variable | Required | Purpose |
|---|---:|---|
| `RAPIDAPI_KEY` | real lookup | RapidAPI key |
| `OPENAI_API_KEY` | openai provider | OpenAI key |
| `OPENAI_MODEL` | no | defaults to `gpt-5` |
| `BRIEF_OUTPUT_DIR` | no | defaults to `briefs` |

The score is a profile-completeness score, not a quality or investment rating. Funding is optional, so a company can still be useful to research when that field is missing.

## Company API

The project uses this RapidAPI-hosted company profile endpoint:

```txt
POST https://crunchbase4.p.rapidapi.com/company
```

The request body uses the `name` field:

```json
{ "name": "Apple" }
```

To use another data source, add a provider in `createCompanyService()`.

Company logos in the HTML brief are fetched from [Clearbit Logo](https://logo.clearbit.com/) using the company website domain. The RapidAPI lookup does not return logo URLs.

## Disclaimer

Generated briefs are for first-pass research only. Company data can be incomplete or stale, and AI output can sound more confident than it should. Verify facts from primary sources before outreach, investment decisions, or other business use.

## Tests

```bash
npm test
```

## License

MIT
