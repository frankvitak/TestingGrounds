"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Car, MapPin, Shield } from "lucide-react";
import type { VehicleListing } from "@/types/listing";
import { useUser } from "@clerk/nextjs";
import { useVehicleReactions } from "@/lib/stores/vehicle-reactions";
import { useVehicleReactionsQuery } from "@/lib/hooks/use-vehicle-reactions";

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

interface SimilarDealerCarsProps {
  make: string;
  model: string;
  condition: string;
  currentDealerName: string;
  currentVehicleId: string;
  /** Max cards to show (default 6) */
  maxCards?: number;
  /** Compact 2×2 layout for sidebar placement */
  compact?: boolean;
}

interface DealerPick {
  vehicle: VehicleListing;
  transparencyScore: number;
  transparencyGrade: string;
}

/** Deterministic transparency score from dealer name */
function getDealerTransparency(dealerName: string): { score: number; grade: string } {
  let hash = 0;
  for (let i = 0; i < dealerName.length; i++) {
    hash = ((hash << 5) - hash + dealerName.charCodeAt(i)) | 0;
  }
  const score = 65 + Math.abs(hash % 30); // 65-94
  const grade = score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : "D";
  return { score, grade };
}

export function SimilarDealerCars({
  make,
  model,
  condition,
  currentDealerName,
  currentVehicleId,
  maxCards = 6,
  compact = false,
}: SimilarDealerCarsProps) {
  const [picks, setPicks] = useState<DealerPick[]>([]);
  const [loading, setLoading] = useState(true);
  const { isSignedIn } = useUser();
  useVehicleReactionsQuery();
  const reactions = useVehicleReactions((s) => s.reactions);

  useEffect(() => {
    const params = new URLSearchParams({
      make,
      model,
      per_page: "50",
      page: "1",
      useMockData: "true",
    });

    fetch(`/api/search?${params}`)
      .then((r) => r.json())
      .then((data) => {
        const hits: VehicleListing[] = data.hits ?? [];

        // Filter out current dealer and current vehicle
        const others = hits.filter(
          (v) => v.dealer_name !== currentDealerName && v.id !== currentVehicleId
        );

        // Group by dealer, pick lowest price per dealer
        const byDealer = new Map<string, VehicleListing>();
        for (const v of others) {
          const existing = byDealer.get(v.dealer_name);
          if (!existing || v.price < existing.price) {
            byDealer.set(v.dealer_name, v);
          }
        }

        // Build picks with transparency scores, sort by score desc
        const dealerPicks: DealerPick[] = Array.from(byDealer.values())
          .map((vehicle) => {
            const { score, grade } = getDealerTransparency(vehicle.dealer_name);
            return { vehicle, transparencyScore: score, transparencyGrade: grade };
          })
          .sort((a, b) => b.transparencyScore - a.transparencyScore)
          .slice(0, maxCards);

        setPicks(dealerPicks);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [make, model, condition, currentDealerName, currentVehicleId, maxCards]);

  const gridClass = compact
    ? "grid grid-cols-2 gap-3"
    : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3";

  const skeletonCount = compact ? 4 : 6;

  if (loading) {
    return (
      <div>
        <h2 className="text-lg font-bold mb-3">Similar Cars at Other Dealers</h2>
        <div className={gridClass}>
          {Array.from({ length: skeletonCount }).map((_, i) => (
            <div key={i} className="rounded-xl border bg-card animate-pulse">
              <div className="aspect-[16/10] bg-muted rounded-t-xl" />
              <div className="p-2.5 space-y-2">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Hide vehicles the user has already reacted to (only when signed in)
  const filteredPicks = isSignedIn
    ? picks.filter((p) => !reactions[p.vehicle.id])
    : picks;

  if (filteredPicks.length === 0) return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold">Similar Cars at Other Dealers</h2>
      </div>
      <div className={gridClass}>
        {filteredPicks.map(({ vehicle, transparencyScore, transparencyGrade }) => (
          <SimilarCard
            key={vehicle.id}
            vehicle={vehicle}
            condition={vehicle.condition || condition}
            score={transparencyScore}
            grade={transparencyGrade}
          />
        ))}
      </div>
    </div>
  );
}

function SimilarCard({
  vehicle,
  condition,
  score,
  grade,
}: {
  vehicle: VehicleListing;
  condition: string;
  score: number;
  grade: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showFallback = !vehicle.photo_url || imgFailed;

  const gradeConfig =
    grade === "A" ? { shield: "text-green-600", letter: "text-green-950" } :
    grade === "B" ? { shield: "text-blue-500", letter: "text-blue-950" } :
    grade === "C" ? { shield: "text-yellow-500", letter: "text-yellow-950" } :
    { shield: "text-orange-500", letter: "text-orange-950" };

  return (
    <Link
      href={`/vehicles/${condition}/${vehicle.id}`}
      className="group flex flex-col rounded-xl border bg-card overflow-hidden transition-all hover:border-primary hover:shadow-md"
    >
      {/* Image */}
      <div className="relative aspect-[16/10] bg-muted overflow-hidden">
        {showFallback ? (
          <div className="flex h-full w-full items-center justify-center">
            <Car className="size-8 text-muted-foreground/40" />
          </div>
        ) : (
          <img
            src={vehicle.photo_url}
            alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        )}
      </div>

      {/* Content */}
      <div className="p-2.5 flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-1">
          <span className="text-sm font-bold text-primary">{fmt(vehicle.price)}</span>
          {vehicle.mileage > 0 && (
            <span className="text-[10px] text-muted-foreground">{fmtMiles(vehicle.mileage)}</span>
          )}
        </div>

        <p className="text-xs font-semibold leading-tight line-clamp-1">
          {vehicle.year} {vehicle.trim}
        </p>

        {/* Dealer + Transparency */}
        <div className="flex items-center justify-between gap-1">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-medium text-foreground truncate">{vehicle.dealer_name}</p>
            {vehicle.city && vehicle.state && (
              <p className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                <MapPin className="size-2.5 shrink-0" />
                {vehicle.city}, {vehicle.state}
              </p>
            )}
          </div>
          <div className="relative flex items-center justify-center w-7 h-7 shrink-0">
            <Shield className={`w-7 h-7 ${gradeConfig.shield} fill-current`} />
            <span className={`absolute text-[9px] font-black ${gradeConfig.letter}`} style={{ marginTop: '1px' }}>
              {grade}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
