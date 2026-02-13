import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function VehicleNotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
      <SearchX className="mb-4 size-16 text-muted-foreground/40" />
      <h1 className="text-2xl font-bold">Vehicle Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        This vehicle may no longer be available, or the link may be incorrect.
        Try searching for similar vehicles.
      </p>
      <Button asChild className="mt-6">
        <Link href="/">Back to Search</Link>
      </Button>
    </div>
  );
}
