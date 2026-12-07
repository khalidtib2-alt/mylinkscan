export function creemApiBase() {
  return process.env.CREEM_TEST_MODE === "true" ? "https://test-api.creem.io" : "https://api.creem.io";
}

export async function createCreemCheckout(key: string, body: Record<string, unknown>) {
  const response = await fetch(creemApiBase() + "/v1/checkouts", {
    method: "POST",
    headers: { "x-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Checkout failed");
  const data = await response.json();
  const url = new URL(data.checkout_url);
  if (url.protocol !== "https:" || url.username || url.password ||
    !["creem.io", "www.creem.io", "checkout.creem.io", "test-checkout.creem.io"].includes(url.hostname)) {
    throw new Error("Invalid checkout URL");
  }
  return { id: typeof data.id === "string" ? data.id : null, url: url.href };
}
