/**
 * Zero-API-key Solana DEX Swap Quote, Unsigned VersionedTransaction Builder & Multi-Size Slippage Guard.
 */

import crypto from "node:crypto";
import {
  COINBASE_SOL_URL,
  DEFAULT_AMOUNT_ATOMIC,
  DEFAULT_INPUT_MINT,
  DEFAULT_OUTPUT_MINT,
  DEFAULT_SAMPLE_USER_PUBKEY,
  DEFAULT_SLIPPAGE_BPS,
  DEXSCREENER_TOKENS_URL,
  JUPITER_QUOTE_URLS,
  JUPITER_SWAP_URLS,
  KNOWN_SOLANA_TOKENS,
  RUGCHECK_SUMMARY_URL,
} from "./config.js";

const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const MINT_TO_META = Object.fromEntries(
  Object.values(KNOWN_SOLANA_TOKENS).map((t) => [t.mint, t])
);

export function isValidBase58Pubkey(value) {
  return typeof value === "string" && BASE58_RE.test(value.trim());
}

export function resolveMintInput(raw, fallbackMint = DEFAULT_INPUT_MINT) {
  const value = String(raw || "").trim();
  if (!value) {
    const meta = MINT_TO_META[fallbackMint] || { mint: fallbackMint, decimals: 9, symbol: "TOKEN" };
    return { ok: true, ...meta };
  }
  const upper = value.toUpperCase();
  if (KNOWN_SOLANA_TOKENS[upper]) {
    return { ok: true, ...KNOWN_SOLANA_TOKENS[upper] };
  }
  if (!isValidBase58Pubkey(value)) {
    return { ok: false, error: `Invalid Solana token symbol or Base58 mint address: "${value}"` };
  }
  const known = MINT_TO_META[value];
  return {
    ok: true,
    mint: value,
    decimals: known ? known.decimals : null,
    symbol: known ? known.symbol : `${value.slice(0, 4)}..${value.slice(-4)}`,
  };
}

export function validateSwapQuoteParams(raw = {}) {
  const input = resolveMintInput(raw.inputMint, DEFAULT_INPUT_MINT);
  if (!input.ok) return { ok: false, error: input.error };
  const output = resolveMintInput(raw.outputMint, DEFAULT_OUTPUT_MINT);
  if (!output.ok) return { ok: false, error: output.error };
  if (input.mint === output.mint) {
    return { ok: false, error: "inputMint and outputMint must be different tokens." };
  }

  let amountAtomic;
  if (raw.amount !== undefined && raw.amount !== null && String(raw.amount).trim() !== "") {
    const s = String(raw.amount).trim();
    if (!/^\d+$/.test(s)) {
      return { ok: false, error: "amount must be a positive integer in atomic token units." };
    }
    const n = BigInt(s);
    if (n <= 0n || n > 10_000_000_000_000_000_000n) {
      return { ok: false, error: "amount must be between 1 and 1e19 atomic units." };
    }
    amountAtomic = s;
  } else if (raw.amountUi !== undefined && raw.amountUi !== null && String(raw.amountUi).trim() !== "") {
    const ui = Number(raw.amountUi);
    if (!Number.isFinite(ui) || ui <= 0 || ui > 1e9) {
      return { ok: false, error: "amountUi must be a finite positive number <= 1e9." };
    }
    if (input.decimals === null) {
      return { ok: false, error: "amountUi requires a known token symbol (or pass atomic amount directly)." };
    }
    amountAtomic = String(Math.max(1, Math.round(ui * 10 ** input.decimals)));
  } else {
    amountAtomic = DEFAULT_AMOUNT_ATOMIC;
  }

  const slippageBps =
    raw.slippageBps === undefined || raw.slippageBps === null || raw.slippageBps === ""
      ? DEFAULT_SLIPPAGE_BPS
      : Number(raw.slippageBps);
  if (!Number.isInteger(slippageBps) || slippageBps < 1 || slippageBps > 2500) {
    return { ok: false, error: "slippageBps must be an integer between 1 and 2500 (0.01%-25%)." };
  }

  const onlyDirectRoutes =
    raw.onlyDirectRoutes === true || String(raw.onlyDirectRoutes).toLowerCase() === "true";

  return {
    ok: true,
    inputMint: input.mint,
    inputSymbol: input.symbol,
    inputDecimals: input.decimals,
    outputMint: output.mint,
    outputSymbol: output.symbol,
    outputDecimals: output.decimals,
    amountAtomic,
    slippageBps,
    onlyDirectRoutes,
  };
}

export function validateSwapTxParams(raw = {}) {
  const quoteCheck = validateSwapQuoteParams(raw);
  if (!quoteCheck.ok) return quoteCheck;
  const userPublicKey = String(raw.userPublicKey || "").trim();
  if (!isValidBase58Pubkey(userPublicKey)) {
    return {
      ok: false,
      error: "userPublicKey must be a valid Solana Base58 wallet public key (32-44 chars).",
    };
  }
  const maxPriorityLamports =
    raw.maxPriorityLamports === undefined || raw.maxPriorityLamports === null || raw.maxPriorityLamports === ""
      ? 2_000_000
      : Number(raw.maxPriorityLamports);
  if (!Number.isInteger(maxPriorityLamports) || maxPriorityLamports < 0 || maxPriorityLamports > 50_000_000) {
    return { ok: false, error: "maxPriorityLamports must be an integer between 0 and 50000000." };
  }
  return {
    ...quoteCheck,
    userPublicKey,
    maxPriorityLamports,
  };
}

async function fetchJsonWithFailover(urls, init = {}, timeoutMs = 8500, fetchFn = fetch) {
  let lastErr = "Upstream unavailable";
  for (const url of urls) {
    try {
      const res = await fetchFn(url, {
        ...init,
        headers: {
          "User-Agent": "SolSwap-x402/1.0",
          Accept: "application/json",
          ...(init.headers || {}),
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await res.text();
      let data = null;
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
      if (!res.ok) {
        lastErr = data?.error || data?.message || `HTTP ${res.status} from ${url}`;
        continue;
      }
      if (data !== null) return { ok: true, url, data };
      lastErr = `Non-JSON response from ${url}`;
    } catch (err) {
      lastErr = err?.message || String(err);
    }
  }
  return { ok: false, error: lastErr };
}

async function fetchDexScreenerSummary(mint, fetchFn = fetch) {
  try {
    const res = await fetchFn(`${DEXSCREENER_TOKENS_URL}${encodeURIComponent(mint)}`, {
      headers: { "User-Agent": "SolSwap-x402/1.0" },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const pairs = (json?.pairs || []).filter((p) => p.chainId === "solana");
    if (!pairs.length) return { pairCount: 0, topLiquidityUsd: 0, totalLiquidityUsd: 0, priceUsd: null };
    pairs.sort((a, b) => Number(b?.liquidity?.usd || 0) - Number(a?.liquidity?.usd || 0));
    const top = pairs[0];
    const totalLiquidityUsd = pairs.slice(0, 5).reduce((s, p) => s + Number(p?.liquidity?.usd || 0), 0);
    return {
      pairCount: pairs.length,
      topDex: top.dexId || null,
      topPairAddress: top.pairAddress || null,
      topLiquidityUsd: Number(Number(top?.liquidity?.usd || 0).toFixed(2)),
      totalTop5LiquidityUsd: Number(totalLiquidityUsd.toFixed(2)),
      volume24hUsd: Number(Number(top?.volume?.h24 || 0).toFixed(2)),
      fdvUsd: top?.fdv ? Number(top.fdv) : null,
      priceUsd: top?.priceUsd ? Number(top.priceUsd) : null,
      symbol: top?.baseToken?.symbol || null,
    };
  } catch {
    return null;
  }
}

async function fetchRugCheckSummary(mint, fetchFn = fetch) {
  try {
    const res = await fetchFn(`${RUGCHECK_SUMMARY_URL}${encodeURIComponent(mint)}/report/summary`, {
      headers: { "User-Agent": "SolSwap-x402/1.0" },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const risks = Array.isArray(json?.risks) ? json.risks : [];
    return {
      score: json?.score ?? null,
      rugged: Boolean(json?.rugged),
      topRisks: risks.slice(0, 4).map((r) => ({
        name: r.name,
        level: r.level,
        description: r.description,
      })),
    };
  } catch {
    return null;
  }
}

async function fetchSolUsd(fetchFn = fetch) {
  try {
    const res = await fetchFn(COINBASE_SOL_URL, {
      headers: { "User-Agent": "SolSwap-x402/1.0" },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const price = Number(json?.data?.amount);
    return Number.isFinite(price) && price > 0 ? price : null;
  } catch {
    return null;
  }
}

function summarizeRoutePlan(routePlan = []) {
  return routePlan.map((hop, idx) => ({
    hop: idx + 1,
    percent: hop.percent ?? 100,
    amm: hop.swapInfo?.label || "Unknown",
    ammKey: hop.swapInfo?.ammKey || null,
    inputMint: hop.swapInfo?.inputMint || null,
    outputMint: hop.swapInfo?.outputMint || null,
    inAmount: hop.swapInfo?.inAmount || null,
    outAmount: hop.swapInfo?.outAmount || null,
    feeAmount: hop.swapInfo?.feeAmount || null,
    feeMint: hop.swapInfo?.feeMint || null,
  }));
}

function formatUnits(atomicStr, decimals) {
  if (decimals === null || decimals === undefined) return null;
  const n = Number(atomicStr);
  if (!Number.isFinite(n)) return null;
  return Number((n / 10 ** decimals).toFixed(Math.min(decimals, 8)));
}

function computeImpactGrade(priceImpactPct) {
  const pct = Math.abs(Number(priceImpactPct || 0));
  const bps = Number((pct * 100).toFixed(3));
  const grade = bps <= 25 ? "LOW_IMPACT" : bps <= 150 ? "MODERATE_IMPACT" : "HIGH_IMPACT";
  return { priceImpactPct: Number(pct.toFixed(6)), priceImpactBps: bps, impactGrade: grade };
}

function makeReceipt(payload) {
  return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

async function fetchJupiterQuote(params, fetchFn = fetch) {
  const qs = new URLSearchParams({
    inputMint: params.inputMint,
    outputMint: params.outputMint,
    amount: params.amountAtomic,
    slippageBps: String(params.slippageBps),
    ...(params.onlyDirectRoutes ? { onlyDirectRoutes: "true" } : {}),
  });
  const urls = JUPITER_QUOTE_URLS.map((u) => `${u}?${qs.toString()}`);
  return fetchJsonWithFailover(urls, { method: "GET" }, 8500, fetchFn);
}

export async function getSolanaSwapQuote(raw = {}, { fetchFn = fetch } = {}) {
  const params = validateSwapQuoteParams(raw);
  if (!params.ok) {
    throw new Error(params.error);
  }

  const [quoteRes, outDex, rugSummary, solUsd] = await Promise.all([
    fetchJupiterQuote(params, fetchFn),
    fetchDexScreenerSummary(params.outputMint, fetchFn),
    fetchRugCheckSummary(params.outputMint, fetchFn),
    fetchSolUsd(fetchFn),
  ]);

  if (!quoteRes.ok) {
    throw new Error(`Jupiter quote failed: ${quoteRes.error}`);
  }

  const q = quoteRes.data;
  const routeSteps = summarizeRoutePlan(q.routePlan || []);
  const impact = computeImpactGrade(q.priceImpactPct);
  const inUi = formatUnits(q.inAmount || params.amountAtomic, params.inputDecimals);
  const outUi = formatUnits(q.outAmount, params.outputDecimals);
  const minOutUi = formatUnits(q.otherAmountThreshold, params.outputDecimals);
  const effectiveRate =
    inUi && outUi && inUi > 0 ? Number((outUi / inUi).toFixed(8)) : null;

  const core = {
    service: "SolSwap x402",
    chain: "solana-mainnet",
    provider: "jupiter-v1",
    sourceUrl: quoteRes.url.split("?")[0],
    timestamp: new Date().toISOString(),
    pair: `${params.inputSymbol}->${params.outputSymbol}`,
    inputMint: params.inputMint,
    outputMint: params.outputMint,
    inAmount: String(q.inAmount || params.amountAtomic),
    inAmountUi: inUi,
    outAmount: String(q.outAmount),
    outAmountUi: outUi,
    otherAmountThreshold: String(q.otherAmountThreshold),
    minOutAmountUi: minOutUi,
    slippageBps: q.slippageBps ?? params.slippageBps,
    effectiveRate,
    solUsdSpot: solUsd,
    ...impact,
    swapMode: q.swapMode || "ExactIn",
    routeHopCount: routeSteps.length,
    ammsUsed: [...new Set(routeSteps.map((s) => s.amm))],
    routePlan: routeSteps,
    marketSafety: {
      outputDexScreener: outDex,
      outputRugCheck: rugSummary,
    },
    quoteResponse: q,
  };

  return {
    ...core,
    auditReceipt: makeReceipt({
      pair: core.pair,
      inAmount: core.inAmount,
      outAmount: core.outAmount,
      slippageBps: core.slippageBps,
      timestamp: core.timestamp,
    }),
  };
}

export async function buildSolanaSwapTransaction(raw = {}, { fetchFn = fetch } = {}) {
  const params = validateSwapTxParams(raw);
  if (!params.ok) {
    throw new Error(params.error);
  }

  const quoteResult = await getSolanaSwapQuote(params, { fetchFn });
  const swapBody = {
    quoteResponse: quoteResult.quoteResponse,
    userPublicKey: params.userPublicKey,
    wrapAndUnwrapSol: true,
    dynamicComputeUnitLimit: true,
    prioritizationFeeLamports: {
      priorityLevelWithMaxLamports: {
        maxLamports: params.maxPriorityLamports,
        priorityLevel: "high",
      },
    },
  };

  const swapRes = await fetchJsonWithFailover(
    JUPITER_SWAP_URLS,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(swapBody),
    },
    10_000,
    fetchFn
  );

  if (!swapRes.ok) {
    throw new Error(`Jupiter swap tx builder failed: ${swapRes.error}`);
  }

  const txData = swapRes.data;
  const simOk = !txData.simulationError;
  const payload = {
    service: "SolSwap x402",
    chain: "solana-mainnet",
    provider: "jupiter-v1-swap",
    timestamp: new Date().toISOString(),
    custodialSigning: false,
    userPublicKey: params.userPublicKey,
    pair: quoteResult.pair,
    inputMint: quoteResult.inputMint,
    outputMint: quoteResult.outputMint,
    inAmount: quoteResult.inAmount,
    inAmountUi: quoteResult.inAmountUi,
    expectedOutAmount: quoteResult.outAmount,
    expectedOutAmountUi: quoteResult.outAmountUi,
    minOutAmount: quoteResult.otherAmountThreshold,
    slippageBps: quoteResult.slippageBps,
    priceImpactBps: quoteResult.priceImpactBps,
    ammsUsed: quoteResult.ammsUsed,
    swapTransaction: txData.swapTransaction,
    transactionBytesBase64Length: (txData.swapTransaction || "").length,
    transactionVersion: txData.transactionVersion ?? "legacy_or_v0",
    lastValidBlockHeight: txData.lastValidBlockHeight ?? null,
    computeUnitLimit: txData.computeUnitLimit ?? null,
    prioritizationFeeLamports: txData.prioritizationFeeLamports ?? null,
    simulationSlot: txData.simulationSlot ?? null,
    simulationError: txData.simulationError ?? null,
    readyToSign: Boolean(txData.swapTransaction && simOk),
    dynamicSlippageReport: txData.dynamicSlippageReport ?? null,
    marketSafety: quoteResult.marketSafety,
  };

  return {
    ...payload,
    auditReceipt: makeReceipt({
      userPublicKey: payload.userPublicKey,
      inAmount: payload.inAmount,
      expectedOutAmount: payload.expectedOutAmount,
      lastValidBlockHeight: payload.lastValidBlockHeight,
      txSha256: crypto.createHash("sha256").update(payload.swapTransaction || "").digest("hex"),
    }),
  };
}

export async function compareSolanaSwapRoutes(raw = {}, { fetchFn = fetch } = {}) {
  const params = validateSwapQuoteParams(raw);
  if (!params.ok) {
    throw new Error(params.error);
  }

  const baseAmt = BigInt(params.amountAtomic);
  const tiers = [
    { label: "1x", multiplier: 1n, amountAtomic: String(baseAmt) },
    { label: "5x", multiplier: 5n, amountAtomic: String(baseAmt * 5n) },
    { label: "20x", multiplier: 20n, amountAtomic: String(baseAmt * 20n) },
  ];

  const [tierQuotes, directQuoteRes, outDex, rugSummary] = await Promise.all([
    Promise.all(
      tiers.map(async (t) => {
        const res = await fetchJupiterQuote({ ...params, amountAtomic: t.amountAtomic }, fetchFn);
        if (!res.ok) return { tier: t.label, amountAtomic: t.amountAtomic, ok: false, error: res.error };
        const q = res.data;
        const impact = computeImpactGrade(q.priceImpactPct);
        const steps = summarizeRoutePlan(q.routePlan || []);
        return {
          tier: t.label,
          amountAtomic: t.amountAtomic,
          inAmountUi: formatUnits(t.amountAtomic, params.inputDecimals),
          outAmount: String(q.outAmount),
          outAmountUi: formatUnits(q.outAmount, params.outputDecimals),
          ...impact,
          hopCount: steps.length,
          ammsUsed: [...new Set(steps.map((s) => s.amm))],
          ok: true,
        };
      })
    ),
    fetchJupiterQuote({ ...params, onlyDirectRoutes: true }, fetchFn),
    fetchDexScreenerSummary(params.outputMint, fetchFn),
    fetchRugCheckSummary(params.outputMint, fetchFn),
  ]);

  const baseTier = tierQuotes[0];
  if (!baseTier?.ok) {
    throw new Error(`Jupiter multi-size quote failed: ${baseTier?.error || "unavailable"}`);
  }

  const directVsRoutedBps =
    directQuoteRes.ok && BigInt(baseTier.outAmount) > 0n
      ? Number(
          (
            ((Number(BigInt(baseTier.outAmount) - BigInt(directQuoteRes.data.outAmount)) /
              Number(baseTier.outAmount)) *
              10000)
          ).toFixed(2)
        )
      : null;

  const t5 = tierQuotes[1]?.ok ? tierQuotes[1].priceImpactBps : null;
  const t20 = tierQuotes[2]?.ok ? tierQuotes[2].priceImpactBps : null;
  const rugged = Boolean(rugSummary?.rugged);
  const topLiq = outDex?.topLiquidityUsd ?? null;

  let executionVerdict = "DIRECT_JUPITER";
  if (rugged || (topLiq !== null && topLiq > 0 && topLiq < 5000)) {
    executionVerdict = "LOW_LIQUIDITY_ABORT";
  } else if ((t5 !== null && t5 > 100) || (t20 !== null && t20 > 300)) {
    executionVerdict = "SPLIT_TWAP";
  }

  const out = {
    service: "SolSwap x402",
    chain: "solana-mainnet",
    timestamp: new Date().toISOString(),
    pair: `${params.inputSymbol}->${params.outputSymbol}`,
    inputMint: params.inputMint,
    outputMint: params.outputMint,
    slippageBps: params.slippageBps,
    executionVerdict,
    multiHopGainOverDirectBps: directVsRoutedBps,
    sizeCurve: tierQuotes,
    marketSafety: {
      outputDexScreener: outDex,
      outputRugCheck: rugSummary,
    },
  };

  return {
    ...out,
    auditReceipt: makeReceipt({
      pair: out.pair,
      executionVerdict: out.executionVerdict,
      baseOut: baseTier.outAmount,
      timestamp: out.timestamp,
    }),
  };
}

export function getSampleSwapQuote() {
  return {
    service: "SolSwap x402",
    chain: "solana-mainnet",
    provider: "jupiter-v1",
    sample: true,
    pair: "SOL->USDC",
    inputMint: DEFAULT_INPUT_MINT,
    outputMint: DEFAULT_OUTPUT_MINT,
    inAmount: DEFAULT_AMOUNT_ATOMIC,
    inAmountUi: 0.1,
    outAmount: "5505725",
    outAmountUi: 5.505725,
    otherAmountThreshold: "5478196",
    minOutAmountUi: 5.478196,
    slippageBps: 50,
    effectiveRate: 55.05725,
    priceImpactPct: 0.000031,
    priceImpactBps: 0.003,
    impactGrade: "LOW_IMPACT",
    routeHopCount: 1,
    ammsUsed: ["Whirlpool"],
    routePlan: [
      {
        hop: 1,
        percent: 100,
        amm: "Whirlpool",
        inputMint: DEFAULT_INPUT_MINT,
        outputMint: DEFAULT_OUTPUT_MINT,
        inAmount: DEFAULT_AMOUNT_ATOMIC,
        outAmount: "5505725",
      },
    ],
    auditReceipt: "sample-solswap-quote-receipt-v1",
  };
}

export function getSampleSwapTx() {
  return {
    service: "SolSwap x402",
    chain: "solana-mainnet",
    provider: "jupiter-v1-swap",
    sample: true,
    custodialSigning: false,
    userPublicKey: DEFAULT_SAMPLE_USER_PUBKEY,
    pair: "SOL->USDC",
    inAmount: DEFAULT_AMOUNT_ATOMIC,
    inAmountUi: 0.1,
    expectedOutAmount: "5505725",
    expectedOutAmountUi: 5.505725,
    minOutAmount: "5478196",
    slippageBps: 50,
    priceImpactBps: 0.003,
    ammsUsed: ["Whirlpool"],
    swapTransaction: "AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAED...",
    transactionBytesBase64Length: 704,
    lastValidBlockHeight: 461209800,
    computeUnitLimit: 112450,
    prioritizationFeeLamports: 15000,
    simulationError: null,
    readyToSign: true,
    auditReceipt: "sample-solswap-tx-receipt-v1",
  };
}

export function getSampleRouteCompare() {
  return {
    service: "SolSwap x402",
    chain: "solana-mainnet",
    sample: true,
    pair: "SOL->USDC",
    inputMint: DEFAULT_INPUT_MINT,
    outputMint: DEFAULT_OUTPUT_MINT,
    slippageBps: 50,
    executionVerdict: "DIRECT_JUPITER",
    multiHopGainOverDirectBps: 4.2,
    sizeCurve: [
      { tier: "1x", inAmountUi: 0.1, outAmountUi: 5.5057, priceImpactBps: 0.003, impactGrade: "LOW_IMPACT", ammsUsed: ["Whirlpool"], ok: true },
      { tier: "5x", inAmountUi: 0.5, outAmountUi: 27.528, priceImpactBps: 0.015, impactGrade: "LOW_IMPACT", ammsUsed: ["Raydium CLMM"], ok: true },
      { tier: "20x", inAmountUi: 2.0, outAmountUi: 110.105, priceImpactBps: 0.08, impactGrade: "LOW_IMPACT", ammsUsed: ["Raydium CLMM", "Whirlpool"], ok: true },
    ],
    auditReceipt: "sample-solswap-compare-receipt-v1",
  };
}
