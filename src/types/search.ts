import type { InventoryType, VehicleListing } from "./listing";

export type SortOption =
  | "price_asc"
  | "price_desc"
  | "year_desc"
  | "year_asc"
  | "mileage_asc"
  | "distance_asc"
  | "dos_active_desc"
  | "dos_active_asc"
  | "msrp_asc"
  | "msrp_desc";

export interface SearchFilters {
  condition: InventoryType;
  page: number;
  per_page: number;
  sort: SortOption;
  make?: string[];
  model?: string[];
  trim?: string[];
  body_type?: string[];
  fuel_type?: string[];
  exterior_color?: string[];
  interior_color?: string[];
  drivetrain?: string[];
  transmission?: string[];
  engine?: string[];
  powertrain_type?: string[];
  year_min?: number;
  year_max?: number;
  price_min?: number;
  price_max?: number;
  mileage_min?: number;
  mileage_max?: number;
  zip?: string;
  radius?: number;
  lat?: number;
  lng?: number;
  q?: string;
}

export interface FacetValue {
  value: string; // display value (after normalization)
  count: number;
}

export interface SearchResponse {
  hits: VehicleListing[];
  found: number;
  page: number;
  total_pages: number;
  facets: Record<string, FacetValue[]>;
}
