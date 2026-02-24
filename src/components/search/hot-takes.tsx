"use client";

import { useState, useCallback, useMemo } from "react";
import { useUser } from "@clerk/nextjs";
import {
  Flame,
  ThumbsUp,
  ThumbsDown,
  ChevronsUp,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Car,
  Shield,
  User,
  FileText,
  Truck,
  MapPin,
  Lock,
  Gauge,
  Unlock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useFeatureFlags } from "@/lib/stores/feature-flags";
import { useVehicleReactions } from "@/lib/stores/vehicle-reactions";
import { useAuthModal } from "@/lib/hooks/use-auth-modal";
import { useOTDCTAState } from "@/lib/hooks/use-otd-cta-state";
import { RequestOTDModal } from "@/components/otd/request-otd-modal";
import { MockStripeModal } from "@/components/otd/mock-stripe-modal";
import {
  CompactTransparencyBadge,
  getDealerTransparency,
} from "@/components/transparency-score";
import type { VehicleListing } from "@/types/listing";

// ─── Helpers ────────────────────────────────────────────────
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

function getMarketData(vehicle: VehicleListing) {
  const price = vehicle.price;
  const msrp = Math.round(price * 1.02);
  const invoicePrice = Math.round(price * 0.94);
  const targetDiscount = (((msrp - invoicePrice) / msrp) * 100).toFixed(1);
  const daysOnLot = 10 + Math.round((price % 100) / 3);
  const marketSupply = 25 + Math.round(price % 50);
  const activeListings = 80 + Math.round(price % 200);
  const recentlySold = 30 + Math.round(price % 30);
  const avgDaysToSell = 20 + Math.round(price % 15);

  const leverageScore =
    daysOnLot > 30 ? "strong" : daysOnLot > 18 ? "moderate" : "limited";
  const leverageConfig = {
    strong: { label: "Strong", color: "bg-green-500" },
    moderate: { label: "Moderate", color: "bg-yellow-500" },
    limited: { label: "Limited", color: "bg-orange-500" },
  } as const;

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

// ─── HotTakesButton (exported) ──────────────────────────────

interface HotTakesButtonProps {
  vehicles: VehicleListing[];
}

export function HotTakesButton({ vehicles }: HotTakesButtonProps) {
  const enabled = useFeatureFlags((s) => s.enableHotTakes);
  const [open, setOpen] = useState(false);

  if (!enabled || vehicles.length === 0) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="group relative inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-red-500 px-3 py-1 text-xs font-semibold text-white transition-shadow hover:shadow-md"
      >
        <Flame className="size-3.5" />
        Hot Takes
        <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-bold uppercase leading-none">
          Beta
        </span>
        <span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded bg-foreground px-2 py-1 text-[10px] font-medium text-background opacity-0 transition-opacity group-hover:opacity-100">
          The fastest way to like or dislike cars in your search results
        </span>
      </button>
      <HotTakesDialog
        vehicles={vehicles}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}

// ─── HotTakesDialog ─────────────────────────────────────────

interface HotTakesDialogProps {
  vehicles: VehicleListing[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type SwipeReaction = "liked" | "disliked" | "skipped";

function HotTakesDialog({
  vehicles,
  open,
  onOpenChange,
}: HotTakesDialogProps) {
  const { reactions } = useVehicleReactions();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [animatingDirection, setAnimatingDirection] = useState<
    "right" | "left" | "up" | null
  >(null);
  // Track reaction per card index for progress bar coloring
  const [swipeHistory, setSwipeHistory] = useState<SwipeReaction[]>([]);
  // Pending reaction to record when animation ends (avoids strict-mode double-fire)
  const [pendingReaction, setPendingReaction] = useState<SwipeReaction | null>(null);

  const unreactedVehicles = useMemo(
    () => vehicles.filter((v) => !reactions[v.id]),
    [vehicles, reactions]
  );

  const handleOpenChange = useCallback(
    (value: boolean) => {
      if (value) {
        setCurrentIndex(0);
        setAnimatingDirection(null);
        setSwipeHistory([]);
        setPendingReaction(null);
      }
      onOpenChange(value);
    },
    [onOpenChange]
  );

  const handleSwipe = useCallback((dir: "right" | "left" | "up") => {
    const reaction: SwipeReaction =
      dir === "right" ? "liked" : dir === "left" ? "disliked" : "skipped";
    setPendingReaction(reaction);
    setAnimatingDirection(dir);
  }, []);

  const handleAnimationEnd = useCallback(() => {
    setSwipeHistory((h) =>
      pendingReaction ? [...h, pendingReaction] : h
    );
    setPendingReaction(null);
    setAnimatingDirection(null);
    setCurrentIndex((i) => i + 1);
  }, [pendingReaction]);

  const done = currentIndex >= unreactedVehicles.length;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="flex max-h-[92dvh] w-[95vw] max-w-[1200px] sm:max-w-[1200px] flex-col gap-0 overflow-hidden p-0"
        showCloseButton
      >
        <DialogTitle className="sr-only">Hot Takes</DialogTitle>
        {done ? (
          <HotTakesEndState onClose={() => onOpenChange(false)} />
        ) : (
          <HotTakesCard
            key={currentIndex}
            vehicle={unreactedVehicles[currentIndex]}
            currentIndex={currentIndex}
            total={unreactedVehicles.length}
            swipeHistory={swipeHistory}
            animatingDirection={animatingDirection}
            onSwipe={handleSwipe}
            onAnimationEnd={handleAnimationEnd}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── HotTakesCard ───────────────────────────────────────────

interface HotTakesCardProps {
  vehicle: VehicleListing;
  currentIndex: number;
  total: number;
  swipeHistory: SwipeReaction[];
  animatingDirection: "right" | "left" | "up" | null;
  onSwipe: (dir: "right" | "left" | "up") => void;
  onAnimationEnd: () => void;
}

function HotTakesCard({
  vehicle,
  currentIndex,
  total,
  swipeHistory,
  animatingDirection,
  onSwipe,
  onAnimationEnd,
}: HotTakesCardProps) {
  const { isSignedIn } = useUser();
  const isPro = useFeatureFlags((s) => s.showProData);
  const { setReaction } = useVehicleReactions();
  const { openSignIn } = useAuthModal();
  const [photoIndex, setPhotoIndex] = useState(0);

  const market = getMarketData(vehicle);
  const transparency = getDealerTransparency(vehicle.dealer_name);

  const {
    ctaLabel: marketCtaLabel,
    requestModalOpen,
    stripeModalOpen,
    setRequestModalOpen,
    setStripeModalOpen,
    handleClick: handleMarketClick,
  } = useOTDCTAState(vehicle, vehicle.vin, "vdp", "market_insights");

  const photos =
    vehicle.photos.length > 0
      ? vehicle.photos
      : [vehicle.photo_url].filter(Boolean);
  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim]
    .filter(Boolean)
    .join(" ");

  const handleLike = useCallback(() => {
    if (!isSignedIn) {
      openSignIn();
      return;
    }
    setReaction(vehicle.id, "liked");
    onSwipe("right");
  }, [isSignedIn, openSignIn, setReaction, vehicle.id, onSwipe]);

  const handleDislike = useCallback(() => {
    if (!isSignedIn) {
      openSignIn();
      return;
    }
    setReaction(vehicle.id, "disliked");
    onSwipe("left");
  }, [isSignedIn, openSignIn, setReaction, vehicle.id, onSwipe]);

  const handleSkip = useCallback(() => {
    onSwipe("up");
  }, [onSwipe]);

  const SWIPE_CLASSES = {
    right: "animate-hot-takes-swipe-right",
    left: "animate-hot-takes-swipe-left",
    up: "animate-hot-takes-swipe-up",
  } as const;

  const animationClass = animatingDirection
    ? SWIPE_CLASSES[animatingDirection]
    : "animate-hot-takes-card-enter";

  const isAnimating = animatingDirection !== null;

  const badges = [
    vehicle.is_certified && { icon: Shield, label: "Certified" },
    vehicle.carfax_1_owner && { icon: User, label: "1-Owner" },
    vehicle.carfax_clean_title && { icon: FileText, label: "Clean Title" },
    vehicle.in_transit && { icon: Truck, label: "In Transit" },
  ].filter(Boolean) as { icon: typeof Shield; label: string }[];

  return (
    <>
      <div
        className={cn("flex flex-col", animationClass)}
        onAnimationEnd={animatingDirection ? onAnimationEnd : undefined}
      >
        {/* Progress bar — colored by reaction */}
        <div className="flex gap-0.5 px-5 pt-3 pb-3">
          {Array.from({ length: Math.min(total, 40) }, (_, i) => {
            const reaction = swipeHistory[i];
            const isCurrent = i === currentIndex;
            const colorClass = reaction === "liked"
              ? "bg-green-500"
              : reaction === "disliked"
              ? "bg-red-500"
              : reaction === "skipped"
              ? "bg-gray-400"
              : isCurrent
              ? "bg-primary"
              : "bg-muted";
            return (
              <div
                key={i}
                className={cn("h-1 flex-1 rounded-full transition-colors", colorClass)}
              />
            );
          })}
        </div>

        {/* ─── 2×2 Grid ─── */}
        <div className="grid grid-cols-2 gap-4 px-5 pb-5">
          {/* TL: Photo with action buttons */}
          <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-muted">
            {photos.length > 0 ? (
              <img
                src={photos[photoIndex]}
                alt={title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Car className="size-12 text-muted-foreground/40" />
              </div>
            )}
            {photos.length > 1 && (
              <>
                {/* Left edge nav */}
                <button
                  onClick={() =>
                    setPhotoIndex(
                      (i) => (i - 1 + photos.length) % photos.length
                    )
                  }
                  className="absolute left-0 top-0 bottom-0 w-14 flex items-center justify-center bg-gradient-to-r from-black/20 to-transparent opacity-0 hover:opacity-100 transition-opacity cursor-pointer group/nav"
                >
                  <ChevronLeft className="size-6 text-white drop-shadow-md group-hover/nav:scale-110 transition-transform" />
                </button>
                {/* Right edge nav */}
                <button
                  onClick={() =>
                    setPhotoIndex((i) => (i + 1) % photos.length)
                  }
                  className="absolute right-0 top-0 bottom-0 w-14 flex items-center justify-center bg-gradient-to-l from-black/20 to-transparent opacity-0 hover:opacity-100 transition-opacity cursor-pointer group/nav"
                >
                  <ChevronRight className="size-6 text-white drop-shadow-md group-hover/nav:scale-110 transition-transform" />
                </button>
                {/* Photo counter */}
                <span className="absolute top-2 right-2 rounded-full bg-black/50 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  {photoIndex + 1} / {photos.length}
                </span>
              </>
            )}
            {/* Action buttons overlay */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3">
              <button
                onClick={handleDislike}
                disabled={isAnimating}
                className="size-11 rounded-full bg-white/90 backdrop-blur border border-red-200 text-red-500 hover:bg-red-50 flex items-center justify-center shadow-lg transition-colors disabled:opacity-50"
              >
                <ThumbsDown className="size-5" />
              </button>
              <button
                onClick={handleSkip}
                disabled={isAnimating}
                className="size-9 rounded-full bg-white/90 backdrop-blur border border-gray-200 text-gray-400 hover:bg-gray-50 flex items-center justify-center shadow-lg transition-colors disabled:opacity-50"
              >
                <ChevronsUp className="size-4" />
              </button>
              <button
                onClick={handleLike}
                disabled={isAnimating}
                className="size-11 rounded-full bg-white/90 backdrop-blur border border-green-200 text-green-500 hover:bg-green-50 flex items-center justify-center shadow-lg transition-colors disabled:opacity-50"
              >
                <ThumbsUp className="size-5" />
              </button>
            </div>
          </div>

          {/* TR: Pricing & Dealer Info */}
          <div className="rounded-xl border p-4 flex flex-col gap-3">
            <h3 className="text-2xl font-bold leading-snug">{title}</h3>

            <div className="flex items-center gap-2 text-base text-muted-foreground">
              {vehicle.dealer_name && (
                <span className="font-medium text-foreground">
                  {vehicle.dealer_name}
                </span>
              )}
              {vehicle.city && vehicle.state && (
                <span className="flex items-center gap-1">
                  <MapPin className="size-3.5" />
                  {vehicle.city}, {vehicle.state}
                </span>
              )}
              <CompactTransparencyBadge
                score={transparency.score}
                grade={transparency.grade}
                size="sm"
              />
            </div>

            {vehicle.mileage > 0 && (
              <span className="text-base text-muted-foreground">
                {fmtMiles(vehicle.mileage)}
              </span>
            )}

            <div className="grid grid-cols-3 gap-2">
              <PriceCell label="MSRP" value={fmt(market.msrp)} />
              <PriceCell label="Invoice" value={fmt(market.invoicePrice)} />
              <PriceCell
                label="Seller's Price"
                value={fmt(market.sellerPrice)}
                highlight
              />
            </div>

            {badges.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {badges.map(({ icon: Icon, label }) => (
                  <Badge
                    key={label}
                    variant="secondary"
                    className="gap-1 text-sm"
                  >
                    <Icon className="size-3.5" /> {label}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* BL: Vehicle Overview */}
          <div className="rounded-xl border p-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
              Vehicle Overview
            </h4>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
              {vehicle.vin && <SpecRow label="VIN" value={vehicle.vin} />}
              {vehicle.mileage > 0 && (
                <SpecRow label="Mileage" value={fmtMiles(vehicle.mileage)} />
              )}
              {vehicle.exterior_color && (
                <SpecRow label="Exterior" value={vehicle.exterior_color} />
              )}
              {vehicle.interior_color && (
                <SpecRow label="Interior" value={vehicle.interior_color} />
              )}
              {vehicle.transmission && (
                <SpecRow label="Trans" value={vehicle.transmission} />
              )}
              {vehicle.drivetrain && (
                <SpecRow label="Drivetrain" value={vehicle.drivetrain} />
              )}
              {vehicle.engine && (
                <SpecRow label="Engine" value={vehicle.engine} />
              )}
              {vehicle.fuel_type && (
                <SpecRow label="Fuel" value={vehicle.fuel_type} />
              )}
              {vehicle.body_type && (
                <SpecRow label="Body" value={vehicle.body_type} />
              )}
              {vehicle.powertrain_type && (
                <SpecRow label="Powertrain" value={vehicle.powertrain_type} />
              )}
            </div>
          </div>

          {/* BR: Market Insights */}
          <div className="rounded-xl border p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Market Insights
              </h4>
              {!isPro && (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                  <Lock className="size-3" />
                  PRO
                </span>
              )}
            </div>

            {isPro ? (
              <ProInsights market={market} />
            ) : (
              <LockedInsights
                onUnlock={handleMarketClick}
                ctaLabel={marketCtaLabel}
              />
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <RequestOTDModal
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        vehicle={vehicle}
      />
      <MockStripeModal
        isOpen={stripeModalOpen}
        onClose={() => setStripeModalOpen(false)}
        vehicle={vehicle}
      />
    </>
  );
}

// ─── Pro Market Insights ────────────────────────────────────

function ProInsights({
  market,
}: {
  market: ReturnType<typeof getMarketData>;
}) {
  return (
    <div className="space-y-3">
      {/* Leverage pill */}
      <div className="flex items-center gap-2">
        <Gauge className="size-4 text-muted-foreground shrink-0" />
        <span className="text-base font-medium">Leverage:</span>
        <span
          className={`${market.leverage.color} text-white text-sm font-semibold px-2.5 py-1 rounded`}
        >
          {market.leverage.label}
        </span>
      </div>

      {/* Stats grid — 3 col for compact display */}
      <div className="grid grid-cols-3 gap-x-4 gap-y-2.5">
        <StatCell label="Target Discount" value={`${market.targetDiscount}%`} green />
        <StatCell label="Days on Lot" value={String(market.daysOnLot)} />
        <StatCell label="Market Supply" value={`${market.marketSupply} days`} />
        <StatCell label="Active Listings" value={String(market.activeListings)} />
        <StatCell label="Recently Sold" value={String(market.recentlySold)} />
        <StatCell label="Avg. Days to Sell" value={String(market.avgDaysToSell)} />
      </div>
    </div>
  );
}

// ─── Locked Market Insights ─────────────────────────────────

function LockedInsights({
  onUnlock,
  ctaLabel,
}: {
  onUnlock: () => void;
  ctaLabel: string;
}) {
  return (
    <div className="relative h-full flex flex-col">
      {/* Blurred preview background */}
      <div className="blur-sm pointer-events-none select-none flex-1">
        <div className="flex items-center gap-2 mb-2">
          <Gauge className="size-4 text-muted-foreground" />
          <span className="text-base font-medium">Leverage:</span>
          <span className="bg-green-500 text-white text-sm font-semibold px-2 py-0.5 rounded">
            Strong
          </span>
        </div>
        <div className="grid grid-cols-3 gap-x-3 gap-y-2">
          <StatCell label="Target Discount" value="8.2%" green />
          <StatCell label="Days on Lot" value="24" />
          <StatCell label="Market Supply" value="45 days" />
        </div>
      </div>

      {/* CTA overlay */}
      <div className="absolute inset-0 flex items-center justify-center bg-card/60 backdrop-blur-[1px] rounded-md">
        <button
          onClick={onUnlock}
          className="flex flex-col items-center gap-2 text-center cursor-pointer group"
        >
          <div className="size-12 bg-amber-100 rounded-full flex items-center justify-center group-hover:bg-amber-200 transition-colors">
            <Unlock className="size-6 text-amber-600" />
          </div>
          <div>
            <p className="text-base font-bold">Unlock Market Insights</p>
            <p className="text-sm text-muted-foreground">
              OTD pricing, leverage & negotiation data
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────

function PriceCell({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border p-2.5",
        highlight ? "bg-primary/5 border-primary/20" : "bg-muted/30"
      )}
    >
      <p className="text-sm text-muted-foreground leading-none mb-1">
        {label}
      </p>
      <p
        className={cn(
          "text-lg font-bold leading-tight",
          highlight && "text-primary"
        )}
      >
        {value}
      </p>
    </div>
  );
}

function StatCell({
  label,
  value,
  green,
}: {
  label: string;
  value: string;
  green?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground leading-none mb-0.5">
        {label}
      </p>
      <p
        className={cn(
          "text-lg font-bold leading-tight",
          green && "text-green-600"
        )}
      >
        {value}
      </p>
    </div>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-base leading-snug">
      <span className="text-muted-foreground">{label}: </span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

// ─── End State ──────────────────────────────────────────────

function HotTakesEndState({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <CheckCircle className="size-16 text-green-500" />
      <h3 className="text-xl font-bold">You&apos;ve seen them all!</h3>
      <p className="text-sm text-muted-foreground">
        Adjust your filters to discover more vehicles.
      </p>
      <Button onClick={onClose}>Back to Results</Button>
    </div>
  );
}
