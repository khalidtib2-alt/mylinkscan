import type { Metadata } from "next";
import Link from "next/link";
import { CHROME_WEB_STORE_URL } from "../../lib/site";

export const metadata: Metadata = {
  title: "MyLinkscan Chrome Extension — Free Link & Shield Link Tools",
  description: "Install MyLinkscan from the Chrome Web Store to scan links, inspect the active tab, and create Protected Shield Links from your browser.",
  alternates: { canonical: "/chrome-extension" },
  openGraph: {
    title: "MyLinkscan Chrome Extension — Free Link & Shield Link Tools",
    description: "Scan links and create Protected Shield Links from the Chrome toolbar.",
    url: "/chrome-extension",
    type: "website",
  },
};

export default function ChromeExtensionPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-12 text-slate-100 sm:py-16">
      <article className="mx-auto max-w-3xl rounded-3xl border border-slate-800 bg-slate-900/70 p-6 sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">Verified Chrome Web Store listing</p>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight text-white sm:text-5xl">MyLinkscan Chrome Extension</h1>
        <p className="mt-5 text-lg leading-8 text-slate-300">Scan the current tab or a pasted URL, inspect a link from Chrome's right-click menu, and create a Protected Shield Link from your browser toolbar.</p>
        <a href={CHROME_WEB_STORE_URL} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex rounded-xl bg-emerald-400 px-6 py-3 font-bold text-slate-950 hover:bg-emerald-300">Add to Chrome — Free</a>

        <section className="mt-10 border-t border-slate-800 pt-7">
          <h2 className="text-xl font-bold text-white">What you can do</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-slate-300">
            <li>Scan a link from the toolbar or right-click menu.</li>
            <li>Open a full URL report on MyLinkscan for live checks.</li>
            <li>Protect a destination with a Shield Link and copy it to share.</li>
            <li>Use an optional Pro key for custom Shield Link slugs.</li>
          </ul>
          <p className="mt-5 text-sm leading-6 text-slate-400">The extension reads a page URL only when you explicitly invoke a scan or link-protection action. Review the <Link href="/privacy" className="text-emerald-300 underline">privacy policy</Link> for details about extension data handling.</p>
          <div className="mt-6 flex flex-wrap gap-4 text-sm">
            <Link href="/?scan=url" className="text-emerald-300 underline">Open URL Scanner</Link>
            <Link href="/shield-links" className="text-emerald-300 underline">Create a Shield Link</Link>
            <Link href="/extension" className="text-emerald-300 underline">View installation guide</Link>
          </div>
        </section>
      </article>
    </main>
  );
}
