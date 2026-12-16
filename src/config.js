/**
 * Core configuration for SolSwap x402.
 */

export const SERVICE_ID = "solswap-x402";
export const SERVICE_NAME = "SolSwap x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://solswap.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/solswap-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/solswap-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/solswap-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.SOLSWAP_LICENSE_SECRET || "solswap-x402-jupiter-guard-kit-secret-2026";

export const PRICING = {
  quoteAtomic: "2000", // $0.002 USDC on Base
  txBuildAtomic: "4000", // $0.004 USDC on Base
  compareAtomic: "2000", // $0.002 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const JUPITER_QUOTE_URLS = [
  "https://lite-api.jup.ag/swap/v1/quote",
  "https://api.jup.ag/swap/v1/quote",
];

export const JUPITER_SWAP_URLS = [
  "https://lite-api.jup.ag/swap/v1/swap",
  "https://api.jup.ag/swap/v1/swap",
];

export const DEXSCREENER_TOKENS_URL = "https://api.dexscreener.com/latest/dex/tokens/";
export const RUGCHECK_SUMMARY_URL = "https://api.rugcheck.xyz/v1/tokens/";
export const COINBASE_SOL_URL = "https://api.coinbase.com/v2/prices/SOL-USD/spot";

export const KNOWN_SOLANA_TOKENS = {
  SOL: { mint: "So11111111111111111111111111111111111111112", decimals: 9, symbol: "SOL" },
  WSOL: { mint: "So11111111111111111111111111111111111111112", decimals: 9, symbol: "SOL" },
  USDC: { mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", decimals: 6, symbol: "USDC" },
  USDT: { mint: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", decimals: 6, symbol: "USDT" },
  JUP: { mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", decimals: 6, symbol: "JUP" },
  RAY: { mint: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R", decimals: 6, symbol: "RAY" },
  BONK: { mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", decimals: 5, symbol: "BONK" },
  WIF: { mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm", decimals: 6, symbol: "WIF" },
  JLP: { mint: "27G8MtK7VtTcCHkpASjSDdkWWYfoqT6ggEuKidVJidD4", decimals: 6, symbol: "JLP" },
  JITOSOL: { mint: "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn", decimals: 9, symbol: "JitoSOL" },
  MSOL: { mint: "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So", decimals: 9, symbol: "mSOL" },
  PYTH: { mint: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3", decimals: 6, symbol: "PYTH" },
};

export const DEFAULT_INPUT_MINT = KNOWN_SOLANA_TOKENS.SOL.mint;
export const DEFAULT_OUTPUT_MINT = KNOWN_SOLANA_TOKENS.USDC.mint;
export const DEFAULT_AMOUNT_ATOMIC = "100000000"; // 0.1 SOL
export const DEFAULT_SLIPPAGE_BPS = 50;
export const DEFAULT_SAMPLE_USER_PUBKEY = "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg";

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: [
      "https://mainnet.base.org",
      "https://base-rpc.publicnode.com",
      "https://1rpc.io/base",
    ],
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: [
      "https://arb1.arbitrum.io/rpc",
      "https://arbitrum-one-rpc.publicnode.com",
      "https://1rpc.io/arb",
    ],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: [
      "https://mainnet.optimism.io",
      "https://optimism-rpc.publicnode.com",
      "https://1rpc.io/op",
    ],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: [
      "https://polygon-bor-rpc.publicnode.com",
      "https://1rpc.io/matic",
      "https://polygon-rpc.com",
    ],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: [
      "https://ethereum-rpc.publicnode.com",
      "https://1rpc.io/eth",
      "https://cloudflare-eth.com",
    ],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const SOLSWAP_GUIDES = [
  {
    slug: "jupiter-v1-swap-quote-api-for-agents",
    title: "Jupiter v1 Solana Swap Quotes Without API Keys or Rate-Limit Surprises",
    description:
      "How AI trading agents query multi-AMM Jupiter v1 route plans, priceImpactPct, and slippage bounds over x402 Base USDC.",
    summary:
      "Single-pool Solana swap bots routinely lose 25-120 bps on illiquid pairs. Jupiter v1 splits across Raydium CLMM, Orca Whirlpool, Meteora DLMM, and Phoenix in one quote.",
    faqs: [
      {
        q: "What does otherAmountThreshold mean in a Jupiter v1 quote?",
        a: "otherAmountThreshold is the minimum guaranteed output token atomic amount (for ExactIn) after applying your slippageBps tolerance.",
      },
      {
        q: "Can agents pass token tickers like SOL and USDC instead of mint addresses?",
        a: "Yes. SolSwap resolves SOL, USDC, USDT, JUP, RAY, BONK, WIF, JLP, JitoSOL, mSOL, and PYTH automatically while validating arbitrary Base58 SPL mints.",
      },
    ],
  },
  {
    slug: "unsigned-solana-versioned-transaction-builder",
    title: "Building Unsigned Solana VersionedTransactions Safely for Autonomous Agents",
    description:
      "Why swap APIs should return simulated unsigned VersionedTransaction base64 bytes instead of ever holding private keys.",
    summary:
      "Separating quote/transaction assembly from cold or policy-gated signing lets autonomous agents inspect simulationError, computeUnitLimit, and priority fees before signing.",
    faqs: [
      {
        q: "Does SolSwap ever request or touch private keys?",
        a: "Never. /api/sol/swap-tx requires only the public userPublicKey address and returns an unsigned base64 VersionedTransaction ready for local hardware or KMS signing.",
      },
      {
        q: "Why check simulationError before signing a Solana swap?",
        a: "Jupiter simulates the assembled VersionedTransaction against a recent slot and surfaces program errors or insufficient balance before you spend SOL on fees.",
      },
    ],
  },
  {
    slug: "solana-slippage-curve-and-twap-splitting",
    title: "Detecting Thin Solana Pools: 1x vs 5x vs 20x Price-Impact Curves",
    description:
      "Measure how price impact scales across trade sizes before executing large Raydium, Meteora, or PumpSwap orders.",
    summary:
      "A swap that shows 4 bps impact at $100 can jump to 480 bps at $2,000 on shallow pools. Scaling quotes across 1x/5x/20x sizes prevents toxic fills.",
    faqs: [
      {
        q: "When should an agent split a Solana swap into TWAP slices?",
        a: "When 5x size pushes price impact above 100 bps or consumes over 2% of total DexScreener pool liquidity, splitting into staggered orders cuts slippage.",
      },
      {
        q: "Which risk checks run alongside route comparison?",
        a: "SolSwap fetches live DexScreener pool liquidity/volume and RugCheck summary flags so agents avoid active freeze-authority or zero-liquidity traps.",
      },
    ],
  },
  {
    slug: "solana-compute-unit-and-priority-fee-tuning",
    title: "Sizing ComputeUnitLimit & Auto Priority Fees in Jupiter Swaps",
    description:
      "Avoid landing failures and wasted SOL during volatile Solana slots with dynamicComputeUnitLimit and fee caps.",
    summary:
      "Hardcoded 1.4M compute-unit transactions get deprioritized by validators. Dynamic CU simulation and bounded priority fees improve land rates.",
    faqs: [
      {
        q: "How does dynamicComputeUnitLimit help Solana swaps land faster?",
        a: "Scheduling only the simulated compute units actually needed makes your transaction cheaper per compute unit for block leaders to include.",
      },
      {
        q: "What is lastValidBlockHeight in the swap response?",
        a: "It is the final Solana block height before the embedded recent blockhash expires; bots should rebuild the transaction if not confirmed by then.",
      },
    ],
  },
  {
    slug: "mcp-and-x402-solana-execution-pipeline",
    title: "Wiring SolSwap MCP & x402 Base USDC Payments Into Trading Agents",
    description:
      "Connect Claude Desktop, Cursor, or autonomous Node/Python bots via Streamable HTTP /mcp, stdio CLI, or pay-per-call x402.",
    summary:
      "Skip $99-$299/mo aggregator subscriptions by paying $0.002-$0.004 per quote or transaction build in Base USDC via x402 or $19 for the self-hosted kit.",
    faqs: [
      {
        q: "Can I run SolSwap locally as a stdio MCP server?",
        a: "Yes. Run npx -y github:gewenbo01-debug/solswap-x402 --stdio to expose all 6 tools over standard MCP stdio.",
      },
      {
        q: "What is included in the $19 SolSwap Jupiter Guard Kit?",
        a: "An 8-file zero-dependency Node.js + Python toolkit covering Jupiter failover, slippage gates, unsigned VersionedTransaction verification, and x402 helpers.",
      },
    ],
  },
];
