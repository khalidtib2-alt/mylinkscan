import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { scannerLinks, siteUrl, trustLinks } from "./site";
import { CHROME_WEB_STORE_URL } from "../lib/site";
import "./globals.css";

const title = "MyLinkscan — Scan Links, Files & Folders Before You Open Them";
const description = "Check links with live DNS, TLS, redirects, and threat intelligence. Inspect files and folders locally on your device.";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: title, template: "%s | MyLinkscan" },
  alternates: { canonical: "/" },
  description,
  applicationName: "MyLinkscan",
  verification: { google: "aLwwZpZhLlUEgoU5uykrNyH0WSXVLXE30FYwc2ZIlqU" },
  openGraph: { title, description, url: "/", type: "website", siteName: "MyLinkscan" },
  twitter: { card: "summary", title, description },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <header className="site-header">
          <div className="nav-wrap">
            <Link className="brand" href="/" aria-label="MyLinkscan home">
              <span className="brand-icon"><ShieldCheck size={24} aria-hidden="true" /></span>
              MyLinkscan
            </Link>
            <nav aria-label="Main navigation">
              {scannerLinks.map(({ href, label }) => <a className={href === "/case-study" ? "case-study-nav-link" : undefined} href={href} key={href}>{label}</a>)}
              <a href={CHROME_WEB_STORE_URL} target="_blank" rel="noopener noreferrer">Chrome Extension</a>
              <Link href="/how-it-works">How It Works</Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="footer-wrap">
            <div className="footer-trust">
              <Link href="/" className="footer-brand">MyLinkscan</Link>
              <a className="saashub-badge" href="https://www.saashub.com/mylinkscan?utm_source=badge&utm_campaign=badge&utm_content=mylinkscan&badge_variant=dark&badge_kind=approved" target="_blank" rel="noopener noreferrer">
                <img src="https://cdn-b.saashub.com/img/badges/approved-dark.png?v=1" alt="MyLinkscan Approved on SaaSHub" width={150} height={48} loading="lazy" />
              </a>
            </div>
            <div className="footer-columns">
              <nav className="footer-column" aria-label="Free Security and Ad-Tech Tools">
                <h2>Free Security &amp; Ad-Tech Tools</h2>
                <Link href="/?scan=url">URL Scanner</Link>
                <Link href="/redirect-checker">Redirect Checker</Link>
                <Link href="/phishing-url-checker">Phishing URL Checker</Link>
                <Link href="/file-hash-checker">File Hash Checker</Link>
                <Link href="/ad-traffic-bot-filter">Ad Traffic Bot Filter</Link>
                <Link href="/shield-links">Shield Links</Link>
                <Link href="/traffic">Buy Clean Traffic</Link>
                <Link href="/bot-shield">Bot Shield</Link>
                <a href={CHROME_WEB_STORE_URL} target="_blank" rel="noopener noreferrer">Chrome Extension</a>
              </nav>
              <nav className="footer-column" aria-label="Company and information">
                <h2>Company &amp; Information</h2>
                {trustLinks.map(({ href, label }) => <Link className={href === "/case-study" ? "case-study-nav-link" : undefined} href={href} key={href}>{label}</Link>)}
                <Link href="/extension">Extension Guide</Link>
              </nav>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
