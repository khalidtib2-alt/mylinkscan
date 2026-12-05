const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");

const extensionDir = path.join(__dirname, "..", "chrome-extension");

test("extension manifest is MV3-minimal with all declared icon sizes present", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(extensionDir, "manifest.json"), "utf8"));
  assert.equal(manifest.manifest_version, 3);
  for (const deprecated of ["browser_action", "page_action"]) assert.equal(deprecated in manifest, false);
  assert.equal("scripts" in manifest.background, false);
  assert.equal("persistent" in manifest.background, false);
  assert.equal(Array.isArray(manifest.web_accessible_resources), false);
  assert.deepEqual([...manifest.permissions].sort(), ["activeTab", "contextMenus", "storage"]);
  assert.deepEqual(manifest.host_permissions, ["https://mylinkscan.com/*"]);
  assert.equal(manifest.content_security_policy.extension_pages, "script-src 'self'; object-src 'self'");

  for (const size of [16, 32, 48, 128]) {
    const iconPath = manifest.icons[String(size)];
    assert.ok(iconPath, `manifest.icons is missing ${size}px`);
    const icon = fs.readFileSync(path.join(extensionDir, iconPath));
    assert.equal(icon.toString("hex", 0, 8), "89504e470d0a1a0a", `${iconPath} is not a PNG`);
    assert.equal(icon.readUInt32BE(16), size, `${iconPath} width does not match its manifest size`);
    assert.equal(icon.readUInt32BE(20), size, `${iconPath} height does not match its manifest size`);
    assert.equal(manifest.action.default_icon[String(size)], iconPath);
  }
});

test("extension scripts use local executable code and safe DOM output", () => {
  const scriptFiles = ["background.js", "popup.js", "shared.js"];
  const scripts = scriptFiles.map((name) => fs.readFileSync(path.join(extensionDir, name), "utf8"));
  const html = fs.readFileSync(path.join(extensionDir, "popup.html"), "utf8");
  for (const source of scripts) {
    assert.doesNotMatch(source, /\beval\s*\(|\bnew\s+Function\s*\(/i);
    assert.doesNotMatch(source, /\.(?:innerHTML|outerHTML)\s*=/i);
    assert.doesNotMatch(source, /document\.write\s*\(/i);
  }
  assert.doesNotMatch(html, /<script\b[^>]*\bsrc\s*=\s*["']https?:\/\//i);
  assert.match(html, /<script\s+type="module"\s+src="popup\.js"/i);
  assert.match(scripts[1], /\.textContent\s*=/);
  assert.match(scripts[2], /export const serviceOrigin = "https:\/\/mylinkscan\.com"/);
});

test("popup saves and clears Pro, creates a custom link, and shows the Free upgrade path", async (t) => {
  const elements = new Map();
  function element(id) {
    if (!elements.has(id)) {
      elements.set(id, {
        value: "",
        hidden: true,
        listeners: {},
        addEventListener(name, callback) { this.listeners[name] = callback; },
        querySelector: element,
      });
    }
    return elements.get(id);
  }

  const stored = {};
  let tabReads = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.method, "POST");
    if (url.endsWith("/api/pro/verify")) {
      assert.equal(options.headers["x-pro-key"], "example-pro-key");
      return Response.json({ pro: true });
    }
    assert.equal(url, "https://mylinkscan.com/api/shield-links");
    if (!options.headers["x-pro-key"]) {
      assert.deepEqual(JSON.parse(options.body), { destinationUrl: "https://example.com/" });
      return Response.json({ error: "Free supports 3 active Shield Links." }, { status: 403 });
    }
    assert.equal(options.headers["x-pro-key"], "example-pro-key");
    assert.deepEqual(JSON.parse(options.body), { destinationUrl: "https://example.com/", customSlug: "your-brand" });
    return Response.json({ slug: "your-brand", manageToken: "fixture" });
  });

  globalThis.document = { querySelector: element, querySelectorAll: () => [] };
  globalThis.chrome = {
    storage: { local: {
      get: async () => stored,
      set: async (values) => Object.assign(stored, values),
      remove: async (key) => { delete stored[key]; },
    } },
    tabs: { query: async () => { tabReads++; return [{ url: "https://example.com/" }]; } },
  };
  t.after(() => { delete globalThis.document; delete globalThis.chrome; });

  await import("../chrome-extension/popup.js");
  assert.equal(tabReads, 0);
  element("#pro-key").value = "example-pro-key";
  element("#pro-form").listeners.submit({ preventDefault() {} });
  await new Promise(setImmediate);
  assert.equal(stored.proKey, "example-pro-key");
  assert.equal(element("#custom-slug-field").hidden, false);

  element("#custom-slug").value = "your-brand";
  await element("#protect-link").listeners.click();
  assert.equal(tabReads, 1);
  assert.equal(element("#shield-url").value, "https://mylinkscan.com/go/your-brand");
  element("#clear-pro").listeners.click();
  await new Promise(setImmediate);
  assert.equal(stored.proKey, undefined);
  assert.equal(element("#custom-slug-field").hidden, true);

  await element("#protect-link").listeners.click();
  assert.equal(element("#shield-upgrade").hidden, false);
  assert.equal(tabReads, 1);
});
