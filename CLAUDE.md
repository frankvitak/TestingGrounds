# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

A mobile-first vehicle search app for CarEdge. Faceted browsing + vehicle detail pages against a Typesense search engine with 550K+ listings across two collections (new and used). Uses Clerk for authentication (login/signup via modal). Search is fully public — auth gates future features like favorites, saved searches, and pro CTAs.

## Commands

```bash
npm run dev              # Next.js dev server (localhost:3000)
npm run build            # Production build
npm run lint             # ESLint
npm run deploy-staging   # Push to staging via CodeDeploy
npm run deploy-production # Push to production via CodeDeploy
```

No test framework is configured yet.

## Git Workflow

This repo follows the CarEdge standard branching strategy (see [CONTRIBUTING.md](./CONTRIBUTING.md) for the full guide):

- **`main`** — production-ready code (protected, requires PR + approval)
- **`develop`** — integration and testing (protected, requires PR + approval)
- **`feature/*`**, **`fix/*`**, **`chore/*`** — branch from `develop`, merge to `develop` via PR
- **`hotfix/*`** — branch from `main` for urgent production fixes, merge to both `main` and `develop`

### Quick start for new work
```bash
git checkout develop
git pull origin develop
git checkout -b feature/your-feature-name
# ... make changes ...
git add .
git commit -m "Add your clear description"
git push origin feature/your-feature-name
# Then create a PR to develop on GitHub
```

### Commit message format
Use imperative verbs: `Add`, `Fix`, `Update`, `Remove` + what changed.

## Tech Stack

- **Next.js 16** (App Router) + TypeScript (strict) + React 19
- **Typesense** — search backend, server-side only (API key never exposed to client)
- **nuqs** — URL-based filter state (shareable URLs, back button works)
- **TanStack Query v5** — data fetching and caching
- **Zustand** — lightweight UI state (mobile filter panel open/close)
- **shadcn/ui** (new-york style) + Tailwind CSS v4 + Radix UI + Lucide icons
- **Clerk** (`@clerk/nextjs` v6) — authentication (login/signup modals, session management)
- **Zod v4** — API parameter validation
- **CarEdge brand**: Inter font, `#0169ff` primary blue, pill-like 1rem radius

## Architecture

### Data Flow

```
URL (nuqs) → useSearch hook → /api/search → searchVehicles() → Typesense → response transform → TanStack Query cache → UI
```

1. **`useSearch` hook** (`src/lib/hooks/use-search.ts`) — single source of truth. Manages all filter/sort/pagination state via nuqs URL params. Provides individual setters (setMake, setSort, etc.) and feeds TanStack Query.
2. **`useFacets` hook** (`src/lib/hooks/use-facets.ts`) — lightweight facet-only query via `/api/facets`. 5-minute cache. Populates filter sidebar independently of search results.
3. **API routes** (`src/app/api/search/route.ts`, `src/app/api/facets/route.ts`) — validate params with Zod, parse comma-separated array filters, delegate to search orchestrator.
4. **Search orchestrator** (`src/lib/search/search-vehicles.ts`) — picks the right Typesense collection, builds filter/sort strings, executes the query, transforms documents into `VehicleListing`, and normalizes facets.

### Typesense Field Mapping

The Typesense schema uses prefixed field names. The app maps them to clean names:

| App field | Typesense field |
|-----------|----------------|
| make, model, trim | neo_make, neo_model, neo_trim |
| year | neo_year |
| body_type, fuel_type | neo_body_type, neo_fuel_type |
| exterior_color | base_exterior_color |
| interior_color | base_interior_color |
| powertrain_type | neo_powertrain_type |
| drivetrain | neo_drivetrain |
| transmission | neo_transmission |
| engine | neo_engine |
| mileage | miles |
| dealer_name | seller_name |
| price (new) | msrp |
| price (used) | price |

### Value Normalization (`src/lib/search/mappings.ts`)

Bidirectional maps translate between raw Typesense values and user-friendly labels. These must work both directions: expanding user selections into Typesense filters, and collapsing facet counts for display.

- **Body types**: "Pickup" → "Truck", "Van"/"Cargo Van" → "Van"
- **Fuel types**: Unleaded/Premium Unleaded/etc. → "Gasoline", Diesel/Biodiesel → "Diesel"
- **Colors**: Grouped into broad categories, rare colors collapse to "Other"
- **Powertrain**: BEV→"Electric", HEV→"Hybrid", PHEV→"Plug-In Hybrid"

### Filter Components

Individual filter components live in `src/components/search/filters/`. Each is a self-contained file managing one URL parameter. They all use shared primitives from `filters/shared.tsx` (`FilterSection`, `CheckboxFilterList`, `RangeInput`, `ColorFilter`).

The `filter-sidebar.tsx` orchestrates all individual filters but contains no filter logic itself.

### Key Files

| Path | Purpose |
|------|---------|
| `src/lib/hooks/use-search.ts` | Central search state hook (nuqs + TanStack Query) |
| `src/lib/hooks/use-facets.ts` | Facets-only data hook (lighter than search) |
| `src/lib/stores/ui-store.ts` | Zustand store for UI state (mobile filter panel) |
| `src/lib/stores/feature-flags.ts` | Zustand store for feature flags (persisted to localStorage) |
| `src/lib/auth.ts` | Admin email domain check (`isAdminEmail`) |
| `src/app/admin/page.tsx` | Admin panel — feature flags and test settings (admin-only) |
| `src/lib/search/search-vehicles.ts` | Typesense query orchestrator |
| `src/lib/search/build-filters.ts` | Builds Typesense `filter_by` string |
| `src/lib/search/build-sort.ts` | Builds Typesense `sort_by` string |
| `src/lib/search/mappings.ts` | Value normalization maps |
| `src/lib/typesense.ts` | Typesense client singleton |
| `src/types/listing.ts` | VehicleListing interface |
| `src/types/search.ts` | SearchFilters, SearchResponse, SortOption types |
| `src/components/search/filters/` | Individual filter components (one per filter) |
| `src/components/search/filters/shared.tsx` | Shared filter primitives (FilterSection, CheckboxFilterList, etc.) |
| `src/components/search/filter-sidebar.tsx` | Filter sidebar orchestrator (desktop + mobile sheet) |
| `src/components/search/vehicle-card.tsx` | Vehicle result card |
| `src/components/search/sort-select.tsx` | Sort dropdown |
| `src/components/search/active-filters.tsx` | Active filter chips |
| `src/components/header.tsx` | CarEdge branded header (auth-aware: sign-in button / avatar dropdown) |
| `src/components/auth-gate.tsx` | Reusable auth gate — shows CTA when logged out, children when logged in |
| `src/lib/hooks/use-auth-modal.ts` | Hook to trigger Clerk sign-in/sign-up modal from anywhere |
| `src/lib/clerk-appearance.ts` | Clerk modal styling (CarEdge branded) |
| `src/middleware.ts` | Clerk middleware — enables session reading on all routes |
| `src/lib/search/get-vehicle.ts` | Single vehicle fetch from Typesense |
| `src/app/api/vehicles/[id]/route.ts` | Single vehicle API endpoint |
| `src/app/vehicles/[condition]/[id]/page.tsx` | Vehicle detail page (server component) |
| `src/components/vehicle-detail/vehicle-detail-content.tsx` | VDP layout and sections |
| `src/components/vehicle-detail/photo-gallery.tsx` | VDP photo gallery with thumbnails |
| `src/components/ui/` | shadcn/ui primitives |

## Business Rules

These are non-negotiable constraints:

1. **Two collections**: `listings_new` and `listings_used`. "Certified" queries `listings_used` with `is_certified:=true`.
2. **Every query** must include `excluded:=false` in `filter_by`.
3. **`bounty:desc`** must always be a secondary sort (dealer monetization tiebreaker).
4. **Price field differs**: new vehicles use `msrp`, used use `price`.
5. **`q` is always `"*"`** — faceted browsing, not text search.
6. **`max_facet_values: 100`** on every query (default of 10 silently truncates facet lists).
7. **`photo_url`** is pipe-delimited; split on `|`, use first as card image.
8. **Cascading filters**: changing make clears model and trim; changing model clears trim.
9. **Geo filtering** (`location` geopoint) is wired up in Typesense syntax but zip-to-coordinates is TODO.

## Deployment

See [DEVOPS_README.md](./DEVOPS_README.md) for the full deployment guide.

**Architecture**: GitHub Actions → CodeDeploy → EC2 (nginx + PM2 + Next.js)

**Staging**: Push to `main` triggers `.github/workflows/deploy-staging.yml`, which pushes a CodeDeploy artifact to S3 and creates a deployment. The EC2 instance pulls the artifact, runs `npm ci && npm run build`, and PM2 serves on port 3000 behind nginx.

**Production**: Creating a GitHub Release triggers `.github/workflows/deploy-production.yml`.

**Key deployment files**:
| Path | Purpose |
|------|---------|
| `.github/workflows/deploy-staging.yml` | Staging CI/CD |
| `.github/workflows/deploy-production.yml` | Production CI/CD |
| `appspec.yml` | CodeDeploy manifest (staging) |
| `appspec-production.yml` | CodeDeploy manifest (production) |
| `aws/scripts/after-install.sh` | Staging: pull env, install, build |
| `aws/scripts/application-start.sh` | Staging: PM2 start |
| `ecosystem.config.js` | PM2 process config |
| `template.yml` | CloudFormation IaC (full stack) |
| `scripts/release.sh` | Production release helper |
| `.awsignore` | Files excluded from CodeDeploy artifact |

## Environment

Typesense credentials are in `.env.local`. The client authenticates via an `X-TS-AUTH` header (`TYPESENSE_HEADER_AUTH` env var). Port and protocol are configurable via `TYPESENSE_PORT` (default `443`) and `TYPESENSE_PROTOCOL` (default `https`).

Collection env vars: `TYPESENSE_NEW_COLLECTION`, `TYPESENSE_USED_COLLECTION`.

**Required env vars** (in `.env.local` locally, `env.staging`/`env.production` on S3):
- `TYPESENSE_HOST` — hostname only, no protocol
- `TYPESENSE_API_KEY` — Typesense API key
- `TYPESENSE_HEADER_AUTH` — value for `X-TS-AUTH` header
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` — Clerk publishable key (same Clerk app as caredge-search)
- `CLERK_SECRET_KEY` — Clerk secret key (server-only, used by middleware)

**Optional env vars** (have defaults):
- `TYPESENSE_PORT` — default `443`
- `TYPESENSE_PROTOCOL` — default `https`
- `TYPESENSE_NEW_COLLECTION` — default `listings_new`
- `TYPESENSE_USED_COLLECTION` — default `listings_used`

---

## DO NOT Rules (Critical Safety Rails)

These rules protect the app from breaking changes. Violating them will break search or revenue:

1. **DO NOT remove `excluded:=false`** from any query in `build-filters.ts` — this is a business requirement that filters out excluded inventory.
2. **DO NOT remove `bounty:desc`** from any sort in `build-sort.ts` — this is dealer monetization. Every sort must chain `bounty:desc` as a tiebreaker.
3. **DO NOT expose the Typesense API key** to client-side code. The key is only used in `src/lib/typesense.ts` which runs server-side only. Never import typesense.ts in a `"use client"` file.
4. **DO NOT modify the Typesense field mappings** in `search-vehicles.ts` (INCLUDE_FIELDS, FACET_FIELDS, FACET_FIELD_RENAME) unless the actual Typesense schema has changed.
5. **DO NOT change collection names** or env variable names without coordinating with the Typesense deployment.
6. **DO NOT modify `src/lib/typesense.ts`** — this is the Typesense client config with auth headers. Changes here break the connection.
7. **DO NOT edit `.env.local`** — contains secrets.

---

## File Safety Map

### SAFE to edit (UI only — won't break search logic)
- `src/components/header.tsx` — header layout, auth UI, navigation
- `src/components/auth-gate.tsx` — auth gate wrapper (CTA text, fallback UI)
- `src/lib/clerk-appearance.ts` — Clerk modal styling (colors, fonts, spacing)
- `src/app/admin/page.tsx` — admin panel layout, feature flag toggles
- `src/lib/stores/feature-flags.ts` — add/remove feature flags (Zustand + localStorage)
- `src/components/vehicle-detail/vehicle-detail-content.tsx` — VDP layout, sections, styling
- `src/components/vehicle-detail/photo-gallery.tsx` — photo gallery layout and interaction
- `src/app/vehicles/[condition]/[id]/loading.tsx` — VDP loading skeleton appearance
- `src/app/vehicles/[condition]/[id]/not-found.tsx` — VDP 404 page styling
- `src/components/search/filters/*.tsx` — individual filter components
- `src/components/search/vehicle-card.tsx` — card layout/styling
- `src/components/search/sort-select.tsx` — sort dropdown options
- `src/components/search/active-filters.tsx` — filter chips display
- `src/components/search/pagination.tsx` — pagination controls
- `src/components/search/results-header.tsx` — results count + sort
- `src/components/search/search-skeleton.tsx` — loading skeleton
- `src/app/globals.css` — colors, fonts, spacing
- `src/app/page.tsx` — page layout and composition
- `src/components/ui/*.tsx` — shadcn primitives

### BE CAREFUL (core logic — understand before editing)
- `src/middleware.ts` — Clerk middleware config (changes affect auth on all routes)
- `src/lib/hooks/use-auth-modal.ts` — auth modal trigger (used by header and all CTAs)

### BE CAREFUL (Typesense query logic — understand before editing)
- `src/lib/search/get-vehicle.ts` — vehicle fetch logic, excluded check
- `src/app/api/vehicles/[id]/route.ts` — API validation
- `src/app/vehicles/[condition]/[id]/page.tsx` — data fetching and SEO metadata
- `src/lib/search/build-filters.ts` — must understand Typesense filter syntax
- `src/lib/search/build-sort.ts` — must keep `bounty:desc` tiebreaker
- `src/lib/search/search-vehicles.ts` — field mappings, facet normalization
- `src/lib/search/mappings.ts` — bidirectional value maps (must stay in sync)
- `src/app/api/search/route.ts` — Zod validation, param parsing
- `src/app/api/facets/route.ts` — facets endpoint
- `src/types/*.ts` — shared types (changes here affect multiple files)
- `src/lib/hooks/use-search.ts` — nuqs parsers, TanStack Query config

### DO NOT TOUCH
- `src/lib/typesense.ts` — Typesense client config (auth headers, connection settings)
- `.env.local` — secrets and credentials
- `template.yml` — CloudFormation stack (changes affect live AWS infrastructure)
- `aws/scripts/*.sh` — deployment scripts (changes affect deploy pipeline)

---

## How-To Recipes

### How to change a color or font
Edit `src/app/globals.css`. All colors are CSS custom properties in `:root`. The primary brand color is `--primary: #0169ff`. The font is Inter, loaded in `src/app/layout.tsx`.

### How to change the card layout
Edit `src/components/search/vehicle-card.tsx` only. This is a self-contained component. Change Tailwind classes for layout, spacing, and typography.

### How to add a new filter

You need to touch 5 files in this order:

1. **`src/types/search.ts`** — add the field to `SearchFilters` interface
2. **`src/lib/search/build-filters.ts`** — add a filter clause that maps to the Typesense field name
3. **`src/lib/hooks/use-search.ts`** — add a nuqs parser, a setter callback, include in `clearFilters()` and `activeFilterCount`
4. **`src/app/api/search/route.ts`** — add param parsing (comma-separated for arrays, Zod for scalars)
5. **`src/components/search/filters/`** — create a new filter component (copy an existing one as a template)

Then import your filter component in `src/components/search/filter-sidebar.tsx` and add it to the `FilterContent` component.

If the filter needs value normalization (like body type or fuel type), also add maps in `src/lib/search/mappings.ts`.

### How to change sort options
1. **`src/types/search.ts`** — add/remove values from `SortOption` type
2. **`src/lib/search/build-sort.ts`** — add a case to the switch statement (always include `bounty:desc` as tiebreaker!)
3. **`src/app/api/search/route.ts`** — add the value to the Zod `sort` enum
4. **`src/components/search/sort-select.tsx`** — add/remove from the SORT_OPTIONS array

### How to adjust the page layout
Edit `src/app/page.tsx` only. This controls the overall grid, header area, and how filters/results are composed.

### How to change the header/logo
Edit `src/components/header.tsx`. The logo SVG is at `public/ce-logo-blue.svg`.

### How to change filter sidebar width
In `src/components/search/filter-sidebar.tsx`, update the `w-[300px]` class on the desktop aside element.

### How to add a new field to vehicle cards
1. Add the field to `VehicleListing` in `src/types/listing.ts`
2. Add the Typesense field to `INCLUDE_FIELDS` in `src/lib/search/search-vehicles.ts`
3. Map it in the `transformDocument()` function in `search-vehicles.ts`
4. Use it in `src/components/search/vehicle-card.tsx`

### How to change the VDP layout
Edit `src/components/vehicle-detail/vehicle-detail-content.tsx` only. This is a self-contained component. Change Tailwind classes for layout, spacing, sections, and typography. All vehicle data is passed in as a `vehicle` prop.

### How to change the photo gallery
Edit `src/components/vehicle-detail/photo-gallery.tsx` only. Change thumbnail size, layout, image aspect ratio, or navigation style. Photos are passed in as a `photos` string array prop.

### How to add a new field to the VDP
1. Check if the field exists in `VehicleListing` (`src/types/listing.ts`)
2. If not, add it there, then add to `INCLUDE_FIELDS` and `transformDocument()` in `search-vehicles.ts`
3. Display it in `vehicle-detail-content.tsx`

### How to add a CTA button (Contact Dealer, Get Quote, etc.)
Edit `src/components/vehicle-detail/vehicle-detail-content.tsx`. Add a `<Button>` in the dealer card section. This is UI-only — no backend wiring needed.

### How to gate a feature behind auth
Wrap the feature with `<AuthGate>` from `src/components/auth-gate.tsx`:
```tsx
import { AuthGate } from "@/components/auth-gate";

// Basic: shows "Sign in to unlock" button when logged out
<AuthGate ctaText="Sign in to save">
  <FavoriteButton vehicleId={vehicle.id} />
</AuthGate>

// Custom fallback UI when logged out
<AuthGate fallback={<LockedPriceTeaser />}>
  <ProPricingCard vehicle={vehicle} />
</AuthGate>
```

### How to add a feature flag
1. Add the flag to `FeatureFlags` interface in `src/lib/stores/feature-flags.ts`
2. Add a default value in `DEFAULT_FLAGS`
3. Add a label and description in `FLAG_LABELS` in `src/app/admin/page.tsx`
4. Use it in components: `const { myFlag } = useFeatureFlags()`

Feature flags are persisted to localStorage and toggled from the admin panel (`/admin`). Admin access is restricted to `@caredge.com` and `@joinyaa.com` email addresses.

### How to trigger sign-in/sign-up from a button
Use the `useAuthModal` hook from `src/lib/hooks/use-auth-modal.ts`:
```tsx
import { useAuthModal } from "@/lib/hooks/use-auth-modal";

const { openSignIn, openSignUp } = useAuthModal();
// openSignIn() — opens Clerk sign-in modal, returns to current page
// openSignUp() — opens Clerk sign-up modal
```
