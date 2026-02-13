/**
 * otd.ts — Type definitions for OTD (Out-The-Door) negotiations
 * Re-exports from lib for convenience in components
 */

export type {
  NegotiationStatus,
  Negotiation,
  ChatMessage,
  Statistics,
  BestOffer,
  UserSubscription,
} from "@/lib/otd/db";

export type {
  OTDBreakdown,
  PriceHistoryStep,
  DailyRecap,
  DealerDocument,
  DealerContact,
  NegotiationDetail,
  AcceptedOfferState,
  ContactFormData,
} from "@/lib/otd/detail-db";
