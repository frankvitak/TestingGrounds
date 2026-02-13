/**
 * detail-db.ts — Extended mock database for the negotiation detail page.
 *
 * Adds vehicle specs, image galleries, price history timelines, OTD breakdowns,
 * daily recaps, and offer acceptance state for the first 4 negotiations.
 * Non-detailed negotiations (neg-005 through neg-012) fall back gracefully.
 */

import { ChatMessage, NegotiationStatus, getNegotiationById, getChatMessages } from "./db";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Itemized out-the-door price breakdown (seller price + fees = total) */
export interface OTDBreakdown {
  sellerPrice: number;
  tax: number;
  titleFee: number;
  registrationFee: number;
  docFee: number;
  total: number;
}

/** A single step in the price negotiation timeline */
export interface PriceHistoryStep {
  stepNumber: number;
  /** "listing" = initial list price, "counter" = dealer/buyer counter, "offer" = formal OTD offer */
  stepType: "listing" | "counter" | "offer" | "pending";
  label: string;
  price: number;
  /** Dollar change from previous step (negative = savings) */
  priceChange: number;
  date: string;
  description: string;
  tooltipContent: string;
  /** True if this is the current best offer */
  isCurrent: boolean;
  /** Full OTD breakdown is only present on formal offer steps */
  otdBreakdown?: OTDBreakdown;
}

/** Daily recap message from the AI agent */
export interface DailyRecap {
  date: string;
  message: string;
  updatedAt: string;
}

/** A document received during the negotiation (OTDs, car lists, benefits, etc.) */
export interface DealerDocument {
  id: string;
  name: string;
  type: "otd" | "car_list" | "benefits" | "warranty" | "other";
  date: string;
  /** If this doc corresponds to a price history step, link by stepNumber */
  stepNumber?: number;
}

/** Dealer contact info shown on the detail page */
export interface DealerContact {
  name: string;
  address: string;
  distance: string;
  phone: string;
}

/** Extended negotiation data for the detail page */
export interface NegotiationDetail {
  negotiationId: string;
  vehicleYear: number;
  vehicleMake: string;
  vehicleModel: string;
  vehicleTrim: string;
  vin: string;
  sellerPrice: number;
  lowestOtdPrice: number | null;
  status: NegotiationStatus;
  dealershipName: string;
  lastUpdated: string;
  // Extended fields
  mileage: number;
  exteriorColor: string;
  interiorColor: string;
  transmission: string;
  drivetrain: string;
  fuelType: string;
  stockNumber: string;
  images: string[];
  dealer: DealerContact;
  priceHistory: PriceHistoryStep[];
  dailyRecap: DailyRecap[];
  documents: DealerDocument[];
}

/** Tracks whether the user has accepted, declined, or not yet reviewed an offer */
export interface AcceptedOfferState {
  negotiationId: string;
  state: "not_reviewed" | "declined" | "accepted";
  acceptedAt?: string;
  contactInfoSubmitted: boolean;
  contactInfo?: ContactFormData;
}

/** Contact form fields submitted after accepting an offer */
export interface ContactFormData {
  fullName: string;
  email: string;
  phone: string;
  bestTimeToContact: string;
  additionalNotes: string;
  consentGiven: boolean;
}

// ---------------------------------------------------------------------------
// Mock detail data for 4 negotiations
// ---------------------------------------------------------------------------

const detailMap: Record<string, NegotiationDetail> = {
  "neg-001": {
    negotiationId: "neg-001",
    vehicleYear: 2025,
    vehicleMake: "Toyota",
    vehicleModel: "Camry",
    vehicleTrim: "SE",
    vin: "4T1BF1FK5FU123456",
    sellerPrice: 32450,
    lowestOtdPrice: 29875,
    status: "Offer Pending Approval",
    dealershipName: "Toyota of Downtown",
    lastUpdated: "2026-02-12T14:30:00Z",
    mileage: 0,
    exteriorColor: "Celestial Silver Metallic",
    interiorColor: "Black",
    transmission: "8-Speed Automatic",
    drivetrain: "FWD",
    fuelType: "Gasoline",
    stockNumber: "TDT-20251A",
    images: [
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=400&h=300&fit=crop&crop=left",
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=400&h=300&fit=crop&crop=right",
      "https://images.unsplash.com/photo-1619682817481-e994891cd1f5?w=400&h=300&fit=crop",
      "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=400&h=300&fit=crop",
      "https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=400&h=300&fit=crop",
    ],
    dealer: {
      name: "Toyota of Downtown",
      address: "1234 Main Street, Anytown, CA 90210",
      distance: "4.2 mi",
      phone: "(555) 123-4567",
    },
    priceHistory: [
      {
        stepNumber: 1,
        stepType: "listing",
        label: "Listing Price",
        price: 32450,
        priceChange: 0,
        date: "2026-02-08T10:00:00Z",
        description: "Vehicle listed on dealer website.",
        tooltipContent: "This is the dealer's original sticker / listing price before any negotiation.",
        isCurrent: false,
      },
      {
        stepNumber: 2,
        stepType: "offer",
        label: "Initial Dealer OTD",
        price: 31800,
        priceChange: -650,
        date: "2026-02-09T11:00:00Z",
        description: "Requested and received the dealer's initial out-the-door price.",
        tooltipContent: "CarEdge AI requested the dealer's best OTD price upfront to establish a baseline for negotiation.",
        isCurrent: false,
        otdBreakdown: {
          sellerPrice: 30100,
          tax: 955,
          titleFee: 75,
          registrationFee: 250,
          docFee: 420,
          total: 31800,
        },
      },
      {
        stepNumber: 3,
        stepType: "counter",
        label: "CarEdge Counter",
        price: 29200,
        priceChange: -2600,
        date: "2026-02-10T09:00:00Z",
        description: "Countered using CarEdge market data and negotiation tactics.",
        tooltipContent: "CarEdge AI analyzed 127 comparable transactions in your area and countered based on the 25th percentile price.",
        isCurrent: false,
      },
      {
        stepNumber: 4,
        stepType: "counter",
        label: "Dealer Counter",
        price: 30500,
        priceChange: 1300,
        date: "2026-02-10T14:00:00Z",
        description: "Dealer came back with a revised offer.",
        tooltipContent: "The dealer dropped $1,300 from their initial OTD but remains above the market median.",
        isCurrent: false,
      },
      {
        stepNumber: 5,
        stepType: "offer",
        label: "Current Best OTD",
        price: 29875,
        priceChange: -625,
        date: "2026-02-12T14:30:00Z",
        description: "After another round, dealer provided a revised OTD offer.",
        tooltipContent: "This is a formal Out-The-Door offer — the total price including tax, title, and fees.",
        isCurrent: true,
        otdBreakdown: {
          sellerPrice: 28200,
          tax: 985,
          titleFee: 75,
          registrationFee: 250,
          docFee: 365,
          total: 29875,
        },
      },
      {
        stepNumber: 6,
        stepType: "pending",
        label: "Your Decision",
        price: 29875,
        priceChange: 0,
        date: "2026-02-12T14:30:00Z",
        description: "Waiting for you to accept or counter this offer.",
        tooltipContent: "You can accept this offer, decline it, or ask your AI agent to counter.",
        isCurrent: false,
      },
    ],
    dailyRecap: [
      {
        date: "2026-02-12",
        message:
          "Great news! Toyota of Downtown has dropped their price to $29,875 OTD — that's $2,575 below sticker. This is within the top 15% of deals in your area for a 2025 Camry SE. I recommend accepting if this meets your budget, but I can also try one more counter if you'd like to push further.",
        updatedAt: "2026-02-12T15:00:00Z",
      },
      {
        date: "2026-02-11",
        message:
          "Toyota of Downtown countered at $30,500. That's progress — they've come down $1,300 from their initial OTD. I'm going to push back with market data showing the 25th percentile price in your area is closer to $29,200. Expecting a response by tomorrow.",
        updatedAt: "2026-02-11T10:30:00Z",
      },
      {
        date: "2026-02-10",
        message:
          "Sent our counter of $29,200 to Toyota of Downtown based on 127 comparable Camry SE transactions in your area. The dealer's initial OTD of $31,800 was only $650 below sticker — there's plenty of room to negotiate here.",
        updatedAt: "2026-02-10T09:15:00Z",
      },
      {
        date: "2026-02-09",
        message:
          "Received Toyota of Downtown's initial OTD of $31,800. That's barely a discount — only $650 off the listing price. I'll be preparing a counter using CarEdge negotiation tactics and regional market data.",
        updatedAt: "2026-02-09T14:00:00Z",
      },
      {
        date: "2026-02-08",
        message:
          "Reached out to Toyota of Downtown to request their best out-the-door price on this 2025 Camry SE. Typically takes 1–2 business days to hear back. I'll update you as soon as they respond.",
        updatedAt: "2026-02-08T11:00:00Z",
      },
    ],
    documents: [
      { id: "doc-001-1", name: "Initial OTD — Toyota of Downtown", type: "otd", date: "2026-02-09T11:00:00Z", stepNumber: 2 },
      { id: "doc-001-2", name: "Current Best OTD — Toyota of Downtown", type: "otd", date: "2026-02-12T14:30:00Z", stepNumber: 5 },
      { id: "doc-001-3", name: "Toyota Care Benefits Overview", type: "benefits", date: "2026-02-09T11:30:00Z" },
      { id: "doc-001-4", name: "Available Accessories List", type: "car_list", date: "2026-02-10T09:00:00Z" },
    ],
  },

  "neg-002": {
    negotiationId: "neg-002",
    vehicleYear: 2025,
    vehicleMake: "Honda",
    vehicleModel: "Accord",
    vehicleTrim: "Sport",
    vin: "1HGCV1F34PA012345",
    sellerPrice: 34200,
    lowestOtdPrice: 31500,
    status: "Negotiating",
    dealershipName: "Honda World",
    lastUpdated: "2026-02-12T10:15:00Z",
    mileage: 12,
    exteriorColor: "Platinum White Pearl",
    interiorColor: "Black",
    transmission: "CVT",
    drivetrain: "FWD",
    fuelType: "Gasoline",
    stockNumber: "HW-ACC25S",
    images: [
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=400&h=300&fit=crop&crop=left",
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=400&h=300&fit=crop&crop=right",
      "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400&h=300&fit=crop",
      "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=400&h=300&fit=crop",
    ],
    dealer: {
      name: "Honda World",
      address: "5678 Commerce Blvd, Riverside, CA 92501",
      distance: "8.7 mi",
      phone: "(555) 234-5678",
    },
    priceHistory: [
      {
        stepNumber: 1,
        stepType: "listing",
        label: "Listing Price",
        price: 34200,
        priceChange: 0,
        date: "2026-02-07T10:00:00Z",
        description: "Vehicle listed on dealer website.",
        tooltipContent: "Original MSRP / listing price from Honda World.",
        isCurrent: false,
      },
      {
        stepNumber: 2,
        stepType: "offer",
        label: "Initial Dealer OTD",
        price: 33400,
        priceChange: -800,
        date: "2026-02-08T09:00:00Z",
        description: "Requested and received the dealer's initial out-the-door price.",
        tooltipContent: "CarEdge AI requested Honda World's best OTD price to establish a negotiation baseline.",
        isCurrent: false,
        otdBreakdown: {
          sellerPrice: 31500,
          tax: 1100,
          titleFee: 75,
          registrationFee: 250,
          docFee: 475,
          total: 33400,
        },
      },
      {
        stepNumber: 3,
        stepType: "counter",
        label: "CarEdge Counter",
        price: 30200,
        priceChange: -3200,
        date: "2026-02-09T10:00:00Z",
        description: "Countered using CarEdge market data and negotiation tactics.",
        tooltipContent: "Based on 98 recent Accord Sport transactions, we countered at the 25th percentile price.",
        isCurrent: false,
      },
      {
        stepNumber: 4,
        stepType: "offer",
        label: "Current Best OTD",
        price: 31500,
        priceChange: 1300,
        date: "2026-02-12T10:15:00Z",
        description: "Dealer came back with $31,500 OTD. AI is preparing another counter.",
        tooltipContent: "This offer is 8% below MSRP. AI is analyzing whether we can push lower.",
        isCurrent: true,
        otdBreakdown: {
          sellerPrice: 29650,
          tax: 1035,
          titleFee: 75,
          registrationFee: 250,
          docFee: 490,
          total: 31500,
        },
      },
    ],
    dailyRecap: [
      {
        date: "2026-02-12",
        message:
          "Honda World came back with $31,500 OTD on your Accord Sport. That's a $2,700 discount off sticker, but I think we can do better. I'm preparing a counter at $30,200 — there's room to negotiate based on regional inventory levels.",
        updatedAt: "2026-02-12T11:00:00Z",
      },
      {
        date: "2026-02-09",
        message:
          "Sent our counter of $30,200 to Honda World. Their initial OTD of $33,400 was only $800 below sticker — not much of a deal. Based on 98 recent Accord Sport transactions, there's significant room to push lower.",
        updatedAt: "2026-02-09T10:30:00Z",
      },
      {
        date: "2026-02-08",
        message:
          "Received Honda World's initial OTD of $33,400. That's barely off the listing price. I'll analyze comparable sales data and prepare a strong counter offer.",
        updatedAt: "2026-02-08T14:00:00Z",
      },
      {
        date: "2026-02-07",
        message:
          "Reached out to Honda World to request their best out-the-door price on this 2025 Accord Sport. I'll keep you posted as soon as they respond.",
        updatedAt: "2026-02-07T11:00:00Z",
      },
    ],
    documents: [
      { id: "doc-002-1", name: "Initial OTD — Honda World", type: "otd", date: "2026-02-08T09:00:00Z", stepNumber: 2 },
      { id: "doc-002-2", name: "Current Best OTD — Honda World", type: "otd", date: "2026-02-12T10:15:00Z", stepNumber: 4 },
      { id: "doc-002-3", name: "Honda Protect Warranty Options", type: "warranty", date: "2026-02-08T10:00:00Z" },
    ],
  },

  "neg-003": {
    negotiationId: "neg-003",
    vehicleYear: 2025,
    vehicleMake: "Mazda",
    vehicleModel: "CX-5",
    vehicleTrim: "Turbo",
    vin: "JM3KFBCM5R0234567",
    sellerPrice: 38990,
    lowestOtdPrice: null,
    status: "Waiting for Dealer Response",
    dealershipName: "Mazda City Motors",
    lastUpdated: "2026-02-11T16:45:00Z",
    mileage: 5,
    exteriorColor: "Soul Red Crystal Metallic",
    interiorColor: "Caturra Brown",
    transmission: "6-Speed Automatic",
    drivetrain: "AWD",
    fuelType: "Gasoline (Turbo)",
    stockNumber: "MCM-CX5T25",
    images: [
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=400&h=300&fit=crop&crop=left",
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=400&h=300&fit=crop&crop=right",
      "https://images.unsplash.com/photo-1616422285623-13ff0162193c?w=400&h=300&fit=crop",
    ],
    dealer: {
      name: "Mazda City Motors",
      address: "910 Auto Row Drive, Glendale, CA 91204",
      distance: "12.3 mi",
      phone: "(555) 345-6789",
    },
    priceHistory: [
      {
        stepNumber: 1,
        stepType: "listing",
        label: "Listing Price",
        price: 38990,
        priceChange: 0,
        date: "2026-02-09T10:00:00Z",
        description: "Vehicle listed on dealer website.",
        tooltipContent: "Dealer's original MSRP for this CX-5 Turbo with Soul Red paint ($595 premium).",
        isCurrent: false,
      },
      {
        stepNumber: 2,
        stepType: "pending",
        label: "Requested Dealer OTD",
        price: 38990,
        priceChange: 0,
        date: "2026-02-11T16:45:00Z",
        description: "Requested the dealer's best OTD price. Waiting for their response.",
        tooltipContent: "CarEdge AI has reached out to Mazda City Motors to get their initial out-the-door price before starting negotiations.",
        isCurrent: true,
      },
    ],
    dailyRecap: [
      {
        date: "2026-02-11",
        message:
          "I've reached out to Mazda City Motors to get their best out-the-door price on your CX-5 Turbo. Turbo trims in Soul Red tend to hold value well, so the dealer may not drop as aggressively. I'll keep you posted as soon as they respond with their OTD.",
        updatedAt: "2026-02-11T17:00:00Z",
      },
      {
        date: "2026-02-09",
        message:
          "Found your CX-5 Turbo in Soul Red at Mazda City Motors. MSRP is $38,990 which includes the $595 Soul Red premium. I'm preparing to reach out and request their best OTD price.",
        updatedAt: "2026-02-09T12:00:00Z",
      },
    ],
    documents: [
      { id: "doc-003-1", name: "Mazda CX-5 Turbo Feature Highlights", type: "car_list", date: "2026-02-10T14:00:00Z" },
    ],
  },

  "neg-004": {
    negotiationId: "neg-004",
    vehicleYear: 2025,
    vehicleMake: "Subaru",
    vehicleModel: "Outback",
    vehicleTrim: "Limited",
    vin: "4S4BTANC4R3345678",
    sellerPrice: 41275,
    lowestOtdPrice: 38200,
    status: "Negotiating",
    dealershipName: "Subaru of Lakewood",
    lastUpdated: "2026-02-11T09:20:00Z",
    mileage: 0,
    exteriorColor: "Autumn Green Metallic",
    interiorColor: "Warm Ivory",
    transmission: "CVT (Lineartronic)",
    drivetrain: "AWD (Symmetrical)",
    fuelType: "Gasoline",
    stockNumber: "SOL-OB25L",
    images: [
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=400&h=300&fit=crop&crop=left",
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=400&h=300&fit=crop&crop=right",
      "https://images.unsplash.com/photo-1542362567-b07e54358753?w=400&h=300&fit=crop",
      "https://images.unsplash.com/photo-1603386329225-868f9b1ee6c9?w=400&h=300&fit=crop",
    ],
    dealer: {
      name: "Subaru of Lakewood",
      address: "2200 Lakewood Blvd, Lakewood, CA 90712",
      distance: "6.1 mi",
      phone: "(555) 456-7890",
    },
    priceHistory: [
      {
        stepNumber: 1,
        stepType: "listing",
        label: "Listing Price",
        price: 41275,
        priceChange: 0,
        date: "2026-02-05T10:00:00Z",
        description: "Vehicle listed on dealer website.",
        tooltipContent: "MSRP for the Outback Limited with all-weather package.",
        isCurrent: false,
      },
      {
        stepNumber: 2,
        stepType: "offer",
        label: "Initial Dealer OTD",
        price: 40500,
        priceChange: -775,
        date: "2026-02-06T11:00:00Z",
        description: "Requested and received the dealer's initial out-the-door price.",
        tooltipContent: "CarEdge AI requested Subaru of Lakewood's best OTD price to establish a negotiation baseline.",
        isCurrent: false,
        otdBreakdown: {
          sellerPrice: 38200,
          tax: 1340,
          titleFee: 75,
          registrationFee: 250,
          docFee: 635,
          total: 40500,
        },
      },
      {
        stepNumber: 3,
        stepType: "counter",
        label: "CarEdge Counter",
        price: 37000,
        priceChange: -3500,
        date: "2026-02-07T10:00:00Z",
        description: "Countered using CarEdge market data and negotiation tactics.",
        tooltipContent: "We targeted 10% below the regional average transaction price of $39,800 based on comparable Outback Limited sales.",
        isCurrent: false,
      },
      {
        stepNumber: 4,
        stepType: "counter",
        label: "Dealer Counter",
        price: 39500,
        priceChange: 2500,
        date: "2026-02-08T15:00:00Z",
        description: "Dealer countered at $39,500.",
        tooltipContent: "The dealer dropped $1,000 from their initial OTD but is still above the market median.",
        isCurrent: false,
      },
      {
        stepNumber: 5,
        stepType: "offer",
        label: "Latest OTD Offer",
        price: 38200,
        priceChange: -1300,
        date: "2026-02-11T09:20:00Z",
        description: "After another round, dealer revised to $38,200 OTD.",
        tooltipContent: "This OTD is $3,075 below MSRP. We're continuing to push for closer to $37,000.",
        isCurrent: true,
        otdBreakdown: {
          sellerPrice: 35800,
          tax: 1255,
          titleFee: 75,
          registrationFee: 250,
          docFee: 820,
          total: 38200,
        },
      },
    ],
    dailyRecap: [
      {
        date: "2026-02-11",
        message:
          "Subaru of Lakewood dropped to $38,200 OTD on your Outback Limited — down $3,075 from sticker. I believe there's still $500–$1,000 of room. I'm going to counter at $37,200 and see if they budge. Sit tight!",
        updatedAt: "2026-02-11T10:00:00Z",
      },
      {
        date: "2026-02-08",
        message:
          "Dealer countered at $39,500 — they dropped $1,000 from their initial OTD but are still above market. I'm preparing another counter using comparable Outback Limited sales data from the past 30 days.",
        updatedAt: "2026-02-08T16:00:00Z",
      },
      {
        date: "2026-02-07",
        message:
          "Sent our counter of $37,000 to Subaru of Lakewood. Their initial OTD of $40,500 was weak — only $775 off MSRP. Regional data shows the average transaction price for Outback Limited is $39,800, so there's a lot of room to come down.",
        updatedAt: "2026-02-07T10:30:00Z",
      },
      {
        date: "2026-02-06",
        message:
          "Received Subaru of Lakewood's initial OTD of $40,500 — barely a discount. The all-weather package adds value but comparable sales show most buyers are paying well under $40K. Preparing our first counter.",
        updatedAt: "2026-02-06T14:00:00Z",
      },
      {
        date: "2026-02-05",
        message:
          "Reached out to Subaru of Lakewood to request their best out-the-door price on this 2025 Outback Limited with the all-weather package. Expecting a response within 1–2 business days.",
        updatedAt: "2026-02-05T11:00:00Z",
      },
    ],
    documents: [
      { id: "doc-004-1", name: "Initial OTD — Subaru of Lakewood", type: "otd", date: "2026-02-06T11:00:00Z", stepNumber: 2 },
      { id: "doc-004-2", name: "Latest OTD — Subaru of Lakewood", type: "otd", date: "2026-02-11T09:20:00Z", stepNumber: 5 },
      { id: "doc-004-3", name: "Subaru All-Weather Package Details", type: "car_list", date: "2026-02-06T12:00:00Z" },
      { id: "doc-004-4", name: "Subaru Added Security Plans", type: "warranty", date: "2026-02-08T16:00:00Z" },
      { id: "doc-004-5", name: "Current Inventory — Outback Limited", type: "car_list", date: "2026-02-07T10:00:00Z" },
    ],
  },
};

// ---------------------------------------------------------------------------
// Extended chat messages for detail pages
// ---------------------------------------------------------------------------

const detailChatMessages: ChatMessage[] = [
  // neg-001: Toyota Camry — 8 messages
  {
    id: "detail-msg-001",
    negotiationId: "neg-001",
    sender: "ai",
    message: "Starting negotiation for the 2025 Toyota Camry SE at Toyota of Downtown. I've pulled comps from 127 recent sales in your area.",
    timestamp: "2026-02-08T10:30:00Z",
    status: "read",
  },
  {
    id: "detail-msg-002",
    negotiationId: "neg-001",
    sender: "ai",
    message: "I've sent our opening offer of **$28,500** — this targets the bottom quartile of recent transaction prices.",
    timestamp: "2026-02-09T11:15:00Z",
    status: "read",
  },
  {
    id: "detail-msg-003",
    negotiationId: "neg-001",
    sender: "user",
    message: "Sounds good, let's see what they say.",
    timestamp: "2026-02-09T11:30:00Z",
    status: "read",
  },
  {
    id: "detail-msg-004",
    negotiationId: "neg-001",
    sender: "ai",
    message: "Dealer countered at **$31,000**. They came down $1,450 from sticker. I'm going to push back — there's still room.",
    timestamp: "2026-02-10T14:15:00Z",
    status: "read",
  },
  {
    id: "detail-msg-005",
    negotiationId: "neg-001",
    sender: "user",
    message: "Try to get it below $30k OTD if possible. I'm flexible on color.",
    timestamp: "2026-02-10T14:30:00Z",
    status: "read",
  },
  {
    id: "detail-msg-006",
    negotiationId: "neg-001",
    sender: "ai",
    message: "Understood! I'll push for under **$30,000 OTD**. Sending a counter at $28,800 to create room for a final offer.",
    timestamp: "2026-02-11T09:00:00Z",
    status: "read",
  },
  {
    id: "detail-msg-007",
    negotiationId: "neg-001",
    sender: "ai",
    message: "The dealer came back with a formal OTD offer of **$29,875**. That's $2,575 below sticker — a solid deal! Would you like to accept, or should I counter for even less?",
    timestamp: "2026-02-12T14:30:00Z",
    status: "read",
  },
  {
    id: "detail-msg-008",
    negotiationId: "neg-001",
    sender: "user",
    message: "That's under $30k, nice work! Let me review the breakdown before deciding.",
    timestamp: "2026-02-12T14:45:00Z",
    status: "delivered",
  },

  // neg-002: Honda Accord — 6 messages
  {
    id: "detail-msg-009",
    negotiationId: "neg-002",
    sender: "ai",
    message: "Kicking off negotiation for the 2025 Honda Accord Sport at Honda World. Market average is **$32,400** — I'll aim well below.",
    timestamp: "2026-02-07T10:30:00Z",
    status: "read",
  },
  {
    id: "detail-msg-010",
    negotiationId: "neg-002",
    sender: "ai",
    message: "I've sent an opening offer of **$29,800**. This is aggressive but justified by high regional inventory.",
    timestamp: "2026-02-08T09:15:00Z",
    status: "read",
  },
  {
    id: "detail-msg-011",
    negotiationId: "neg-002",
    sender: "user",
    message: "Perfect, push hard. I'm in no rush.",
    timestamp: "2026-02-08T09:30:00Z",
    status: "read",
  },
  {
    id: "detail-msg-012",
    negotiationId: "neg-002",
    sender: "ai",
    message: "Honda World responded with an OTD offer of **$31,500**. I believe we can do better — I'm analyzing their doc fee.",
    timestamp: "2026-02-12T10:15:00Z",
    status: "read",
  },
  {
    id: "detail-msg-013",
    negotiationId: "neg-002",
    sender: "ai",
    message: "Their doc fee is $490, which is above average for the area ($350). I'm going to counter at **$30,200 OTD** citing this.",
    timestamp: "2026-02-12T10:30:00Z",
    status: "delivered",
  },
  {
    id: "detail-msg-014",
    negotiationId: "neg-002",
    sender: "user",
    message: "Good catch on the doc fee. Go for it!",
    timestamp: "2026-02-12T10:45:00Z",
    status: "sent",
  },

  // neg-003: Mazda CX-5 — 4 messages
  {
    id: "detail-msg-015",
    negotiationId: "neg-003",
    sender: "ai",
    message: "Starting negotiation for the 2025 Mazda CX-5 Turbo in Soul Red Crystal Metallic. Beautiful choice!",
    timestamp: "2026-02-09T10:30:00Z",
    status: "read",
  },
  {
    id: "detail-msg-016",
    negotiationId: "neg-003",
    sender: "user",
    message: "Thanks! I really want the Turbo in that color. What's a good target price?",
    timestamp: "2026-02-09T11:00:00Z",
    status: "read",
  },
  {
    id: "detail-msg-017",
    negotiationId: "neg-003",
    sender: "ai",
    message: "For the Turbo in Soul Red, the regional average is **$36,200 OTD**. I'll target **$34,500** as our opening — that's achievable based on 45 recent comps.",
    timestamp: "2026-02-09T11:15:00Z",
    status: "read",
  },
  {
    id: "detail-msg-018",
    negotiationId: "neg-003",
    sender: "ai",
    message: "I've sent our opening offer of **$34,500** to Mazda City Motors. Now we wait for their response. I'll update you as soon as I hear back.",
    timestamp: "2026-02-11T16:45:00Z",
    status: "read",
  },

  // neg-004: Subaru Outback — 6 messages
  {
    id: "detail-msg-019",
    negotiationId: "neg-004",
    sender: "ai",
    message: "Starting negotiation for the 2025 Subaru Outback Limited at Subaru of Lakewood. This is a well-equipped trim — let's find you a great deal.",
    timestamp: "2026-02-05T10:30:00Z",
    status: "read",
  },
  {
    id: "detail-msg-020",
    negotiationId: "neg-004",
    sender: "ai",
    message: "Opening offer of **$36,000** sent. The regional average for Outback Limited is $39,800 — we're going in strong.",
    timestamp: "2026-02-06T11:15:00Z",
    status: "read",
  },
  {
    id: "detail-msg-021",
    negotiationId: "neg-004",
    sender: "user",
    message: "Sounds aggressive. I like it! AWD is a must for me.",
    timestamp: "2026-02-06T11:30:00Z",
    status: "read",
  },
  {
    id: "detail-msg-022",
    negotiationId: "neg-004",
    sender: "ai",
    message: "Dealer countered at **$39,500**. They only came down $1,775 from sticker. I'm pushing back with data on competing Outback deals nearby.",
    timestamp: "2026-02-08T15:15:00Z",
    status: "read",
  },
  {
    id: "detail-msg-023",
    negotiationId: "neg-004",
    sender: "ai",
    message: "After sharing competitor pricing, Subaru of Lakewood has improved to **$38,200 OTD**. That's $3,075 off sticker. I think there's still $500-$1,000 of room to negotiate.",
    timestamp: "2026-02-11T09:20:00Z",
    status: "read",
  },
  {
    id: "detail-msg-024",
    negotiationId: "neg-004",
    sender: "user",
    message: "Good progress! Let's try to get closer to $37k if possible.",
    timestamp: "2026-02-11T09:45:00Z",
    status: "sent",
  },
];

// ---------------------------------------------------------------------------
// Lookup functions
// ---------------------------------------------------------------------------

/**
 * Gets the full detail data for a negotiation. Returns undefined for
 * negotiations that don't have extended data (neg-005 through neg-012).
 */
export function getNegotiationDetail(id: string): NegotiationDetail | undefined {
  return detailMap[id];
}

/**
 * Merges the base chatMessages (from db.ts) with the extended detail messages.
 * Detail messages take precedence so the detail page gets the richer conversation.
 */
export function getDetailChatMessages(negotiationId: string): ChatMessage[] {
  const baseMessages = getChatMessages(negotiationId);
  const extraMessages = detailChatMessages.filter(
    (m) => m.negotiationId === negotiationId
  );

  if (extraMessages.length === 0) return baseMessages;

  // Merge and deduplicate by id, preferring detail messages
  const idSet = new Set(extraMessages.map((m) => m.id));
  const merged = [
    ...extraMessages,
    ...baseMessages.filter((m) => !idSet.has(m.id)),
  ];

  // Sort chronologically
  merged.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  return merged;
}

/**
 * Returns all negotiation IDs that have full detail data.
 * Used by generateStaticParams to pre-render detail pages.
 */
export function getDetailNegotiationIds(): string[] {
  return Object.keys(detailMap);
}
