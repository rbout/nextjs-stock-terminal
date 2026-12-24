# Stock Terminal

A full-stack portfolio project styled as a stock trading terminal. It uses
live market data, but every trade is simulated — no real money is ever
involved. Built to demonstrate end-to-end product and engineering work: UI
design, a real Postgres-backed auth system, simulated buy/sell with
holdings and daily portfolio performance tracking, and a data layer
designed around two providers with very different rate limits.

Built by [Robert Boutillier](https://www.linkedin.com/in/robert-boutillier-0aa0ba15b/).

## Stack

- **Framework**: Next.js (App Router), React, TypeScript
- **Styling**: Tailwind CSS — design tokens (colors, light/dark values,
  fonts) live in `src/app/globals.css` via `@theme`
- **Auth**: Custom session-based auth — `bcryptjs` for password hashing,
  `zod` for input validation, httpOnly session cookies backed by a database
  table (no third-party auth provider)
- **Database**: Postgres via [Prisma ORM](https://www.prisma.io/)
- **Animation**: [Motion](https://motion.dev/)
- **Icons**: [lucide-react](https://lucide.dev/)
- **Charts**: hand-rolled SVG (line chart, "nice number" axis scaling) — no
  charting library
- **Data**: two providers split by call frequency — see [Data budget](#data-budget)
  - [Alpha Vantage](https://www.alphavantage.co/) free tier (25 req/day,
    5/min, shared across all visitors) for low-frequency data: price
    history, economic indicators, market status
  - [Finnhub](https://finnhub.io/) free tier (60 req/min, no daily cap) for
    the high-frequency path: quotes, symbol search, company profile/logo,
    company news
  - [Wikipedia](https://www.wikipedia.org/) and
    [Wikidata](https://www.wikidata.org/) (no key needed) for company
    descriptions and employee counts

## Getting started

\`\`\`bash
npm install               # also runs `prisma generate` via postinstall
\`\`\`

Create a `.env` file in the project root with:

\`\`\`
ALPHA_VANTAGE_API_KEY=   # free key: https://www.alphavantage.co/support/#api-key
FINNHUB_API_KEY=         # free key: https://finnhub.io/register
DATABASE_URL=            # see step 1 below
\`\`\`

Then set up the database:

1. Get a free Postgres database (e.g. [Neon](https://neon.tech)) and put the
   connection string in `.env` as `DATABASE_URL`.
2. Run migrations: `npx prisma migrate dev`

\`\`\`bash
npm run dev
\`\`\`

Open [http://localhost:3000](http://localhost:3000).

## Project structure

\`\`\`
prisma/
schema.prisma       # database models
migrations/          # one folder per migration, applied in order
src/
app/                # pages and API routes (Next.js App Router)
api/               # account, watchlist, trade, portfolio, stocks/search routes
stock/[symbol]/    # stock detail page
components/
dashboard/         # dashboard widgets (stat cards, watchlist, holdings,
# performance chart, header/search)
stock/             # stock detail page widgets (header, trade modal,
# your-position, market news, key stats)
login/             # components specific to the sign-in/sign-up page
ui/                # shared primitives used across pages (Card, Modal, ...)
lib/                 # server-side helpers: Prisma client, auth/session,
# formatting, the Alpha Vantage and Finnhub clients,
# and portfolio math (snapshots, gain/return calcs)
proxy.ts             # redirects signed-out visitors to /login
# (Next.js's renamed middleware convention)
\`\`\`

For what's implemented versus still a stub, read the code — routes, models,
and components are named for what they do, and comments cover any
non-obvious tradeoffs at the point they matter rather than being restated
here.

## Design system

See `DESIGN.md` for the full color palette, typography, and page-by-page
design notes.

## Data budget

Two market data providers, split by how often each one needs to be called:

- **Alpha Vantage** (`src/lib/alpha-vantage.ts`): 25 requests/day, 5/minute,
  shared across all visitors — not per-user. Price history is saved in the
  database and fetched at most once a day per symbol. Otherwise reserved for
  data that's rarely called and can be cached for a long time (economic
  indicators, market status). Its company overview endpoint is paid-only.
- **Finnhub** (`src/lib/finnhub.ts`): 60 requests/minute, no daily cap.
  Handles the high-frequency path this app actually hammers — quotes for
  the watchlist/holdings/stock detail, symbol search, company profile, news —
  since Alpha Vantage's daily cap can't support per-symbol, per-visitor
  quote fetching.
- **Wikipedia/Wikidata** (`src/lib/wikipedia.ts`): company descriptions,
  cached for a week.

All calls are server-side only and go through Next.js's fetch cache
(`next: { revalidate }`) with windows tuned per endpoint. Never call either
API from a client component or on every page load — even quotes are cached
(60s) so N callers watching the same symbol cost one request, not N.
