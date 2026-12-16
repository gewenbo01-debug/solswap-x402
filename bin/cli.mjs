#!/usr/bin/env node
/**
 * SolSwap x402 CLI & local stdio MCP server.
 */

import readline from "node:readline";
import { CANONICAL_URL } from "../src/config.js";
import { handleMcpRequest } from "../src/mcp.js";
import {
  buildSolanaSwapTransaction,
  compareSolanaSwapRoutes,
  getSampleRouteCompare,
  getSampleSwapQuote,
  getSampleSwapTx,
  getSolanaSwapQuote,
} from "../src/solSwapEngine.js";

function runStdioMcp() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const res = await handleMcpRequest(rpc, { baseUrl: CANONICAL_URL, headers: {} });
      if (res !== null) process.stdout.write(`${JSON.stringify(res)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--stdio")) {
    runStdioMcp();
    return;
  }

  if (args.includes("--sample")) {
    console.log(
      JSON.stringify(
        {
          quote: getSampleSwapQuote(),
          swapTx: getSampleSwapTx(),
          routeCompare: getSampleRouteCompare(),
        },
        null,
        2
      )
    );
    return;
  }

  const quoteIdx = args.indexOf("--quote");
  if (quoteIdx >= 0) {
    const inputMint = args[quoteIdx + 1] || "SOL";
    const outputMint = args[quoteIdx + 2] || "USDC";
    const amount = args[quoteIdx + 3] || "100000000";
    const out = await getSolanaSwapQuote({ inputMint, outputMint, amount });
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  const txIdx = args.indexOf("--tx");
  if (txIdx >= 0) {
    const userPublicKey = args[txIdx + 1];
    const inputMint = args[txIdx + 2] || "SOL";
    const outputMint = args[txIdx + 3] || "USDC";
    const amount = args[txIdx + 4] || "100000000";
    const out = await buildSolanaSwapTransaction({ userPublicKey, inputMint, outputMint, amount });
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  const cmpIdx = args.indexOf("--compare");
  if (cmpIdx >= 0) {
    const inputMint = args[cmpIdx + 1] || "SOL";
    const outputMint = args[cmpIdx + 2] || "USDC";
    const amount = args[cmpIdx + 3] || "100000000";
    const out = await compareSolanaSwapRoutes({ inputMint, outputMint, amount });
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  console.log(`SolSwap x402 CLI (${CANONICAL_URL})
Usage:
  solswap-x402 --sample
  solswap-x402 --quote <inputMint|SOL> <outputMint|USDC> [atomicAmount]
  solswap-x402 --tx <userPublicKey> [inputMint|SOL] [outputMint|USDC] [atomicAmount]
  solswap-x402 --compare <inputMint|SOL> <outputMint|USDC> [atomicAmount]
  solswap-x402 --stdio`);
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err.message }));
  process.exit(1);
});
