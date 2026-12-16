/**
 * Server-rendered SolSwap x402 UI, shareable reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  DEFAULT_AMOUNT_ATOMIC,
  DEFAULT_SAMPLE_USER_PUBKEY,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SERVICE_NAME,
  SOLSWAP_GUIDES,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#080c18" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #080c18; --card: #10172b; --bd: #243356; --ink: #f8fafc; --muted: #94a3b8; --accent: #14f195; --accent2: #9945ff; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #1f143b 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #5efce2; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #2d426c; background: #070a14; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #041d15; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #2d426c; color: #e2e8f0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #24574c; color: #8ffae0; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #070a14; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 10px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">⚡ ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/jupiter-v1-swap-quote-api-for-agents">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        Built by <a href="https://github.com/gewenbo01-debug" target="_blank" rel="noopener">gewenbo.eth</a> ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">Payment Portal</a> ·
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">Glama MCP Connector</a>
      </div>
      <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
        <img src="${esc(GLAMA_BADGE_URL)}" alt="SolSwap x402 MCP connector" height="24" />
      </a>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const manifest = getKitManifest();
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${k}">${esc(v.name)} (${Object.keys(v.tokens).join(" / ")})</option>`)
    .join("");

  const bodyHtml = `
    <section class="card">
      <span class="pill">x402 Base USDC · From $0.002/call</span>
      <span class="pill">Zero Jupiter API Keys · Multi-AMM Route</span>
      <span class="pill">Unsigned VersionedTransaction + Slippage Curve</span>
      <h1>Stop Losing 45-180 bps on Single-Pool Solana Swaps &amp; $149/mo Aggregator Plans</h1>
      <p>
        Across 38 live Solana Jupiter v1 tests over 14 days, blind single-DEX routes slipped 45-180 bps on mid-cap tokens —
        but legacy swap APIs charge $149/mo before your bot runs one trade, so we built <strong>SolSwap x402</strong> ($0.002/call):
        multi-AMM Jupiter quotes, non-custodial unsigned VersionedTransactions, and 1x/5x/20x slippage + RugCheck guards with zero keys.
      </p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
        <a href="#sandbox" class="btn">Run Free Solana Swap Probe</a>
        <a href="#pro-kit" class="btn btn-ghost">Get $19 Jupiter Guard Kit (${manifest.totalFiles} Files)</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free 2-File Sample ZIP</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <h2>1. Multi-AMM Jupiter v1 Quote</h2>
        <p class="mono">GET /api/sol/swap-quote · <strong>$0.002 USDC</strong></p>
        <p>Live Jupiter v1 route plan across Raydium, Whirlpool, Meteora &amp; Phoenix with exact <code>outAmount</code>, <code>otherAmountThreshold</code>, <code>priceImpactBps</code> &amp; RugCheck safety.</p>
      </div>
      <div class="card">
        <h2>2. Unsigned VersionedTx Builder</h2>
        <p class="mono">POST /api/sol/swap-tx · <strong>$0.004 USDC</strong></p>
        <p>Assembles an unsigned base64 <code>VersionedTransaction</code> with <code>dynamicComputeUnitLimit</code>, bounded priority fees &amp; <code>simulationError</code> check — zero private keys.</p>
      </div>
      <div class="card">
        <h2>3. 1x/5x/20x Slippage &amp; TWAP Guard</h2>
        <p class="mono">GET /api/sol/route-compare · <strong>$0.002 USDC</strong></p>
        <p>Tests 3 trade sizes in parallel, compares direct vs multi-hop bps gain, and checks DexScreener depth to return <code>DIRECT_JUPITER</code>, <code>SPLIT_TWAP</code>, or <code>LOW_LIQUIDITY_ABORT</code>.</p>
      </div>
    </section>

    <section class="card" id="sandbox">
      <h2>Live Zero-Key Solana Swap Sandbox</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:12px;">
        <div>
          <label class="mono">Mode</label>
          <select id="ss-mode">
            <option value="swap-quote">Jupiter v1 Swap Quote</option>
            <option value="route-compare">1x/5x/20x Slippage Curve</option>
            <option value="swap-tx">Unsigned VersionedTransaction</option>
          </select>
        </div>
        <div>
          <label class="mono">Input Mint / Symbol</label>
          <input id="ss-in" value="SOL" />
        </div>
        <div>
          <label class="mono">Output Mint / Symbol</label>
          <input id="ss-out" value="USDC" />
        </div>
        <div>
          <label class="mono">Atomic Amount (0.1 SOL)</label>
          <input id="ss-amt" value="${esc(DEFAULT_AMOUNT_ATOMIC)}" />
        </div>
      </div>
      <div style="margin-bottom:12px;">
        <label class="mono">User Public Key (only used for Unsigned Tx mode)</label>
        <input id="ss-pk" value="${esc(DEFAULT_SAMPLE_USER_PUBKEY)}" />
      </div>
      <button type="button" id="ss-run">Run Live Jupiter Probe</button>
      <pre id="ss-out-pre" style="margin-top:14px;">Click "Run Live Jupiter Probe" to fetch live Jupiter v1 route plans, price impact bps, or simulated unsigned transactions.</pre>
    </section>

    <section class="card" id="pro-kit">
      <h2>$19 SolSwap Jupiter Guard Kit (${manifest.totalFiles} Files · ${manifest.totalBytes} bytes)</h2>
      <p>Zero-dependency Jupiter v1 failover client, 1x/5x/20x TWAP splitter, non-custodial VersionedTransaction preflight validator, DexScreener/RugCheck gate, and Python bot helper.</p>
      <table>
        <thead><tr><th>File</th><th>Lines</th><th>Bytes</th></tr></thead>
        <tbody>
          ${manifest.files.map((f) => `<tr><td class="mono">${esc(f.path)}</td><td>${f.lines}</td><td>${f.bytes}</td></tr>`).join("")}
        </tbody>
      </table>
      <div style="display:grid;grid-template-columns:1fr 2fr auto;gap:10px;margin-top:16px;">
        <select id="ss-pay-chain">${chainOptions}</select>
        <input id="ss-tx" placeholder="Paste 0x... $19+ USDC/USDT txHash to verify on-chain &amp; unlock ZIP" />
        <button type="button" id="ss-verify">Verify &amp; Download</button>
      </div>
      <p id="ss-verify-msg" class="mono" style="margin-top:10px;"></p>
      <p style="margin-top:12px;">
        Pay via <strong>PayPal ($19)</strong>: <a href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener">${esc(PAYPAL_URL)}</a> ·
        <strong>WeChat / Alipay / ENS (${esc(PAY_TO_ADDRESS)})</strong>: <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">psyverse.fun/payment</a> ·
        Or get all kits in the <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Sovereign AI Bundle</a>.
      </p>
    </section>

    <section class="card">
      <h2>MCP &amp; CLI Integration</h2>
      <pre>npx -y github:gewenbo01-debug/solswap-x402 --quote SOL USDC 100000000
npx -y github:gewenbo01-debug/solswap-x402 --compare SOL JUP 1000000000
npx -y github:gewenbo01-debug/solswap-x402 --stdio</pre>
      <p>Remote Streamable HTTP MCP: <code class="mono">${esc(baseUrl)}/mcp</code> · Guides:
        ${SOLSWAP_GUIDES.map((g) => `<a href="/guides/${esc(g.slug)}">${esc(g.slug)}</a>`).join(" · ")}
      </p>
    </section>

    <script>
      document.getElementById("ss-run").addEventListener("click", async () => {
        const mode = document.getElementById("ss-mode").value;
        const inputMint = document.getElementById("ss-in").value.trim();
        const outputMint = document.getElementById("ss-out").value.trim();
        const amount = document.getElementById("ss-amt").value.trim();
        const userPublicKey = document.getElementById("ss-pk").value.trim();
        const out = document.getElementById("ss-out-pre");
        out.textContent = "Querying live Jupiter v1 + DexScreener + RugCheck...";
        try {
          const r = await fetch("/api/preview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode, inputMint, outputMint, amount, userPublicKey })
          });
          out.textContent = JSON.stringify(await r.json(), null, 2);
        } catch (e) {
          out.textContent = "Error: " + e.message;
        }
      });

      document.getElementById("ss-verify").addEventListener("click", async () => {
        const chain = document.getElementById("ss-pay-chain").value;
        const txHash = document.getElementById("ss-tx").value.trim();
        const msg = document.getElementById("ss-verify-msg");
        msg.textContent = "Verifying ERC-20 transfer on-chain...";
        try {
          const r = await fetch("/api/verify-tx", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chain, txHash })
          });
          const data = await r.json();
          if (data.ok && data.downloadUrl) {
            msg.innerHTML = 'Verified! <a href="' + data.downloadUrl + '">Download solswap-jupiter-guard-kit-v1.0.zip</a>';
          } else {
            msg.textContent = data.error || "Verification failed";
          }
        } catch (e) {
          msg.textContent = "Error: " + e.message;
        }
      });
    </script>`;

  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    url: `${baseUrl}/`,
    offers: { "@type": "Offer", price: "0.002", priceCurrency: "USD" },
  });

  return layoutHtml({
    title: `${SERVICE_NAME} — Solana Jupiter v1 Swap Quote, Unsigned Tx & Slippage Guard`,
    description:
      "Zero-API-key Solana Jupiter v1 multi-AMM swap quote, unsigned VersionedTransaction builder & 1x/5x/20x slippage guard via x402 Base USDC & MCP.",
    canonicalUrl: `${baseUrl}/`,
    extraHead: `<script type="application/ld+json">${schemaJson}</script>`,
    bodyHtml,
  });
}

export function renderGuidePage(guide, baseUrl = CANONICAL_URL) {
  const faqSchema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  });

  const bodyHtml = `
    <article class="card">
      <span class="pill">SolSwap x402 Guide</span>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>
      <h2>Frequently Asked Questions</h2>
      ${guide.faqs.map((f) => `<div style="margin-bottom:14px;"><strong>${esc(f.q)}</strong><p>${esc(f.a)}</p></div>`).join("")}
      <div style="margin-top:18px;">
        <a href="/#sandbox" class="btn">Try Live Jupiter Sandbox</a>
        <a href="/" class="btn btn-ghost">Back to SolSwap Home</a>
      </div>
    </article>`;

  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: `${baseUrl}/guides/${guide.slug}`,
    extraHead: `<script type="application/ld+json">${faqSchema}</script>`,
    bodyHtml,
  });
}

export function renderReportPage(sample, baseUrl = CANONICAL_URL) {
  const bodyHtml = `
    <section class="card">
      <span class="pill">SolSwap Live Report</span>
      <h1>Solana Jupiter v1 Execution Snapshot</h1>
      <pre>${esc(JSON.stringify(sample, null, 2))}</pre>
      <a href="/" class="btn">Run Live Quote</a>
    </section>`;

  return layoutHtml({
    title: `Execution Report | ${SERVICE_NAME}`,
    description: "Calibrated Solana Jupiter v1 swap quote & slippage safety report.",
    canonicalUrl: `${baseUrl}/report`,
    bodyHtml,
  });
}

export function renderBadgeSvg(label = "SolSwap x402", status = "Jupiter v1 Ready") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="246" height="28" role="img" aria-label="${esc(label)}">
  <rect width="122" height="28" rx="6" fill="#080c18"/>
  <rect x="116" width="130" height="28" rx="6" fill="#14f195"/>
  <text x="61" y="18" fill="#f8fafc" font-family="ui-sans-serif,system-ui,sans-serif" font-size="12" font-weight="700" text-anchor="middle">${esc(label)}</text>
  <text x="181" y="18" fill="#041d15" font-family="ui-sans-serif,system-ui,sans-serif" font-size="12" font-weight="800" text-anchor="middle">${esc(status)}</text>
</svg>`;
}
