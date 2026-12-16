import type { Metadata } from "next";
import Link from "next/link";

const title = "Mobile Popunder Case Study: From Edge Redirects to SmartLink Impressions";
const description = "We audited 4,918 paid mobile popunder clicks across three batches. In the final batch, the SmartLink pixel recorded 165 impressions for 588 edge redirects (28.1%).";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/case-study" },
  openGraph: { title, description, url: "/case-study", type: "article" },
};

const countries = ["US", "SA", "KW", "CH", "SG", "CA", "AU", "DE"];

export default function CaseStudyPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-12 text-slate-100 sm:py-16">
      <article className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-300">Mobile popunder traffic audit</p>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight text-white sm:text-5xl">{title}</h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-300">We tracked paid clicks from a major popunder traffic network through a MyLinkscan Shield Link to downstream SmartLink networks. We counted source clicks, edge redirects, and impressions separately.</p>

        <aside aria-labelledby="tldr-title" className="mt-8 rounded-2xl border border-emerald-700 bg-emerald-950/40 p-5 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">TL;DR</p>
          <h2 id="tldr-title" className="mt-2 text-xl font-bold text-white">4,918 paid mobile popunder clicks audited across three consecutive batches</h2>
          <p className="mt-3 leading-7 text-slate-200">In the final batch, MyLinkscan issued 588 edge redirects. The downstream SmartLink impression pixel recorded 165 impressions, or 28.1% of redirects. This gap does not show that bots caused a 90% loss of clicks at the traffic source.</p>
        </aside>

        <section aria-labelledby="setup-title" className="mt-10 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Section 1</p>
          <h2 id="setup-title" className="mt-2 text-2xl font-bold text-white">The Test Setup</h2>
          <p className="mt-3 leading-7 text-slate-300">We bought mobile popunder traffic on Android and iOS with a 1:24 frequency cap and CPM bids between $0.50 and $0.90. In each batch, the Shield Link filtered requests before redirecting allowed traffic to a SmartLink.</p>
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4"><p className="text-sm text-slate-300"><strong className="text-white">Total source volume:</strong> 4,918 raw paid clicks routed for review.</p><p className="mt-2 text-xs leading-5 text-slate-500">The aggregate click count covers the three batches. The downstream numbers below are specifically from the final mobile batch and should not be generalized to every batch or placement.</p></div>
        </section>

        <section aria-labelledby="funnel-title" className="mt-10">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Section 2</p>
          <h2 id="funnel-title" className="mt-2 text-2xl font-bold text-white">What Happened Inside the Funnel (Exact Numbers)</h2>

          <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-7">
            <h3 className="text-lg font-bold text-white">Stage 1: Raw Traffic vs. Edge Shield Link Filtering</h3>
            <p className="mt-3 leading-7 text-slate-300">The Shield Link inspected requests before redirecting allowed visits. Its bot signals include datacenter ASN/ISP ranges, proxy and VPN indicators where available, headless browsers, and automated scrapers. Requests classified as automation are blocked before reaching the destination.</p>
            <p className="mt-3 text-sm leading-6 text-slate-400">The 4,918 figure is an aggregate across all three batches, while 588 is specific to the final batch. They are not directly comparable, and no aggregate blocked-bot count was provided, so the difference is not labeled as bots.</p>
          </div>

          <div className="mt-4 rounded-2xl border border-emerald-900 bg-emerald-950/20 p-6 sm:p-7">
            <h3 className="text-lg font-bold text-white">Stage 2: Edge Redirects and SmartLink Impressions</h3>
            <p className="mt-3 leading-7 text-slate-300">In the final $0.25 Tier-1 / GCC mobile batch, targeting {countries.join(", ")} with a $0.80 maximum bid:</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[["588", "edge redirects issued by MyLinkscan"], ["165", "impressions recorded by the SmartLink pixel"], ["28.1%", "ratio of impressions to edge redirects"]].map(([value, label]) => <div key={value} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"><p className="text-2xl font-extrabold text-emerald-300">{value}</p><p className="mt-1 text-sm leading-5 text-slate-300">{label}</p></div>)}
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-300">The gap of 423 (71.9%) occurred between the edge redirect and the downstream SmartLink impression pixel. The leading explanations are ad blockers (such as AdBlock) preventing the pixel from loading, mobile users closing tabs during multi-hop redirects, and browsers blocking third-party scripts. The counts alone cannot establish how much each factor contributed.</p>
          </div>
        </section>

        <section aria-labelledby="takeaways-title" className="mt-10">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Section 3</p>
          <h2 id="takeaways-title" className="mt-2 text-2xl font-bold text-white">Three Actionable Takeaways for Media Buyers</h2>
          <ol className="mt-5 grid gap-4">
            {[
              ["Never judge traffic quality by ad-source clicks alone.", "Compare source clicks, Shield Link passes, tracker arrivals, and offer impressions as separate funnel stages."],
              ["Keep redirect hops short on mobile traffic.", "Each extra load or cross-domain handoff creates another opportunity for a visitor to leave or browser protections to interrupt attribution."],
              ["Protect CPA accounts from dirty zones before compliance flags occur.", "Pass a zone or source identifier through the Shield Link, review bot rates alongside tracker outcomes, and investigate placements before excluding them."],
            ].map(([heading, copy], index) => <li key={heading} className="flex gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-950 text-sm font-bold text-emerald-300">{index + 1}</span><div><h3 className="font-bold text-white">{heading}</h3><p className="mt-2 text-sm leading-6 text-slate-300">{copy}</p></div></li>)}
          </ol>
        </section>

        <section aria-labelledby="case-cta-title" className="mt-10 rounded-3xl border border-emerald-700 bg-gradient-to-br from-emerald-950/70 to-slate-900 p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Section 4 · Start your own audit</p>
          <h2 id="case-cta-title" className="mt-2 text-2xl font-extrabold text-white">Create a Free MyLinkscan Shield Link</h2>
          <p className="mt-3 max-w-2xl leading-7 text-slate-300">Start with up to 1,000 protected clicks per month at no cost. Add <code className="rounded bg-slate-950 px-1.5 py-0.5 text-emerald-200">?s1={"{zone_id}"}</code> or another source ID to carry placement attribution through the redirect.</p>
          <Link href="/shield-links" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-950 hover:bg-emerald-300">Create a Free Shield Link <span aria-hidden="true">→</span></Link>
        </section>
      </article>
    </main>
  );
}
