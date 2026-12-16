import type { MetadataRoute } from "next";
import { siteUrl, trustLinks } from "./site";

export default function sitemap(): MetadataRoute.Sitemap {
  const seoLandingPages = ["/redirect-checker", "/phishing-url-checker", "/file-hash-checker", "/ad-traffic-bot-filter"];
  const extensionPages = ["/extension", "/chrome-extension"];
  return Array.from(new Set(["/", ...trustLinks.map(({ href }) => href), "/shield-links", "/traffic", ...extensionPages, ...seoLandingPages])).map((path) => ({
    url: new URL(path, siteUrl).href,
  }));
}
