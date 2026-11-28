import type { Metadata } from "next";
import SeoLandingPage from "../_components/seo-landing-page";

export const metadata: Metadata = {
  title: "Local SHA-256 File Hash Checker — Zero Upload",
  description: "Calculate a file's SHA-256 hash locally in your browser. MyLinkscan keeps file contents on your device and does not upload them for hashing.",
  alternates: { canonical: "/file-hash-checker" },
  openGraph: { title: "Local SHA-256 File Hash Checker — Zero Upload", description: "Hash a file locally with SHA-256 without uploading its contents.", url: "/file-hash-checker", type: "website" },
};

const sections = [
  { heading: "Calculate a SHA-256 fingerprint in your browser", paragraphs: ["A SHA-256 hash is a fixed-length fingerprint of file bytes. It is useful for checking whether two files are byte-for-byte identical or comparing a download with a hash published by a source you trust.", "MyLinkscan's File Scanner uses the browser's Web Crypto API for local hashing. The file is read on your device and is not uploaded for this calculation. The scanner also checks selected header signals, but a hash by itself is not an antivirus verdict."] },
  { heading: "How to use a file hash", paragraphs: ["Choose a file in the scanner and copy its SHA-256 value. Compare every character with the hash published by the software vendor or administrator. If a single character differs, the files do not match. A matching hash only confirms identity with the reference; it does not prove the reference file is safe."] },
  { heading: "Local scanning limits", paragraphs: ["The web scanner supports SHA-256 hashing up to 128 MB per file. Very large files may take time to read, and browser memory and device performance affect the experience. File and folder inspection runs locally and does not unpack archive contents."] },
];

const faqs = [
  { question: "Does MyLinkscan upload my file to calculate its hash?", answer: "No. The SHA-256 calculation runs in your browser using Web Crypto API. File contents remain on your device for this local check." },
  { question: "Does a matching hash prove a file is safe?", answer: "No. A hash proves the file matches a particular reference value. It does not establish that the reference file itself is free of malware." },
  { question: "Can I hash an entire folder at once?", answer: "The folder scanner can inspect files in a selected folder locally. It reports each file's hash separately rather than combining the folder into one SHA-256 value." },
  { question: "What is the current per-file size limit?", answer: "MyLinkscan's browser file scanner supports hashing up to 128 MB per file. Browser and device resources can affect processing time." },
];

export default function FileHashCheckerPage() {
  return <SeoLandingPage title="Local SHA-256 File Hash Checker — Zero Upload" intro="Generate a SHA-256 fingerprint from a selected file in your browser. The file is read locally and its contents are not uploaded for hashing." scannerHref="/?tab=file" scannerLabel="Hash a File Locally" sections={sections} faqs={faqs} />;
}
