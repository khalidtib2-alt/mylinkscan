// Standalone HTML keeps the app layout and its scripts out of the measurement.
export const dynamic = "force-static";

export function GET() {
  return new Response(`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<link rel="icon" href="data:,">
<title>Connection verified</title>
<style>
body{margin:0;display:grid;place-items:center;min-height:100vh;background:#f6f9fc;color:#183047;font:500 1.1rem/1.5 system-ui;text-align:center}
main{padding:1.5rem}main:before{content:"✓";display:block;margin:0 auto 1rem;width:3rem;border-radius:50%;background:#daf6ec;color:#08765a;font:2rem/3rem system-ui}
</style></head>
<body><main>Connection verified — page loaded successfully</main>
<script>
function recordLoad(){
  const query = new URLSearchParams(location.search);
  const data = {};
  for (const key of ["impressionid","batch","zone_id","s1"]) data[key] = (query.get(key)||"").trim();
  if (!data.impressionid) return;
  const url = "/api/control-test/hit";
  const body = new Blob([JSON.stringify(data)], {type:"application/json"});
  try { if (navigator.sendBeacon && navigator.sendBeacon(url, body)) return; } catch {}
  fetch(url, {method:"POST", body, keepalive:true}).catch(()=>{});
}
window.addEventListener("load", ()=>{
  if (document.prerendering) document.addEventListener("prerenderingchange", recordLoad, {once:true});
  else recordLoad();
}, {once:true});
</script></body></html>`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'",
    },
  });
}
