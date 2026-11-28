import type { Metadata } from "next";
import SeoLandingPage from "../_components/seo-landing-page";

export const metadata: Metadata = {
  title: "Free Phishing Link & Suspicious URL Scanner",
  description: "Check a suspicious URL for lookalike domains, risky URL patterns, redirects, DNS, HTTPS, and available threat-feed signals before opening it.",
  alternates: { canonical: "/phishing-url-checker" },
  openGraph: { title: "Free Phishing Link & Suspicious URL Scanner", description: "Review phishing and suspicious URL signals before opening a link.", url: "/phishing-url-checker", type: "website" },
};

const sections = [
  { heading: "Check a suspicious link without opening it", paragraphs: ["Phishing messages often create urgency and direct people to a sign-in page that imitates a familiar service. Before opening a link, inspect its actual hostname and look for misspellings, extra words, unusual subdomains, and unexpected redirects.", "MyLinkscan combines immediate URL heuristics with live DNS, HTTPS, redirect, and available URLhaus threat-feed checks. The report provides signals to review, not a guarantee that a URL is safe or malicious."] },
  { heading: "Common phishing URL warning signs", paragraphs: ["A convincing page can still be hosted on a deceptive domain. Read the hostname from right to left around the registered domain and compare it with the organization you expected to visit. Do not rely on a logo, display name, or HTTPS padlock alone."], bullets: ["A domain with swapped or repeated characters.", "A brand name placed in a subdomain while the registered domain belongs to someone else.", "A link that redirects through several unrelated domains.", "A URL sent with pressure to verify an account, pay immediately, or open an attachment."] },
  { heading: "Protect private URLs while scanning", paragraphs: ["Avoid pasting links that contain login tokens, password-reset codes, private document identifiers, or other personal information. Live scanning sends the submitted URL to MyLinkscan for checks and may share it with the public URLhaus threat lookup described by the service's privacy policy."] },
];

const faqs = [
  { question: "Does a Safe verdict guarantee a link is safe?", answer: "No. A Safe verdict means the configured checks did not find a reported problem at scan time. New or targeted phishing sites may not appear in available feeds." },
  { question: "What should I do if a URL is flagged?", answer: "Do not enter credentials or download files from it. Contact the organization using a known official address or app, and report the message through the channel where you received it." },
  { question: "Can I scan a link without visiting it?", answer: "Yes. Paste the URL into the MyLinkscan URL Scanner. The live report checks the submitted address without requiring you to open it in your browser." },
  { question: "Should I scan a URL containing an access token?", answer: "No. Remove private tokens or identifiers first, or do not submit that URL. Treat reset links and authenticated document URLs as secrets." },
];

export default function PhishingUrlCheckerPage() {
  return <SeoLandingPage title="Free Phishing Link & Suspicious URL Scanner" intro="Review a suspicious link's hostname, URL patterns, redirect chain, DNS, HTTPS, and available threat-feed signals before opening it." scannerHref="/?scan=url" scannerLabel="Scan a Suspicious URL" sections={sections} faqs={faqs} />;
}
