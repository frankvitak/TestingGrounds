/**
 * VehicleHero — Single vehicle image with favorite/share overlay buttons.
 * Compact 4/3 aspect ratio, no gallery or lightbox.
 */
"use client";

import { useState } from "react";
import { Heart, Share2 } from "lucide-react";

interface VehicleHeroProps {
  images: string[];
  vehicleTitle: string;
}

export default function VehicleHero({ images, vehicleTitle }: VehicleHeroProps) {
  const [isFavorited, setIsFavorited] = useState(false);
  const currentImage = images[0];

  return (
    <div>
      {/* Vehicle title above image */}
      <p className="mb-2 text-base font-bold text-[var(--foreground)]">
        {vehicleTitle}
      </p>

      <div className="relative group">
        <div className="relative w-full aspect-[4/3] bg-[var(--muted)] rounded-xl overflow-hidden">
          <img
            src={currentImage}
            alt={vehicleTitle}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Overlay action buttons */}
        <div className="absolute top-3 right-3 flex gap-2">
          <button
            onClick={() => setIsFavorited(!isFavorited)}
            className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm transition-colors ${
              isFavorited
                ? "bg-red-500 text-white"
                : "bg-black/40 text-white hover:bg-black/60"
            }`}
            title={isFavorited ? "Remove from favorites" : "Add to favorites"}
          >
            <Heart className={`h-4 w-4 ${isFavorited ? "fill-current" : ""}`} />
          </button>
          <button
            onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              alert("Link copied to clipboard!");
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 backdrop-blur-sm transition-colors"
            title="Share this vehicle"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
