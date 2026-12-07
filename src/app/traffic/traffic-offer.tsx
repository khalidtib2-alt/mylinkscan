"use client";

import { type FormEvent, useRef, useState } from "react";
import CreemCheckout from "../_components/creem-checkout";
import TronWallet from "../_components/tron-wallet";
import PaymentDialog from "../_components/payment-dialog";
import { trafficPackageIds, trafficPackages, type TrafficPackage } from "../../lib/traffic-packages";

const inputClass = "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white";
const buttonClass = "rounded-lg bg-emerald-400 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-300";

type Order = { package: TrafficPackage; email: string; destination: string; geo: string };

export default function TrafficOffer({ wallet, returned }: { wallet: string | null; returned: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function selectPackage(pack: TrafficPackage) {
    if (!form.current?.reportValidity()) return;
    const details = new FormData(form.current);
    setOrder({ package: pack, email: String(details.get("email")), destination: String(details.get("destination")), geo: String(details.get("geo")) });
    setMessage("");
    setCopyStatus("");
    setSubmitted(false);
    modal.current?.showModal();
  }

  async function copyAddress() {
    if (!wallet) return;
    try {
      await navigator.clipboard.writeText(wallet);
      setCopyStatus("Address copied.");
    } catch {
      setCopyStatus("Select the address to copy it manually.");
    }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order) return;
    const hash = new FormData(event.currentTarget).get("txHash");
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/traffic/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...order, txHash: hash, method: "crypto_tron" }),
      });
      const data = await response.json();
      setMessage(data.error || [data.message, data.orderId && "Order reference " + data.orderId].filter(Boolean).join(" "));
      setSubmitted(response.ok && data.status === "paid");
    } catch {
      setMessage("Could not check the transaction. Retry with the same details if you already paid.");
    } finally {
      setBusy(false);
    }
  }

  const selected = order && trafficPackages[order.package];
  return <>
    {returned && <p role="status" className="mt-6 rounded-lg border border-emerald-800 bg-emerald-950/50 p-4">You returned from Creem. The fulfillment team receives your order once Creem confirms payment.</p>}
    <form ref={form} onSubmit={(event) => event.preventDefault()} className="mt-8 rounded-2xl border border-slate-700 bg-slate-900/60 p-5">
      <h2 className="text-xl font-bold text-white">Where should we send your traffic?</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <label className="grid gap-1 text-sm font-semibold">Destination URL<input name="destination" type="url" required maxLength={2048} placeholder="https://example.com/landing" className={inputClass} /></label>
        <label className="grid gap-1 text-sm font-semibold">Target GEO preference<input name="geo" required maxLength={160} placeholder="e.g. Worldwide, US and CA" className={inputClass} /></label>
        <label className="grid gap-1 text-sm font-semibold">Contact email<input name="email" type="email" required maxLength={254} placeholder="you@example.com" className={inputClass} /></label>
      </div>
    </form>
    <section aria-label="Prepaid traffic packages" className="mt-6 grid gap-4 md:grid-cols-3">
      {trafficPackageIds.map((id) => {
        const pack = trafficPackages[id];
        return <article key={id} className={"flex flex-col rounded-2xl border bg-slate-900/60 p-5 " + (id === "tier1" ? "border-emerald-500" : "border-slate-700")}>
          {id === "tier1" && <p className="mb-2 text-sm font-semibold text-emerald-300">Most popular</p>}
          <h2 className="text-xl font-bold text-white">{pack.name}</h2>
          <p className="mt-3"><strong className="text-4xl text-white">{"$"}{pack.price}</strong><span className="ml-2 text-sm text-slate-300">one-time</span></p>
          <p className="mt-3 font-semibold text-emerald-200">{pack.clicks} verified human clicks <span className="whitespace-nowrap">· {"$"}{pack.cpm} CPM</span></p>
          <ul className="mt-3 mb-5 list-disc space-y-2 pl-5 text-sm text-slate-300">{pack.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
          <button type="button" onClick={() => selectPackage(id)} className={"mt-auto " + buttonClass}>Buy {pack.name}</button>
        </article>;
      })}
    </section>
    <PaymentDialog dialogRef={modal} titleId="traffic-payment-title" busy={busy}
      title={selected && <>{selected.name} · {"$"}{selected.price} one-time</>}
      card={order && <CreemCheckout key={order.package} checkout={order} className={buttonClass}>Pay with Card (Creem)</CreemCheckout>}>
      {selected && (
        wallet ? <>
            <p className="mt-3 text-sm">Send <strong>{selected.price} USDT</strong> on Tron (TRC-20). Then submit the transaction hash for verification.</p>
            <TronWallet address={wallet} onCopy={() => void copyAddress()} />
            {copyStatus && <p role="status" className="mt-2 text-sm text-emerald-200">{copyStatus}</p>}
            {!submitted && <form onSubmit={verify} className="mt-3 grid gap-2">
              <label className="grid gap-1 text-sm">Transaction hash<input name="txHash" required pattern="[a-fA-F0-9]{64}" maxLength={64} className={inputClass} /></label>
              <button disabled={busy} className={buttonClass}>{busy ? "Verifying…" : "Submit transaction hash"}</button>
            </form>}
            {message && <p role="status" className="mt-3 text-sm text-emerald-200">{message}</p>}
          </> : <p className="mt-3 text-sm text-amber-200">USDT checkout is currently unavailable.</p>
      )}
    </PaymentDialog>
  </>;
}
