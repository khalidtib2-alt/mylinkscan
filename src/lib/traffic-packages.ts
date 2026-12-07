export const trafficPackages = {
  starter: {
    name: "Starter Test Pack", price: 19, clicks: "10,000", cpm: "1.90",
    features: ["Worldwide or Tier-2/Tier-3 mix", "Real-time Shield Link delivery log", "?s1= tracking pass-through"],
  },
  tier1: {
    name: "Tier-1 / GCC Pack", price: 39, clicks: "10,000", cpm: "3.90",
    features: ["US, UK, CA, AU, DE, SA, AE", "Mobile-only, adblocker-free delivery", "Full click and block audit log"],
  },
  scale: {
    name: "Scale Traffic Pack", price: 89, clicks: "30,000", cpm: "2.96",
    features: ["Custom GEO and mobile or desktop targeting", "Dedicated Shield Link tracking URL"],
  },
} as const;

export type TrafficPackage = keyof typeof trafficPackages;
export const trafficPackageIds = ["starter", "tier1", "scale"] as const;

export function isTrafficPackage(value: unknown): value is TrafficPackage {
  return trafficPackageIds.some((id) => id === value);
}
