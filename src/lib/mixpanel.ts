import mixpanel from "mixpanel-browser";

let initialized = false;

function ensureInit() {
  if (initialized || typeof window === "undefined") return;
  mixpanel.init("edc915429a09260059acc3e85f0c3b85", {
    track_pageview: false,
    persistence: "localStorage",
  });
  initialized = true;
}

export function trackCTAClick(
  name: string,
  location: "listing" | "vdp",
  placement?: "verified_otd" | "market_insights"
) {
  ensureInit();
  mixpanel.track("CTA Clicked", {
    Name: name,
    Location: location,
    Placement: placement,
  });
}
