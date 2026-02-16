/**
 * mock-listings.ts — Single source of truth for all vehicle listing data.
 *
 * Every vehicle referenced by OTD negotiations (db.ts / detail-db.ts) lives here.
 * VINs, prices, dealers, and specs are authoritative — other files reference these.
 *
 * Used when NEXT_PUBLIC_USE_MOCK_LISTINGS=true (local dev without Typesense).
 */

import type { SearchResponse } from "@/types/search";
import type { VehicleListing } from "@/types/listing";

export const MOCK_VEHICLES: VehicleListing[] = [
  // ─── Vehicles WITH active negotiations (neg-001 through neg-012) ───

  {
    id: "mock-001",
    vin: "4T1BF1FK5FU123456",
    year: 2025,
    make: "Toyota",
    model: "Camry",
    trim: "SE",
    condition: "new",
    price: 32450,
    mileage: 0,
    exterior_color: "Celestial Silver Metallic",
    interior_color: "Black",
    body_type: "Sedan",
    transmission: "8-Speed Automatic",
    engine: "2.5L Inline 4",
    powertrain_type: "Gas",
    fuel_type: "Gasoline",
    drivetrain: "FWD",
    photo_url:
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=400&h=300&fit=crop&crop=left",
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=400&h=300&fit=crop&crop=right",
    ],
    dealer_name: "Toyota of Downtown",
    city: "Anytown",
    state: "CA",
    dealer_location: "Anytown, CA",
    distance: 4.2,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
  {
    id: "mock-002",
    vin: "1HGCV1F34PA012345",
    year: 2025,
    make: "Honda",
    model: "Accord",
    trim: "Sport",
    condition: "new",
    price: 34200,
    mileage: 12,
    exterior_color: "Platinum White Pearl",
    interior_color: "Black",
    body_type: "Sedan",
    transmission: "CVT",
    engine: "1.5L Turbo Inline 4",
    powertrain_type: "Turbo",
    fuel_type: "Gasoline",
    drivetrain: "FWD",
    photo_url:
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=400&h=300&fit=crop&crop=left",
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=400&h=300&fit=crop&crop=right",
    ],
    dealer_name: "Honda World",
    city: "Riverside",
    state: "CA",
    dealer_location: "Riverside, CA",
    distance: 8.7,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
  {
    id: "mock-003",
    vin: "JM3KFBCM5R0234567",
    year: 2025,
    make: "Mazda",
    model: "CX-5",
    trim: "Turbo",
    condition: "new",
    price: 38990,
    mileage: 5,
    exterior_color: "Soul Red Crystal Metallic",
    interior_color: "Caturra Brown",
    body_type: "SUV",
    transmission: "6-Speed Automatic",
    engine: "2.5L Turbo Inline 4",
    powertrain_type: "Turbo",
    fuel_type: "Gasoline",
    drivetrain: "AWD",
    photo_url:
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=400&h=300&fit=crop&crop=left",
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=400&h=300&fit=crop&crop=right",
    ],
    dealer_name: "Mazda City Motors",
    city: "Glendale",
    state: "CA",
    dealer_location: "Glendale, CA",
    distance: 12.3,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
  {
    id: "mock-004",
    vin: "4S4BTANC4R3345678",
    year: 2025,
    make: "Subaru",
    model: "Outback",
    trim: "Limited",
    condition: "new",
    price: 41275,
    mileage: 0,
    exterior_color: "Autumn Green Metallic",
    interior_color: "Warm Ivory",
    body_type: "SUV",
    transmission: "CVT",
    engine: "2.5L Flat 4",
    powertrain_type: "Gas",
    fuel_type: "Gasoline",
    drivetrain: "AWD",
    photo_url:
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=400&h=300&fit=crop&crop=left",
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=400&h=300&fit=crop&crop=right",
    ],
    dealer_name: "Subaru of Lakewood",
    city: "Lakewood",
    state: "CA",
    dealer_location: "Lakewood, CA",
    distance: 6.1,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
  {
    id: "mock-005",
    vin: "KM8J3CA46RU456789",
    year: 2025,
    make: "Hyundai",
    model: "Tucson",
    trim: "SEL",
    condition: "new",
    price: 33550,
    mileage: 0,
    exterior_color: "Shimmering Silver",
    interior_color: "Gray",
    body_type: "SUV",
    transmission: "8-Speed Automatic",
    engine: "2.5L Inline 4",
    powertrain_type: "Gas",
    fuel_type: "Gasoline",
    drivetrain: "AWD",
    photo_url:
      "https://images.unsplash.com/photo-1619682817481-e994891cd1f5?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1619682817481-e994891cd1f5?w=800&h=600&fit=crop",
    ],
    dealer_name: "Hyundai Plaza",
    city: "Torrance",
    state: "CA",
    dealer_location: "Torrance, CA",
    distance: 9.5,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
  {
    id: "mock-006",
    vin: "1FA6P8TH5R5567890",
    year: 2025,
    make: "Ford",
    model: "Mustang",
    trim: "EcoBoost",
    condition: "new",
    price: 35890,
    mileage: 0,
    exterior_color: "Vapor Blue",
    interior_color: "Ebony",
    body_type: "Coupe",
    transmission: "10-Speed Automatic",
    engine: "2.3L Turbo Inline 4",
    powertrain_type: "Turbo",
    fuel_type: "Gasoline",
    drivetrain: "RWD",
    photo_url:
      "https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800&h=600&fit=crop",
    ],
    dealer_name: "Ford Country",
    city: "Burbank",
    state: "CA",
    dealer_location: "Burbank, CA",
    distance: 14.2,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
  {
    id: "mock-007",
    vin: "1G1YB2D48R5678901",
    year: 2024,
    make: "Chevrolet",
    model: "Corvette",
    trim: "Stingray",
    condition: "used",
    price: 68995,
    mileage: 8234,
    exterior_color: "Torch Red",
    interior_color: "Jet Black",
    body_type: "Sports Car",
    transmission: "8-Speed Dual Clutch",
    engine: "6.2L V8",
    powertrain_type: "Gas",
    fuel_type: "Gasoline",
    drivetrain: "RWD",
    photo_url:
      "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&h=600&fit=crop",
    ],
    dealer_name: "Chevrolet Center",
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
    id: "mock-008",
    vin: "5XYP3DHC5RG789012",
    year: 2025,
    make: "Kia",
    model: "Telluride",
    trim: "SX",
    condition: "used",
    price: 47890,
    mileage: 3200,
    exterior_color: "Glacial White Pearl",
    interior_color: "Butterscotch",
    body_type: "SUV",
    transmission: "8-Speed Automatic",
    engine: "3.8L V6",
    powertrain_type: "Gas",
    fuel_type: "Gasoline",
    drivetrain: "AWD",
    photo_url:
      "https://images.unsplash.com/photo-1603386329225-868f9b1ee6c9?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1603386329225-868f9b1ee6c9?w=800&h=600&fit=crop",
    ],
    dealer_name: "Kia of Riverside",
    city: "Riverside",
    state: "CA",
    dealer_location: "Riverside, CA",
    distance: 18.4,
    is_certified: true,
    in_transit: false,
    carfax_1_owner: true,
    carfax_clean_title: true,
  },
  {
    id: "mock-009",
    vin: "WBA5R1C55RWA90123",
    year: 2025,
    make: "BMW",
    model: "3 Series",
    trim: "330i",
    condition: "new",
    price: 52900,
    mileage: 0,
    exterior_color: "Alpine White",
    interior_color: "Black Vernasca Leather",
    body_type: "Sedan",
    transmission: "8-Speed Automatic",
    engine: "2.0L Turbo Inline 4",
    powertrain_type: "Turbo",
    fuel_type: "Gasoline",
    drivetrain: "RWD",
    photo_url:
      "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400&h=300&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400&h=300&fit=crop",
    ],
    dealer_name: "BMW of Westfield",
    city: "Westfield",
    state: "CA",
    dealer_location: "Westfield, CA",
    distance: 7.3,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
  {
    id: "mock-010",
    vin: "W1KWF8DB5RR012345",
    year: 2025,
    make: "Mercedes-Benz",
    model: "C-Class",
    trim: "C300",
    condition: "new",
    price: 56750,
    mileage: 0,
    exterior_color: "Obsidian Black Metallic",
    interior_color: "Macchiato Beige",
    body_type: "Sedan",
    transmission: "9-Speed Automatic",
    engine: "2.0L Turbo Inline 4",
    powertrain_type: "Turbo",
    fuel_type: "Gasoline",
    drivetrain: "RWD",
    photo_url:
      "https://images.unsplash.com/photo-1542362567-b07e54358753?w=400&h=300&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1542362567-b07e54358753?w=400&h=300&fit=crop",
    ],
    dealer_name: "Mercedes-Benz of Fairfield",
    city: "Fairfield",
    state: "CA",
    dealer_location: "Fairfield, CA",
    distance: 22.1,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
  {
    id: "mock-011",
    vin: "5N1AT3BB5RC123456",
    year: 2025,
    make: "Nissan",
    model: "Rogue",
    trim: "SL",
    condition: "new",
    price: 39500,
    mileage: 0,
    exterior_color: "Pearl White Tricoat",
    interior_color: "Charcoal",
    body_type: "SUV",
    transmission: "CVT",
    engine: "1.5L Turbo Inline 3",
    powertrain_type: "Turbo",
    fuel_type: "Gasoline",
    drivetrain: "AWD",
    photo_url:
      "https://images.unsplash.com/photo-1616422285623-13ff0162193c?w=400&h=300&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1616422285623-13ff0162193c?w=400&h=300&fit=crop",
    ],
    dealer_name: "Nissan of Springfield",
    city: "Springfield",
    state: "CA",
    dealer_location: "Springfield, CA",
    distance: 11.8,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
  {
    id: "mock-012",
    vin: "WVGDMPE25RP234567",
    year: 2024,
    make: "Volkswagen",
    model: "ID.4",
    trim: "Pro S",
    condition: "used",
    price: 45995,
    mileage: 6800,
    exterior_color: "Dusk Blue Metallic",
    interior_color: "Galaxy Black",
    body_type: "SUV",
    transmission: "Single-Speed",
    engine: "Electric Motor",
    powertrain_type: "Electric",
    fuel_type: "Electric",
    drivetrain: "RWD",
    photo_url:
      "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=400&h=300&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=400&h=300&fit=crop",
    ],
    dealer_name: "Volkswagen of Midtown",
    city: "Midtown",
    state: "CA",
    dealer_location: "Midtown, CA",
    distance: 5.4,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: true,
    carfax_clean_title: true,
  },

  // ─── Extra vehicles WITHOUT negotiations (browsing variety) ───

  {
    id: "mock-013",
    vin: "5UXCR6C0XL9C83712",
    year: 2024,
    make: "BMW",
    model: "X5",
    trim: "xDrive40i",
    condition: "used",
    price: 45900,
    mileage: 12450,
    exterior_color: "Alpine White",
    interior_color: "Black Leather",
    body_type: "SUV",
    transmission: "8-Speed Automatic",
    engine: "3.0L Turbo Inline 6",
    powertrain_type: "Turbo",
    fuel_type: "Gasoline",
    drivetrain: "AWD",
    photo_url:
      "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&h=600&fit=crop",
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
    id: "mock-014",
    vin: "5YJ3E1EA8RF123456",
    year: 2025,
    make: "Tesla",
    model: "Model 3",
    trim: "Long Range",
    condition: "new",
    price: 42490,
    mileage: 0,
    exterior_color: "Ultra White",
    interior_color: "Black",
    body_type: "Sedan",
    transmission: "Single-Speed",
    engine: "Dual Motor",
    powertrain_type: "Electric",
    fuel_type: "Electric",
    drivetrain: "AWD",
    photo_url:
      "https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800&h=600&fit=crop",
    ],
    dealer_name: "Tesla Burbank",
    city: "Burbank",
    state: "CA",
    dealer_location: "Burbank, CA",
    distance: 13.7,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
  {
    id: "mock-015",
    vin: "1C4RJXF65RC654321",
    year: 2023,
    make: "Jeep",
    model: "Wrangler",
    trim: "Rubicon",
    condition: "used",
    price: 48750,
    mileage: 15200,
    exterior_color: "Sarge Green",
    interior_color: "Black",
    body_type: "SUV",
    transmission: "8-Speed Automatic",
    engine: "3.6L V6",
    powertrain_type: "Gas",
    fuel_type: "Gasoline",
    drivetrain: "4WD",
    photo_url:
      "https://images.unsplash.com/photo-1519245659620-e859806a8d7b?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1519245659620-e859806a8d7b?w=800&h=600&fit=crop",
    ],
    dealer_name: "Off-Road Auto",
    city: "Pasadena",
    state: "CA",
    dealer_location: "Pasadena, CA",
    distance: 16.5,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: true,
    carfax_clean_title: true,
  },
  {
    id: "mock-016",
    vin: "WA1BNAFY5R2098765",
    year: 2025,
    make: "Audi",
    model: "Q5",
    trim: "Premium Plus",
    condition: "new",
    price: 49900,
    mileage: 0,
    exterior_color: "Navarra Blue Metallic",
    interior_color: "Okapi Brown",
    body_type: "SUV",
    transmission: "7-Speed Dual Clutch",
    engine: "2.0L Turbo Inline 4",
    powertrain_type: "Turbo",
    fuel_type: "Gasoline",
    drivetrain: "AWD",
    photo_url:
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&h=600&fit=crop",
    photos: [
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&h=600&fit=crop",
    ],
    dealer_name: "Audi Downtown",
    city: "Santa Monica",
    state: "CA",
    dealer_location: "Santa Monica, CA",
    distance: 10.2,
    is_certified: false,
    in_transit: false,
    carfax_1_owner: false,
    carfax_clean_title: true,
  },
];

/** Lookup a vehicle by VIN across the entire catalog */
export function getVehicleByVin(vin: string): VehicleListing | undefined {
  return MOCK_VEHICLES.find((v) => v.vin === vin);
}

/** Lookup a vehicle by ID */
export function getVehicleById(id: string): VehicleListing | undefined {
  return MOCK_VEHICLES.find((v) => v.id === id);
}

/**
 * Generate mock search results matching the SearchResponse type.
 * Supports all filter dimensions so the sidebar works locally.
 */
export function generateMockSearchResults(params: {
  page: number;
  per_page: number;
  sort?: string;
  condition?: string;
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
}): SearchResponse {
  let results = [...MOCK_VEHICLES];

  // Filter by condition
  if (params.condition) {
    results = results.filter((v) => v.condition === params.condition);
  }

  // Array filters (case-insensitive)
  const arrayFilter = (
    items: typeof results,
    field: keyof VehicleListing,
    values?: string[]
  ) => {
    if (!values || values.length === 0) return items;
    const lower = values.map((v) => v.toLowerCase());
    return items.filter((item) =>
      lower.includes(String(item[field]).toLowerCase())
    );
  };

  results = arrayFilter(results, "make", params.make);
  results = arrayFilter(results, "model", params.model);
  results = arrayFilter(results, "trim", params.trim);
  results = arrayFilter(results, "body_type", params.body_type);
  results = arrayFilter(results, "fuel_type", params.fuel_type);
  results = arrayFilter(results, "exterior_color", params.exterior_color);
  results = arrayFilter(results, "interior_color", params.interior_color);
  results = arrayFilter(results, "drivetrain", params.drivetrain);
  results = arrayFilter(results, "transmission", params.transmission);
  results = arrayFilter(results, "engine", params.engine);
  results = arrayFilter(results, "powertrain_type", params.powertrain_type);

  // Range filters
  if (params.year_min) results = results.filter((v) => v.year >= params.year_min!);
  if (params.year_max) results = results.filter((v) => v.year <= params.year_max!);
  if (params.price_min) results = results.filter((v) => v.price >= params.price_min!);
  if (params.price_max) results = results.filter((v) => v.price <= params.price_max!);
  if (params.mileage_min) results = results.filter((v) => v.mileage >= params.mileage_min!);
  if (params.mileage_max) results = results.filter((v) => v.mileage <= params.mileage_max!);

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
        results.sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999));
        break;
    }
  }

  // Build facets from the FULL dataset (filtered only by condition)
  const conditionFiltered = params.condition
    ? MOCK_VEHICLES.filter((v) => v.condition === params.condition)
    : MOCK_VEHICLES;

  const countBy = (field: keyof VehicleListing) => {
    const counts: Record<string, number> = {};
    for (const v of conditionFiltered) {
      const val = String(v[field]);
      counts[val] = (counts[val] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count);
  };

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
      makes: countBy("make"),
      models: countBy("model"),
      years: countBy("year"),
      body_types: countBy("body_type"),
      fuel_types: countBy("fuel_type"),
      exterior_colors: countBy("exterior_color"),
      interior_colors: countBy("interior_color"),
      drivetrains: countBy("drivetrain"),
      transmissions: countBy("transmission"),
      engines: countBy("engine"),
      powertrain_types: countBy("powertrain_type"),
    },
  };
}
