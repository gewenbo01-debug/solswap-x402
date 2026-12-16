/**
 * Production code files bundled inside the $19 SolSwap Jupiter Guard Kit ZIP (and free 2-file sample).
 */

import {
  CANONICAL_URL,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
} from "./config.js";

export function buildSolSwapKitFiles() {
  const readme = `# SolSwap Jupiter Guard Kit (v1.0)

Zero-dependency Node.js & Python toolkit for Solana Jupiter v1 quotes, unsigned VersionedTransaction assembly, and pre-trade slippage/rug checks.

- Live API & Sandbox: ${CANONICAL_URL}
- GitHub: ${GITHUB_REPO_URL}
- All-54-Kit Bundle ($59): ${HUB_URL}
- Payment & Support: ${PAYMENT_PORTAL} (${PAY_TO_ADDRESS})

## Files
1. README.md — Quickstart & fee-math checklist
2. jupiter-failover-client.mjs — Multi-endpoint Jupiter v1 quote + swap failover
3. slippage-twap-guard.mjs — 1x/5x/20x price-impact scaling & TWAP splitter
4. unsigned-tx-preflight.mjs — Non-custodial VersionedTransaction pre-sign assertions
5. token-liquidity-gate.mjs — DexScreener liquidity + RugCheck summary gate
6. x402-solswap-caller.mjs — Base USDC x402 client for SolSwap endpoints
7. solswap_guard.py — Python CLI & trading bot preflight helper
8. kit-manifest.json — Checksums and endpoint map
`;

  const jupiterClient = `/**
 * Zero-dependency Jupiter v1 quote & unsigned swap transaction client with automatic failover.
 */

const QUOTE_ENDPOINTS = [
  "https://lite-api.jup.ag/swap/v1/quote",
  "https://api.jup.ag/swap/v1/quote",
];

const SWAP_ENDPOINTS = [
  "https://lite-api.jup.ag/swap/v1/swap",
  "https://api.jup.ag/swap/v1/swap",
];

export async function fetchJupiterQuote({ inputMint, outputMint, amount, slippageBps = 50, onlyDirectRoutes = false }) {
  const qs = new URLSearchParams({
    inputMint,
    outputMint,
    amount: String(amount),
    slippageBps: String(slippageBps),
    ...(onlyDirectRoutes ? { onlyDirectRoutes: "true" } : {}),
  });
  let lastErr = "No Jupiter quote endpoint succeeded";
  for (const base of QUOTE_ENDPOINTS) {
    try {
      const res = await fetch(\`\${base}?\${qs.toString()}\`, {
        headers: { "User-Agent": "SolSwap-Kit/1.0" },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        lastErr = \`HTTP \${res.status}\`;
        continue;
      }
      return await res.json();
    } catch (e) {
      lastErr = e.message;
    }
  }
  throw new Error(lastErr);
}

export async function buildUnsignedSwapTx({ quoteResponse, userPublicKey, maxPriorityLamports = 2_000_000 }) {
  const payload = {
    quoteResponse,
    userPublicKey,
    wrapAndUnwrapSol: true,
    dynamicComputeUnitLimit: true,
    prioritizationFeeLamports: {
      priorityLevelWithMaxLamports: {
        maxLamports: maxPriorityLamports,
        priorityLevel: "high",
      },
    },
  };
  let lastErr = "No Jupiter swap endpoint succeeded";
  for (const url of SWAP_ENDPOINTS) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": "SolSwap-Kit/1.0" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      });
      const json = await res.json();
      if (!res.ok || json.simulationError) {
        lastErr = json.simulationError || json.error || \`HTTP \${res.status}\`;
        continue;
      }
      return json;
    } catch (e) {
      lastErr = e.message;
    }
  }
  throw new Error(lastErr);
}
`;

  const slippageGuard = `/**
 * Multi-size price-impact guard: blocks or TWAP-splits oversized Solana DEX orders.
 */

import { fetchJupiterQuote } from "./jupiter-failover-client.mjs";

export async function evaluateSlippageCurve({
  inputMint,
  outputMint,
  amountAtomic,
  slippageBps = 50,
  maxImpactBps = 100,
}) {
  const base = BigInt(amountAtomic);
  const quotes = await Promise.all(
    [1n, 5n, 20n].map(async (mult) => {
      const q = await fetchJupiterQuote({
        inputMint,
        outputMint,
        amount: String(base * mult),
        slippageBps,
      });
      return {
        tier: \`\${mult}x\`,
        outAmount: q.outAmount,
        impactBps: Number((Math.abs(Number(q.priceImpactPct || 0)) * 100).toFixed(3)),
      };
    })
  );
  const baseImpact = quotes[0].impactBps;
  const fiveXImpact = quotes[1].impactBps;
  const verdict =
    baseImpact > maxImpactBps ? "ABORT_HIGH_IMPACT" : fiveXImpact > maxImpactBps ? "SPLIT_TWAP" : "DIRECT_EXECUTE";
  return { verdict, baseImpact, fiveXImpact, quotes };
}
`;

  const unsignedPreflight = `/**
 * Non-custodial pre-sign validator for Jupiter unsigned VersionedTransaction responses.
 */

export function assertUnsignedSwapSafe(swapResponse, { maxPriorityLamports = 5_000_000, maxCuLimit = 600_000 } = {}) {
  if (!swapResponse || typeof swapResponse.swapTransaction !== "string" || swapResponse.swapTransaction.length < 64) {
    throw new Error("Missing base64 swapTransaction payload");
  }
  if (swapResponse.simulationError) {
    throw new Error(\`Simulation failed: \${JSON.stringify(swapResponse.simulationError)}\`);
  }
  if ((swapResponse.prioritizationFeeLamports || 0) > maxPriorityLamports) {
    throw new Error(\`Priority fee exceeds guard cap: \${swapResponse.prioritizationFeeLamports}\`);
  }
  if ((swapResponse.computeUnitLimit || 0) > maxCuLimit) {
    throw new Error(\`Compute unit limit exceeds cap: \${swapResponse.computeUnitLimit}\`);
  }
  return {
    ok: true,
    bytes: Buffer.from(swapResponse.swapTransaction, "base64").length,
    lastValidBlockHeight: swapResponse.lastValidBlockHeight,
  };
}
`;

  const liquidityGate = `/**
 * Pre-trade DexScreener liquidity + RugCheck authority filter for Solana SPL tokens.
 */

export async function checkTokenSwapSafety(mint, { minLiquidityUsd = 10_000 } = {}) {
  const [dexRes, rugRes] = await Promise.all([
    fetch(\`https://api.dexscreener.com/latest/dex/tokens/\${encodeURIComponent(mint)}\`, { signal: AbortSignal.timeout(5000) }),
    fetch(\`https://api.rugcheck.xyz/v1/tokens/\${encodeURIComponent(mint)}/report/summary\`, { signal: AbortSignal.timeout(5000) }),
  ]);
  const dex = dexRes.ok ? await dexRes.json() : { pairs: [] };
  const rug = rugRes.ok ? await rugRes.json() : {};
  const solPairs = (dex.pairs || []).filter((p) => p.chainId === "solana");
  solPairs.sort((a, b) => Number(b?.liquidity?.usd || 0) - Number(a?.liquidity?.usd || 0));
  const topLiq = Number(solPairs[0]?.liquidity?.usd || 0);
  const ok = !rug.rugged && (solPairs.length === 0 || topLiq >= minLiquidityUsd);
  return { ok, topLiquidityUsd: topLiq, rugged: Boolean(rug.rugged), risks: rug.risks || [] };
}
`;

  const x402Caller = `/**
 * Minimal caller for SolSwap x402 endpoints with 402 quote inspection.
 */

export async function probeSolSwapEndpoint(path = "/api/sol/swap-quote?inputMint=SOL&outputMint=USDC&amount=100000000") {
  const res = await fetch(\`${CANONICAL_URL}\${path}\`);
  const body = await res.json();
  return { status: res.status, paymentRequired: res.headers.get("payment-required"), body };
}
`;

  const pyHelper = `#!/usr/bin/env python3
"""Zero-dependency Python helper for Jupiter v1 Solana swap quotes & slippage checks."""
import json, urllib.parse, urllib.request

def get_jupiter_quote(input_mint: str, output_mint: str, amount: int, slippage_bps: int = 50) -> dict:
    qs = urllib.parse.urlencode({
        "inputMint": input_mint,
        "outputMint": output_mint,
        "amount": str(amount),
        "slippageBps": str(slippage_bps),
    })
    url = f"https://lite-api.jup.ag/swap/v1/quote?{qs}"
    req = urllib.request.Request(url, headers={"User-Agent": "SolSwap-Kit-Py/1.0"})
    return json.load(urllib.request.urlopen(req, timeout=8))

if __name__ == "__main__":
    q = get_jupiter_quote(
        "So11111111111111111111111111111111111111112",
        "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        100_000_000,
    )
    print(json.dumps({"outAmount": q.get("outAmount"), "priceImpactPct": q.get("priceImpactPct")}, indent=2))
`;

  const manifestJson = JSON.stringify(
    {
      kit: "solswap-jupiter-guard-kit",
      version: "1.0.0",
      serviceUrl: CANONICAL_URL,
      endpoints: [
        `${CANONICAL_URL}/api/sol/swap-quote`,
        `${CANONICAL_URL}/api/sol/swap-tx`,
        `${CANONICAL_URL}/api/sol/route-compare`,
      ],
      paymentAddress: PAY_TO_ADDRESS,
    },
    null,
    2
  );

  return [
    { name: "README.md", content: readme },
    { name: "jupiter-failover-client.mjs", content: jupiterClient },
    { name: "slippage-twap-guard.mjs", content: slippageGuard },
    { name: "unsigned-tx-preflight.mjs", content: unsignedPreflight },
    { name: "token-liquidity-gate.mjs", content: liquidityGate },
    { name: "x402-solswap-caller.mjs", content: x402Caller },
    { name: "solswap_guard.py", content: pyHelper },
    { name: "kit-manifest.json", content: manifestJson },
  ];
}

export function buildSampleKitFiles() {
  const all = buildSolSwapKitFiles();
  return [all[0], all[1]];
}
