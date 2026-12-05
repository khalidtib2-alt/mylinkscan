"use client";

import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { QRCodeSVG } from "@rc-component/qrcode";
import Link from "next/link";
import CreemCheckout from "./creem-checkout";
import { shieldPlans, type PaidShieldPlan } from "../../lib/shield-plans";

export const shieldLicenseStorageKey = "mylinkscan_pro_key";
const tronWallet = process.env.NEXT_PUBLIC_CRYPTO_TRON_ADDRESS?.trim();
const inputClass = "rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm";

export default function ShieldUpgrade({ plan, children, className, onKeyIssued }: {
  plan: PaidShieldPlan;
  children: ReactNode;
  className: string;
  onKeyIssued?: (key: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { name, price } = shieldPlans[plan];
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [key, setKey] = useState("");

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopyStatus(label + " copied.");
    } catch {
      setCopyStatus("Clipboard access is unavailable. Select and copy the text manually.");
    }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/pro/crypto-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ network: "tron", asset: "USDT", plan, email: form.get("email"), txHash: form.get("txHash") }),
      });
      const result = await response.json();
      setMessage(result.message || result.error || "Could not verify the transaction. Try again shortly.");
      if (result.licenseKey) {
        setKey(result.licenseKey);
        try { localStorage.setItem(shieldLicenseStorageKey, result.licenseKey); } catch {}
        onKeyIssued?.(result.licenseKey);
      }
    } catch {
      setMessage("Could not verify the transaction. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" aria-haspopup="dialog" className={className} onClick={() => dialog.current?.showModal()}>{children}</button>
    <dialog ref={dialog} aria-labelledby={titleId} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 backdrop:bg-black/70">
      <div className="flex items-center justify-between gap-3">
        <h2 id={titleId} className="text-lg font-bold">{name} · {"$"}{price}/mo</h2>
        <form method="dialog"><button className="rounded-lg border border-slate-600 px-3 py-2 text-sm">Close</button></form>
      </div>
      <div className="mt-4 grid gap-3">
        <CreemCheckout plan={plan} className="rounded-xl bg-emerald-400 px-4 py-3 font-bold text-slate-950 hover:bg-emerald-300">
          Pay with Card (Creem)
        </CreemCheckout>
        <details className="rounded-xl border border-slate-700 bg-slate-950/70 p-4">
          <summary className="cursor-pointer font-bold text-emerald-200">Pay with Crypto (USDT TRC-20)</summary>
          <p className="mt-3 text-sm">Send exactly <strong>{price} USDT</strong> on Tron (TRC-20) for one month of {name}. After sending, enter your email and Tron transaction hash to verify the payment.</p>
          {tronWallet ? <>
            <div className="mt-3 grid justify-items-center gap-3 rounded-lg border border-slate-700 p-3">
              <QRCodeSVG
                value={tronWallet}
                title="USDT TRC-20 receiving wallet QR code"
                size={185}
                marginSize={4}
                level="M"
                bgColor="#ffffff"
                fgColor="#000000"
                className="h-auto max-w-full"
              />
              <div className="w-full min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm">Receiving wallet</span>
                  <button type="button" onClick={() => void copy(tronWallet, "Address")} className="rounded bg-slate-800 px-3 py-2 text-xs text-emerald-200">Copy address</button>
                </div>
                <code className="mt-2 block break-all text-sm">{tronWallet}</code>
              </div>
            </div>
            <p className="mt-2 text-xs text-amber-200">Only send USDT on Tron (TRC-20) to this address.</p>
            {key ? <div className="mt-3 rounded-lg border border-emerald-800 p-3">
              <p className="font-semibold">Your Shield Links key</p>
              <code className="mt-2 block break-all text-xs">{key}</code>
              <button type="button" onClick={() => void copy(key, "Key")} className="mt-2 rounded bg-slate-800 px-3 py-2 text-sm">Copy key</button>
              {!onKeyIssued && <Link href="/shield-links" className="ml-3 text-sm text-emerald-200 underline">Open Shield Links</Link>}
            </div> : <form onSubmit={verify} className="mt-3 grid gap-2">
              <label className="grid gap-1 text-sm">Customer email<input name="email" type="email" required maxLength={254} className={inputClass} /></label>
              <label className="grid gap-1 text-sm">Transaction hash<input name="txHash" required pattern="[a-fA-F0-9]{64}" maxLength={64} className={inputClass} /></label>
              <button disabled={busy} className="rounded-lg bg-slate-700 px-3 py-2 text-sm font-semibold disabled:opacity-50">
                {busy ? "Checking transaction…" : "Submit transaction hash"}
              </button>
            </form>}
            {message && <p role="status" className="mt-2 text-sm text-amber-200">{message}</p>}
            {copyStatus && <p role="status" className="mt-2 text-sm text-emerald-200">{copyStatus}</p>}
          </> : <p className="mt-2 text-sm text-amber-200">The Tron receiving wallet is unavailable.</p>}
        </details>
      </div>
    </dialog>
  </>;
}
