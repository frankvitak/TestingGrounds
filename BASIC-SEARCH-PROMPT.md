# Build: Basic Car Search with Typesense Filters + Vehicle Cards

> A standalone Next.js app that searches vehicle inventory via Typesense with faceted filters and displays results as vehicle cards. No auth, no VDP, no analytics — just search + filters + cards.

---

## What You're Building

A single-page car search app:
- One search page at `/` with a filter sidebar + vehicle card grid
- Typesense-powered search across 550K+ vehicles (new + used collections)
- 18 faceted filters that update the URL (shareable, back-button friendly)
- Vehicle cards showing photo, price, specs, location
- Sort, pagination, responsive layout

**That's it.** No vehicle detail page, no auth, no favorites, no compare, no analytics.

---

## Stack

```
Next.js 15 App Router + TypeScript strict
Typesense          — search engine (server-side only)
nuqs               — URL ↔ filter state (type-safe, zero boilerplate)
TanStack Query v5  — data fetching + caching
Zustand            — UI-only state (mobile drawer open/closed)
shadcn/ui + Radix  — UI components
Tailwind CSS v4    — styling
Zod                — request validation
```

---

## Setup

```bash
npx create-next-app@latest car-search --app --src-dir --typescript --tailwind --turbopack
cd car-search

# Core
npm i typesense @tanstack/react-query nuqs zod zustand

# UI
npx shadcn@latest init
npx shadcn@latest add button input select slider checkbox badge skeleton sheet accordion separator
npm i lucide-react
```

---

## Project Structure

```
src/
├── app/
│   ├── layout.tsx                   # QueryProvider + NuqsAdapter
│   ├── page.tsx                     # Search page (Server Component shell)
│   ├── _components/
│   │   ├── search-results.tsx       # Client: fetches + renders grid
│   │   ├── vehicle-card.tsx         # Single vehicle card
│   │   ├── filter-sidebar.tsx       # All filters composed
│   │   ├── applied-filters.tsx      # Active filter chips (removable)
│   │   ├── sort-select.tsx          # Sort dropdown
│   │   ├── pagination.tsx           # Page navigation
│   │   └── filters/
│   │       ├── condition-toggle.tsx  # New / Used / Certified
│   │       ├── make-model-select.tsx # Cascading make → model
│   │       ├── price-filter.tsx      # Price range slider
│   │       ├── year-filter.tsx       # Year range slider
│   │       ├── mileage-filter.tsx    # Mileage range slider
│   │       ├── body-type-filter.tsx  # Checkbox group
│   │       ├── color-filter.tsx      # Exterior + interior color checkboxes
│   │       ├── drivetrain-filter.tsx # Checkbox group
│   │       ├── transmission-filter.tsx
│   │       ├── fuel-type-filter.tsx
│   │       ├── engine-filter.tsx
│   │       └── zip-radius-filter.tsx # Zip input + radius dropdown
│   └── api/
│       └── listings/
│           ├── search/route.ts      # Main search endpoint
│           └── facets/route.ts      # Facet counts endpoint
├── lib/
│   ├── typesense.ts                 # Typesense client singleton
│   ├── search/
│   │   ├── build-filters.ts         # SearchFilters → filter_by string
│   │   ├── build-sort.ts            # Sort → sort_by string
│   │   ├── search.ts                # searchListings() orchestrator
│   │   └── mappings.ts              # Value normalization (body, fuel, color)
│   └── utils.ts                     # formatCurrency, formatNumber
├── hooks/
│   ├── use-search.ts                # useSearchListings (TanStack Query)
│   └── use-facets.ts                # useFacets (TanStack Query)
├── stores/
│   └── ui-store.ts                  # Zustand: isMobileFilterOpen
├── types/
│   ├── listing.ts                   # VehicleListing interface
│   └── search.ts                    # SearchFilters, SearchResponse, FacetCounts
├── providers/
│   └── query-provider.tsx           # TanStack QueryClientProvider
└── search-params.ts                 # nuqs parser definitions
```

---

## Step 1: Types

### `src/types/listing.ts`

```typescript
export interface VehicleListing {
  id: string
  vin: string
  neo_year: number
  neo_make: string
  neo_model: string
  neo_trim?: string
  neo_body_type?: string
  neo_drivetrain?: string
  neo_fuel_type?: string
  neo_powertrain_type?: string
  neo_engine?: string
  neo_transmission?: string
  neo_doors?: number
  neo_city_mpg?: number
  neo_highway_mpg?: number
  price: number
  msrp: number
  ce_price?: number
  bounty: number
  miles?: number
  dos_active?: number
  dom_active?: number
  in_transit: boolean
  is_certified: boolean
  carfax_1_owner: boolean
  carfax_clean_title: boolean
  inventory_type?: string
  excluded?: boolean
  location: [number, number]
  city?: string
  state?: string
  zip: string
  dealer_id?: string
  seller_name?: string
  photo_url?: string       // Pipe-delimited: "url1|url2|url3"
  stock_no?: string
  more_info?: string
  neo_high_value_features?: string
}
```

### `src/types/search.ts`

```typescript
import type { VehicleListing } from "./listing"

export interface SearchFilters {
  inventoryType: "new" | "used" | "certified"
  make?: string | null
  model?: string | null
  trim?: string[]
  bodyType?: string[]
  yearMin?: number | null
  yearMax?: number | null
  priceMin?: number | null
  priceMax?: number | null
  milesMin?: number | null
  milesMax?: number | null
  exteriorColor?: string[]
  interiorColor?: string[]
  fuelType?: string[]
  powertrainType?: string[]
  drivetrain?: string[]
  transmission?: string[]
  engine?: string[]
  zip?: string | null
  radius?: number | null
  sortBy?: string
  sortOrder?: "asc" | "desc"
  page?: number
  perPage?: number
}

export interface SearchResponse {
  listings: VehicleListing[]
  total: number
  page: number
  perPage: number
  facets: FacetCounts
}

export interface FacetCounts {
  makes: FacetBucket[]
  models: FacetBucket[]
  bodyTypes: FacetBucket[]
  trims: FacetBucket[]
  exteriorColors: FacetBucket[]
  interiorColors: FacetBucket[]
  fuelTypes: FacetBucket[]
  drivetrains: FacetBucket[]
  transmissions: FacetBucket[]
  engines: FacetBucket[]
  powertrainTypes: FacetBucket[]
}

export interface FacetBucket {
  value: string
  count: number
}
```

---

## Step 2: Typesense Client

### `src/lib/typesense.ts`

```typescript
import Typesense from "typesense"

const typesenseClient = new Typesense.Client({
  nodes: [
    {
      host: process.env.TYPESENSE_HOST!,
      port: parseInt(process.env.TYPESENSE_PORT || "443"),
      protocol: process.env.TYPESENSE_PROTOCOL || "https",
    },
  ],
  apiKey: process.env.TYPESENSE_API_KEY!,
  connectionTimeoutSeconds: 10,
  // If behind Cloudflare Access:
  additionalHeaders: {
    ...(process.env.CF_ACCESS_CLIENT_ID && {
      "CF-Access-Client-Id": process.env.CF_ACCESS_CLIENT_ID,
      "CF-Access-Client-Secret": process.env.CF_ACCESS_CLIENT_SECRET || "",
    }),
  },
})

export const COLLECTIONS = {
  new: process.env.TYPESENSE_NEW_COLLECTION || "listings_new",
  used: process.env.TYPESENSE_USED_COLLECTION || "listings_used",
} as const

export { typesenseClient }
```

---

## Step 3: Search Engine (the heart)

### `src/lib/search/build-filters.ts`

Converts `SearchFilters` → Typesense `filter_by` string.

```typescript
import type { SearchFilters } from "@/types/search"
import { expandBodyTypes, expandFuelTypes, expandColors } from "./mappings"

export function buildFilterBy(
  filters: SearchFilters,
  lat?: number,
  lon?: number
): string {
  const clauses: string[] = ["excluded:=false"]

  // Geo radius
  if (lat != null && lon != null && filters.radius) {
    clauses.push(`location:(${lat}, ${lon}, ${filters.radius} mi)`)
  }

  // Exact match
  if (filters.make) clauses.push(`neo_make:=${filters.make}`)
  if (filters.model) clauses.push(`neo_model:=${filters.model}`)

  // Multi-select filters
  const multiSelects: [keyof SearchFilters, string, ((v: string[]) => string[]) | null][] = [
    ["trim", "neo_trim", null],
    ["bodyType", "neo_body_type", expandBodyTypes],
    ["exteriorColor", "base_exterior_color", (v) => expandColors(v, "exterior")],
    ["interiorColor", "base_interior_color", (v) => expandColors(v, "interior")],
    ["fuelType", "neo_fuel_type", expandFuelTypes],
    ["powertrainType", "neo_powertrain_type", null],
    ["drivetrain", "neo_drivetrain", null],
    ["transmission", "neo_transmission", null],
    ["engine", "neo_engine", null],
  ]

  for (const [key, field, expand] of multiSelects) {
    const raw = filters[key] as string[] | undefined
    if (!raw?.length) continue
    const values = expand ? expand(raw) : raw
    clauses.push(`${field}:=[${values.join(",")}]`)
  }

  // Price — CRITICAL: field depends on inventory type
  const priceField = filters.inventoryType === "new" ? "msrp" : "price"
  if (filters.priceMin != null) clauses.push(`${priceField}:>=${filters.priceMin}`)
  if (filters.priceMax != null) clauses.push(`${priceField}:<=${filters.priceMax}`)

  // Year range
  if (filters.yearMin != null) clauses.push(`neo_year:>=${filters.yearMin}`)
  if (filters.yearMax != null) clauses.push(`neo_year:<=${filters.yearMax}`)

  // Mileage range
  if (filters.milesMin != null) clauses.push(`miles:>=${filters.milesMin}`)
  if (filters.milesMax != null) clauses.push(`miles:<=${filters.milesMax}`)

  // Certified inventory
  if (filters.inventoryType === "certified") {
    clauses.push("is_certified:=true")
  }

  return clauses.join(" && ")
}
```

### `src/lib/search/build-sort.ts`

```typescript
// BUSINESS RULE: bounty:desc is ALWAYS a secondary sort (dealer monetization)
export function buildSortBy(
  sortBy: string,
  sortOrder: string,
  lat?: number,
  lon?: number
): string {
  const hasGeo = lat != null && lon != null
  const geoSuffix = hasGeo ? `,location(${lat},${lon}):asc` : ""
  const bounty = ",bounty:desc"

  switch (sortBy) {
    case "dist":
      if (!hasGeo) return `bounty:desc`
      return `location(${lat},${lon}):asc${bounty}`
    case "price":
      return `price:${sortOrder}${bounty}${geoSuffix}`
    case "msrp":
      return `msrp:${sortOrder}${bounty}${geoSuffix}`
    case "miles":
      return `miles:${sortOrder}${bounty}${geoSuffix}`
    case "dos_active":
      return `dos_active:${sortOrder}${bounty}${geoSuffix}`
    default:
      // "default" sort: bounty first, then distance
      return `bounty:desc${geoSuffix}`
  }
}
```

### `src/lib/search/search.ts`

```typescript
import { typesenseClient, COLLECTIONS } from "@/lib/typesense"
import { buildFilterBy } from "./build-filters"
import { buildSortBy } from "./build-sort"
import type { SearchFilters, SearchResponse, FacetCounts, FacetBucket } from "@/types/search"
import type { VehicleListing } from "@/types/listing"

const FACET_FIELDS = [
  "neo_make", "neo_model", "neo_body_type", "neo_trim",
  "base_exterior_color", "base_interior_color",
  "neo_fuel_type", "neo_drivetrain", "neo_transmission",
  "neo_engine", "neo_powertrain_type",
].join(",")

// Fields to exclude from response to reduce payload
const EXCLUDE_FIELDS = [
  "bounty_source", "ce_price", "ce_price_high", "ce_price_low",
  "neo_high_value_features", "neo_body_subtype", "neo_cylinders",
  "neo_engine_block", "neo_engine_size", "neo_vehicle_type",
  "seller_email", "seller_phone", "source",
].join(",")

export async function searchListings(
  filters: SearchFilters,
  lat?: number,
  lon?: number
): Promise<SearchResponse> {
  const collection =
    filters.inventoryType === "new" ? COLLECTIONS.new : COLLECTIONS.used
  const perPage = filters.perPage || 24
  const page = filters.page || 1

  const defaultSort =
    filters.inventoryType === "new" ? "dist" : "default"

  const result = await typesenseClient
    .collections(collection)
    .documents()
    .search({
      q: "*",
      filter_by: buildFilterBy(filters, lat, lon),
      sort_by: buildSortBy(
        filters.sortBy || defaultSort,
        filters.sortOrder || "asc",
        lat,
        lon
      ),
      facet_by: FACET_FIELDS,
      max_facet_values: 100,
      page,
      per_page: perPage,
      exclude_fields: EXCLUDE_FIELDS,
    })

  return {
    listings: (result.hits || []).map((hit) => hit.document as VehicleListing),
    total: result.found || 0,
    page,
    perPage,
    facets: parseFacets(result.facet_counts || []),
  }
}

function parseFacets(
  facetCounts: Array<{ field_name: string; counts: Array<{ value: string; count: number }> }>
): FacetCounts {
  const map = new Map<string, FacetBucket[]>()
  for (const fc of facetCounts) {
    map.set(
      fc.field_name,
      fc.counts.map((c) => ({ value: c.value, count: c.count }))
    )
  }

  return {
    makes: map.get("neo_make") || [],
    models: map.get("neo_model") || [],
    bodyTypes: map.get("neo_body_type") || [],
    trims: map.get("neo_trim") || [],
    exteriorColors: map.get("base_exterior_color") || [],
    interiorColors: map.get("base_interior_color") || [],
    fuelTypes: map.get("neo_fuel_type") || [],
    drivetrains: map.get("neo_drivetrain") || [],
    transmissions: map.get("neo_transmission") || [],
    engines: map.get("neo_engine") || [],
    powertrainTypes: map.get("neo_powertrain_type") || [],
  }
}
```

### `src/lib/search/mappings.ts`

User-friendly filter values must be expanded to raw Typesense values.

```typescript
const BODY_TYPE_MAP: Record<string, string[]> = {
  suv: ["SUV"],
  sedan: ["Sedan"],
  truck: ["Pickup"],
  minivan: ["Minivan"],
  van: ["Van", "Cargo Van"],
  wagon: ["Wagon"],
  coupe: ["Coupe"],
  convertible: ["Convertible"],
  hatchback: ["Hatchback"],
  other: ["Cargo Van", "Chassis Cab", "Convertible", "Coupe", "Hatchback", "Minivan", "Van", "Wagon"],
}

const FUEL_TYPE_MAP: Record<string, string[]> = {
  gasoline: ["Unleaded", "Premium Unleaded", "E85", "Flex Fuel", "Regular Unleaded"],
  diesel: ["Diesel", "Biodiesel"],
  electric: ["Electric"],
  hybrid: ["Hybrid"],
}

const EXTERIOR_COLOR_MAP: Record<string, string[]> = {
  black: ["Black"],
  white: ["White"],
  silver: ["Silver"],
  gray: ["Gray"],
  red: ["Red"],
  blue: ["Blue"],
  brown: ["Brown"],
  green: ["Green"],
  gold: ["Gold"],
  beige: ["Beige"],
  orange: ["Orange"],
  other: ["Orange", "Pink", "Purple", "Yellow"],
}

const INTERIOR_COLOR_MAP: Record<string, string[]> = {
  black: ["Black"],
  gray: ["Gray"],
  brown: ["Brown"],
  beige: ["Beige"],
  white: ["White"],
  red: ["Red"],
  other: ["Blue", "Gold", "Orange", "Pink", "Purple", "Yellow"],
}

export function expandBodyTypes(userValues: string[]): string[] {
  return userValues.flatMap((v) => BODY_TYPE_MAP[v.toLowerCase()] || [v])
}

export function expandFuelTypes(userValues: string[]): string[] {
  return userValues.flatMap((v) => FUEL_TYPE_MAP[v.toLowerCase()] || [v])
}

export function expandColors(userValues: string[], type: "exterior" | "interior"): string[] {
  const map = type === "exterior" ? EXTERIOR_COLOR_MAP : INTERIOR_COLOR_MAP
  return userValues.flatMap((v) => map[v.toLowerCase()] || [v])
}

// Reverse: collapse Typesense facet values → user-friendly values
export function normalizeBodyTypeFacets(facets: { value: string; count: number }[]) {
  return collapseFacets(facets, invertMap(BODY_TYPE_MAP))
}

export function normalizeFuelTypeFacets(facets: { value: string; count: number }[]) {
  return collapseFacets(facets, invertMap(FUEL_TYPE_MAP))
}

export function normalizeColorFacets(
  facets: { value: string; count: number }[],
  type: "exterior" | "interior"
) {
  const map = type === "exterior" ? EXTERIOR_COLOR_MAP : INTERIOR_COLOR_MAP
  return collapseFacets(facets, invertMap(map))
}

function invertMap(map: Record<string, string[]>): Record<string, string> {
  const inverted: Record<string, string> = {}
  for (const [userVal, tsValues] of Object.entries(map)) {
    for (const tsVal of tsValues) inverted[tsVal] = userVal
  }
  return inverted
}

function collapseFacets(
  facets: { value: string; count: number }[],
  reverseMap: Record<string, string>
): { value: string; count: number }[] {
  const grouped = new Map<string, number>()
  for (const f of facets) {
    const key = reverseMap[f.value] || f.value
    grouped.set(key, (grouped.get(key) || 0) + f.count)
  }
  return Array.from(grouped, ([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count)
}
```

---

## Step 4: URL State (nuqs)

### `src/search-params.ts`

```typescript
import {
  parseAsString,
  parseAsInteger,
  parseAsArrayOf,
  parseAsStringEnum,
  createSearchParamsCache,
} from "nuqs/server"

export const searchParamsParsers = {
  inventoryType: parseAsStringEnum(["new", "used", "certified"]).withDefault("new"),
  make: parseAsString,
  model: parseAsString,
  trim: parseAsArrayOf(parseAsString).withDefault([]),
  bodyType: parseAsArrayOf(parseAsString).withDefault([]),
  yearMin: parseAsInteger,
  yearMax: parseAsInteger,
  priceMin: parseAsInteger,
  priceMax: parseAsInteger,
  milesMin: parseAsInteger,
  milesMax: parseAsInteger,
  exteriorColor: parseAsArrayOf(parseAsString).withDefault([]),
  interiorColor: parseAsArrayOf(parseAsString).withDefault([]),
  fuelType: parseAsArrayOf(parseAsString).withDefault([]),
  powertrainType: parseAsArrayOf(parseAsString).withDefault([]),
  drivetrain: parseAsArrayOf(parseAsString).withDefault([]),
  transmission: parseAsArrayOf(parseAsString).withDefault([]),
  engine: parseAsArrayOf(parseAsString).withDefault([]),
  zip: parseAsString,
  radius: parseAsInteger.withDefault(50),
  sortBy: parseAsStringEnum(["default", "dist", "price", "msrp", "miles", "dos_active"]).withDefault("default"),
  sortOrder: parseAsStringEnum(["asc", "desc"]).withDefault("asc"),
  page: parseAsInteger.withDefault(1),
}

export const searchParamsCache = createSearchParamsCache(searchParamsParsers)
```

Each filter component uses nuqs directly — no Redux, no sync handlers:

```typescript
// Example: any filter component
"use client"
import { useQueryState, parseAsArrayOf, parseAsString } from "nuqs"

function BodyTypeFilter() {
  const [selected, setSelected] = useQueryState(
    "bodyType",
    parseAsArrayOf(parseAsString).withDefault([])
  )

  function toggle(value: string) {
    setSelected((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    )
  }

  // render checkboxes, call toggle() on click
}
```

---

## Step 5: TanStack Query Hooks

### `src/hooks/use-search.ts`

```typescript
"use client"
import { useQuery, keepPreviousData } from "@tanstack/react-query"
import type { SearchFilters, SearchResponse } from "@/types/search"

function toQueryString(filters: SearchFilters): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value == null) continue
    if (Array.isArray(value)) {
      if (value.length > 0) params.set(key, value.join(","))
    } else {
      params.set(key, String(value))
    }
  }
  return params.toString()
}

export function useSearchListings(filters: SearchFilters) {
  return useQuery<SearchResponse>({
    queryKey: ["listings", filters],
    queryFn: async () => {
      const res = await fetch(`/api/listings/search?${toQueryString(filters)}`)
      if (!res.ok) throw new Error("Search failed")
      return res.json()
    },
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })
}
```

### `src/hooks/use-facets.ts`

```typescript
"use client"
import { useQuery } from "@tanstack/react-query"
import type { FacetCounts } from "@/types/search"

export function useFacets(inventoryType: string, make?: string | null) {
  return useQuery<FacetCounts>({
    queryKey: ["facets", inventoryType, make],
    queryFn: async () => {
      const params = new URLSearchParams({ inventoryType })
      if (make) params.set("make", make)
      const res = await fetch(`/api/listings/facets?${params}`)
      if (!res.ok) throw new Error("Facets failed")
      return res.json()
    },
    staleTime: 5 * 60_000, // 5 min — facets change slowly
  })
}
```

---

## Step 6: API Routes

### `src/app/api/listings/search/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { searchListings } from "@/lib/search/search"

const querySchema = z.object({
  inventoryType: z.enum(["new", "used", "certified"]).default("new"),
  make: z.string().optional(),
  model: z.string().optional(),
  trim: z.string().optional().transform((v) => v?.split(",").filter(Boolean)),
  bodyType: z.string().optional().transform((v) => v?.split(",").filter(Boolean)),
  yearMin: z.coerce.number().optional(),
  yearMax: z.coerce.number().optional(),
  priceMin: z.coerce.number().optional(),
  priceMax: z.coerce.number().optional(),
  milesMin: z.coerce.number().optional(),
  milesMax: z.coerce.number().optional(),
  exteriorColor: z.string().optional().transform((v) => v?.split(",").filter(Boolean)),
  interiorColor: z.string().optional().transform((v) => v?.split(",").filter(Boolean)),
  fuelType: z.string().optional().transform((v) => v?.split(",").filter(Boolean)),
  powertrainType: z.string().optional().transform((v) => v?.split(",").filter(Boolean)),
  drivetrain: z.string().optional().transform((v) => v?.split(",").filter(Boolean)),
  transmission: z.string().optional().transform((v) => v?.split(",").filter(Boolean)),
  engine: z.string().optional().transform((v) => v?.split(",").filter(Boolean)),
  zip: z.string().optional(),
  radius: z.coerce.number().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  page: z.coerce.number().default(1),
  perPage: z.coerce.number().default(24),
})

export async function GET(req: NextRequest) {
  try {
    const raw = Object.fromEntries(req.nextUrl.searchParams)
    const filters = querySchema.parse(raw)

    // TODO: resolve zip → lat/lon via DB or geocoding service
    // For now, pass undefined (no geo filtering)
    const lat = undefined
    const lon = undefined

    const result = await searchListings(filters, lat, lon)
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 })
    }
    console.error("Search error:", error)
    return NextResponse.json({ error: "Search failed" }, { status: 500 })
  }
}
```

### `src/app/api/listings/facets/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server"
import { typesenseClient, COLLECTIONS } from "@/lib/typesense"

const FACET_FIELDS = [
  "neo_make", "neo_model", "neo_body_type", "neo_trim",
  "base_exterior_color", "base_interior_color",
  "neo_fuel_type", "neo_drivetrain", "neo_transmission",
  "neo_engine", "neo_powertrain_type",
].join(",")

export async function GET(req: NextRequest) {
  try {
    const inventoryType = req.nextUrl.searchParams.get("inventoryType") || "new"
    const make = req.nextUrl.searchParams.get("make")

    const collection = inventoryType === "new" ? COLLECTIONS.new : COLLECTIONS.used
    const filterClauses = ["excluded:=false"]
    if (make) filterClauses.push(`neo_make:=${make}`)
    if (inventoryType === "certified") filterClauses.push("is_certified:=true")

    const result = await typesenseClient
      .collections(collection)
      .documents()
      .search({
        q: "*",
        filter_by: filterClauses.join(" && "),
        facet_by: FACET_FIELDS,
        max_facet_values: 100,
        per_page: 0, // we only want facets, not documents
      })

    const facets: Record<string, Array<{ value: string; count: number }>> = {}
    for (const fc of result.facet_counts || []) {
      facets[fc.field_name] = fc.counts.map((c) => ({
        value: c.value,
        count: c.count,
      }))
    }

    return NextResponse.json(facets)
  } catch (error) {
    console.error("Facets error:", error)
    return NextResponse.json({ error: "Facets failed" }, { status: 500 })
  }
}
```

---

## Step 7: Providers

### `src/providers/query-provider.tsx`

```typescript
"use client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { refetchOnWindowFocus: false, retry: 1 },
        },
      })
  )

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
```

### `src/app/layout.tsx`

```tsx
import { QueryProvider } from "@/providers/query-provider"
import { NuqsAdapter } from "nuqs/adapters/next/app"
import "./globals.css"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>
          <NuqsAdapter>{children}</NuqsAdapter>
        </QueryProvider>
      </body>
    </html>
  )
}
```

---

## Step 8: Zustand Store (UI-only)

### `src/stores/ui-store.ts`

```typescript
import { create } from "zustand"

interface UIStore {
  isMobileFilterOpen: boolean
  setMobileFilterOpen: (open: boolean) => void
}

export const useUIStore = create<UIStore>((set) => ({
  isMobileFilterOpen: false,
  setMobileFilterOpen: (open) => set({ isMobileFilterOpen: open }),
}))
```

---

## Step 9: Search Page

### `src/app/page.tsx`

```tsx
import { SearchResults } from "./_components/search-results"
import { FilterSidebar } from "./_components/filter-sidebar"
import { MobileFilterSheet } from "./_components/mobile-filter-sheet"

export default function SearchPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b px-4 py-3">
        <h1 className="text-xl font-bold">CarEdge Vehicle Search</h1>
      </header>

      <div className="flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-72 shrink-0 border-r overflow-y-auto h-[calc(100vh-57px)] sticky top-[57px]">
          <FilterSidebar />
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4">
          <SearchResults />
        </main>
      </div>

      {/* Mobile Filter Sheet */}
      <MobileFilterSheet />
    </div>
  )
}
```

---

## Step 10: Search Results Component

### `src/app/_components/search-results.tsx`

```tsx
"use client"
import { useQueryStates } from "nuqs"
import { searchParamsParsers } from "@/search-params"
import { useSearchListings } from "@/hooks/use-search"
import { VehicleCard } from "./vehicle-card"
import { AppliedFilters } from "./applied-filters"
import { SortSelect } from "./sort-select"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { SlidersHorizontal } from "lucide-react"
import { useUIStore } from "@/stores/ui-store"

export function SearchResults() {
  const [filters, setFilters] = useQueryStates(searchParamsParsers)
  const { data, isLoading, isFetching } = useSearchListings(filters)
  const setMobileFilterOpen = useUIStore((s) => s.setMobileFilterOpen)

  const totalPages = data ? Math.ceil(data.total / data.perPage) : 0

  return (
    <div>
      {/* Top bar */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          {/* Mobile filter button */}
          <Button
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileFilterOpen(true)}
          >
            <SlidersHorizontal className="h-4 w-4 mr-1" />
            Filters
          </Button>

          <span className="text-sm text-muted-foreground">
            {data ? `${data.total.toLocaleString()} vehicles` : "Searching..."}
          </span>
        </div>
        <SortSelect />
      </div>

      {/* Applied filter chips */}
      <AppliedFilters />

      {/* Results grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-lg" />
          ))}
        </div>
      ) : data?.listings.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-lg font-medium">No vehicles found</p>
          <p className="text-muted-foreground mt-1">Try adjusting your filters</p>
        </div>
      ) : (
        <>
          <div className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 ${isFetching ? "opacity-60" : ""}`}>
            {data?.listings.map((listing) => (
              <VehicleCard key={listing.id} listing={listing} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-8">
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page <= 1}
                onClick={() => setFilters({ page: filters.page - 1 })}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground px-3">
                Page {filters.page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page >= totalPages}
                onClick={() => setFilters({ page: filters.page + 1 })}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
```

---

## Step 11: Vehicle Card

### `src/app/_components/vehicle-card.tsx`

```tsx
import type { VehicleListing } from "@/types/listing"
import { Badge } from "@/components/ui/badge"
import { MapPin, Calendar, Gauge } from "lucide-react"

interface VehicleCardProps {
  listing: VehicleListing
}

export function VehicleCard({ listing }: VehicleCardProps) {
  const photos = listing.photo_url?.split("|").filter(Boolean) || []
  const photo = photos[0] || "/placeholder-car.svg"

  const displayPrice =
    listing.inventory_type === "New" ? listing.msrp : listing.price
  const priceLabel =
    listing.inventory_type === "New" ? "MSRP" : "Price"

  return (
    <div className="border rounded-lg overflow-hidden bg-card hover:shadow-md transition-shadow">
      {/* Image */}
      <div className="relative aspect-[16/10] bg-muted">
        <img
          src={photo}
          alt={`${listing.neo_year} ${listing.neo_make} ${listing.neo_model}`}
          className="w-full h-full object-cover"
          loading="lazy"
        />

        {/* Pills */}
        <div className="absolute top-2 left-2 flex gap-1.5">
          {listing.inventory_type && (
            <Badge variant={listing.inventory_type === "New" ? "default" : "secondary"}>
              {listing.inventory_type}
            </Badge>
          )}
          {listing.is_certified && <Badge variant="outline">Certified</Badge>}
          {listing.in_transit && (
            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
              In Transit
            </Badge>
          )}
          {listing.neo_powertrain_type &&
            ["BEV", "HEV", "PHEV", "EREV", "FCEV"].includes(listing.neo_powertrain_type) && (
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                {listing.neo_powertrain_type === "BEV"
                  ? "Electric"
                  : listing.neo_powertrain_type === "HEV"
                    ? "Hybrid"
                    : listing.neo_powertrain_type === "PHEV"
                      ? "Plug-In Hybrid"
                      : listing.neo_powertrain_type}
              </Badge>
            )}
        </div>
      </div>

      {/* Body */}
      <div className="p-3">
        {/* Title */}
        <h3 className="font-semibold text-base leading-tight">
          {listing.neo_year} {listing.neo_make} {listing.neo_model}
        </h3>
        {listing.neo_trim && (
          <p className="text-sm text-muted-foreground mt-0.5">
            {listing.neo_trim}
            {listing.neo_drivetrain ? ` · ${listing.neo_drivetrain}` : ""}
          </p>
        )}

        {/* Stats row */}
        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
          {listing.miles != null && (
            <span className="flex items-center gap-1">
              <Gauge className="h-3.5 w-3.5" />
              {listing.miles.toLocaleString()} mi
            </span>
          )}
          {listing.dos_active != null && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {listing.dos_active}d on site
            </span>
          )}
        </div>

        {/* Dealer + location */}
        {(listing.seller_name || listing.city) && (
          <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {[listing.seller_name, listing.city, listing.state]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}

        {/* Price */}
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-lg font-bold">
            ${displayPrice.toLocaleString()}
          </span>
          <span className="text-xs text-muted-foreground">{priceLabel}</span>
        </div>
      </div>
    </div>
  )
}
```

---

## Step 12: Filter Sidebar

### `src/app/_components/filter-sidebar.tsx`

Composes all individual filter components inside a scrollable sidebar.

```tsx
"use client"
import { useQueryStates } from "nuqs"
import { searchParamsParsers } from "@/search-params"
import { useFacets } from "@/hooks/use-facets"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ConditionToggle } from "./filters/condition-toggle"
import { MakeModelSelect } from "./filters/make-model-select"
import { PriceFilter } from "./filters/price-filter"
import { YearFilter } from "./filters/year-filter"
import { MileageFilter } from "./filters/mileage-filter"
import { BodyTypeFilter } from "./filters/body-type-filter"
import { ColorFilter } from "./filters/color-filter"
import { DrivetrainFilter } from "./filters/drivetrain-filter"
import { TransmissionFilter } from "./filters/transmission-filter"
import { FuelTypeFilter } from "./filters/fuel-type-filter"
import { EngineFilter } from "./filters/engine-filter"
import { ZipRadiusFilter } from "./filters/zip-radius-filter"

export function FilterSidebar() {
  const [filters, setFilters] = useQueryStates(searchParamsParsers)
  const { data: facets } = useFacets(filters.inventoryType, filters.make)

  function clearAll() {
    setFilters({
      make: null,
      model: null,
      trim: [],
      bodyType: [],
      yearMin: null,
      yearMax: null,
      priceMin: null,
      priceMax: null,
      milesMin: null,
      milesMax: null,
      exteriorColor: [],
      interiorColor: [],
      fuelType: [],
      powertrainType: [],
      drivetrain: [],
      transmission: [],
      engine: [],
      zip: null,
      radius: 50,
      page: 1,
    })
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-lg">Filters</h2>
        <Button variant="ghost" size="sm" onClick={clearAll}>
          Clear all
        </Button>
      </div>

      <ConditionToggle />
      <Separator />
      <MakeModelSelect facets={facets} />
      <Separator />
      <ZipRadiusFilter />
      <Separator />
      <PriceFilter inventoryType={filters.inventoryType} />
      <Separator />
      <YearFilter />
      <Separator />
      <MileageFilter />
      <Separator />
      <BodyTypeFilter facets={facets} />
      <Separator />
      <ColorFilter facets={facets} />
      <Separator />
      <DrivetrainFilter facets={facets} />
      <Separator />
      <TransmissionFilter facets={facets} />
      <Separator />
      <FuelTypeFilter facets={facets} />
      <Separator />
      <EngineFilter facets={facets} />
    </div>
  )
}
```

### `src/app/_components/mobile-filter-sheet.tsx`

```tsx
"use client"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { useUIStore } from "@/stores/ui-store"
import { FilterSidebar } from "./filter-sidebar"

export function MobileFilterSheet() {
  const isOpen = useUIStore((s) => s.isMobileFilterOpen)
  const setOpen = useUIStore((s) => s.setMobileFilterOpen)

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent side="bottom" className="h-[85vh] overflow-y-auto rounded-t-2xl">
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
        </SheetHeader>
        <FilterSidebar />
        <div className="sticky bottom-0 p-4 bg-background border-t">
          <Button className="w-full" onClick={() => setOpen(false)}>
            Show Results
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
```

---

## Step 13: Individual Filter Components

Every filter follows the same pattern — self-contained, using nuqs. Here are the key ones:

### Condition Toggle (`filters/condition-toggle.tsx`)

```tsx
"use client"
import { useQueryState, parseAsStringEnum } from "nuqs"
import { Button } from "@/components/ui/button"

const options = [
  { value: "new", label: "New" },
  { value: "used", label: "Used" },
  { value: "certified", label: "Certified" },
] as const

export function ConditionToggle() {
  const [inventoryType, setInventoryType] = useQueryState(
    "inventoryType",
    parseAsStringEnum(["new", "used", "certified"]).withDefault("new")
  )

  return (
    <div className="flex gap-1">
      {options.map((opt) => (
        <Button
          key={opt.value}
          variant={inventoryType === opt.value ? "default" : "outline"}
          size="sm"
          className="flex-1"
          onClick={() => setInventoryType(opt.value)}
        >
          {opt.label}
        </Button>
      ))}
    </div>
  )
}
```

### Make-Model Select (`filters/make-model-select.tsx`)

```tsx
"use client"
import { useQueryState, parseAsString } from "nuqs"
import type { FacetCounts } from "@/types/search"

interface Props {
  facets?: FacetCounts
}

export function MakeModelSelect({ facets }: Props) {
  const [make, setMake] = useQueryState("make", parseAsString)
  const [model, setModel] = useQueryState("model", parseAsString)

  const makes = facets?.makes || []
  const models = facets?.models || []

  return (
    <div className="space-y-3">
      {/* Make */}
      <div>
        <label className="text-sm font-medium mb-1 block">Make</label>
        <select
          className="w-full border rounded-md px-3 py-2 text-sm bg-background"
          value={make || ""}
          onChange={(e) => {
            setMake(e.target.value || null)
            setModel(null) // Reset model when make changes
          }}
        >
          <option value="">All Makes</option>
          {makes
            .sort((a, b) => a.value.localeCompare(b.value))
            .map((m) => (
              <option key={m.value} value={m.value}>
                {m.value} ({m.count.toLocaleString()})
              </option>
            ))}
        </select>
      </div>

      {/* Model (only shown when make is selected) */}
      {make && (
        <div>
          <label className="text-sm font-medium mb-1 block">Model</label>
          <select
            className="w-full border rounded-md px-3 py-2 text-sm bg-background"
            value={model || ""}
            onChange={(e) => setModel(e.target.value || null)}
          >
            <option value="">All Models</option>
            {models
              .sort((a, b) => a.value.localeCompare(b.value))
              .map((m) => (
                <option key={m.value} value={m.value}>
                  {m.value} ({m.count.toLocaleString()})
                </option>
              ))}
          </select>
        </div>
      )}
    </div>
  )
}
```

### Price Filter (`filters/price-filter.tsx`)

```tsx
"use client"
import { useQueryState, parseAsInteger } from "nuqs"
import { Slider } from "@/components/ui/slider"

export function PriceFilter({ inventoryType }: { inventoryType: string }) {
  const [min, setMin] = useQueryState("priceMin", parseAsInteger)
  const [max, setMax] = useQueryState("priceMax", parseAsInteger)

  const maxPrice = inventoryType === "new" ? 150000 : 100000
  const step = 1000

  return (
    <div>
      <label className="text-sm font-medium mb-2 block">
        {inventoryType === "new" ? "MSRP Range" : "Price Range"}
      </label>
      <Slider
        min={0}
        max={maxPrice}
        step={step}
        value={[min ?? 0, max ?? maxPrice]}
        onValueCommit={([lo, hi]) => {
          setMin(lo === 0 ? null : lo)
          setMax(hi === maxPrice ? null : hi)
        }}
      />
      <div className="flex justify-between text-xs text-muted-foreground mt-1">
        <span>${(min ?? 0).toLocaleString()}</span>
        <span>${(max ?? maxPrice).toLocaleString()}</span>
      </div>
    </div>
  )
}
```

### Year Filter (`filters/year-filter.tsx`)

```tsx
"use client"
import { useQueryState, parseAsInteger } from "nuqs"
import { Slider } from "@/components/ui/slider"

const MIN_YEAR = 1991
const MAX_YEAR = new Date().getFullYear() + 1

export function YearFilter() {
  const [min, setMin] = useQueryState("yearMin", parseAsInteger)
  const [max, setMax] = useQueryState("yearMax", parseAsInteger)

  return (
    <div>
      <label className="text-sm font-medium mb-2 block">Year</label>
      <Slider
        min={MIN_YEAR}
        max={MAX_YEAR}
        step={1}
        value={[min ?? MIN_YEAR, max ?? MAX_YEAR]}
        onValueCommit={([lo, hi]) => {
          setMin(lo === MIN_YEAR ? null : lo)
          setMax(hi === MAX_YEAR ? null : hi)
        }}
      />
      <div className="flex justify-between text-xs text-muted-foreground mt-1">
        <span>{min ?? MIN_YEAR}</span>
        <span>{max ?? MAX_YEAR}</span>
      </div>
    </div>
  )
}
```

### Mileage Filter (`filters/mileage-filter.tsx`)

```tsx
"use client"
import { useQueryState, parseAsInteger } from "nuqs"
import { Slider } from "@/components/ui/slider"

const MAX_MILES = 250000

export function MileageFilter() {
  const [min, setMin] = useQueryState("milesMin", parseAsInteger)
  const [max, setMax] = useQueryState("milesMax", parseAsInteger)

  return (
    <div>
      <label className="text-sm font-medium mb-2 block">Mileage</label>
      <Slider
        min={0}
        max={MAX_MILES}
        step={5000}
        value={[min ?? 0, max ?? MAX_MILES]}
        onValueCommit={([lo, hi]) => {
          setMin(lo === 0 ? null : lo)
          setMax(hi === MAX_MILES ? null : hi)
        }}
      />
      <div className="flex justify-between text-xs text-muted-foreground mt-1">
        <span>{(min ?? 0).toLocaleString()} mi</span>
        <span>{(max ?? MAX_MILES).toLocaleString()} mi</span>
      </div>
    </div>
  )
}
```

### Checkbox Filter Pattern (Body Type, Color, Drivetrain, etc.)

All checkbox-based filters follow this exact same pattern. Here's body type as the template — copy for the rest:

### `filters/body-type-filter.tsx`

```tsx
"use client"
import { useQueryState, parseAsArrayOf, parseAsString } from "nuqs"
import { Checkbox } from "@/components/ui/checkbox"
import type { FacetCounts } from "@/types/search"

const BODY_TYPES = ["SUV", "Sedan", "Truck", "Minivan", "Coupe", "Convertible", "Hatchback", "Wagon", "Van"]

export function BodyTypeFilter({ facets }: { facets?: FacetCounts }) {
  const [selected, setSelected] = useQueryState(
    "bodyType",
    parseAsArrayOf(parseAsString).withDefault([])
  )

  function toggle(value: string) {
    setSelected((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    )
  }

  return (
    <div>
      <label className="text-sm font-medium mb-2 block">Body Type</label>
      <div className="space-y-1.5">
        {BODY_TYPES.map((type) => {
          const count = facets?.bodyTypes.find(
            (f) => f.value.toLowerCase() === type.toLowerCase()
          )?.count

          return (
            <label key={type} className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={selected.includes(type)}
                onCheckedChange={() => toggle(type)}
              />
              <span>{type}</span>
              {count != null && (
                <span className="text-muted-foreground ml-auto text-xs">
                  {count.toLocaleString()}
                </span>
              )}
            </label>
          )
        })}
      </div>
    </div>
  )
}
```

**Copy this pattern for:**
- `color-filter.tsx` — two sections (exterior + interior), use color data from facets
- `drivetrain-filter.tsx` — values: AWD, FWD, RWD, 4WD
- `transmission-filter.tsx` — values: Automatic, Manual, CVT
- `fuel-type-filter.tsx` — values: Gasoline, Diesel, Electric, Hybrid
- `engine-filter.tsx` — values from facets (dynamic)

Each one: same pattern, different `queryKey`, different values list, same `parseAsArrayOf(parseAsString)`.

### Zip + Radius (`filters/zip-radius-filter.tsx`)

```tsx
"use client"
import { useQueryState, parseAsString, parseAsInteger } from "nuqs"
import { Input } from "@/components/ui/input"

const RADIUS_OPTIONS = [10, 25, 50, 100, 250, 500]

export function ZipRadiusFilter() {
  const [zip, setZip] = useQueryState("zip", parseAsString)
  const [radius, setRadius] = useQueryState("radius", parseAsInteger.withDefault(50))

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium block">Location</label>
      <Input
        placeholder="Enter ZIP code"
        value={zip || ""}
        onChange={(e) => setZip(e.target.value || null)}
        maxLength={5}
        inputMode="numeric"
      />
      <select
        className="w-full border rounded-md px-3 py-2 text-sm bg-background"
        value={radius}
        onChange={(e) => setRadius(parseInt(e.target.value))}
      >
        {RADIUS_OPTIONS.map((r) => (
          <option key={r} value={r}>
            {r} miles
          </option>
        ))}
      </select>
    </div>
  )
}
```

---

## Step 14: Applied Filters + Sort

### `src/app/_components/applied-filters.tsx`

```tsx
"use client"
import { useQueryStates } from "nuqs"
import { searchParamsParsers } from "@/search-params"
import { Badge } from "@/components/ui/badge"
import { X } from "lucide-react"

export function AppliedFilters() {
  const [filters, setFilters] = useQueryStates(searchParamsParsers)

  const chips: { label: string; clear: () => void }[] = []

  if (filters.make) {
    chips.push({
      label: filters.make,
      clear: () => setFilters({ make: null, model: null, trim: [] }),
    })
  }
  if (filters.model) {
    chips.push({
      label: filters.model,
      clear: () => setFilters({ model: null, trim: [] }),
    })
  }
  if (filters.priceMin != null || filters.priceMax != null) {
    const label = `$${(filters.priceMin ?? 0).toLocaleString()} - $${(filters.priceMax ?? 999999).toLocaleString()}`
    chips.push({
      label,
      clear: () => setFilters({ priceMin: null, priceMax: null }),
    })
  }
  if (filters.yearMin != null || filters.yearMax != null) {
    chips.push({
      label: `${filters.yearMin ?? "Any"} - ${filters.yearMax ?? "Any"}`,
      clear: () => setFilters({ yearMin: null, yearMax: null }),
    })
  }
  for (const bt of filters.bodyType) {
    chips.push({
      label: bt,
      clear: () => setFilters({ bodyType: filters.bodyType.filter((v) => v !== bt) }),
    })
  }
  for (const c of filters.exteriorColor) {
    chips.push({
      label: `${c} (ext)`,
      clear: () => setFilters({ exteriorColor: filters.exteriorColor.filter((v) => v !== c) }),
    })
  }
  // Add more chip types as needed for other array filters

  if (chips.length === 0) return null

  return (
    <div className="flex flex-wrap gap-1.5 mb-4">
      {chips.map((chip, i) => (
        <Badge key={i} variant="secondary" className="gap-1 pr-1">
          {chip.label}
          <button
            onClick={chip.clear}
            className="ml-0.5 hover:bg-muted rounded-full p-0.5"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
    </div>
  )
}
```

### `src/app/_components/sort-select.tsx`

```tsx
"use client"
import { useQueryStates, parseAsString, parseAsStringEnum } from "nuqs"

const SORT_OPTIONS = [
  { id: "default",               label: "Relevance",             sortBy: "default",    sortOrder: "desc" },
  { id: "distance_nearest",      label: "Distance: Nearest",     sortBy: "dist",       sortOrder: "asc" },
  { id: "price_lowest",          label: "Price: Lowest",         sortBy: "price",      sortOrder: "asc" },
  { id: "price_highest",         label: "Price: Highest",        sortBy: "price",      sortOrder: "desc" },
  { id: "msrp_lowest",           label: "MSRP: Lowest",          sortBy: "msrp",       sortOrder: "asc" },
  { id: "msrp_highest",          label: "MSRP: Highest",         sortBy: "msrp",       sortOrder: "desc" },
  { id: "mileage_lowest",        label: "Mileage: Lowest",       sortBy: "miles",      sortOrder: "asc" },
  { id: "days_on_market_oldest", label: "Days on Market: Oldest", sortBy: "dos_active", sortOrder: "desc" },
  { id: "days_on_market_newest", label: "Days on Market: Newest", sortBy: "dos_active", sortOrder: "asc" },
] as const

export function SortSelect() {
  const [{ sortBy, sortOrder }, setSort] = useQueryStates({
    sortBy: parseAsStringEnum(["default", "dist", "price", "msrp", "miles", "dos_active"]).withDefault("default"),
    sortOrder: parseAsStringEnum(["asc", "desc"]).withDefault("asc"),
  })

  const currentId =
    SORT_OPTIONS.find((o) => o.sortBy === sortBy && o.sortOrder === sortOrder)?.id || "default"

  return (
    <select
      className="border rounded-md px-3 py-1.5 text-sm bg-background"
      value={currentId}
      onChange={(e) => {
        const opt = SORT_OPTIONS.find((o) => o.id === e.target.value)
        if (opt) setSort({ sortBy: opt.sortBy, sortOrder: opt.sortOrder })
      }}
    >
      {SORT_OPTIONS.map((opt) => (
        <option key={opt.id} value={opt.id}>
          {opt.label}
        </option>
      ))}
    </select>
  )
}
```

---

## Step 15: Utils

### `src/lib/utils.ts`

```typescript
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-US").format(num)
}
```

---

## Environment Variables

Create `.env.local`:

```bash
# Typesense
TYPESENSE_HOST=your-typesense-host.example.com
TYPESENSE_PORT=443
TYPESENSE_PROTOCOL=https
TYPESENSE_API_KEY=your-api-key

# Optional: Cloudflare Access (if Typesense is behind CF)
CF_ACCESS_CLIENT_ID=
CF_ACCESS_CLIENT_SECRET=

# Optional: collection names (defaults shown)
TYPESENSE_NEW_COLLECTION=listings_new
TYPESENSE_USED_COLLECTION=listings_used
```

---

## Business Rules (Don't Miss)

1. **`bounty:desc` is ALWAYS a secondary sort** — every sort option must include it. This is dealer monetization.
2. **Price field depends on inventory type** — New → filter on `msrp`. Used → filter on `price`.
3. **Certified = `listings_used` collection + `is_certified:=true` filter** — NOT a separate collection.
4. **Always filter `excluded:=false`** — every search, no exceptions.
5. **Default sort differs** — New: distance first (`dist`). Used: bounty first (`default`).
6. **Make→Model cascading** — changing make resets model. Model dropdown only shows when make is selected.
7. **Value normalization** — user-friendly values ("Truck") must expand to Typesense values ("Pickup") before querying.
8. **`q` is always `"*"`** — this is filter-based browsing, not text search.

---

## Verification

After building, test these:

| Test | Expected |
|------|----------|
| `curl localhost:3000/api/listings/search?inventoryType=used&make=Toyota` | Returns JSON with listings array |
| Toggle New/Used/Certified | Results update, URL updates |
| Select make → model dropdown appears with correct models | Cascading works |
| Change price slider → release | URL updates, results filter |
| Click "Previous"/"Next" pagination | Page changes, results update |
| Browser back button after filter change | Previous filter state restored |
| Resize to mobile → click "Filters" | Bottom sheet opens with all filters |
| Sort by "Price: Lowest" | Results reorder, bounty still secondary |
