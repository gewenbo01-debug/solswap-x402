/**
 * Discovery descriptors for SolSwap x402: /.well-known/x402.json, /.well-known/mcp.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  DEFAULT_AMOUNT_ATOMIC,
  DEFAULT_INPUT_MINT,
  DEFAULT_OUTPUT_MINT,
  DEFAULT_SAMPLE_USER_PUBKEY,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { getSampleRouteCompare, getSampleSwapQuote, getSampleSwapTx } from "./solSwapEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "GET",
      url: `${baseUrl}/api/sol/swap-quote`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Live Solana Jupiter v1 multi-AMM swap quote, routePlan hops, priceImpactBps & DexScreener/RugCheck safety ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.quoteAtomic,
        "Live Solana Jupiter v1 swap quote & multi-DEX route plan ($0.002 Base USDC)",
        `${baseUrl}/api/sol/swap-quote`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/sol/swap-tx`,
      pricing: "$0.004 USDC (Base)",
      description:
        "Build unsigned Solana VersionedTransaction (base64) via Jupiter v1 swap API with simulation preflight & dynamic CU ($0.004 Base USDC)",
      accepts: buildAccept(
        PRICING.txBuildAtomic,
        "Unsigned Solana Jupiter VersionedTransaction builder with simulation preflight ($0.004 Base USDC)",
        `${baseUrl}/api/sol/swap-tx`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/sol/route-compare`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Compare 1x/5x/20x Solana trade slippage curves, direct vs multi-hop bps gain & TWAP split recommendation ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.compareAtomic,
        "Solana 1x/5x/20x slippage curve & multi-hop route comparator ($0.002 Base USDC)",
        `${baseUrl}/api/sol/route-compare`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Solana Jupiter v1 Swap Quote, Unsigned VersionedTransaction & Slippage Guard`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/quote`,
    resources: [
      `${baseUrl}/api/sol/swap-quote`,
      `${baseUrl}/api/sol/swap-tx`,
      `${baseUrl}/api/sol/route-compare`,
    ],
    accepts: endpoints[0].accepts,
    provider: {
      name: SERVICE_NAME,
      description:
        "Zero-API-key Solana DEX swap quotes, multi-AMM Jupiter v1 route plans, unsigned VersionedTransaction builder & slippage curve guard via Base USDC x402 or MCP.",
      ens: "gewenbo.eth",
      wallet: PAY_TO_ADDRESS,
      url: baseUrl,
      github: GITHUB_REPO_URL,
      paymentPortal: PAYMENT_PORTAL,
      bundleHub: HUB_URL,
    },
    mcp: {
      transport: "streamable-http",
      url: `${baseUrl}/mcp`,
      tools: [
        "get_solana_swap_quote",
        "build_unsigned_solana_swap_tx",
        "compare_solana_swap_routes",
        "get_solana_swap_quote_paid",
        "build_unsigned_solana_swap_tx_paid",
        "compare_solana_swap_routes_paid",
      ],
    },
    endpoints,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_NAME,
    id: `io.github.gewenbo01-debug/${SERVICE_ID}`,
    version: SERVICE_VERSION,
    description:
      "Zero-API-key Solana Jupiter v1 swap quote, unsigned VersionedTransaction builder, and 1x/5x/20x slippage guard.",
    transport: "streamable-http",
    endpoint: `${baseUrl}/mcp`,
    registryName: `io.github.gewenbo01-debug/${SERVICE_ID}`,
    homepage: baseUrl,
    repository: GITHUB_REPO_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  return {
    openapi: "3.1.0",
    info: {
      title: `${SERVICE_NAME} API`,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key Solana Jupiter v1 DEX swap quotes, unsigned VersionedTransaction assembly with simulation preflight, and multi-size slippage curve analysis via Base USDC x402 or MCP.",
      "x-guidance":
        "Use FREE /api/sample/quote, /api/sample/swap-tx, and /api/sample/route-compare to inspect response schemas. Use PAID /api/sol/swap-quote ($0.002), /api/sol/swap-tx ($0.004), or /api/sol/route-compare ($0.002) via Base USDC x402.",
      contact: { name: "Gewenbo", url: PAYMENT_PORTAL },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "healthCheck",
          summary: "Service health & payment config",
          security: [],
          responses: { "200": { description: "Healthy service status" } },
        },
      },
      "/api/sample/quote": {
        get: {
          operationId: "sampleSwapQuote",
          summary: "Free Solana Jupiter swap quote sample",
          security: [],
          responses: {
            "200": {
              description: "Sample swap quote",
              content: { "application/json": { example: getSampleSwapQuote() } },
            },
          },
        },
      },
      "/api/sample/swap-tx": {
        get: {
          operationId: "sampleSwapTx",
          summary: "Free unsigned Solana VersionedTransaction sample",
          security: [],
          responses: {
            "200": {
              description: "Sample unsigned transaction response",
              content: { "application/json": { example: getSampleSwapTx() } },
            },
          },
        },
      },
      "/api/sample/route-compare": {
        get: {
          operationId: "sampleRouteCompare",
          summary: "Free Solana 1x/5x/20x slippage curve sample",
          security: [],
          responses: {
            "200": {
              description: "Sample multi-size slippage curve",
              content: { "application/json": { example: getSampleRouteCompare() } },
            },
          },
        },
      },
      "/api/sol/swap-quote": {
        get: {
          operationId: "getSolanaSwapQuoteX402",
          summary: "Live Jupiter v1 Solana swap quote & multi-AMM route plan ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "inputMint", in: "query", required: false, schema: { type: "string", default: DEFAULT_INPUT_MINT } },
            { name: "outputMint", in: "query", required: false, schema: { type: "string", default: DEFAULT_OUTPUT_MINT } },
            { name: "amount", in: "query", required: false, schema: { type: "string", default: DEFAULT_AMOUNT_ATOMIC } },
            { name: "slippageBps", in: "query", required: false, schema: { type: "string", default: "50" } },
          ],
          responses: {
            "200": {
              description: "Jupiter v1 swap quote with routePlan and marketSafety",
              content: { "application/json": { example: getSampleSwapQuote() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postSolanaSwapQuoteX402",
          summary: "Live Jupiter v1 Solana swap quote via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    inputMint: { type: "string", default: "SOL" },
                    outputMint: { type: "string", default: "USDC" },
                    amount: { type: "string", default: DEFAULT_AMOUNT_ATOMIC },
                    slippageBps: { type: "number", default: 50 },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Jupiter v1 swap quote",
              content: { "application/json": { example: getSampleSwapQuote() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/sol/swap-tx": {
        get: {
          operationId: "getSolanaSwapTxX402",
          summary: "Build unsigned Solana VersionedTransaction via Jupiter ($0.004 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.004", currency: "USD" },
          },
          parameters: [
            { name: "userPublicKey", in: "query", required: true, schema: { type: "string", default: DEFAULT_SAMPLE_USER_PUBKEY } },
            { name: "inputMint", in: "query", required: false, schema: { type: "string", default: "SOL" } },
            { name: "outputMint", in: "query", required: false, schema: { type: "string", default: "USDC" } },
            { name: "amount", in: "query", required: false, schema: { type: "string", default: DEFAULT_AMOUNT_ATOMIC } },
            { name: "slippageBps", in: "query", required: false, schema: { type: "string", default: "50" } },
          ],
          responses: {
            "200": {
              description: "Unsigned Solana VersionedTransaction with simulation preflight",
              content: { "application/json": { example: getSampleSwapTx() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postSolanaSwapTxX402",
          summary: "Build unsigned Solana VersionedTransaction via POST ($0.004 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.004", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["userPublicKey"],
                  properties: {
                    userPublicKey: { type: "string", default: DEFAULT_SAMPLE_USER_PUBKEY },
                    inputMint: { type: "string", default: "SOL" },
                    outputMint: { type: "string", default: "USDC" },
                    amount: { type: "string", default: DEFAULT_AMOUNT_ATOMIC },
                    slippageBps: { type: "number", default: 50 },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Unsigned Solana VersionedTransaction",
              content: { "application/json": { example: getSampleSwapTx() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/sol/route-compare": {
        get: {
          operationId: "getSolanaRouteCompareX402",
          summary: "Compare 1x/5x/20x Solana trade slippage curves & liquidity safety ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "inputMint", in: "query", required: false, schema: { type: "string", default: "SOL" } },
            { name: "outputMint", in: "query", required: false, schema: { type: "string", default: "USDC" } },
            { name: "amount", in: "query", required: false, schema: { type: "string", default: DEFAULT_AMOUNT_ATOMIC } },
            { name: "slippageBps", in: "query", required: false, schema: { type: "string", default: "50" } },
          ],
          responses: {
            "200": {
              description: "1x/5x/20x slippage curve & TWAP split verdict",
              content: { "application/json": { example: getSampleRouteCompare() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postSolanaRouteCompareX402",
          summary: "Compare 1x/5x/20x Solana trade slippage curves via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    inputMint: { type: "string", default: "SOL" },
                    outputMint: { type: "string", default: "USDC" },
                    amount: { type: "string", default: DEFAULT_AMOUNT_ATOMIC },
                    slippageBps: { type: "number", default: 50 },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "1x/5x/20x slippage curve",
              content: { "application/json": { example: getSampleRouteCompare() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/mcp": {
        post: {
          operationId: "mcpEndpoint",
          summary: "Streamable HTTP MCP server (6 read-only tools)",
          security: [],
          responses: { "200": { description: "JSON-RPC 2.0 MCP response" } },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key Solana Jupiter v1 DEX swap quote, unsigned VersionedTransaction builder, and 1x/5x/20x slippage guard via x402 Base USDC & MCP.

## Base URL
${baseUrl}

## Paid x402 Endpoints (Base USDC eip155:8453)
- GET/POST ${baseUrl}/api/sol/swap-quote ($0.002) — Live Jupiter v1 swap quote, multi-AMM route plan, priceImpactBps & DexScreener/RugCheck safety
- GET/POST ${baseUrl}/api/sol/swap-tx ($0.004) — Non-custodial unsigned VersionedTransaction (base64) with simulationError & dynamicComputeUnitLimit
- GET/POST ${baseUrl}/api/sol/route-compare ($0.002) — 1x/5x/20x trade slippage curve, direct vs routed bps & TWAP split recommendation

## Free Endpoints & MCP
- GET ${baseUrl}/api/sample/quote
- GET ${baseUrl}/api/sample/swap-tx
- GET ${baseUrl}/api/sample/route-compare
- POST ${baseUrl}/mcp (Streamable HTTP MCP · 6 read-only tools)
- GET ${baseUrl}/api/sample-kit (Free 2-file starter ZIP)

## $19 SolSwap Jupiter Guard Kit ZIP (8 production files)
Pay $19 USDC/USDT on Base, Arbitrum, Optimism, Polygon, or Ethereum to ${PAY_TO_ADDRESS} (gewenbo.eth), or $19 via PayPal (https://paypal.me/gewenbo888/19), then verify txHash at POST ${baseUrl}/api/verify-tx.
Or unlock all kits in the $59 Sovereign AI Bundle at ${HUB_URL}.
`;
}
