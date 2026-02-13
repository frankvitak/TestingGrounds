import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, MapPin, Zap, Gauge, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VDPClient } from "./vdp-client";

// Mock data for testing
const MOCK_VEHICLES = [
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
    photos: [
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=1200&h=800&fit=crop",
    ],
    dealer_name: "Premium Motors",
    dealer_location: "San Francisco, CA",
    distance: 2.1,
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
    photos: [
      "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1200&h=800&fit=crop",
    ],
    dealer_name: "Sports Car Center",
    dealer_location: "Los Angeles, CA",
    distance: 15.3,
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
    photos: [
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=1200&h=800&fit=crop",
    ],
    dealer_name: "Toyota of Downtown",
    dealer_location: "Oakland, CA",
    distance: 5.6,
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
    photos: [
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=1200&h=800&fit=crop",
    ],
    dealer_name: "Honda World",
    dealer_location: "San Jose, CA",
    distance: 8.2,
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
    photos: [
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=1200&h=800&fit=crop",
    ],
    dealer_name: "Mazda City Motors",
    dealer_location: "Palo Alto, CA",
    distance: 11.4,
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
    photos: [
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=1200&h=800&fit=crop",
    ],
    dealer_name: "Subaru of Lakewood",
    dealer_location: "Hayward, CA",
    distance: 6.8,
  },
];

export default async function VDPPage({
  params,
}: {
  params: Promise<{ condition: string; id: string }>;
}) {
  // Unwrap params - in Next.js 16+, params is a Promise
  const { condition, id } = await params;

  // Find vehicle in mock data
  const vehicle = MOCK_VEHICLES.find((v) => v.id === id);

  if (!vehicle) {
    notFound();
  }

  return <VDPClient vehicle={vehicle} />;
}
