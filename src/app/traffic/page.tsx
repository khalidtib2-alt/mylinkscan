import type { Metadata } from "next";
import { validPaymentWallet } from "../../lib/pro-orders";
import TrafficOffer from "./traffic-offer";

const title = "Buy Bot-Filtered Human Traffic — Audited at the Edge.";
const description = "For popunder, push, and display ad campaigns, MyLinkscan routes visits through a Shield Link to filter detectable automation before redirecting visitors to your URL.";

export const metadata: Metadata = {
  title: "Buy Bot-Filtered Human Traffic",
  description,
  alternates: { canonical: "/traffic" },
};

export default async function TrafficPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const wallet = process.env.NEXT_PUBLIC_CRYPTO_TRON_ADDRESS?.trim();
  const enabledWallet = wallet && process.env.RESEND_API_KEY?.trim() && validPaymentWallet("tron", wallet) ? wallet : null;
  const { checkout } = await searchParams;

  return <main className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
    <header className="max-w-4xl">
      <h1 className="mt-0 text-white">{title}</h1>
      <p className="mt-4 max-w-3xl text-lg leading-relaxed text-slate-300">{description}</p>
    </header>
    <TrafficOffer wallet={enabledWallet} returned={checkout === "returned"} />
    <p className="mt-6 max-w-3xl text-sm text-slate-400">Verified clicks are visits classified as human by Shield Links. The fulfillment team uses your destination and targeting preferences to set up delivery after payment is confirmed.</p>
  </main>;
}
