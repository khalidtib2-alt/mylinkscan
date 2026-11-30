"use client";

import { useState } from "react";

const initial = {
  budget: 5,
  buyCpm: 0.4,
  botPercent: 15,
  payoutCpm: 0.75,
};

function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(value);
}

function numberInputValue(value: number, min: number, max: number) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

export default function CpmProfitCalculator() {
  const [budget, setBudget] = useState(initial.budget);
  const [buyCpm, setBuyCpm] = useState(initial.buyCpm);
  const [botPercent, setBotPercent] = useState(initial.botPercent);
  const [payoutCpm, setPayoutCpm] = useState(initial.payoutCpm);

  const safeBudget = Math.max(0, Number.isFinite(budget) ? budget : 0);
  const safeBuyCpm = Math.max(0.01, Number.isFinite(buyCpm) ? buyCpm : 0.01);
  const safeBotPercent = numberInputValue(botPercent, 0, 100);
  const safePayoutCpm = Math.max(0, Number.isFinite(payoutCpm) ? payoutCpm : 0);
  const totalImpressions = safeBudget / safeBuyCpm * 1000;
  const cleanViews = totalImpressions * (1 - safeBotPercent / 100);
  const revenue = cleanViews / 1000 * safePayoutCpm;
  const net = revenue - safeBudget;
  const breakEvenPayout = safeBotPercent === 100 ? null : safeBuyCpm / (1 - safeBotPercent / 100);

  const controls = [
    {
      id: "cpm-budget", label: "Daily Budget", value: budget, suffix: "$", min: 0, max: 1000, step: 1,
      set: setBudget, numberMax: 100000,
    },
    {
      id: "cpm-buy", label: "Traffic Buy CPM", value: buyCpm, suffix: "$ / 1,000 impressions", min: 0.01, max: 20, step: 0.01,
      set: setBuyCpm, numberMax: 100000,
    },
    {
      id: "cpm-bots", label: "Bot Traffic Filtered by MyLinkscan", value: botPercent, suffix: "%", min: 0, max: 100, step: 1,
      set: setBotPercent, numberMax: 100,
    },
    {
      id: "cpm-payout", label: "Publisher Direct Link Payout CPM", value: payoutCpm, suffix: "$ / 1,000 clean views", min: 0, max: 20, step: 0.01,
      set: setPayoutCpm, numberMax: 100000,
    },
  ];

  return (
    <section aria-labelledby="cpm-calculator-title" className="mt-10 rounded-2xl border border-emerald-900/80 bg-slate-900/80 p-5 shadow-xl shadow-emerald-950/10 sm:p-7">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">Interactive estimate</p>
        <h2 id="cpm-calculator-title" className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">CPM &amp; Pop-Arbitrage Profit Calculator</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">Adjust the assumptions to estimate whether clean-view publisher revenue can cover your traffic cost. Results are illustrative, not a performance guarantee.</p>
      </div>

      <div className="mt-6 grid gap-x-6 gap-y-5 md:grid-cols-2">
        {controls.map((control) => (
          <div key={control.id}>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={`${control.id}-number`} className="text-sm font-semibold text-slate-200">{control.label}</label>
              <span className="shrink-0 text-xs text-slate-400">{control.suffix}</span>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <input
                aria-label={`${control.label} slider`}
                type="range"
                min={control.min}
                max={control.max}
                step={control.step}
                value={numberInputValue(control.value, control.min, control.max)}
                onChange={(event) => control.set(Number(event.currentTarget.value))}
                className="h-2 min-w-0 flex-1 cursor-pointer accent-emerald-400"
              />
              <input
                id={`${control.id}-number`}
                type="number"
                min={control.min}
                max={control.numberMax}
                step={control.step}
                value={control.value}
                onChange={(event) => control.set(event.currentTarget.value === "" ? 0 : Number(event.currentTarget.value))}
                className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-right text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        ))}
      </div>

      <div aria-live="polite" className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Output label="Total Impressions Purchased" value={Math.round(totalImpressions).toLocaleString("en-US")} />
        <Output label="Clean Human Views Delivered" value={Math.round(cleanViews).toLocaleString("en-US")} />
        <Output label="Estimated Publisher Revenue" value={money(revenue)} />
        <Output label="Net Daily Profit / Loss" value={money(net)} tone={net > 0 ? "positive" : net < 0 ? "negative" : "neutral"} />
        <Output label="Break-Even Payout CPM" value={breakEvenPayout === null ? "Not attainable at 100% filtered" : money(breakEvenPayout)} hint="Payout CPM needed to cover the buy CPM after filtering." />
      </div>
    </section>
  );
}

function Output({ label, value, tone = "neutral", hint }: { label: string; value: string; tone?: "positive" | "negative" | "neutral"; hint?: string }) {
  const color = tone === "positive" ? "text-emerald-300" : tone === "negative" ? "text-rose-300" : "text-white";
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className={`mt-2 break-words text-xl font-bold tabular-nums ${color}`}>{value}</p>
      {hint && <p className="mt-2 text-xs leading-5 text-slate-500">{hint}</p>}
    </div>
  );
}
