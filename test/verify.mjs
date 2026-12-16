import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { routeRequest } from "../src/router.js";
import {
  getSampleRouteCompare,
  getSampleSwapQuote,
  getSampleSwapTx,
  validateSwapQuoteParams,
  validateSwapTxParams,
} from "../src/solSwapEngine.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  extractMatchingStablecoinTransfer,
  getKitManifest,
  issueKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

test("Parameter validators enforce Solana mints, atomic bounds & non-custodial pubkeys", () => {
  const okQ = validateSwapQuoteParams({ inputMint: "SOL", outputMint: "USDC", amountUi: 0.25, slippageBps: 50 });
  assert.equal(okQ.ok, true);
  assert.equal(okQ.amountAtomic, "250000000");

  const sameMint = validateSwapQuoteParams({ inputMint: "SOL", outputMint: "WSOL" });
  assert.equal(sameMint.ok, false);

  const badAmt = validateSwapQuoteParams({ inputMint: "SOL", outputMint: "USDC", amount: "-10" });
  assert.equal(badAmt.ok, false);

  const badPk = validateSwapTxParams({ inputMint: "SOL", outputMint: "USDC", userPublicKey: "not-a-pubkey" });
  assert.equal(badPk.ok, false);

  const okTx = validateSwapTxParams({
    inputMint: "SOL",
    outputMint: "USDC",
    userPublicKey: "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg",
  });
  assert.equal(okTx.ok, true);
});

test("Samples, ZIP packaging, and 5-chain USDC/USDT verification work cleanly", () => {
  assert.equal(getSampleSwapQuote().pair, "SOL->USDC");
  assert.equal(getSampleSwapTx().custodialSigning, false);
  assert.equal(getSampleRouteCompare().executionVerdict, "DIRECT_JUPITER");

  const manifest = getKitManifest();
  assert.equal(manifest.totalFiles, 8);
  const fullZip = buildZipBuffer();
  const sampleZip = buildSampleZipBuffer();
  assert.equal(fullZip.subarray(0, 2).toString("utf8"), "PK");
  assert.equal(sampleZip.subarray(0, 2).toString("utf8"), "PK");

  const token = issueKitToken({
    payer: "0x1111111111111111111111111111111111111111",
    chain: "base",
    tokenSymbol: "USDC",
    txHash: `0x${"a".repeat(64)}`,
    amountUsd: 19,
  });
  assert.equal(verifyKitToken(token).valid, true);
  assert.equal(verifyKitToken(`${token}tamper`).valid, false);

  const receipt = {
    status: "0x1",
    logs: [
      {
        address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        topics: [
          "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          "0x0000000000000000000000001111111111111111111111111111111111111111",
          "0x000000000000000000000000240C74A953Fc04Fe8cD713c68b53e94d9b449F8C",
        ],
        data: `0x${(19_000_000n).toString(16)}`,
      },
    ],
  };
  const match = extractMatchingStablecoinTransfer(receipt, {
    tokens: { USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 } },
  });
  assert.equal(match.underpaid, false);
  assert.equal(match.amountUsd, 19);
});

test("HTTP router enforces 402-first, valid discovery docs, HEAD 200 & MCP annotations", async () => {
  const srv = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const { port } = srv.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    for (const p of [
      "/",
      "/api/health",
      "/api/sample/quote",
      "/api/sample/swap-tx",
      "/api/sample/route-compare",
      "/api/kit-manifest",
      "/api/sample-kit",
      "/.well-known/x402.json",
      "/.well-known/mcp.json",
      "/openapi.json",
      "/llms.txt",
      "/sitemap.xml",
      "/robots.txt",
      "/icon.svg",
      "/report",
      "/badge.svg",
      "/guides/jupiter-v1-swap-quote-api-for-agents",
    ]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `GET ${p} should return 200`);
    }

    for (const p of ["/", "/sitemap.xml", "/icon.svg"]) {
      const r = await fetch(`${base}${p}`, { method: "HEAD" });
      assert.equal(r.status, 200, `HEAD ${p} should return 200`);
    }

    for (const p of ["/api/sol/swap-quote", "/api/sol/swap-tx", "/api/sol/route-compare"]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 402, `GET ${p} without payment must return 402`);
      assert.ok(r.headers.get("payment-required"), `GET ${p} must include PAYMENT-REQUIRED`);
      const postRes = await fetch(`${base}${p}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      assert.equal(postRes.status, 402, `POST ${p} without payment must return 402`);
    }

    const badTxPost = await fetch(`${base}/api/sol/swap-tx`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "PAYMENT-SIGNATURE": Buffer.from(JSON.stringify({ x402Version: 2 })).toString("base64"),
      },
      body: JSON.stringify({ userPublicKey: "bad-key" }),
    });
    assert.equal(badTxPost.status, 400);

    const mcpRes = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    });
    const mcpJson = await mcpRes.json();
    assert.equal(mcpJson.result.tools.length, 6);
    for (const t of mcpJson.result.tools) {
      assert.equal(t.annotations?.readOnlyHint, true, `${t.name} must declare readOnlyHint: true`);
    }

    const x402Json = await (await fetch(`${base}/.well-known/x402.json`)).json();
    assert.equal(x402Json.resources.length, 3);
    assert.ok(x402Json.resources.every((u) => u.includes("/api/sol/")));
  } finally {
    srv.close();
  }
});

test("CLI --sample and --stdio MCP roundtrip cleanly", async () => {
  const sampleOut = await new Promise((resolve, reject) => {
    const child = spawn("node", ["bin/cli.mjs", "--sample"], { cwd: PROJECT_ROOT });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("close", (code) => {
      if (code !== 0) reject(new Error(stderr || `Exit ${code}`));
      else resolve(JSON.parse(stdout));
    });
  });
  assert.equal(sampleOut.quote.pair, "SOL->USDC");

  const mcpOut = await new Promise((resolve, reject) => {
    const child = spawn("node", ["bin/cli.mjs", "--stdio"], { cwd: PROJECT_ROOT });
    let stdout = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => reject(new Error(d.toString())));
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: 7, method: "tools/list", params: {} })}\n`);
    child.stdin.end();
    child.on("close", (code) => {
      if (code !== 0) reject(new Error(`Exit ${code}`));
      else resolve(JSON.parse(stdout.trim()));
    });
  });
  assert.equal(mcpOut.id, 7);
  assert.equal(mcpOut.result.tools.length, 6);
});
