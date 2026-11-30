import type { ReactNode } from "react";
import Link from "next/link";
import { CHROME_WEB_STORE_URL } from "../../lib/site";

type GuideSection = { heading: string; paragraphs: string[]; bullets?: string[] };
type FAQ = { question: string; answer: string };

type Props = {
  title: string;
  intro: string;
  scannerHref: string;
  scannerLabel: string;
  sections: GuideSection[];
  faqs: FAQ[];
  interactiveContent?: ReactNode;
};

export default function SeoLandingPage({ title, intro, scannerHref, scannerLabel, sections, faqs, interactiveContent }: Props) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-12 text-slate-100 sm:py-16">
      <article className="mx-auto max-w-4xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">Free MyLinkscan tool</p>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight text-white sm:text-5xl">{title}</h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-300">{intro}</p>

        <section aria-label="Open a MyLinkscan tool" className="mt-7 flex flex-wrap gap-3 rounded-2xl border border-emerald-900 bg-emerald-950/20 p-5">
          <Link href={scannerHref} className="rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-950 hover:bg-emerald-300">{scannerLabel}</Link>
          <a href={CHROME_WEB_STORE_URL} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-600 bg-slate-900 px-5 py-3 font-semibold text-white hover:border-emerald-500">Add to Chrome — Free</a>
          <Link href="/shield-links" className="rounded-xl border border-slate-600 bg-slate-900 px-5 py-3 font-semibold text-white hover:border-emerald-500">Create a Protected Shield Link</Link>
        </section>

        {interactiveContent}

        <div className="mt-10 space-y-5">
          {sections.map((section) => <section key={section.heading} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-7">
            <h2 className="text-xl font-bold text-white">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph} className="mt-3 leading-7 text-slate-300">{paragraph}</p>)}
            {section.bullets && <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-300">{section.bullets.map((item) => <li key={item}>{item}</li>)}</ul>}
          </section>)}
        </div>

        <section aria-labelledby="seo-faq-title" className="mt-10 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-7">
          <h2 id="seo-faq-title" className="text-2xl font-bold text-white">Frequently Asked Questions</h2>
          <div className="mt-4 space-y-3">{faqs.map(({ question, answer }) => <details key={question} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <summary className="cursor-pointer font-semibold text-slate-100">{question}</summary>
            <p className="mt-3 leading-6 text-slate-300">{answer}</p>
          </details>)}</div>
        </section>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    </main>
  );
}
