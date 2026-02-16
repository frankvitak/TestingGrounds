import { notFound } from "next/navigation";
import { VDPClient } from "./vdp-client";
import { MOCK_VEHICLES } from "@/lib/search/mock-listings";

export default async function VDPPage({
  params,
}: {
  params: Promise<{ condition: string; id: string }>;
}) {
  const { condition, id } = await params;

  const vehicle = MOCK_VEHICLES.find((v) => v.id === id);

  if (!vehicle) {
    notFound();
  }

  return <VDPClient vehicle={vehicle} />;
}
