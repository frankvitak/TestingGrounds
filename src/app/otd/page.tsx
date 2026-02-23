import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import StatCard from "@/components/otd/dashboard/StatCard";
import BestOfferCard from "@/components/otd/dashboard/BestOfferCard";
import ChatInterface from "@/components/otd/shared/ChatInterface";
import NegotiationList from "@/components/otd/dashboard/NegotiationList";
import ResetTestDataButton from "@/components/otd/dashboard/ResetTestDataButton";
import {
  statistics,
  getBestOffer,
  getActiveNegotiations,
  getClosedNegotiations,
  chatMessages,
} from "@/lib/otd/db";

export const metadata = {
  title: "My OTD Negotiations | CarEdge",
  description: "Track your AI-powered vehicle negotiations",
};

export default async function OTDDashboardPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/");
  }

  const bestOffer = getBestOffer();
  const activeNegotiations = getActiveNegotiations();
  const closedNegotiations = getClosedNegotiations();

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Header - Fixed */}
      <header className="shrink-0 border-b border-[var(--border)] bg-[var(--card)] z-10">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-semibold text-[var(--foreground)]">
                AI Negotiations
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-semibold text-[var(--primary-foreground)]">
                PRO
              </span>
              <ResetTestDataButton />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content - fills remaining height */}
      <div className="flex-1 overflow-hidden">
        <div className="mx-auto max-w-[1320px] h-full flex flex-col lg:flex-row gap-6 px-4 sm:px-6 lg:px-8 py-6">
          {/* Left Column - negotiation list scrolls internally */}
          <div className="flex-1 lg:w-[70%] flex flex-col gap-6 overflow-hidden pr-1">
            {/* Statistics Summary */}
            <section className="shrink-0">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard
                  title="Total Negotiations"
                  value={statistics.totalNegotiations}
                  iconName="bar-chart"
                  color="neutral"
                  tooltip="Total number of negotiations initiated"
                />
                <StatCard
                  title="Dealer Responses"
                  value={statistics.dealerResponses}
                  iconName="message-square"
                  color="amber"
                  tooltip="Number of dealers who have replied"
                />
                <StatCard
                  title="OTD Offers Received"
                  value={statistics.otdOffersReceived}
                  iconName="dollar-sign"
                  color="green"
                  tooltip="Dealers who provided Out-The-Door price offers"
                />
              </div>
            </section>

            {/* Best Offer */}
            <section className="shrink-0">
              <BestOfferCard offer={bestOffer} />
            </section>

            {/* Negotiation List */}
            <section className="flex-1 min-h-0 flex flex-col">
              <NegotiationList
                activeNegotiations={activeNegotiations}
                closedNegotiations={closedNegotiations}
              />
            </section>
          </div>

          {/* Right Column - independently scrollable */}
          <div className="lg:w-[30%] lg:min-w-[320px] h-full">
            <ChatInterface messages={chatMessages} />
          </div>
        </div>
      </div>
    </div>
  );
}
