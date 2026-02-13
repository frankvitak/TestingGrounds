# CarEdge Vehicle Search (car-search-2.0)

A mobile-first vehicle search app for [CarEdge](https://caredge.com). Faceted browsing and vehicle detail pages powered by Typesense, searching 550K+ listings across new and used inventory.

**GitHub:** [CarEdge/car-search-2.0](https://github.com/CarEdge/car-search-2.0)

## Features

- **Faceted search** across 550K+ new and used vehicle listings
- **18 filters** — condition, make/model/trim, year, price, mileage, body type, fuel type, powertrain, drivetrain, transmission, engine, exterior/interior color, zip/radius
- **Vehicle detail pages** with photo gallery, specs, and dealer info
- **URL-driven state** — every filter combination produces a shareable URL; back button works naturally
- **Mobile-first** — responsive layout with slide-out filter panel on mobile

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript (strict) |
| Search backend | Typesense (server-side only) |
| URL state | nuqs v2 |
| Data fetching | TanStack Query v5 |
| UI state | Zustand v5 |
| Components | shadcn/ui (new-york) + Radix UI + Lucide icons |
| Styling | Tailwind CSS v4 |
| Validation | Zod v4 |
| Brand | Inter font, `#0169ff` primary blue |

## Getting Started

### Prerequisites

- Node.js 20+
- npm
- Access to `.env.local` with Typesense credentials

### Setup

```bash
# Clone the repo
git clone https://github.com/CarEdge/car-search-2.0.git
cd car-search-2.0

# Install dependencies
npm install

# Add environment variables (get .env.local from a team member)
# Required: TYPESENSE_* variables

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

### Commands

```bash
npm run dev      # Next.js dev server (localhost:3000)
npm run build    # Production build
npm run lint     # ESLint
```

No test framework is configured yet.

## Project Structure

```
src/
├── app/                          # Next.js App Router pages + API routes
│   ├── page.tsx                  # Main search page
│   ├── api/search/               # Search API (Typesense query)
│   ├── api/facets/               # Facets API (filter counts)
│   ├── api/vehicles/[id]/        # Single vehicle API
│   ├── api/geocode/              # Zip-to-coordinates (TODO)
│   └── vehicles/[condition]/[id] # Vehicle detail page (VDP)
│
├── components/
│   ├── search/                   # Search UI (cards, filters, sort, pagination)
│   │   └── filters/              # Individual filter components (one per field)
│   ├── vehicle-detail/           # VDP layout + photo gallery
│   └── ui/                       # shadcn/ui primitives (15 components)
│
├── lib/
│   ├── search/                   # Typesense query logic (filters, sort, mappings)
│   ├── hooks/                    # useSearch (central state), useFacets
│   ├── stores/                   # Zustand UI state
│   └── typesense.ts              # Typesense client (DO NOT MODIFY)
│
└── types/                        # TypeScript interfaces (VehicleListing, SearchFilters)
```

## Architecture

```
URL (nuqs) → useSearch hook → /api/search → Typesense → response transform → TanStack Query cache → UI
```

All search state lives in the URL via nuqs. The Typesense API key is server-side only — never exposed to the browser. Two collections are queried: `listings_new` and `listings_used`, selected by the condition filter.

See [CLAUDE.md](./CLAUDE.md) for detailed architecture docs, field mappings, business rules, and how-to recipes.

## Git Workflow

This repo uses a **main/develop branching strategy** matching the CarEdge standard:

- `main` — production-ready code (protected)
- `develop` — integration and testing (protected)
- `feature/*`, `fix/*`, `chore/*` — branch from `develop`, merge via PR

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full branching strategy, commit conventions, and daily workflow guide.

## Deployment

Vercel (planned):
- **Production** — auto-deploys on push to `main`
- **Preview** — auto-deploys on PRs and pushes to other branches

## Environment Variables

All secrets live in `.env.local` (never committed). Required variables:

| Variable | Purpose |
|----------|---------|
| `TYPESENSE_HOST` | Typesense server hostname |
| `TYPESENSE_API_KEY` | Typesense search API key |
| `TYPESENSE_HEADER_AUTH` | Value for the `Authorization` header |
| `TYPESENSE_NEW_COLLECTION` | Collection name for new vehicle listings |
| `TYPESENSE_USED_COLLECTION` | Collection name for used vehicle listings |
| `TYPESENSE_PORT` | Typesense port (default: `443`) |
| `TYPESENSE_PROTOCOL` | Typesense protocol (default: `https`) |
