# SolSwap x402 · Solana DEX Swap Quote & Unsigned Jupiter Transaction Oracle

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-solswap-x402-ce29cd14/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-solswap-x402-ce29cd14)

Zero-API-key Solana DEX swap quote, multi-AMM Jupiter v1 route plan, unsigned `VersionedTransaction` builder, and pre-trade slippage/rug guard via Base USDC x402 & Streamable HTTP/stdio MCP.

## Links

- **Live:** [solswap.psyverse.fun](https://solswap.psyverse.fun)
- **Bundle Hub:** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)
- **GitHub:** [github.com/gewenbo01-debug/solswap-x402](https://github.com/gewenbo01-debug/solswap-x402)
- **Payment Portal:** [psyverse.fun/payment](https://psyverse.fun/payment)

## Paid x402 Endpoints (Base USDC `eip155:8453`)

- `GET/POST /api/sol/swap-quote` (**$0.002**) — Live Jupiter v1 multi-DEX route plan, `outAmount`, `otherAmountThreshold`, `priceImpactPct`, effective execution rate & DexScreener/RugCheck pre-trade check
- `GET/POST /api/sol/swap-tx` (**$0.004**) — Live unsigned Solana `VersionedTransaction` (`swapTransaction` base64) with `dynamicComputeUnitLimit`, `prioritizationFeeLamports`, `simulationError` & `lastValidBlockHeight`
- `GET/POST /api/sol/route-compare` (**$0.002**) — 3-size trade slippage curve (`1x / 5x / 20x`), pool liquidity depth, mint/freeze authority check & `DIRECT_JUPITER` vs `SPLIT_TWAP` vs `LOW_LIQUIDITY_ABORT` verdict

## CLI & Local stdio MCP

```bash
npx -y github:gewenbo01-debug/solswap-x402 --sample
npx -y github:gewenbo01-debug/solswap-x402 --quote SOL USDC 100000000
npx -y github:gewenbo01-debug/solswap-x402 --compare SOL USDC 1000000000
npx -y github:gewenbo01-debug/solswap-x402 --stdio
```

## About

Part of the [Psyverse](https://psyverse.fun) portfolio by [Gewenbo](https://psyverse.fun) (`gewenbo.eth`).
