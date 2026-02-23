"use client";

import { useState, useCallback, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Info,
  Lock,
  Gauge,
  Check,
  Unlock,
  MapPin,
  Phone,
  ExternalLink,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RequestOTDModal } from "@/components/otd/request-otd-modal";
import { MockStripeModal } from "@/components/otd/mock-stripe-modal";
import { useOTDCTAState } from "@/lib/hooks/use-otd-cta-state";
import { useFeatureFlags } from "@/lib/stores/feature-flags";
import { SimilarDealerCars } from "@/components/vdp/SimilarDealerCars";
import { ReactionButtons } from "@/components/search/reaction-buttons";
import type { VehicleListing } from "@/types/listing";

// ─── Mock market data derived from vehicle price ────────────────────
function getMarketData(vehicle: VehicleListing) {
  const price = vehicle.price;
  const msrp = Math.round(price * 1.02); // slightly above seller
  const invoicePrice = Math.round(price * 0.94);
  const targetDiscount = (((msrp - invoicePrice) / msrp) * 100).toFixed(1);
  const daysOnLot = 10 + Math.round((price % 100) / 3);
  const marketSupply = 25 + Math.round((price % 50));
  const activeListings = 80 + Math.round((price % 200));
  const recentlySold = 30 + Math.round((price % 30));
  const avgDaysToSell = 20 + Math.round((price % 15));

  // Leverage: high price + low days = limited; low price + high days = strong
  const leverageScore = daysOnLot > 30 ? "strong" : daysOnLot > 18 ? "moderate" : "limited";
  const leverageConfig = {
    strong: {
      label: "Strong Leverage",
      color: "bg-green-500",
      bg: "bg-green-50 border-green-200",
      text: "This vehicle has been sitting — you have strong negotiation power.",
    },
    moderate: {
      label: "Moderate Leverage",
      color: "bg-yellow-500",
      bg: "bg-yellow-50 border-yellow-200",
      text: "Average demand. There's room for negotiation on this vehicle.",
    },
    limited: {
      label: "Limited Leverage",
      color: "bg-orange-500",
      bg: "bg-orange-50 border-orange-200",
      text: "This model is in high demand with limited inventory. Expect minimal dealer flexibility.",
    },
  };

  return {
    msrp,
    sellerPrice: price,
    invoicePrice,
    targetDiscount,
    daysOnLot,
    marketSupply,
    activeListings,
    recentlySold,
    avgDaysToSell,
    leverage: leverageConfig[leverageScore],
  };
}

// ─── Helpers ────────────────────────────────────────────────────────
function fmt(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function fmtMiles(n: number) {
  return `${new Intl.NumberFormat("en-US").format(n)} mi`;
}

// ─── Main Component ─────────────────────────────────────────────────
interface VDPClientProps {
  vehicle: VehicleListing;
}

export function VDPClient({ vehicle }: VDPClientProps) {
  const title = `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`;
  const images = vehicle.photos?.length ? vehicle.photos : [vehicle.photo_url];
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [prevImageIndex, setPrevImageIndex] = useState<number | null>(null);
  const [flipDirection, setFlipDirection] = useState<"next" | "prev">("next");
  const [isFlipping, setIsFlipping] = useState(false);
  const flipTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const isPro = useFeatureFlags((s) => s.showProData);
  const enableLikeDislike = useFeatureFlags((s) => s.enableLikeDislike);
  const market = getMarketData(vehicle);

  // OTD cell CTA (pricing row)
  const {
    state: ctaState,
    ctaLabel: otdCellCtaLabel,
    bestOTD,
    negotiationId,
    requestModalOpen: otdCellRequestModalOpen,
    stripeModalOpen: otdCellStripeModalOpen,
    setRequestModalOpen: setOtdCellRequestModalOpen,
    setStripeModalOpen: setOtdCellStripeModalOpen,
    handleClick: handleOtdCellClick,
  } = useOTDCTAState(vehicle, vehicle.vin, "vdp", "verified_otd");

  // Market Insights CTA
  const {
    ctaLabel: marketCtaLabel,
    requestModalOpen: marketRequestModalOpen,
    stripeModalOpen: marketStripeModalOpen,
    setRequestModalOpen: setMarketRequestModalOpen,
    setStripeModalOpen: setMarketStripeModalOpen,
    handleClick: handleMarketClick,
  } = useOTDCTAState(vehicle, vehicle.vin, "vdp", "market_insights");

  const flipTo = useCallback((nextIdx: number, dir: "next" | "prev") => {
    if (isFlipping) return;
    setPrevImageIndex(currentImageIndex);
    setCurrentImageIndex(nextIdx);
    setFlipDirection(dir);
    setIsFlipping(true);
    clearTimeout(flipTimeout.current);
    flipTimeout.current = setTimeout(() => {
      setIsFlipping(false);
      setPrevImageIndex(null);
    }, 1000);
  }, [currentImageIndex, isFlipping]);

  const prevImage = () =>
    flipTo(currentImageIndex === 0 ? images.length - 1 : currentImageIndex - 1, "prev");
  const nextImage = () =>
    flipTo(currentImageIndex === images.length - 1 ? 0 : currentImageIndex + 1, "next");

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to listings
          </Link>
          <span className="text-sm font-medium truncate max-w-xs">
            {vehicle.year} {vehicle.make} {vehicle.model}
          </span>
          <div className="w-20" />
        </div>
      </div>

      <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-6 gap-y-6">

          {/* ─── Row 1 Left: Title + Dealer Info + Transparency ─── */}
          <div className="lg:col-span-1 flex flex-col justify-end">
            <h1 className="text-3xl font-bold tracking-tight mb-2 whitespace-nowrap">
              {vehicle.year} {vehicle.make} {vehicle.model} {vehicle.trim}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground mb-1">
              <span className="font-medium text-foreground">{vehicle.dealer_name}</span>
              {(vehicle.city || vehicle.dealer_location) && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {vehicle.city && vehicle.state ? `${vehicle.city}, ${vehicle.state}` : vehicle.dealer_location}
                </span>
              )}
              {vehicle.distance !== undefined && (
                <span>{vehicle.distance} mi away</span>
              )}
            </div>
            <div className="flex items-center gap-4">
              <TransparencyBadge score={82} grade="B" />
              <div className="flex flex-col gap-0.5">
                <a
                  href="#"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  View Dealer
                </a>
                <a
                  href="tel:+15551234567"
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <Phone className="w-3 h-3" />
                  (555) 123-4567
                </a>
              </div>
            </div>
          </div>

          {/* ─── Row 1 Right: Pricing Row ─── */}
          <div className="lg:col-span-2 flex items-end">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
              <DataCard label="MSRP" value={fmt(market.msrp)} />
              <DataCard label="Invoice Price" value={fmt(market.invoicePrice)} hasInfo />
              <DataCard label="Seller's Price" value={fmt(market.sellerPrice)} />
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-[11px] text-muted-foreground mb-1">Verified OTD</p>
                {isPro && ctaState === "pro-has-otd" && bestOTD ? (
                  <Link href={`/otd/${negotiationId}?from=${encodeURIComponent(`/vehicles/${vehicle.condition || "new"}/${vehicle.id}`)}`} className="hover:opacity-80 transition-opacity">
                    <p className="text-lg font-bold text-green-600">{fmt(bestOTD)}</p>
                  </Link>
                ) : isPro && ctaState === "pro-pending" && negotiationId ? (
                  <Link href={`/otd/${negotiationId}?from=${encodeURIComponent(`/vehicles/${vehicle.condition || "new"}/${vehicle.id}`)}`} className="flex items-center gap-2 mt-1 hover:opacity-80 transition-opacity">
                    <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs font-semibold text-primary">Getting OTD</p>
                  </Link>
                ) : isPro && ctaState === "pro-pending" ? (
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs font-semibold text-primary">Getting OTD</p>
                  </div>
                ) : (
                  <button
                    onClick={handleOtdCellClick}
                    className="mt-1 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-1.5 px-3 rounded transition-colors cursor-pointer"
                  >
                    {otdCellCtaLabel}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ─── Left: Vehicle Overview + Similar Cars ─── */}
          <div className="lg:col-span-1">
            <div className="flex flex-col gap-4">
              <div className="rounded-xl border bg-card px-4 py-3">
                <h2 className="text-sm font-bold mb-2">Vehicle Overview</h2>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                  <SpecRow label="VIN" value={vehicle.vin} />
                  <SpecRow label="Mileage" value={fmtMiles(vehicle.mileage)} />
                  <SpecRow label="Exterior" value={vehicle.exterior_color} />
                  <SpecRow label="Interior" value={vehicle.interior_color} />
                  <SpecRow label="Transmission" value={vehicle.transmission} />
                  <SpecRow label="Drivetrain" value={vehicle.drivetrain} />
                  <SpecRow label="Engine" value={vehicle.engine} />
                  <SpecRow label="Fuel Type" value={vehicle.fuel_type} />
                  <SpecRow label="Body Type" value={vehicle.body_type} />
                  <SpecRow label="Powertrain" value={vehicle.powertrain_type} />
                </div>
              </div>

              <SimilarDealerCars
                make={vehicle.make}
                model={vehicle.model}
                condition={vehicle.condition || "new"}
                currentDealerName={vehicle.dealer_name}
                currentVehicleId={vehicle.id}
                maxCards={10}
                compact
              />
            </div>
          </div>

          {/* ─── Right: Image + Market Insights (independent stack) ─── */}
          <div className="lg:col-span-2">
            <div className="flex flex-col gap-6">
              {/* Image Carousel with Slide Animation */}
              <div className="rounded-xl border bg-card overflow-hidden">
                <div
                  className="relative bg-muted cursor-pointer overflow-hidden"
                  style={{ height: "400px" }}
                  onClick={() => !isFlipping && setLightboxOpen(true)}
                >
                  {/* Previous image (slides out) */}
                  {isFlipping && prevImageIndex !== null && (
                    <div
                      className="absolute inset-0 transition-transform duration-1000 ease-in-out"
                      style={{
                        transform: flipDirection === "next" ? "translateX(-100%)" : "translateX(100%)",
                      }}
                    >
                      <img
                        src={images[prevImageIndex]}
                        alt={title}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}

                  {/* Current image (slides in) */}
                  <div
                    className="absolute inset-0 transition-transform duration-1000 ease-in-out"
                    style={{
                      transform: isFlipping ? "translateX(0)" :
                        prevImageIndex !== null ? "translateX(0)" : undefined,
                    }}
                    ref={(el) => {
                      // Force the entering image to start off-screen before animating
                      if (el && isFlipping) {
                        el.style.transform = flipDirection === "next" ? "translateX(100%)" : "translateX(-100%)";
                        requestAnimationFrame(() => {
                          requestAnimationFrame(() => {
                            el.style.transform = "translateX(0)";
                          });
                        });
                      }
                    }}
                  >
                    <img
                      src={images[currentImageIndex]}
                      alt={title}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  {enableLikeDislike && <ReactionButtons vehicleId={vehicle.id} position="top-left" />}

                  <div className="absolute bottom-3 right-3 bg-black/70 text-white px-3 py-1 rounded-lg text-xs font-medium z-10">
                    {currentImageIndex + 1} / {images.length}
                  </div>
                  {images.length > 1 && (
                    <>
                      <button
                        onClick={(e) => { e.stopPropagation(); prevImage(); }}
                        className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-2 rounded-full shadow-lg transition-colors cursor-pointer z-10"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); nextImage(); }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-2 rounded-full shadow-lg transition-colors cursor-pointer z-10"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Market Insights */}
            <div className="rounded-xl border bg-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold">Market Insights</h2>
                {!isPro && (
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded">
                    <Lock className="w-3 h-3" />
                    PRO
                  </span>
                )}
              </div>

              {isPro ? (
                <ProMarketInsights
                  market={market}
                  ctaState={ctaState}
                  bestOTD={bestOTD}
                  onGetOTD={handleMarketClick}
                  ctaLabel={marketCtaLabel}
                />
              ) : (
                <LockedMarketInsights onUnlock={handleMarketClick} ctaLabel={marketCtaLabel} />
              )}
            </div>
            </div>
          </div>

        </div>
      </div>

      {/* Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 text-white/80 hover:text-white text-2xl font-bold cursor-pointer"
          >
            ✕
          </button>
          <img
            src={images[currentImageIndex]}
            alt={title}
            className="max-h-[90vh] max-w-[90vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prevImage(); }}
                className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 p-3 rounded-full transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-8 h-8 text-white" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextImage(); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 p-3 rounded-full transition-colors cursor-pointer"
              >
                <ChevronRight className="w-8 h-8 text-white" />
              </button>
            </>
          )}
          <div className="absolute bottom-6 text-white/80 text-sm">
            {currentImageIndex + 1} / {images.length}
          </div>
        </div>
      )}

      {/* Modals */}
      {vehicle && (
        <>
          <RequestOTDModal
            isOpen={otdCellRequestModalOpen || marketRequestModalOpen}
            onClose={() => { setOtdCellRequestModalOpen(false); setMarketRequestModalOpen(false); }}
            vehicle={vehicle}
          />
          <MockStripeModal
            isOpen={otdCellStripeModalOpen || marketStripeModalOpen}
            onClose={() => { setOtdCellStripeModalOpen(false); setMarketStripeModalOpen(false); }}
            vehicle={vehicle}
          />
        </>
      )}
    </div>
  );
}

// ─── Sub-Components ─────────────────────────────────────────────────

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] text-muted-foreground mb-0.5">{label}</p>
      <p className="text-sm font-semibold">{value}</p>
    </div>
  );
}

function TransparencyBadge({ score, grade }: { score: number; grade: string }) {
  const config =
    grade === "A" ? { shield: "text-green-600", letter: "text-green-950" } :
    grade === "B" ? { shield: "text-blue-500", letter: "text-blue-950" } :
    grade === "C" ? { shield: "text-yellow-500", letter: "text-yellow-950" } :
    { shield: "text-orange-500", letter: "text-orange-950" };

  return (
    <div className="inline-flex items-center gap-2.5 rounded-lg border bg-muted/40 px-3 py-2">
      <div className="relative flex items-center justify-center w-10 h-10">
        <Shield className={`w-10 h-10 ${config.shield} fill-current`} />
        <span className={`absolute text-sm font-black ${config.letter}`} style={{ marginTop: '2px' }}>
          {grade}
        </span>
      </div>
      <div className="leading-none">
        <p className="text-[10px] text-muted-foreground">Transparency</p>
        <p className="text-sm font-bold">{score}/100</p>
      </div>
    </div>
  );
}

function ProMarketInsights({
  market,
  ctaState,
  bestOTD,
  onGetOTD,
  ctaLabel,
}: {
  market: ReturnType<typeof getMarketData>;
  ctaState: string;
  bestOTD: number | undefined;
  onGetOTD: () => void;
  ctaLabel: string;
}) {
  return (
    <div className="space-y-4">
      {/* Negotiation Position */}
      <div className={`rounded-lg border p-4 ${market.leverage.bg}`}>
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-2">
            <Gauge className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold mb-1">Your Negotiation Position</h3>
              <p className="text-xs text-muted-foreground">{market.leverage.text}</p>
            </div>
          </div>
          <span
            className={`${market.leverage.color} text-white text-[10px] font-semibold px-2 py-1 rounded whitespace-nowrap ml-2`}
          >
            {market.leverage.label}
          </span>
        </div>
      </div>

      {/* Market Data Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <DataCard label="Target Discount" value={`${market.targetDiscount}%`} green />
        <DataCard label="Days on Lot" value={String(market.daysOnLot)} />
        <DataCard label="Market Supply" value={`${market.marketSupply} days`} />
        <DataCard label="Active Listings" value={String(market.activeListings)} />
        <DataCard label="Recently Sold" value={String(market.recentlySold)} />
        <DataCard label="Avg. Days to Sell" value={String(market.avgDaysToSell)} />
      </div>

      {/* CTA */}
      {ctaState === "pro-none" && (
        <Button onClick={onGetOTD} className="w-full cursor-pointer">
          {ctaLabel}
        </Button>
      )}
      {ctaState === "pro-has-otd" && (
        <Button onClick={onGetOTD} className="w-full bg-green-600 hover:bg-green-700 cursor-pointer">
          View Full Deal Details
        </Button>
      )}
    </div>
  );
}

function LockedMarketInsights({ onUnlock, ctaLabel }: { onUnlock: () => void; ctaLabel: string }) {
  return (
    <div className="relative">
      {/* Blurred preview */}
      <div className="blur-sm pointer-events-none select-none">
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-4">
          <div className="flex items-start gap-2">
            <Gauge className="w-5 h-5 text-orange-600 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold mb-1">Your Negotiation Position</h3>
              <p className="text-xs text-muted-foreground">
                This model is in high demand with limited inventory.
              </p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DataCard label="Target Discount" value="10.6%" green />
          <DataCard label="Days on Lot" value="15" />
          <DataCard label="Market Supply" value="32 days" />
          <DataCard label="Active Listings" value="127" />
        </div>
      </div>

      {/* Overlay CTA */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="bg-card rounded-xl shadow-xl border p-8 max-w-md text-center">
          <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Unlock className="w-7 h-7 text-amber-600" />
          </div>
          <h3 className="text-xl font-bold mb-5">Unlock Verified OTD Price</h3>

          <div className="space-y-3 mb-5 text-left">
            <ValueProp text="No spam calls for weeks" sub="Get your price without dealer harassment" />
            <ValueProp text="No hidden fees at the end" sub="Know exactly what you'll pay before you go" />
            <ValueProp text="No hours of back and forth" sub="AI negotiates the best deal for you" />
          </div>

          <div className="border-t pt-3 mb-4">
            <p className="text-xs text-muted-foreground">
              Plus: Market Insights & AI Strategy
            </p>
          </div>

          <Button onClick={onUnlock} className="w-full cursor-pointer">
            {ctaLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

function DataCard({
  label,
  value,
  hasInfo,
  green,
}: {
  label: string;
  value: string;
  hasInfo?: boolean;
  green?: boolean;
}) {
  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <div className="flex items-center gap-1 mb-1">
        <p className="text-[11px] text-muted-foreground">{label}</p>
        {hasInfo && <Info className="w-3 h-3 text-muted-foreground/50" />}
      </div>
      <p className={`text-lg font-bold ${green ? "text-green-600" : ""}`}>{value}</p>
    </div>
  );
}

function ValueProp({ text, sub }: { text: string; sub: string }) {
  return (
    <div className="flex items-start gap-3">
      <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
      <div>
        <p className="font-semibold text-sm">{text}</p>
        <p className="text-xs text-muted-foreground">{sub}</p>
      </div>
    </div>
  );
}
