# Build: CarEdge Car Search

Build a modern, fast, mobile-first car search app from scratch. You have full creative control over architecture, design, and UX. Make it look great, feel snappy, and be something a real car shopper would love using.

## Your Data Source

You have access to a Typesense search engine with 550K+ vehicle listings across two collections. Credentials are in `.env.local`.

**Before writing any code, connect to Typesense and explore the data.** Run queries against both collections to understand:
- What fields exist and what their values look like
- Which fields are facetable and which are sortable
- What the data quality looks like (nulls, inconsistencies, field coverage)
- What interesting things you could surface to users based on what's actually there

Use what you find to make smart decisions about what filters to offer, what info to show on cards, and how to sort results. Don't just blindly implement a spec — let the data tell you what's useful.

## Tech Stack

Use these (they're what our team knows and can maintain):

- Next.js 15 App Router + TypeScript (strict)
- Typesense (server-side only, never expose API key to client)
- nuqs for URL-based filter state (shareable URLs, back button works)
- TanStack Query v5 for data fetching + caching
- shadcn/ui + Tailwind CSS for UI
- Zod for validation

Beyond that, make your own calls. If you think we need Zustand, use it. If you don't, skip it. Same for any other library choices.

## What It Does

A single search page where users can browse vehicle inventory with filters, sort, and pagination. That's it for now. No vehicle detail page, no auth, no favorites, no analytics.

The search should feel instant. Filters should update results without full page reloads. The URL should reflect the current search state at all times so users can share links and use the back button.

**Mobile is the priority.** Most car shoppers are on their phones. The mobile experience should be first-class, not a squished desktop layout. Desktop should obviously work great too, but don't design for desktop and then bolt on mobile.

## Business Rules (non-negotiable)

These are real business constraints. Don't skip or simplify them:

1. There are two Typesense collections: one for new vehicles, one for used. "Certified" vehicles live in the used collection with `is_certified: true`. The user picks New / Used / Certified and you query the right collection with the right filters.

2. Every query must include `excluded:=false` in the filter. Always.

3. `bounty:desc` must always be included as a secondary sort on every query. This is dealer monetization and it's how we make money. Whatever the user's chosen sort is, bounty is always the tiebreaker.

4. The price field differs by inventory type: new vehicles use `msrp`, used vehicles use `price`. Filters and display should reflect this.

5. `q` should always be `"*"` — this is faceted browsing, not text search.

6. Some field values in Typesense need normalization for user display. For example, body type "Pickup" should show as "Truck" to users, and multiple fuel type values like "Unleaded", "Premium Unleaded", "Regular Unleaded" should collapse to "Gasoline." Explore the facet values and build sensible mappings.

7. `photo_url` is pipe-delimited (`url1|url2|url3`). Split on `|` and use the first one as the card image.

8. Default sort differs by inventory type: new vehicles sort by distance first (assumes geo), used vehicles sort by bounty first. Both still chain bounty as tiebreaker.

9. The `location` field is a geopoint that supports radius filtering: `location:(lat, lon, radius mi)`. Zip-to-coordinates resolution is a TODO for now, but wire up the Typesense geo syntax so it works once we add geocoding.

10. Cascading filters: when a user changes make, model (and trim if you use it) should reset. Don't leave stale child values hanging around.

11. Use `max_facet_values: 100` on facet queries. The default is 10, which will silently truncate your facet lists and make it look like there are only 10 makes.

12. Exclude fields the frontend doesn't need from search responses. There are a bunch of internal fields (bounty_source, ce_price variants, seller_email, seller_phone, source, engine subfields, etc.) that bloat the payload for no reason. Check what you actually render and trim the rest.

## What "Good" Looks Like

- A car shopper lands on the page and immediately sees inventory with useful info
- Filters are intuitive and fast — no submit button, results update as you interact
- Cards show the info a buyer actually cares about: photo, year/make/model/trim, price, mileage, location
- The page loads fast and stays fast as you filter
- It works beautifully on a phone
- It looks like a real product, not a developer prototype

## What You Should Decide

We're explicitly NOT telling you how to handle:
- Layout and visual design (sidebar vs. top filters vs. sheet vs. whatever works best)
- Card design and information hierarchy
- Filter UX patterns (checkboxes, dropdowns, command palettes, etc.)
- How many filters to show and in what order
- Animation, transitions, loading states
- Color scheme and typography
- How to handle empty states and edge cases
- Component architecture and file structure
- Whether to do server-side or client-side search orchestration
- Pagination style (pages, infinite scroll, load more, etc.)

Use your best judgment. If you think something in this prompt is wrong or suboptimal, say so and do it better.

## Reference: Value Normalization Maps

These are the mappings we've used historically to translate raw Typesense values into user-friendly labels. Use these as a starting point — if you find additional raw values during data exploration, group them sensibly.

**Body Types** (Typesense value → display label):
- "Pickup" → "Truck"
- "Van", "Cargo Van" → "Van"
- SUV, Sedan, Minivan, Wagon, Coupe, Convertible, Hatchback display as-is

**Fuel Types** (collapse multiple raw values into user-friendly groups):
- "Gasoline" = Unleaded, Premium Unleaded, E85, Flex Fuel, Regular Unleaded
- "Diesel" = Diesel, Biodiesel
- "Electric" and "Hybrid" display as-is

**Exterior Colors** (group into broad categories):
- Standard: Black, White, Silver, Gray, Red, Blue, Brown, Green, Gold, Beige, Orange
- "Other" catches: Pink, Purple, Yellow

**Interior Colors** (smaller set):
- Standard: Black, Gray, Brown, Beige, White, Red
- "Other" catches: Blue, Gold, Orange, Pink, Purple, Yellow

**Powertrain Types** (display-friendly labels):
- BEV → "Electric"
- HEV → "Hybrid"
- PHEV → "Plug-In Hybrid"
- EREV, FCEV display as-is

These mappings need to work in both directions — expanding user selections into Typesense filter values, and collapsing Typesense facet counts back into the user-facing groups.

