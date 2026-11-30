import type { Metadata } from "next";
import SeoLandingPage from "../_components/seo-landing-page";
import CpmProfitCalculator from "../_components/cpm-profit-calculator";

export const metadata: Metadata = {
  title: "PopAds Bot Traffic Filter & Zone Blacklist Tool",
  description: "Put a MyLinkscan Shield Link between popunder traffic and your tracker or CPA offer, then review human and blocked-bot counts by website or zone ID.",
  alternates: { canonical: "/popads-bot-filter" },
  openGraph: { title: "PopAds Bot Traffic Filter & Zone Blacklist Tool", description: "Review zone-level human and blocked-bot signals for PopAds and other tracked traffic.", url: "/popads-bot-filter", type: "website" },
};

const sections = [
  { heading: "Review popunder traffic by zone before optimizing", paragraphs: ["Popunder and redirect campaigns can contain placements with very different traffic quality. Pass a placement identifier such as `website_id`, `zone_id`, `source_id`, or `subid` through a MyLinkscan Shield Link to compare recorded human visits with blocked automation by zone.", "A Shield Link sits between the ad source and your tracker or offer. It inspects request signals, blocks detected automated requests, and forwards allowed visitors with their incoming query parameters so attribution values can continue downstream."] },
  { heading: "A practical zone-review workflow", paragraphs: ["Start with a small controlled campaign and keep source, tracker, and date-range settings consistent. Review the Shield Link's total hits, human-passed counts, and blocked-bot percentage alongside your tracker data before changing bids or blacklists."], bullets: ["Create a Protected Shield Link to your tracker or landing page.", "Pass each source or placement identifier as a query parameter.", "Compare zone-level bot rates with tracker visits and conversions.", "Copy zones above the dashboard's 60% bot threshold for manual review and possible blacklist action."] },
  { heading: "Use zone signals with care", paragraphs: ["Bot signals are heuristic and can produce false positives or miss automation that resembles a browser. A high blocked-bot percentage is a reason to investigate the placement, not proof that every visitor from it is invalid. Validate against your ad network and tracker reports before excluding traffic."] },
];

const faqs = [
  { question: "Which zone parameters does MyLinkscan read?", answer: "The Shield Link checks website_id first, followed by zone_id, source_id, and subid. It also supports several legacy zone and sub-ID parameter names." },
  { question: "Will tracking parameters continue to my tracker or offer?", answer: "Yes. Shield Links appends all incoming query parameters to the configured destination URL while preserving parameters already on the destination." },
  { question: "Does the bot percentage guarantee invalid traffic?", answer: "No. Bot filtering is based on request signals and may have false positives or false negatives. Compare the dashboard with the traffic source and tracker reports before blacklisting a zone." },
  { question: "Can I use the tool with traffic sources besides PopAds?", answer: "Yes. Any source that can pass query parameters can send a zone or placement ID through a Shield Link, including other popunder and redirect networks." },
];

export default function PopadsBotFilterPage() {
  return <SeoLandingPage title="PopAds Bot Traffic Filter & Zone Blacklist Tool" intro="Filter detected automation before traffic reaches your tracker or CPA offer, then review human and blocked-bot signals by zone ID." scannerHref="/?scan=url" scannerLabel="Run a Free URL Scan" sections={sections} faqs={faqs} interactiveContent={<CpmProfitCalculator />} />;
}
