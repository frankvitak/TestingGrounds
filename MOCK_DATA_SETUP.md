# 🎯 Mock Data Setup - Quick Reference

## What You Have Now

✅ **Admin Panel Toggle** for mock listings control
✅ **Instant switching** between mock and real data (no restart)
✅ **Persisted preference** in localStorage
✅ **Matches feature flag style** on /admin page
✅ **Works with all filters** - sorting, pagination, ranges

---

## Quick Start

### 1. Start Dev Server
```bash
npm run dev
```

### 2. Go to Admin Panel
Visit: http://localhost:3003/admin

### 3. Find "Dev Tools" Section
Look for the wrench icon (🔧) below "Feature Flags"

### 4. Toggle "Mock Listings"
Click the switch to enable/disable mock data

---

## Using It

### Location
**Admin Panel** → **Dev Tools** section (below Feature Flags)

```
┌─────────────────────────────────────┐
│  Feature Flags                      │
├─────────────────────────────────────┤
│  Pro Data               [Toggle]    │
│  Favorites             [Toggle]    │
│  Save Search           [Toggle]    │
│  Stripe CTAs           [Toggle]    │
│  Hide Underpriced      [Toggle]    │
├─────────────────────────────────────┤
│  Dev Tools                          │ ← Here
├─────────────────────────────────────┤
│  Mock Listings         [Toggle]    │
└─────────────────────────────────────┘
```

### Click to Toggle
```
OFF → ON: Listings show 6 fake vehicles
ON → OFF: Listings query Typesense
No restart needed
Results update instantly
```

---

## What Switches

| When | Data Source | Vehicles | Speed |
|------|-------------|----------|-------|
| Real Data | Typesense | All | Network dependent |
| Mock Data | Local array | 6 samples | Instant (~0ms) |

---

## Files Created/Modified

```
✅ Created:
   - src/lib/stores/dev-tools.ts (toggle state via Zustand)
   - src/lib/search/mock-listings.ts (6 fake vehicles)
   - MOCK_DATA_GUIDE.md (detailed guide)
   - FEATURE_TOGGLE_GUIDE.md (toggle guide)

✅ Modified:
   - src/lib/hooks/use-search.ts (pass toggle to API)
   - src/app/api/search/route.ts (check toggle param)
   - src/app/admin/page.tsx (added Dev Tools section)
   - src/components/search/results-header.tsx (removed button)
   - .env.local (cleaned up)

✅ Deleted:
   - src/components/dev-tools/mock-listings-toggle.tsx (no longer needed)
```

---

## Key Features

✅ **No Restart** - Instant switching
✅ **Persistent** - Choice saved in localStorage
✅ **Admin-Only** - Controlled from /admin panel
✅ **Query Aware** - Works with all filters/sorts
✅ **Reversible** - Toggle back and forth anytime

---

## Common Tasks

### Use Mock Data for Testing
1. Go to /admin panel
2. Find "Dev Tools" section
3. Toggle "Mock Listings" ON
4. Visit listings - see 6 fake vehicles
5. Build/test features

### Switch to Real Data
1. Go to /admin panel
2. Toggle "Mock Listings" OFF
3. Queries Typesense
4. Results update instantly

### See Both Modes
1. Toggle ON → see mock data
2. Toggle OFF → see real data
3. Compare instantly without restart

---

## See Also

- **MOCK_DATA_GUIDE.md** - Complete mock data documentation
- **FEATURE_TOGGLE_GUIDE.md** - Detailed toggle usage
- **src/lib/stores/dev-tools.ts** - Toggle state management

---

## Ready to Go! 🚀

Dev server is running at: **http://localhost:3003**

The toggle is live on the /admin panel and ready to use!
