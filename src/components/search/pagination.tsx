"use client";

import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  found?: number;
  perPage?: number;
}

export function Pagination({ page, totalPages, onPageChange, found, perPage = 24 }: PaginationProps) {
  if (totalPages <= 1) return null;

  const start = (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, found ?? page * perPage);

  return (
    <div className="flex flex-col items-center gap-2 pt-6">
      {found !== undefined && (
        <p className="text-xs text-muted-foreground">
          Showing{" "}
          <span className="font-medium text-foreground">
            {new Intl.NumberFormat("en-US").format(start)}&ndash;{new Intl.NumberFormat("en-US").format(end)}
          </span>{" "}
          of{" "}
          <span className="font-medium text-foreground">
            {new Intl.NumberFormat("en-US").format(found)}
          </span>
        </p>
      )}
      <div className="flex items-center justify-center gap-4">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" />
          Previous
        </Button>

        <span className="text-sm text-muted-foreground">
          Page{" "}
          <span className="font-medium text-foreground">{page}</span>{" "}
          of{" "}
          <span className="font-medium text-foreground">{totalPages}</span>
        </span>

        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
