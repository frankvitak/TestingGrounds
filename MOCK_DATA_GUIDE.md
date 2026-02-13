# Mock Listings Data Guide

## Overview

The car search app includes a **mock data system** for local development that lets you easily toggle between:
- **Real data** from Typesense (production)
- **Fake data** for UI development without database dependencies

This is **completely non-invasive** — the toggle is just an environment variable. No code changes needed. Everything automatically reverts when you disable it.

---

## Quick Start: Enable Mock Data

### Option 1: Using .env.local (Recommended)

**File**: `.env.local` (already created in project root)

```env
NEXT_PUBLIC_USE_MOCK_LISTINGS=true
```

**To activate:**
1. Check that `.env.local` exists in the project root
2. Verify the line above is present
3. Restart your dev server: `npm run dev`
4. Visit http://localhost:3003
5. You'll see 6 fake vehicles instead of real listings

**To deactivate:**
1. Change the line to: `NEXT_PUBLIC_USE_MOCK_LISTINGS=false`
2. Or delete the entire line
3. Restart dev server
4. Listings query Typesense again

---

## What You Get With Mock Data

### Sample Vehicles
- **BMW X5** (2024) - $45,900 - 12,450 mi
- **Chevrolet Corvette** (2023) - $68,995 - 8,234 mi
- **Toyota Camry** (2024) - $28,500 - 5,230 mi
- **Honda Accord** (2024) - $31,200 - 4,125 mi
- **Mazda CX-5** (2023) - $34,990 - 18,750 mi
- **Subaru Outback** (2023) - $38,200 - 22,100 mi

### Supported Features
✅ Filtering by:
- Make (BMW, Chevrolet, Honda, Mazda, Subaru, Toyota)
- Year range (2023-2024)
- Price range (any range within $28K-$69K)

✅ Sorting by:
- Price (low to high / high to low)
- Year (newest to oldest / oldest to newest)
- Mileage (low to high)
- Distance (closest to farthest)

✅ Pagination (6 vehicles total)

---

## How It Works Internally

### File: `.env.local`
```env
NEXT_PUBLIC_USE_MOCK_LISTINGS=true  # Toggle this on/off
```

### File: `src/lib/search/mock-listings.ts`
Contains the 6 fake vehicles and filtering/sorting logic. All responsive to the same query parameters as Typesense.

### File: `src/app/api/search/route.ts`
The API endpoint checks the env variable:
```typescript
if (process.env.NEXT_PUBLIC_USE_MOCK_LISTINGS === "true") {
  // Return mock data
  return generateMockSearchResults(...)
}
// Otherwise use real Typesense
return searchVehicles(filters)
```

**Result**: The frontend doesn't need to know the difference. It just calls `/api/search` as usual.

---

## Switching Between Real and Fake Data

### To Use Mock Data:
```bash
# 1. Edit .env.local
NEXT_PUBLIC_USE_MOCK_LISTINGS=true

# 2. Restart server
npm run dev

# 3. Listings show fake vehicles
```

### To Use Real Data:
```bash
# 1. Edit .env.local
NEXT_PUBLIC_USE_MOCK_LISTINGS=false

# Or delete the entire line if preferred

# 2. Restart server
npm run dev

# 3. Listings query Typesense again
```

**That's it.** No code changes, no Git commits, no cleanup needed.

---

## Why This Approach?

### ✅ Advantages
- **Zero invasiveness** — one environment variable
- **Easy toggle** — change a single line and restart
- **No code duplication** — same API endpoint handles both
- **Instant restore** — just toggle the env var, everything reverts
- **Lightweight** — mock data is ~2KB
- **Same filtering/sorting** — mock data respects all filters
- **Works locally** — `.env.local` is in `.gitignore`, won't affect Git

### ✅ Production Safe
- The flag is never set in production
- Real Typesense data always used in production
- No mock data code runs in production build

---

## Use Cases

### 1. **Quick UI Testing**
Develop new components or styling without waiting for database responses.

```bash
NEXT_PUBLIC_USE_MOCK_LISTINGS=true
npm run dev
# Fast, instant results - no network latency
```

### 2. **OTD Feature Integration**
Test how vehicle cards look with the new OTD CTA buttons before connecting to real data.

```bash
NEXT_PUBLIC_USE_MOCK_LISTINGS=true
# Add CTA buttons to vehicle cards
# Click them, see how they interact with listings
```

### 3. **Comparison Testing**
Quickly switch between mock and real data to ensure both work identically.

```bash
# Test with mock
NEXT_PUBLIC_USE_MOCK_LISTINGS=true && npm run dev

# ... make changes ...

# Test with real data
NEXT_PUBLIC_USE_MOCK_LISTINGS=false && npm run dev
```

---

## Adding More Mock Vehicles

To add more vehicles to the mock data:

1. Edit `src/lib/search/mock-listings.ts`
2. Add objects to the `MOCK_VEHICLES` array
3. Follow the same structure as existing vehicles
4. Restart dev server
5. New vehicles appear in listings

Example:
```typescript
{
  id: "mock-007",
  vin: "NEWVIN123456789",
  year: 2024,
  make: "Tesla",
  model: "Model 3",
  trim: "Long Range",
  condition: "used" as const,
  price: 42500,
  mileage: 3200,
  exterior_color: "Pearl White",
  interior_color: "Black",
  body_type: "Sedan",
  transmission: "Automatic",
  engine: "Electric",
  powertrain_type: "Electric",
  fuel_type: "Electric",
  drivetrain: "RWD",
  photos: ["https://..."],
  dealer_name: "Tesla Store",
  dealer_location: "San Francisco, CA",
  distance: 3.5,
},
```

---

## Troubleshooting

### Mock data not showing?
1. Check `.env.local` exists in project root (not in `.next/`)
2. Verify line: `NEXT_PUBLIC_USE_MOCK_LISTINGS=true`
3. **Restart dev server**: `npm run dev`
4. Force refresh browser (Cmd+Shift+R / Ctrl+Shift+R)

### Still showing Typesense data?
1. Dev server might have cached the env var
2. Kill all node processes: `pkill -f "next dev"`
3. Clear `.next/` cache: `rm -rf .next/`
4. Restart: `npm run dev`

### Want to switch back to real data?
1. Edit `.env.local`: `NEXT_PUBLIC_USE_MOCK_LISTINGS=false`
2. Restart dev server
3. Done — Typesense queries resume

---

## Files Modified/Created

```
Created:
├── .env.local                     # Toggle mock data on/off
├── .env.local.example             # Documentation copy
├── src/lib/search/mock-listings.ts      # Mock data + generator
├── MOCK_DATA_GUIDE.md             # This file

Modified:
└── src/app/api/search/route.ts    # Added env check + mock fallback
```

---

## Summary

You now have a **super clean way** to:
- ✅ Toggle between mock and real data with **one environment variable**
- ✅ Keep everything in git-ignored `.env.local` file
- ✅ Instantly restore to real data by editing `.env.local`
- ✅ Use identical filtering, sorting, and pagination with both
- ✅ Add more mock vehicles anytime without code changes

**To enable mock data right now**: Your `.env.local` already has it enabled! Just restart the dev server.

```bash
npm run dev
# Then visit http://localhost:3003
# You'll see 6 fake vehicles in the listings
```

Enjoy! 🚀
