/**
 * mock-listings.ts — Generate fake vehicle listing data for local development
 *
 * This is used when NEXT_PUBLIC_USE_MOCK_LISTINGS=true
 * Set this env var in .env.local to toggle between real Typesense and mock data
 *
 * To restore real data: Remove or set NEXT_PUBLIC_USE_MOCK_LISTINGS=false
 */

import type { SearchResponse } from "@/types/search";

export const MOCK_VEHICLES = [
  {
    id: "mock-001",
    vin: "5UXCR6C0XL9C83712",
    year: 2024,
    make: "BMW",
    model: "X5",
    trim: "xDrive40i",
    condition: "used" as const,
    price: 45900,
    mileage: 12450,
    exterior_color: "Alpine White",
    interior_color: "Black Leather",
    body_type: "SUV",
    transmission: "Automatic",
    engine: "3.0L Inline 6",
    powertrain_type: "Hybrid",
    fuel_type: "Gasoline",
    drivetrain: "AWD",
    photo_url: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&h=600&fit=crop",
    ],
    dealer_name: "Premium Motors",
    city: "San Francisco",
    state: "CA",
    dealer_location: "San Francisco, CA",
    distance: 2.1,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: true,
    carfax_clean_title: true,
  },
  {
    id: "mock-002",
    vin: "1G1YB2D48R5678901",
    year: 2023,
    make: "Chevrolet",
    model: "Corvette",
    trim: "Stingray",
    condition: "used" as const,
    price: 68995,
    mileage: 8234,
    exterior_color: "Torch Red",
    interior_color: "Jet Black",
    body_type: "Sports Car",
    transmission: "Automatic",
    engine: "6.2L V8",
    powertrain_type: "Gas",
    fuel_type: "Gasoline",
    drivetrain: "RWD",
    photo_url: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&h=600&fit=crop",
    ],
    dealer_name: "Sports Car Center",
    city: "Los Angeles",
    state: "CA",
    dealer_location: "Los Angeles, CA",
    distance: 15.3,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
  {
    id: "mock-003",
    vin: "4T1BF1FK5FU123456",
    year: 2024,
    make: "Toyota",
    model: "Camry",
    trim: "SE",
    condition: "used" as const,
    price: 28500,
    mileage: 5230,
    exterior_color: "Silver",
    interior_color: "Black",
    body_type: "Sedan",
    transmission: "CVT",
    engine: "2.5L Inline 4",
    powertrain_type: "Hybrid",
    fuel_type: "Gasoline",
    drivetrain: "FWD",
    photo_url: "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&h=600&fit=crop",
    ],
    dealer_name: "Toyota of Downtown",
    city: "Oakland",
    state: "CA",
    dealer_location: "Oakland, CA",
    distance: 5.6,
    is_certified: true,
    in_transit: false,
    carfax_1_owner: true,
    carfax_clean_title: true,
  },
  {
    id: "mock-004",
    vin: "1HGCV1F34PA012345",
    year: 2024,
    make: "Honda",
    model: "Accord",
    trim: "Sport",
    condition: "used" as const,
    price: 31200,
    mileage: 4125,
    exterior_color: "Pearl White",
    interior_color: "Gray",
    body_type: "Sedan",
    transmission: "CVT",
    engine: "1.5L Inline 4",
    powertrain_type: "Turbo",
    fuel_type: "Gasoline",
    drivetrain: "FWD",
    photo_url: "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&h=600&fit=crop",
    ],
    dealer_name: "Honda World",
    city: "San Jose",
    state: "CA",
    dealer_location: "San Jose, CA",
    distance: 8.2,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: true,
    carfax_clean_title: true,
  },
  {
    id: "mock-005",
    vin: "JM3KFBCM5R0234567",
    year: 2023,
    make: "Mazda",
    model: "CX-5",
    trim: "Turbo",
    condition: "used" as const,
    price: 34990,
    mileage: 18750,
    exterior_color: "Soul Red",
    interior_color: "Tan",
    body_type: "SUV",
    transmission: "Automatic",
    engine: "2.5L Inline 4",
    powertrain_type: "Turbo",
    fuel_type: "Gasoline",
    drivetrain: "AWD",
    photo_url: "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800&h=600&fit=crop",
    ],
    dealer_name: "Mazda City Motors",
    city: "Palo Alto",
    state: "CA",
    dealer_location: "Palo Alto, CA",
    distance: 11.4,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
  {
    id: "mock-006",
    vin: "4S4BTANC4R3345678",
    year: 2023,
    make: "Subaru",
    model: "Outback",
    trim: "Limited",
    condition: "used" as const,
    price: 38200,
    mileage: 22100,
    exterior_color: "Autumn Green",
    interior_color: "Warm Ivory",
    body_type: "SUV",
    transmission: "CVT",
    engine: "2.5L Inline 4",
    powertrain_type: "Gas",
    fuel_type: "Gasoline",
    drivetrain: "AWD",
    photo_url: "https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=800&h=600&fit=crop",
    ],
    dealer_name: "Subaru of Lakewood",
    city: "Hayward",
    state: "CA",
    dealer_location: "Hayward, CA",
    distance: 6.8,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: true,
    carfax_clean_title: true,
  },
];

/**
 * Generate mock search results matching the SearchResponse type
 * Respects pagination, filtering, and sorting
 */
export function generateMockSearchResults(params: {
  page: number;
  per_page: number;
  sort?: string;
  condition?: string;
  make?: string[];
  year_min?: number;
  year_max?: number;
  price_min?: number;
  price_max?: number;
}): SearchResponse {
  let results = [...MOCK_VEHICLES];

  // Filter by condition
  if (params.condition) {
    results = results.filter((v) => v.condition === params.condition);
  }

  // Filter by make (case-insensitive)
  if (params.make && params.make.length > 0) {
    const makes = params.make.map((m) => m.toLowerCase());
    results = results.filter((v) => makes.includes(v.make.toLowerCase()));
  }

  // Filter by year range
  if (params.year_min) {
    results = results.filter((v) => v.year >= params.year_min!);
  }
  if (params.year_max) {
    results = results.filter((v) => v.year <= params.year_max!);
  }

  // Filter by price range
  if (params.price_min) {
    results = results.filter((v) => v.price >= params.price_min!);
  }
  if (params.price_max) {
    results = results.filter((v) => v.price <= params.price_max!);
  }

  // Sort
  if (params.sort) {
    switch (params.sort) {
      case "price_asc":
        results.sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        results.sort((a, b) => b.price - a.price);
        break;
      case "year_desc":
        results.sort((a, b) => b.year - a.year);
        break;
      case "year_asc":
        results.sort((a, b) => a.year - b.year);
        break;
      case "mileage_asc":
        results.sort((a, b) => a.mileage - b.mileage);
        break;
      case "distance_asc":
        results.sort((a, b) => a.distance - b.distance);
        break;
    }
  }

  // Paginate
  const total = results.length;
  const page = Math.max(1, params.page || 1);
  const per_page = params.per_page || 24;
  const start = (page - 1) * per_page;
  const paginatedResults = results.slice(start, start + per_page);

  return {
    hits: paginatedResults,
    found: total,
    page,
    total_pages: Math.ceil(total / per_page),
    facets: {
      makes: [
        { value: "BMW", count: 1 },
        { value: "Chevrolet", count: 1 },
        { value: "Honda", count: 1 },
        { value: "Mazda", count: 1 },
        { value: "Subaru", count: 1 },
        { value: "Toyota", count: 1 },
      ],
      models: [],
      years: [{ value: "2023", count: 3 }, { value: "2024", count: 3 }],
      body_types: [],
      fuel_types: [{ value: "Gasoline", count: 6 }],
      exterior_colors: [],
      interior_colors: [],
      drivetrains: [{ value: "AWD", count: 3 }, { value: "FWD", count: 2 }, { value: "RWD", count: 1 }],
      transmissions: [],
      engines: [],
      powertrain_types: [],
    },
  };
}
