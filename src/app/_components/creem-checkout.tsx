"use client";

import { useState, type ReactNode } from "react";
import type { PaidShieldPlan } from "../../lib/shield-plans";

export default function CreemCheckout({ plan, children, className }: {
  plan: PaidShieldPlan;
  children: ReactNode;
  className: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function checkout() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/pro/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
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
    <button type="button" className={className} disabled={busy} onClick={checkout}>{busy ? "Opening checkout…" : children}</button>
    {error && <p role="alert" className="mt-2 text-sm text-rose-300">{error}</p>}
  </>;
}
