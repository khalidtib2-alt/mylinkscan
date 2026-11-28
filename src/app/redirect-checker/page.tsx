import type { Metadata } from "next";
import SeoLandingPage from "../_components/seo-landing-page";

export const metadata: Metadata = {
  title: "Free URL Redirect Checker & Hop Tracer",
  description: "Trace a URL's redirect chain, inspect the final destination, and review DNS, HTTPS, and link-safety signals with MyLinkscan.",
  alternates: { canonical: "/redirect-checker" },
  openGraph: { title: "Free URL Redirect Checker & Hop Tracer", description: "Trace redirects and inspect the final destination before opening a link.", url: "/redirect-checker", type: "website" },
};

const sections = [
  { heading: "What a redirect checker shows", paragraphs: ["A redirect checker follows a web address through its HTTP response chain and reports where the browser is sent. It can help reveal short-link destinations, tracking hops, and unexpected domain changes before you open the final page.", "MyLinkscan's live URL scan reports the final destination and observed hops alongside DNS/IP and HTTPS information when those checks are available. A destination that looks familiar is not automatically trustworthy."] },
  { heading: "How to review a redirect chain", paragraphs: ["Compare each hostname in the chain. A shortener or ad tracker may be expected, but an unfamiliar domain inserted between the link you received and the destination deserves review. Also check whether the final URL uses HTTPS and whether tracking parameters appear in the expected places."], bullets: ["Copy the complete URL without opening it.", "Run the URL Scanner and review each reported hop.", "Pause if the chain ends on a lookalike domain, an unexpected download, or a page asking for credentials."] },
  { heading: "Limits of redirect checks", paragraphs: ["Redirect behavior may vary by location, device, cookies, or time. A link scanner cannot guarantee the destination is safe, and some sites prevent automated checks. Treat the report as one input and avoid submitting URLs containing passwords, private tokens, or personal data."] },
];

const faqs = [
  { question: "Can I check where a shortened link goes?", answer: "Yes. Paste the complete short URL into the URL Scanner. If the service permits the request, the report shows the redirect hops and final destination it observed." },
  { question: "Does every redirect checker see the same destination?", answer: "No. Some destinations depend on cookies, region, device, or timing. The report reflects the response observed during that scan." },
  { question: "Does HTTPS mean the final destination is safe?", answer: "No. HTTPS encrypts the connection to a domain but does not establish that the site or its content is trustworthy." },
  { question: "Can I preserve campaign tracking parameters?", answer: "Shield Links forwards incoming query parameters to the configured destination and preserves parameters already on that destination URL." },
];

export default function RedirectCheckerPage() {
  return <SeoLandingPage title="Free URL Redirect Checker & Hop Tracer" intro="Trace a link's redirect path and review its final destination before opening it. MyLinkscan combines observed redirect hops with DNS, HTTPS, and URL signals in one report." scannerHref="/?scan=url" scannerLabel="Check a URL and Trace Hops" sections={sections} faqs={faqs} />;
}
