"use client";

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  useQueryStates,
} from "nuqs";
import { useCallback, useMemo, useState, useEffect } from "react";
import { useDevTools } from "@/lib/stores/dev-tools";
import type { SearchResponse, SortOption } from "@/types/search";
import type { InventoryType } from "@/types/listing";

// Define all nuqs parsers in one place
const searchParsers = {
  condition: parseAsString,
  page: parseAsInteger.withDefault(1),
  sort: parseAsString,
  make: parseAsArrayOf(parseAsString, ","),
  model: parseAsArrayOf(parseAsString, ","),
  trim: parseAsArrayOf(parseAsString, ","),
  body_type: parseAsArrayOf(parseAsString, ","),
  fuel_type: parseAsArrayOf(parseAsString, ","),
  exterior_color: parseAsArrayOf(parseAsString, ","),
  interior_color: parseAsArrayOf(parseAsString, ","),
  drivetrain: parseAsArrayOf(parseAsString, ","),
  transmission: parseAsArrayOf(parseAsString, ","),
  engine: parseAsArrayOf(parseAsString, ","),
  powertrain_type: parseAsArrayOf(parseAsString, ","),
  year_min: parseAsInteger,
  year_max: parseAsInteger,
  price_min: parseAsInteger,
  price_max: parseAsInteger,
  mileage_min: parseAsInteger,
  mileage_max: parseAsInteger,
  zip: parseAsString,
  radius: parseAsInteger,
  q: parseAsString,
};

// Options for nuqs — shallow: false so URL changes propagate
const nuqsOptions = { shallow: false };

function buildSearchUrl(
  params: Record<string, string | string[] | number | null>,
  useMockData?: boolean
): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined) continue;
    if (Array.isArray(value)) {
      if (value.length > 0) {
        searchParams.set(key, value.join(","));
      }
    } else {
      searchParams.set(key, String(value));
    }
  }

  // Add dev tools flag if mock data is enabled
  if (useMockData) {
    searchParams.set("useMockData", "true");
  }

  return `/api/search?${searchParams.toString()}`;
}

export function useSearch() {
  const [filters, setFilters] = useQueryStates(searchParsers, nuqsOptions);
  const { useMockListings } = useDevTools();

  // ── Geocode zip → lat/lng ────────────────────────────────────────
  const [geoCoords, setGeoCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);

  const zip = filters.zip;

  useEffect(() => {
    // Only geocode valid 5-digit zip codes
    if (!zip || !/^\d{5}$/.test(zip)) {
      setGeoCoords(null);
      return;
    }

    let cancelled = false;
    setIsGeocoding(true);

    fetch(`/api/geocode?zip=${zip}`)
      .then((res) => {
        if (!res.ok) throw new Error("Geocode failed");
        return res.json();
      })
      .then((data: { lat: number; lng: number }) => {
        if (!cancelled) {
          setGeoCoords(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setGeoCoords(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsGeocoding(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [zip]);

  // Build the URL for fetching — include lat/lng when available
  const fetchUrl = useMemo(() => {
    const params: Record<string, string | string[] | number | null> = {
      ...filters,
    };
    if (geoCoords) {
      params.lat = geoCoords.lat;
      params.lng = geoCoords.lng;
    }
    return buildSearchUrl(params, useMockListings);
  }, [filters, geoCoords, useMockListings]);

  // TanStack Query — key includes all filter params + geo coords + mock flag so it refetches on change
  const { data, isLoading, isError, error } = useQuery<SearchResponse>({
    queryKey: ["search", filters, geoCoords, useMockListings],
    queryFn: async () => {
      const res = await fetch(fetchUrl);
      if (!res.ok) {
        throw new Error(`Search failed: ${res.status}`);
      }
      return res.json();
    },
    placeholderData: keepPreviousData,
  });

  // --- Individual filter setters ---

  const setCondition = useCallback(
    (condition: InventoryType) => {
      setFilters({
        condition,
        page: 1,
        // Reset sort so getDefaultSort() picks the right default for this condition
        // (new → price_asc / msrp, used/certified → price_desc)
        sort: null,
        // Reset filters that don't make sense across conditions
        mileage_max: null,
        mileage_min: null,
      });
    },
    [setFilters]
  );

  const setPage = useCallback(
    (page: number) => {
      setFilters({ page });
    },
    [setFilters]
  );

  const setSort = useCallback(
    (sort: SortOption) => {
      setFilters({ sort, page: 1 });
    },
    [setFilters]
  );

  const setMake = useCallback(
    (make: string[]) => {
      // When make changes, clear model and trim (cascading reset)
      setFilters({
        make: make.length > 0 ? make : null,
        model: null,
        trim: null,
        page: 1,
      });
    },
    [setFilters]
  );

  const setModel = useCallback(
    (model: string[]) => {
      // When model changes, clear trim (cascading reset)
      setFilters({
        model: model.length > 0 ? model : null,
        trim: null,
        page: 1,
      });
    },
    [setFilters]
  );

  const setTrim = useCallback(
    (trim: string[]) => {
      setFilters({ trim: trim.length > 0 ? trim : null, page: 1 });
    },
    [setFilters]
  );

  const setBodyType = useCallback(
    (body_type: string[]) => {
      setFilters({
        body_type: body_type.length > 0 ? body_type : null,
        page: 1,
      });
    },
    [setFilters]
  );

  const setFuelType = useCallback(
    (fuel_type: string[]) => {
      setFilters({
        fuel_type: fuel_type.length > 0 ? fuel_type : null,
        page: 1,
      });
    },
    [setFilters]
  );

  const setExteriorColor = useCallback(
    (exterior_color: string[]) => {
      setFilters({
        exterior_color: exterior_color.length > 0 ? exterior_color : null,
        page: 1,
      });
    },
    [setFilters]
  );

  const setInteriorColor = useCallback(
    (interior_color: string[]) => {
      setFilters({
        interior_color: interior_color.length > 0 ? interior_color : null,
        page: 1,
      });
    },
    [setFilters]
  );

  const setDrivetrain = useCallback(
    (drivetrain: string[]) => {
      setFilters({
        drivetrain: drivetrain.length > 0 ? drivetrain : null,
        page: 1,
      });
    },
    [setFilters]
  );

  const setTransmission = useCallback(
    (transmission: string[]) => {
      setFilters({
        transmission: transmission.length > 0 ? transmission : null,
        page: 1,
      });
    },
    [setFilters]
  );

  const setEngine = useCallback(
    (engine: string[]) => {
      setFilters({
        engine: engine.length > 0 ? engine : null,
        page: 1,
      });
    },
    [setFilters]
  );

  const setPowertrainType = useCallback(
    (powertrain_type: string[]) => {
      setFilters({
        powertrain_type: powertrain_type.length > 0 ? powertrain_type : null,
        page: 1,
      });
    },
    [setFilters]
  );

  const setYearMin = useCallback(
    (year_min: number | null) => {
      setFilters({ year_min, page: 1 });
    },
    [setFilters]
  );

  const setYearMax = useCallback(
    (year_max: number | null) => {
      setFilters({ year_max, page: 1 });
    },
    [setFilters]
  );

  const setPriceMin = useCallback(
    (price_min: number | null) => {
      setFilters({ price_min, page: 1 });
    },
    [setFilters]
  );

  const setPriceMax = useCallback(
    (price_max: number | null) => {
      setFilters({ price_max, page: 1 });
    },
    [setFilters]
  );

  const setMileageMin = useCallback(
    (mileage_min: number | null) => {
      setFilters({ mileage_min, page: 1 });
    },
    [setFilters]
  );

  const setMileageMax = useCallback(
    (mileage_max: number | null) => {
      setFilters({ mileage_max, page: 1 });
    },
    [setFilters]
  );

  const setZip = useCallback(
    (zip: string | null) => {
      setFilters({ zip, page: 1 });
    },
    [setFilters]
  );

  const setRadius = useCallback(
    (radius: number | null) => {
      setFilters({ radius, page: 1 });
    },
    [setFilters]
  );

  const setQuery = useCallback(
    (q: string | null) => {
      setFilters({ q, page: 1 });
    },
    [setFilters]
  );

  const clearFilters = useCallback(() => {
    setFilters({
      condition: "used",
      page: 1,
      sort: null,
      make: null,
      model: null,
      trim: null,
      body_type: null,
      fuel_type: null,
      exterior_color: null,
      interior_color: null,
      drivetrain: null,
      transmission: null,
      engine: null,
      powertrain_type: null,
      year_min: null,
      year_max: null,
      price_min: null,
      price_max: null,
      mileage_min: null,
      mileage_max: null,
      zip: null,
      radius: null,
      q: null,
    });
  }, [setFilters]);

  // Count active filters (excluding condition, page, sort which are always set)
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.make && filters.make.length > 0) count++;
    if (filters.model && filters.model.length > 0) count++;
    if (filters.trim && filters.trim.length > 0) count++;
    if (filters.body_type && filters.body_type.length > 0) count++;
    if (filters.fuel_type && filters.fuel_type.length > 0) count++;
    if (filters.exterior_color && filters.exterior_color.length > 0) count++;
    if (filters.interior_color && filters.interior_color.length > 0) count++;
    if (filters.drivetrain && filters.drivetrain.length > 0) count++;
    if (filters.transmission && filters.transmission.length > 0) count++;
    if (filters.engine && filters.engine.length > 0) count++;
    if (filters.powertrain_type && filters.powertrain_type.length > 0) count++;
    if (filters.year_min !== null) count++;
    if (filters.year_max !== null) count++;
    if (filters.price_min !== null) count++;
    if (filters.price_max !== null) count++;
    if (filters.mileage_min !== null) count++;
    if (filters.mileage_max !== null) count++;
    if (filters.zip !== null) count++;
    return count;
  }, [filters]);

  const hasActiveFilters = activeFilterCount > 0;

  return {
    // Data
    data,
    isLoading,
    isError,
    error,

    // Raw filter state
    filters,

    // Individual setters
    setCondition,
    setPage,
    setSort,
    setMake,
    setModel,
    setTrim,
    setBodyType,
    setFuelType,
    setExteriorColor,
    setInteriorColor,
    setDrivetrain,
    setTransmission,
    setEngine,
    setPowertrainType,
    setYearMin,
    setYearMax,
    setPriceMin,
    setPriceMax,
    setMileageMin,
    setMileageMax,
    setZip,
    setRadius,
    setQuery,
    clearFilters,

    // Helpers
    activeFilterCount,
    hasActiveFilters,
    isGeocoding,
  };
}
