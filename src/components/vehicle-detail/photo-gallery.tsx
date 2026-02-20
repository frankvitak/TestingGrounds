"use client";

import { useState, useCallback } from "react";
import { Car, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFeatureFlags } from "@/lib/stores/feature-flags";
import { ReactionButtons } from "@/components/search/reaction-buttons";

interface PhotoGalleryProps {
  photos: string[];
  alt: string;
  vehicleId: string;
}

export function PhotoGallery({ photos, alt, vehicleId }: PhotoGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [heroFailed, setHeroFailed] = useState(false);
  const enableLikeDislike = useFeatureFlags((s) => s.enableLikeDislike);

  const hasPhotos = photos.length > 0;
  const total = photos.length;

  const goTo = useCallback(
    (index: number) => {
      setSelectedIndex(index);
      setHeroFailed(false);
    },
    [],
  );

  const goPrev = useCallback(() => {
    goTo(selectedIndex > 0 ? selectedIndex - 1 : total - 1);
  }, [selectedIndex, total, goTo]);

  const goNext = useCallback(() => {
    goTo(selectedIndex < total - 1 ? selectedIndex + 1 : 0);
  }, [selectedIndex, total, goTo]);

  if (!hasPhotos) {
    return (
      <div className="flex aspect-[16/9] items-center justify-center rounded-2xl bg-muted">
        <Car className="size-16 text-muted-foreground/40" />
      </div>
    );
  }

  return (
    <div>
      {/* Hero image */}
      <div className="relative overflow-hidden rounded-2xl bg-muted">
        {enableLikeDislike && <ReactionButtons vehicleId={vehicleId} position="top-left" />}
        <div className="aspect-[16/9]">
          {heroFailed ? (
            <div className="flex h-full w-full items-center justify-center">
              <Car className="size-16 text-muted-foreground/40" />
            </div>
          ) : (
            <img
              src={photos[selectedIndex]}
              alt={`${alt} - Photo ${selectedIndex + 1}`}
              className="h-full w-full object-cover"
              onError={() => setHeroFailed(true)}
            />
          )}
        </div>

        {/* Navigation arrows */}
        {total > 1 && (
          <>
            <button
              onClick={goPrev}
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white transition-colors hover:bg-black/70"
              aria-label="Previous photo"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              onClick={goNext}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white transition-colors hover:bg-black/70"
              aria-label="Next photo"
            >
              <ChevronRight className="size-5" />
            </button>
          </>
        )}

        {/* Image counter badge */}
        {total > 1 && (
          <div className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
            {selectedIndex + 1} / {total}
          </div>
        )}
      </div>

      {/* Thumbnail strip */}
      {total > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {photos.map((photo, index) => (
            <button
              key={index}
              onClick={() => goTo(index)}
              className={cn(
                "relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-20",
                index === selectedIndex
                  ? "ring-2 ring-primary ring-offset-2"
                  : "opacity-70 hover:opacity-100",
              )}
              aria-label={`View photo ${index + 1}`}
            >
              <img
                src={photo}
                alt={`${alt} - Thumbnail ${index + 1}`}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
