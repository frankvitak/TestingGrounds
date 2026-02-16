/**
 * build-detail.ts — Constructs a NegotiationDetail from vehicle catalog data
 * and Zustand store state, so every negotiation renders the full 70/30 layout.
 */

import type { VehicleListing } from "@/types/listing";
import type { ChatMessage } from "./db";
import type { NegotiationDetail } from "./detail-db";
import type { Negotiation as StoreNegotiation } from "@/lib/stores/otd-store";
import { getNegotiationById, type Negotiation as DbNegotiation } from "./db";
import { getVehicleByVin } from "@/lib/search/mock-listings";

/**
 * Builds a full NegotiationDetail from a Zustand store negotiation + vehicle catalog.
 * Returns undefined if the vehicle isn't in the catalog.
 */
export function buildDetailFromStoreNeg(
  storeNeg: StoreNegotiation
): NegotiationDetail | undefined {
  const vehicle = getVehicleByVin(storeNeg.vin);
  if (!vehicle) return undefined;

  const hasOtd = storeNeg.status === "has_otd" && storeNeg.lowestOtdPrice != null;
  const otdPrice = hasOtd ? storeNeg.lowestOtdPrice! : null;
  const now = new Date().toISOString();

  return buildDetail({
    negotiationId: storeNeg.negotiationId,
    vehicle,
    sellerPrice: vehicle.price,
    lowestOtdPrice: otdPrice,
    status: hasOtd ? "Offer Pending Approval" : "Waiting for Dealer Response",
    lastUpdated: now,
  });
}

/**
 * Builds a full NegotiationDetail from a db.ts negotiation (neg-005+).
 * Returns undefined if the vehicle isn't in the catalog.
 */
export function buildDetailFromDbNeg(
  dbNeg: DbNegotiation
): NegotiationDetail | undefined {
  const vehicle = getVehicleByVin(dbNeg.vin);
  if (!vehicle) return undefined;

  return buildDetail({
    negotiationId: dbNeg.negotiationId,
    vehicle,
    sellerPrice: dbNeg.sellerPrice,
    lowestOtdPrice: dbNeg.lowestOtdPrice,
    status: dbNeg.status,
    lastUpdated: dbNeg.lastUpdated,
  });
}

// ---------------------------------------------------------------------------
// Internal builder
// ---------------------------------------------------------------------------

interface BuildParams {
  negotiationId: string;
  vehicle: VehicleListing;
  sellerPrice: number;
  lowestOtdPrice: number | null;
  status: string;
  lastUpdated: string;
}

function buildDetail(p: BuildParams): NegotiationDetail {
  const { vehicle: v, negotiationId, sellerPrice, lowestOtdPrice, lastUpdated } = p;
  const hasOtd = lowestOtdPrice !== null;
  const vehicleTitle = `${v.year} ${v.make} ${v.model} ${v.trim}`;

  // Price history
  const priceHistory: NegotiationDetail["priceHistory"] = [
    {
      stepNumber: 1,
      stepType: "listing",
      label: "Listing Price",
      price: sellerPrice,
      priceChange: 0,
      date: shiftDays(lastUpdated, -4),
      description: "Vehicle listed on dealer website.",
      tooltipContent:
        "This is the dealer's original sticker / listing price before any negotiation.",
      isCurrent: !hasOtd,
    },
  ];

  if (hasOtd) {
    const otd = lowestOtdPrice!;
    const sellerPortion = Math.round(otd * 0.94);
    const tax = Math.round(otd * 0.035);
    const docFee = Math.round(otd * 0.012);

    priceHistory.push({
      stepNumber: 2,
      stepType: "offer",
      label: "Current Best OTD",
      price: otd,
      priceChange: otd - sellerPrice,
      date: lastUpdated,
      description: `Dealer provided an out-the-door price of $${otd.toLocaleString()}.`,
      tooltipContent:
        "This is a formal Out-The-Door offer — the total price including tax, title, and fees.",
      isCurrent: true,
      otdBreakdown: {
        sellerPrice: sellerPortion,
        tax,
        titleFee: 75,
        registrationFee: 250,
        docFee,
        total: otd,
      },
    });

    if (p.status === "Offer Pending Approval") {
      priceHistory.push({
        stepNumber: 3,
        stepType: "pending",
        label: "Your Decision",
        price: otd,
        priceChange: 0,
        date: lastUpdated,
        description: "Waiting for you to accept or counter this offer.",
        tooltipContent:
          "You can accept this offer, decline it, or ask your AI agent to counter.",
        isCurrent: false,
      });
    }
  } else {
    priceHistory.push({
      stepNumber: 2,
      stepType: "pending",
      label: "Requested Dealer OTD",
      price: sellerPrice,
      priceChange: 0,
      date: lastUpdated,
      description:
        "Requested the dealer's best OTD price. Waiting for their response.",
      tooltipContent:
        "CarEdge AI has reached out to the dealer to get their initial out-the-door price.",
      isCurrent: true,
    });
  }

  // Daily recap
  const dailyRecap: NegotiationDetail["dailyRecap"] = [];
  if (hasOtd) {
    const savings = sellerPrice - lowestOtdPrice!;
    dailyRecap.push({
      date: lastUpdated.slice(0, 10),
      message: `${v.dealer_name} has provided an OTD price of $${lowestOtdPrice!.toLocaleString()} on your ${vehicleTitle} — that's $${savings.toLocaleString()} below sticker. I'm reviewing the breakdown to see if there's room to negotiate further.`,
      updatedAt: lastUpdated,
    });
  } else {
    dailyRecap.push({
      date: lastUpdated.slice(0, 10),
      message: `I've reached out to ${v.dealer_name} to request their best out-the-door price on your ${vehicleTitle}. Typically takes 1–2 business days to hear back. I'll update you as soon as they respond.`,
      updatedAt: lastUpdated,
    });
  }

  return {
    negotiationId,
    vehicleYear: v.year,
    vehicleMake: v.make,
    vehicleModel: v.model,
    vehicleTrim: v.trim,
    vin: v.vin,
    sellerPrice,
    lowestOtdPrice,
    status: (hasOtd ? "Offer Pending Approval" : "Waiting for Dealer Response") as NegotiationDetail["status"],
    dealershipName: v.dealer_name,
    lastUpdated,
    mileage: v.mileage,
    exteriorColor: v.exterior_color,
    interiorColor: v.interior_color,
    transmission: v.transmission,
    drivetrain: v.drivetrain,
    fuelType: v.fuel_type,
    stockNumber: `STK-${negotiationId.slice(0, 12).toUpperCase()}`,
    images: v.photos.length > 0 ? v.photos : [v.photo_url],
    dealer: {
      name: v.dealer_name,
      address: v.dealer_location ?? `${v.city}, ${v.state}`,
      distance: v.distance != null ? `${v.distance} mi` : "—",
      phone: "Contact dealer",
    },
    priceHistory,
    dailyRecap,
    documents: [],
  };
}

/**
 * Builds starter chat messages for a negotiation built from catalog data.
 */
export function buildStarterChatMessages(
  negotiationId: string,
  vehicle: VehicleListing,
  lowestOtdPrice: number | null
): ChatMessage[] {
  const vehicleTitle = `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`;
  const now = new Date().toISOString();

  const messages: ChatMessage[] = [
    {
      id: `gen-${negotiationId}-001`,
      negotiationId,
      sender: "ai",
      message: `Starting negotiation for the ${vehicleTitle} at ${vehicle.dealer_name}. I'll work to get you the best possible out-the-door price.`,
      timestamp: shiftDays(now, -2),
      status: "read",
    },
  ];

  if (lowestOtdPrice !== null) {
    const savings = vehicle.price - lowestOtdPrice;
    messages.push({
      id: `gen-${negotiationId}-002`,
      negotiationId,
      sender: "ai",
      message: `${vehicle.dealer_name} has come back with an OTD offer of **$${lowestOtdPrice.toLocaleString()}** — that's $${savings.toLocaleString()} below sticker. I'm reviewing the details now.`,
      timestamp: now,
      status: "read",
    });
  } else {
    messages.push({
      id: `gen-${negotiationId}-002`,
      negotiationId,
      sender: "ai",
      message: `I've reached out to ${vehicle.dealer_name} to request their best out-the-door price. I'll update you as soon as they respond.`,
      timestamp: now,
      status: "read",
    });
  }

  return messages;
}

function shiftDays(isoDate: string, days: number): string {
  const d = new Date(isoDate);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}
