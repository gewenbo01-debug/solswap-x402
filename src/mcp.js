/**
 * Streamable HTTP & stdio MCP Server for SolSwap x402.
 */

import { CANONICAL_URL, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  buildSolanaSwapTransaction,
  compareSolanaSwapRoutes,
  getSampleRouteCompare,
  getSampleSwapQuote,
  getSampleSwapTx,
  getSolanaSwapQuote,
  validateSwapQuoteParams,
  validateSwapTxParams,
} from "./solSwapEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "get_solana_swap_quote",
    description:
      "Fetch a live Solana Jupiter v1 multi-DEX swap quote with routePlan hops, priceImpactBps, minimum output, and DexScreener/RugCheck safety (or sample=true).",
    annotations: {
      title: "Solana Jupiter v1 Swap Quote",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        inputMint: { type: "string", minLength: 2, maxLength: 44, description: "Token symbol (SOL, USDC, JUP) or Base58 SPL mint" },
        outputMint: { type: "string", minLength: 2, maxLength: 44, description: "Token symbol or Base58 SPL mint" },
        amount: { type: "string", pattern: "^[0-9]{1,20}$", description: "Input amount in atomic units (e.g. 100000000 for 0.1 SOL)" },
        slippageBps: { type: "integer", minimum: 1, maximum: 2500, description: "Slippage tolerance in basis points (default 50)" },
        onlyDirectRoutes: { type: "boolean", description: "Restrict to single-hop direct pools only" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "build_unsigned_solana_swap_tx",
    description:
      "Assemble an unsigned base64 Solana VersionedTransaction via Jupiter v1 swap API with dynamicComputeUnitLimit and simulationError check (never requests private keys).",
    annotations: {
      title: "Unsigned Solana Swap Transaction Builder",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        userPublicKey: { type: "string", minLength: 32, maxLength: 44, description: "User Solana Base58 wallet public key" },
        inputMint: { type: "string", minLength: 2, maxLength: 44, description: "Token symbol or Base58 SPL mint" },
        outputMint: { type: "string", minLength: 2, maxLength: 44, description: "Token symbol or Base58 SPL mint" },
        amount: { type: "string", pattern: "^[0-9]{1,20}$", description: "Input amount in atomic units" },
        slippageBps: { type: "integer", minimum: 1, maximum: 2500 },
        maxPriorityLamports: { type: "integer", minimum: 0, maximum: 50000000 },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "compare_solana_swap_routes",
    description:
      "Compare 1x, 5x, and 20x trade size price-impact curves, direct vs multi-hop routing gain, and DexScreener/RugCheck liquidity before executing a Solana swap.",
    annotations: {
      title: "Solana 1x/5x/20x Slippage & Liquidity Guard",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        inputMint: { type: "string", minLength: 2, maxLength: 44 },
        outputMint: { type: "string", minLength: 2, maxLength: 44 },
        amount: { type: "string", pattern: "^[0-9]{1,20}$" },
        slippageBps: { type: "integer", minimum: 1, maximum: 2500 },
        sample: { type: "boolean" },
      },
    },
  },
  {
    name: "get_solana_swap_quote_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): live Jupiter v1 Solana swap quote, routePlan hops, market safety & SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Solana Swap Quote (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        inputMint: { type: "string", minLength: 2, maxLength: 44 },
        outputMint: { type: "string", minLength: 2, maxLength: 44 },
        amount: { type: "string", pattern: "^[0-9]{1,20}$" },
        slippageBps: { type: "integer", minimum: 1, maximum: 2500 },
        onlyDirectRoutes: { type: "boolean" },
      },
    },
  },
  {
    name: "build_unsigned_solana_swap_tx_paid",
    description:
      "Paid x402 endpoint ($0.004 Base USDC): build unsigned Solana VersionedTransaction with simulation preflight & SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Unsigned Solana Swap Tx Builder (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["userPublicKey"],
      properties: {
        userPublicKey: { type: "string", minLength: 32, maxLength: 44 },
        inputMint: { type: "string", minLength: 2, maxLength: 44 },
        outputMint: { type: "string", minLength: 2, maxLength: 44 },
        amount: { type: "string", pattern: "^[0-9]{1,20}$" },
        slippageBps: { type: "integer", minimum: 1, maximum: 2500 },
        maxPriorityLamports: { type: "integer", minimum: 0, maximum: 50000000 },
      },
    },
  },
  {
    name: "compare_solana_swap_routes_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): 1x/5x/20x Solana slippage curve, direct vs routed gain & TWAP verdict.",
    annotations: {
      title: "Paid Solana Route & Slippage Comparator (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        inputMint: { type: "string", minLength: 2, maxLength: 44 },
        outputMint: { type: "string", minLength: 2, maxLength: 44 },
        amount: { type: "string", pattern: "^[0-9]{1,20}$" },
        slippageBps: { type: "integer", minimum: 1, maximum: 2500 },
      },
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonRpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

function toolResult(data, isError = false) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
    isError,
  };
}

async function runPaidMcpTool({ headers, baseUrl, pathname, amountAtomic, description, runner }) {
  const resourceUrl = `${baseUrl}${pathname}`;
  const paymentPayload = extractPaymentHeader(headers);
  if (!paymentPayload) {
    return toolResult(buildPaymentRequiredBody({ amountAtomic, resourceUrl, description }), true);
  }
  const settled = await verifyAndSettleX402({ paymentPayload, amountAtomic, resourceUrl, description });
  if (!settled.ok) {
    return toolResult(
      {
        ...buildPaymentRequiredBody({ amountAtomic, resourceUrl, description }),
        verificationFailedReason: settled.reason,
      },
      true
    );
  }
  const out = await runner();
  return toolResult({ ...out, x402_settlement: settled.settlement }, false);
}

export async function handleMcpRequest(rpc, { baseUrl = CANONICAL_URL, headers = {} } = {}) {
  if (!rpc || typeof rpc !== "object") {
    return jsonRpcError(null, -32600, "Invalid JSON-RPC request");
  }
  const { id = null, method, params = {} } = rpc;

  if (method === "notifications/initialized") {
    return null;
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: params?.protocolVersion || "2025-03-26",
        serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
        capabilities: { tools: { listChanged: false } },
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOL_LIST } };
  }

  if (method === "tools/call") {
    const name = params?.name;
    const args = params?.arguments || {};

    try {
      if (name === "get_solana_swap_quote") {
        if (args.sample) return { jsonrpc: "2.0", id, result: toolResult(getSampleSwapQuote()) };
        const chk = validateSwapQuoteParams(args);
        if (!chk.ok) return { jsonrpc: "2.0", id, result: toolResult({ error: chk.error }, true) };
        const data = await getSolanaSwapQuote(args);
        return { jsonrpc: "2.0", id, result: toolResult(data) };
      }

      if (name === "build_unsigned_solana_swap_tx") {
        if (args.sample) return { jsonrpc: "2.0", id, result: toolResult(getSampleSwapTx()) };
        const chk = validateSwapTxParams(args);
        if (!chk.ok) return { jsonrpc: "2.0", id, result: toolResult({ error: chk.error }, true) };
        const data = await buildSolanaSwapTransaction(args);
        return { jsonrpc: "2.0", id, result: toolResult(data) };
      }

      if (name === "compare_solana_swap_routes") {
        if (args.sample) return { jsonrpc: "2.0", id, result: toolResult(getSampleRouteCompare()) };
        const chk = validateSwapQuoteParams(args);
        if (!chk.ok) return { jsonrpc: "2.0", id, result: toolResult({ error: chk.error }, true) };
        const data = await compareSolanaSwapRoutes(args);
        return { jsonrpc: "2.0", id, result: toolResult(data) };
      }

      if (name === "get_solana_swap_quote_paid") {
        const chk = validateSwapQuoteParams(args);
        if (!chk.ok) return { jsonrpc: "2.0", id, result: toolResult({ error: chk.error }, true) };
        const res = await runPaidMcpTool({
          headers,
          baseUrl,
          pathname: "/api/sol/swap-quote",
          amountAtomic: PRICING.quoteAtomic,
          description: "Live Solana Jupiter v1 swap quote ($0.002 Base USDC)",
          runner: () => getSolanaSwapQuote(args),
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      if (name === "build_unsigned_solana_swap_tx_paid") {
        const chk = validateSwapTxParams(args);
        if (!chk.ok) return { jsonrpc: "2.0", id, result: toolResult({ error: chk.error }, true) };
        const res = await runPaidMcpTool({
          headers,
          baseUrl,
          pathname: "/api/sol/swap-tx",
          amountAtomic: PRICING.txBuildAtomic,
          description: "Unsigned Solana VersionedTransaction builder ($0.004 Base USDC)",
          runner: () => buildSolanaSwapTransaction(args),
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      if (name === "compare_solana_swap_routes_paid") {
        const chk = validateSwapQuoteParams(args);
        if (!chk.ok) return { jsonrpc: "2.0", id, result: toolResult({ error: chk.error }, true) };
        const res = await runPaidMcpTool({
          headers,
          baseUrl,
          pathname: "/api/sol/route-compare",
          amountAtomic: PRICING.compareAtomic,
          description: "Solana 1x/5x/20x slippage curve comparator ($0.002 Base USDC)",
          runner: () => compareSolanaSwapRoutes(args),
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      return jsonRpcError(id, -32601, `Unknown tool: ${name}`);
    } catch (err) {
      return { jsonrpc: "2.0", id, result: toolResult({ error: err?.message || String(err) }, true) };
    }
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}
