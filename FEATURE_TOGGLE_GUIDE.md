# Mock Listings Feature Toggle Guide

## Overview

The app now has a **visual feature toggle** for switching between real Typesense data and fake mock data **without restarting the server**.

This is perfect for:
- 🧪 Testing UI with consistent fake data
- 🔄 Quick A/B testing between real and mock results
- 🏗️ Building features without database dependencies
- 📊 Comparing behavior side-by-side

---

## How It Works

### Enable Dev Mode
Set in `.env.local`:
```env
NEXT_PUBLIC_DEV_MODE=true
```

### What Appears
When dev mode is enabled, a **toggle button** appears in the search results header:
- **Label**: "Mock Data" or "Real Data"
- **Location**: Right side of search results, next to the sort dropdown
- **Color**: Amber (mock) or slate (real)

### Click to Toggle
Click the button to instantly switch between:
1. **Mock Data** - 6 fake vehicles (no network calls)
2. **Real Data** - Query Typesense (normal behavior)

The toggle is **persisted in localStorage** (`caredge-dev-tools`), so your preference is remembered.

---

## Setup

### Step 1: Enable Dev Mode
Edit `.env.local`:
```env
NEXT_PUBLIC_DEV_MODE=true
```

### Step 2: Restart Dev Server
```bash
npm run dev
```

### Step 3: Visit Listings Page
Go to http://localhost:3003 and search for vehicles.

You should see the **toggle button** in the results header (right side, next to sort).

---

## Using the Toggle

### Current State
The button shows your current data source:
- **Mock Data** (amber) = Using 6 fake vehicles
- **Real Data** (slate) = Querying Typesense

### Click to Switch
```
Click "Real Data" button → Switches to "Mock Data" → Queries update instantly
Click "Mock Data" button → Switches to "Real Data" → Queries update instantly
```

### Filtering Still Works
Filters, sorting, and pagination work identically with both:
- Filter by make, year, price range
- Sort by price, year, mileage, distance
- Paginate through results

---

## What You Get

### Mock Data (6 Vehicles)
When toggle is ON:
```
🚗 BMW X5 (2024) - $45,900
🚗 Chevrolet Corvette (2023) - $68,995
🚗 Toyota Camry (2024) - $28,500
🚗 Honda Accord (2024) - $31,200
🚗 Mazda CX-5 (2023) - $34,990
🚗 Subaru Outback (2023) - $38,200
```

### Supported Filters
✅ By make, year range, price range
✅ Sorting: price, year, mileage, distance
✅ Pagination: 6 total vehicles
✅ Instant results (no network latency)

### Real Data
When toggle is OFF:
- Query Typesense as normal
- All features work
- Real vehicle data

---

## Implementation Details

### Files Involved

**New:**
- `src/lib/stores/dev-tools.ts` - Zustand store for toggle state
- `src/components/dev-tools/mock-listings-toggle.tsx` - Toggle button component

**Modified:**
- `src/lib/hooks/use-search.ts` - Include toggle state in API call
- `src/app/api/search/route.ts` - Check toggle + env var
- `src/components/search/results-header.tsx` - Display toggle button
- `.env.local` - Dev mode + mock listings config

### How Data Flows

```
1. User clicks toggle button
   ↓
2. Zustand store updates (toggleMockListings)
   ↓
3. useSearch hook detects change
   ↓
4. buildSearchUrl includes ?useMockData=true (or not)
   ↓
5. API /api/search receives parameter
   ↓
6. API checks: useMockData=true OR NEXT_PUBLIC_USE_MOCK_LISTINGS=true
   ↓
7. Returns mock data OR queries Typesense
   ↓
8. Results update instantly (React Query refetch)
```

**Result**: Instant switching, no page reload, no server restart needed.

---

## Advanced Usage

### Global Mock Data (Always Use Fakes)
In `.env.local`:
```env
NEXT_PUBLIC_DEV_MODE=true
NEXT_PUBLIC_USE_MOCK_LISTINGS=true
```

This **always** uses mock data, even without clicking the toggle.

### Local Toggle Only (No Global Setting)
In `.env.local`:
```env
NEXT_PUBLIC_DEV_MODE=true
# NEXT_PUBLIC_USE_MOCK_LISTINGS=false  (or omit)
```

This allows the toggle to switch between mock and real, but defaults to real.

### Toggle Hidden (Production-like)
In `.env.local`:
```env
# NEXT_PUBLIC_DEV_MODE=false  (or omit)
```

Toggle button is hidden. Only real data is available.

---

## Troubleshooting

### Toggle Not Showing?
1. Verify `.env.local` has: `NEXT_PUBLIC_DEV_MODE=true`
2. Restart dev server: `npm run dev`
3. Force refresh browser: `Cmd+Shift+R` (Mac) or `Ctrl+Shift+R` (Windows)

### Still Showing Real Data After Toggle?
1. Check network tab in browser dev tools
2. Look for `?useMockData=true` in the `/api/search` request
3. If not present, the Zustand store might not be syncing

### Results Not Updating After Click?
1. React Query might be cached
2. Open browser DevTools → Application → Storage → Local Storage
3. Find `caredge-dev-tools` entry
4. Verify `useMockListings: true` or `false`
5. Hard refresh: `Cmd+Shift+R` / `Ctrl+Shift+R`

### Want to Reset Preference?
1. Open browser DevTools → Application → Local Storage
2. Delete `caredge-dev-tools` entry
3. Refresh page
4. Toggle preference starts fresh

---

## Use Cases

### 1️⃣ **Quick UI Testing**
```
1. Enable NEXT_PUBLIC_DEV_MODE=true
2. Click "Mock Data" toggle
3. Test UI with consistent, fast results
4. No wait for Typesense responses
```

### 2️⃣ **A/B Compare**
```
1. Click "Real Data" → See Typesense results
2. Click "Mock Data" → See mock results
3. Compare side-by-side instantly
4. No code changes, no restart
```

### 3️⃣ **Feature Testing**
```
1. Building new CTA buttons? Toggle to mock data
2. See 6 vehicles every time, same data
3. Develop and test predictably
4. Switch to real data when ready
```

### 4️⃣ **Offline Development**
```
1. Typesense down? No problem
2. Toggle to mock data
3. Continue building features
4. No blocked development
```

---

## Adding More Mock Vehicles

Want more than 6 vehicles in mock data?

Edit `src/lib/search/mock-listings.ts`:
```typescript
const MOCK_VEHICLES = [
  // ... existing 6 vehicles ...
  {
    id: "mock-007",
    vin: "...",
    year: 2024,
    make: "Tesla",
    // ... full vehicle object
  },
  // Add more as needed
];
```

Restart dev server. New vehicles appear in mock results.

---

## Summary

| Feature | Before | Now |
|---------|--------|-----|
| Switch data source | Edit env + restart | Click toggle |
| Time to switch | ~5 seconds | ~100ms |
| Persistence | Per session | localStorage |
| UI indicator | None | Button shows state |
| Developer experience | Manual config | Visual control |

You now have a **fast, visual way to toggle** between mock and real data! 🚀

---

## Files Modified

```
Created:
├── src/lib/stores/dev-tools.ts
├── src/components/dev-tools/mock-listings-toggle.tsx
└── FEATURE_TOGGLE_GUIDE.md (this file)

Modified:
├── .env.local                          (dev mode enabled)
├── src/lib/hooks/use-search.ts        (include toggle state)
├── src/app/api/search/route.ts        (check toggle param)
└── src/components/search/results-header.tsx (display button)
```

Enjoy! 🎉
