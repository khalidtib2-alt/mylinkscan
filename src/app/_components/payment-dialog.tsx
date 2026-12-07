"use client";

import type { ReactNode, Ref } from "react";

export default function PaymentDialog({ dialogRef, titleId, title, card, children, busy }: {
  dialogRef: Ref<HTMLDialogElement>;
  titleId: string;
  title: ReactNode;
  card: ReactNode;
  children: ReactNode;
  busy?: boolean;
}) {
  return <dialog ref={dialogRef} aria-labelledby={titleId} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 backdrop:bg-black/70">
    <div className="flex items-center justify-between gap-3">
      <h2 id={titleId} className="text-lg font-bold">{title}</h2>
      <form method="dialog"><button disabled={busy} className="rounded-lg border border-slate-600 px-3 py-2 text-sm">Close</button></form>
    </div>
    <div className="mt-4 grid gap-3">
      {card}
      <details className="rounded-xl border border-slate-700 bg-slate-950/70 p-4">
        <summary className="cursor-pointer font-bold text-emerald-200">Pay with Crypto (USDT TRC-20)</summary>
        {children}
      </details>
    </div>
  </dialog>;
}
