export type InventoryType = "new" | "used" | "certified";

export interface VehicleListing {
  id: string;
  vin: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  body_type: string;
  fuel_type: string;
  exterior_color: string;
  interior_color: string;
  powertrain_type: string;
  drivetrain: string;
  transmission: string;
  engine: string;
  price: number; // normalized: msrp for new, price for used
  mileage: number;
  photo_url: string; // first photo only
  photos: string[]; // all photos split from pipe-delimited
  dealer_name: string;
  city: string;
  state: string;
  is_certified: boolean;
  dos_active?: number; // days on site
  dom_active?: number; // days on market
  in_transit: boolean;
  carfax_1_owner: boolean;
  carfax_clean_title: boolean;
  dealer_location?: string;
  distance?: number;
  condition?: "new" | "used" | "certified";
}
