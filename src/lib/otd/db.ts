/**
 * db.ts — Mock database for the AI Negotiations Dashboard.
 *
 * Provides all base data for the dashboard: negotiations, chat messages,
 * aggregate statistics, and the current user. In production this would be
 * replaced with real API calls or a database client.
 *
 * Exported helpers (getBestOffer, getActiveNegotiations, etc.) encapsulate
 * common query patterns so page components stay declarative.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** The five lifecycle states a negotiation can be in. */
export type NegotiationStatus =
  | "Offer Pending Approval"
  | "Waiting for Dealer Response"
  | "Negotiating"
  | "Closed - Deal Made"
  | "Closed - No Deal";

/** Core negotiation record displayed on the dashboard. */
export interface Negotiation {
  negotiationId: string;
  vehicleImage: string;
  status: NegotiationStatus;
  dealershipName: string;
  vehicleYear: number;
  vehicleMake: string;
  vehicleModel: string;
  vehicleTrim: string;
  vin: string;
  /** Dealer's original sticker / listing price. */
  sellerPrice: number;
  /** Best out-the-door price received, or null if no OTD yet. */
  lowestOtdPrice: number | null;
  /** ISO 8601 timestamp of the most recent activity. */
  lastUpdated: string;
}

/** A single message in the user ↔ AI chat. */
export interface ChatMessage {
  id: string;
  negotiationId: string;
  sender: "user" | "ai";
  message: string;
  /** ISO 8601 timestamp. */
  timestamp: string;
  /** Delivery status — "sent" (single check), "delivered" (double), "read" (blue double). */
  status: "sent" | "delivered" | "read";
}

/** Aggregate KPIs shown in the dashboard stat cards. */
export interface Statistics {
  totalNegotiations: number;
  dealerResponses: number;
  otdOffersReceived: number;
  /** ISO 8601 timestamp of last stat refresh. */
  lastUpdated: string;
}

/** Shape returned by getBestOffer() for the dashboard hero card. */
export interface BestOffer {
  lowestOtdPrice: number;
  vehicleYear: number;
  vehicleMake: string;
  vehicleModel: string;
  vehicleTrim: string;
  dealershipName: string;
  /** ISO 8601 date string of the offer. */
  offerDate: string;
  negotiationId: string;
}

/** Current user's subscription tier and profile info. */
export interface UserSubscription {
  tier: "pro" | "free";
  userId: string;
  name: string;
}

// ---------------------------------------------------------------------------
// Mock Data
// ---------------------------------------------------------------------------

export const currentUser: UserSubscription = {
  tier: "pro",
  userId: "user-001",
  name: "Alex Johnson",
};

export const negotiations: Negotiation[] = [
  {
    negotiationId: "neg-001",
    vehicleImage:
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=400&h=300&fit=crop",
    status: "Offer Pending Approval",
    dealershipName: "Toyota of Downtown",
    vehicleYear: 2025,
    vehicleMake: "Toyota",
    vehicleModel: "Camry",
    vehicleTrim: "SE",
    vin: "4T1BF1FK5FU123456",
    sellerPrice: 32450,
    lowestOtdPrice: 29875,
    lastUpdated: "2026-02-12T14:30:00Z",
  },
  {
    negotiationId: "neg-002",
    vehicleImage:
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=400&h=300&fit=crop",
    status: "Negotiating",
    dealershipName: "Honda World",
    vehicleYear: 2025,
    vehicleMake: "Honda",
    vehicleModel: "Accord",
    vehicleTrim: "Sport",
    vin: "1HGCV1F34PA012345",
    sellerPrice: 34200,
    lowestOtdPrice: 31500,
    lastUpdated: "2026-02-12T10:15:00Z",
  },
  {
    negotiationId: "neg-003",
    vehicleImage:
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=400&h=300&fit=crop",
    status: "Waiting for Dealer Response",
    dealershipName: "Mazda City Motors",
    vehicleYear: 2025,
    vehicleMake: "Mazda",
    vehicleModel: "CX-5",
    vehicleTrim: "Turbo",
    vin: "JM3KFBCM5R0234567",
    sellerPrice: 38990,
    lowestOtdPrice: null,
    lastUpdated: "2026-02-11T16:45:00Z",
  },
  {
    negotiationId: "neg-004",
    vehicleImage:
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=400&h=300&fit=crop",
    status: "Negotiating",
    dealershipName: "Subaru of Lakewood",
    vehicleYear: 2025,
    vehicleMake: "Subaru",
    vehicleModel: "Outback",
    vehicleTrim: "Limited",
    vin: "4S4BTANC4R3345678",
    sellerPrice: 41275,
    lowestOtdPrice: 38200,
    lastUpdated: "2026-02-11T09:20:00Z",
  },
  {
    negotiationId: "neg-005",
    vehicleImage:
      "https://images.unsplash.com/photo-1619682817481-e994891cd1f5?w=400&h=300&fit=crop",
    status: "Waiting for Dealer Response",
    dealershipName: "Hyundai Plaza",
    vehicleYear: 2025,
    vehicleMake: "Hyundai",
    vehicleModel: "Tucson",
    vehicleTrim: "SEL",
    vin: "KM8J3CA46RU456789",
    sellerPrice: 33550,
    lowestOtdPrice: null,
    lastUpdated: "2026-02-10T13:00:00Z",
  },
  {
    negotiationId: "neg-006",
    vehicleImage:
      "https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=400&h=300&fit=crop",
    status: "Offer Pending Approval",
    dealershipName: "Ford Country",
    vehicleYear: 2025,
    vehicleMake: "Ford",
    vehicleModel: "Mustang",
    vehicleTrim: "EcoBoost",
    vin: "1FA6P8TH5R5567890",
    sellerPrice: 35890,
    lowestOtdPrice: 33100,
    lastUpdated: "2026-02-10T08:45:00Z",
  },
  {
    negotiationId: "neg-007",
    vehicleImage:
      "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=400&h=300&fit=crop",
    status: "Negotiating",
    dealershipName: "Chevrolet Center",
    vehicleYear: 2024,
    vehicleMake: "Chevrolet",
    vehicleModel: "Corvette",
    vehicleTrim: "Stingray",
    vin: "1G1YB2D48R5678901",
    sellerPrice: 68995,
    lowestOtdPrice: 65200,
    lastUpdated: "2026-02-09T17:30:00Z",
  },
  {
    negotiationId: "neg-008",
    vehicleImage:
      "https://images.unsplash.com/photo-1603386329225-868f9b1ee6c9?w=400&h=300&fit=crop",
    status: "Closed - Deal Made",
    dealershipName: "Kia of Riverside",
    vehicleYear: 2025,
    vehicleMake: "Kia",
    vehicleModel: "Telluride",
    vehicleTrim: "SX",
    vin: "5XYP3DHC5RG789012",
    sellerPrice: 47890,
    lowestOtdPrice: 43250,
    lastUpdated: "2026-02-08T11:00:00Z",
  },
  {
    negotiationId: "neg-009",
    vehicleImage:
      "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400&h=300&fit=crop",
    status: "Closed - Deal Made",
    dealershipName: "BMW of Westfield",
    vehicleYear: 2025,
    vehicleMake: "BMW",
    vehicleModel: "3 Series",
    vehicleTrim: "330i",
    vin: "WBA5R1C55RWA90123",
    sellerPrice: 52900,
    lowestOtdPrice: 48700,
    lastUpdated: "2026-02-05T15:20:00Z",
  },
  {
    negotiationId: "neg-010",
    vehicleImage:
      "https://images.unsplash.com/photo-1542362567-b07e54358753?w=400&h=300&fit=crop",
    status: "Closed - No Deal",
    dealershipName: "Mercedes-Benz of Fairfield",
    vehicleYear: 2025,
    vehicleMake: "Mercedes-Benz",
    vehicleModel: "C-Class",
    vehicleTrim: "C300",
    vin: "W1KWF8DB5RR012345",
    sellerPrice: 56750,
    lowestOtdPrice: 54200,
    lastUpdated: "2026-02-03T09:10:00Z",
  },
  {
    negotiationId: "neg-011",
    vehicleImage:
      "https://images.unsplash.com/photo-1616422285623-13ff0162193c?w=400&h=300&fit=crop",
    status: "Closed - No Deal",
    dealershipName: "Nissan of Springfield",
    vehicleYear: 2025,
    vehicleMake: "Nissan",
    vehicleModel: "Rogue",
    vehicleTrim: "SL",
    vin: "5N1AT3BB5RC123456",
    sellerPrice: 39500,
    lowestOtdPrice: 38800,
    lastUpdated: "2026-01-28T14:50:00Z",
  },
  {
    negotiationId: "neg-012",
    vehicleImage:
      "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=400&h=300&fit=crop",
    status: "Closed - Deal Made",
    dealershipName: "Volkswagen of Midtown",
    vehicleYear: 2024,
    vehicleMake: "Volkswagen",
    vehicleModel: "ID.4",
    vehicleTrim: "Pro S",
    vin: "WVGDMPE25RP234567",
    sellerPrice: 45995,
    lowestOtdPrice: 41200,
    lastUpdated: "2026-01-20T10:30:00Z",
  },
];

export const chatMessages: ChatMessage[] = [
  {
    id: "msg-001",
    negotiationId: "neg-001",
    sender: "ai",
    message:
      "I've initiated contact with Toyota of Downtown regarding the 2025 Camry SE. I'll be negotiating based on the market data showing an average transaction price of $30,200 in your area.",
    timestamp: "2026-02-11T09:00:00Z",
    status: "read",
  },
  {
    id: "msg-002",
    negotiationId: "neg-001",
    sender: "user",
    message:
      "Great, try to get it below $30k OTD if possible. I'm flexible on color.",
    timestamp: "2026-02-11T09:15:00Z",
    status: "read",
  },
  {
    id: "msg-003",
    negotiationId: "neg-001",
    sender: "ai",
    message:
      "Understood! I'll push for under $30,000 OTD. The dealer has come back with an initial offer of **$29,875 OTD**. This is a solid offer — $2,575 below sticker. Would you like to accept, or should I counter for a lower price?",
    timestamp: "2026-02-12T14:30:00Z",
    status: "read",
  },
  {
    id: "msg-004",
    negotiationId: "neg-002",
    sender: "ai",
    message:
      "I've reached out to Honda World about the 2025 Accord Sport. The current market average is $32,400. I'll work to get you well below that.",
    timestamp: "2026-02-12T08:00:00Z",
    status: "read",
  },
  {
    id: "msg-005",
    negotiationId: "neg-002",
    sender: "ai",
    message:
      "Update: Honda World has responded with an OTD offer of **$31,500**. I believe we can do better — I'm going to counter at $30,200. Stand by.",
    timestamp: "2026-02-12T10:15:00Z",
    status: "delivered",
  },
];

/** Pre-computed aggregate statistics for the dashboard stat cards. */
export const statistics: Statistics = {
  totalNegotiations: negotiations.length,
  dealerResponses: negotiations.filter(
    (n) => n.status !== "Waiting for Dealer Response"
  ).length,
  otdOffersReceived: negotiations.filter(
    (n) => n.lowestOtdPrice !== null
  ).length,
  lastUpdated: "2026-02-12T14:30:00Z",
};

// ---------------------------------------------------------------------------
// Query helpers
// ---------------------------------------------------------------------------

/**
 * Returns the single best (lowest) OTD offer among active negotiations.
 * Excludes closed deals so the dashboard highlights only actionable offers.
 * Returns null when no active offers exist.
 */
export function getBestOffer(): BestOffer | null {
  const withOffers = negotiations.filter(
    (n) =>
      n.lowestOtdPrice !== null &&
      n.status !== "Closed - No Deal" &&
      n.status !== "Closed - Deal Made"
  );
  if (withOffers.length === 0) return null;

  const best = withOffers.reduce((prev, curr) =>
    (curr.lowestOtdPrice ?? Infinity) < (prev.lowestOtdPrice ?? Infinity)
      ? curr
      : prev
  );

  return {
    lowestOtdPrice: best.lowestOtdPrice!,
    vehicleYear: best.vehicleYear,
    vehicleMake: best.vehicleMake,
    vehicleModel: best.vehicleModel,
    vehicleTrim: best.vehicleTrim,
    dealershipName: best.dealershipName,
    offerDate: best.lastUpdated,
    negotiationId: best.negotiationId,
  };
}

/** Returns all negotiations that are still active (not closed). */
export function getActiveNegotiations(): Negotiation[] {
  return negotiations.filter(
    (n) =>
      n.status !== "Closed - Deal Made" && n.status !== "Closed - No Deal"
  );
}

/** Returns all negotiations that have been closed (deal made or no deal). */
export function getClosedNegotiations(): Negotiation[] {
  return negotiations.filter(
    (n) =>
      n.status === "Closed - Deal Made" || n.status === "Closed - No Deal"
  );
}

/** Looks up a single negotiation by its ID. Returns undefined if not found. */
export function getNegotiationById(id: string): Negotiation | undefined {
  return negotiations.find((n) => n.negotiationId === id);
}

/** Returns all chat messages for a given negotiation, sorted chronologically. */
export function getChatMessages(negotiationId: string): ChatMessage[] {
  return chatMessages.filter((m) => m.negotiationId === negotiationId);
}
