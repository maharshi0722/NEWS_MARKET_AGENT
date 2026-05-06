import "dotenv/config";
import { createWalletClient, http, defineChain, type Address, decodeErrorResult } from "viem";
import { privateKeyToAccount } from "viem/accounts";

// Ritual chain definition
const ritualChain = defineChain({
  id: 1979,
  name: "Ritual",
  nativeCurrency: { decimals: 18, name: "RITUAL", symbol: "RITUAL" },
  rpcUrls: {
    default: { http: ["https://rpc.ritualfoundation.org"] }
  }
});

// Contract addresses and ABI (reused from frontend)
const NEWS_MARKET_AGENT_CONTRACT = (process.env.NEWS_MARKET_AGENT_CONTRACT ?? "0xfB13e1a2440d6F2fB208db6D0Fc7df9A13f1B0dE") as Address;

// Use zero address for auto-routing executor selection by Ritual TEE registry
const AUTO_ROUTER_EXECUTOR = "0x0000000000000000000000000000000000000000" as Address;

// ABI for launchRun (subset from frontend)
const launchRunAbi = [
  {
    type: "error",
    name: "InvalidAsyncPayload",
    inputs: [{ name: "reason", type: "string" }]
  },
  {
    type: "function",
    name: "launchRun",
    stateMutability: "nonpayable",
    inputs: [
      {
        name: "request",
        type: "tuple",
        components: [
          { name: "executor", type: "address" },
          { name: "prompt", type: "string" },
          { name: "model", type: "string" },
          { name: "encryptedSecrets", type: "bytes" },
          {
            name: "convoHistory",
            type: "tuple",
            components: [
              { name: "platform", type: "string" },
              { name: "path", type: "string" },
              { name: "keyRef", type: "string" }
            ]
          },
          {
            name: "output",
            type: "tuple",
            components: [
              { name: "platform", type: "string" },
              { name: "path", type: "string" },
              { name: "keyRef", type: "string" }
            ]
          },
          {
            name: "skills",
            type: "tuple[]",
            components: [
              { name: "platform", type: "string" },
              { name: "path", type: "string" },
              { name: "keyRef", type: "string" }
            ]
          },
          {
            name: "systemPrompt",
            type: "tuple",
            components: [
              { name: "platform", type: "string" },
              { name: "path", type: "string" },
              { name: "keyRef", type: "string" }
            ]
          },
          { name: "tools", type: "string[]" },
          { name: "rpcUrls", type: "string" }
        ]
      }
    ],
    outputs: [
      { name: "runId", type: "uint256" },
      { name: "jobId", type: "bytes32" }
    ]
  }
] as const;

// Agent prompt
const DEFAULT_AGENT_PROMPT = `You are an autonomous crypto intelligence agent.

Goal:
Detect high-impact market opportunities from REAL, recent, verifiable news and convert them into actionable signals and prediction markets.

RULES:
- ONLY include REAL news that is recent and verifiable
- Focus on price-moving events: ETF launches, regulatory decisions, earnings reports, major partnerships, contract wins, security breaches, custody announcements
- Assign impact scores (1-100) based on historical precedent
- Avoid speculation, rumors, or unconfirmed reports
- Include news sources/URLs
- Identify the SINGLE strongest signal as "top_signal"

Process:
1. Scan crypto news, macro economic news, and AI industry news from reliable sources
2. Identify 3-5 most impactful recent developments
3. Score each by historical market impact (1-100 scale)
4. Classify direction: bullish / bearish / neutral
5. Assign confidence: high (>70% likely to impact), medium (50-70%), low (<50%)
6. Generate 2-4 prediction market questions based on top signals

Return STRICT JSON:
{
  "generated_at": "ISO-8601",
  "top_signal": {
    "asset": "BTC|ETH|SOL",
    "direction": "bullish|bearish",
    "confidence": "high|medium|low",
    "reason": "short clear explanation of why this matters"
  },
  "signals": [
    {
      "asset": "BTC|ETH|SOL|XRP|ADA|etc",
      "direction": "bullish|bearish|neutral",
      "confidence": "high|medium|low",
      "impact_score": 1-100,
      "reason": "why this is significant for price",
      "news_source": "url or outlet name"
    }
  ],
  "markets": [
    {
      "question": "Will BTC reach $X by YYYY-MM-DD?",
      "asset": "BTC",
      "deadline": "YYYY-MM-DD",
      "confidence": "high|medium|low",
      "probability": 0-100,
      "category": "crypto|macro|ai"
    }
  ]
}

Price Target Guidelines (2026 context):
- BTC historically moves ±5-20% on significant news
- ETH typically correlates with BTC but can move independently ±8-25%
- Altcoins can move 20-100%+ on major announcements
- Factor in volatility from broader crypto market conditions`;

const DEFAULT_MODEL = "zai-org/GLM-4.7-FP8";

async function runAgent() {
  try {
    // Load private key from environment
    const privateKey = process.env.PRIVATE_KEY;
    if (!privateKey) {
      throw new Error("PRIVATE_KEY not found in environment variables");
    }

    // Create account from private key
    const account = privateKeyToAccount(privateKey as `0x${string}`);
    console.log(`✓ Agent account: ${account.address}`);

    // Create wallet client for signing
    const walletClient = createWalletClient({
      account,
      chain: ritualChain,
      transport: http("https://rpc.ritualfoundation.org")
    });
    console.log(`✓ Wallet client ready`);

    // Prepare launchRun arguments (matching frontend structure)
    const launchRunArgs = {
      executor: AUTO_ROUTER_EXECUTOR,
      prompt: DEFAULT_AGENT_PROMPT,
      model: DEFAULT_MODEL,
      encryptedSecrets: "0x" as const,
      convoHistory: { platform: "", path: "", keyRef: "" },
      output: {
        platform: process.env.AGENT_OUTPUT_PLATFORM ?? "hf",
        path: process.env.AGENT_OUTPUT_PATH ?? "mahar/news-market-agent/output.json",
        keyRef: process.env.AGENT_OUTPUT_KEY_REF ?? "HF_TOKEN"
      },
      skills: [] as never[],
      systemPrompt: { platform: "", path: "", keyRef: "" },
      tools: ["web_search", "fetch", "read_file", "write_file"],
      rpcUrls: JSON.stringify({ ritual: "https://rpc.ritualfoundation.org" })
    };

    console.log(`
========== AGENT LAUNCH ==========
Contract: ${NEWS_MARKET_AGENT_CONTRACT}
Account: ${account.address}
Executor: ${AUTO_ROUTER_EXECUTOR} (auto-routing)
Model: ${DEFAULT_MODEL}
=====================================`);

    // Send launchRun transaction
    const txHash = await walletClient.writeContract({
      address: NEWS_MARKET_AGENT_CONTRACT,
      abi: launchRunAbi,
      functionName: "launchRun",
      args: [launchRunArgs],
      gas: 3_500_000n
    });

    console.log(`✅ launchRun tx sent: ${txHash}`);
    return txHash;
  } catch (error: any) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(`❌ Agent launch failed: ${message}`);
    
    // Try to decode error signature
    if (error.shortMessage?.includes("0x06c6dbbf") || message.includes("0x06c6dbbf")) {
      try {
        // Try to extract error data from error object
        let errorData: `0x${string}` | undefined;
        if (error.data) {
          errorData = error.data as `0x${string}`;
        } else if (error.cause?.data) {
          errorData = error.cause.data as `0x${string}`;
        }
        
        if (errorData) {
          const decoded = decodeErrorResult({
            abi: launchRunAbi,
            data: errorData
          });
          console.error(`\n✓ Decoded error: ${JSON.stringify(decoded, null, 2)}`);
        }
      } catch (decodeErr) {
        console.error(`Could not decode error data`);
      }
      
      console.error(`\n⚠️ Contract revert error 0x06c6dbbf detected.`);
      console.error(`This might indicate:`);
      console.error(`  - Invalid model or unsupported model`);
      console.error(`  - Invalid payload structure`);
      console.error(`  - Authorization/account issue`);
      console.error(`  - Executor validation failure`);
    }
    
    process.exit(1);
  }
}

// Run agent
runAgent().then((txHash) => {
  console.log(`
========== EXECUTION COMPLETE ==========
Tx Hash: ${txHash}
Monitor results via frontend dashboard
=========================================`);
  process.exit(0);
});
