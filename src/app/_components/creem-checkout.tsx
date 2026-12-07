"use client";

import { useState, type ReactNode } from "react";
import type { TrafficPackage } from "../../lib/traffic-packages";
import type { PaidShieldPlan } from "../../lib/shield-plans";

export default function CreemCheckout({ checkout, children, className }: {
  checkout: { plan: PaidShieldPlan } | { destination: string; email: string; geo: string; package: TrafficPackage };
  children: ReactNode;
  className: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function startCheckout() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("plan" in checkout ? "/api/pro/checkout" : "/api/traffic/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify("plan" in checkout ? checkout : { ...checkout, method: "creem" }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not start checkout. Try again shortly.");
        return;
      }
      window.location.assign(data.checkoutUrl);
    } catch {
      setError("Could not start checkout. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" className={className} disabled={busy} onClick={startCheckout}>{busy ? "Opening checkout…" : children}</button>
    {error && <p role="alert" className="mt-2 text-sm text-rose-300">{error}</p>}
  </>;
}
