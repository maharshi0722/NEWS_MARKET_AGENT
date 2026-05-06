import "dotenv/config";
import { createWalletClient, http, defineChain, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const ritualChain = defineChain({
  id: 1979,
  name: "Ritual",
  nativeCurrency: { decimals: 18, name: "RITUAL", symbol: "RITUAL" },
  rpcUrls: {
    default: { http: ["https://rpc.ritualfoundation.org"] }
  }
});

const NEWS_MARKET_AGENT_CONTRACT = "0xfB13e1a2440d6F2fB208db6D0Fc7df9A13f1B0dE" as Address;

const launchRunAbi = [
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

async function testPayloads() {
  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("PRIVATE_KEY not found");
  }

  const account = privateKeyToAccount(privateKey as `0x${string}`);
  const walletClient = createWalletClient({
    account,
    chain: ritualChain,
    transport: http("https://rpc.ritualfoundation.org")
  });

  // Test 1: Minimal payload
  console.log("\n🧪 Test 1: Minimal payload (no tools, no system fields)");
  try {
    const tx1 = await walletClient.writeContract({
      address: NEWS_MARKET_AGENT_CONTRACT,
      abi: launchRunAbi,
      functionName: "launchRun",
      args: [{
        executor: "0x0000000000000000000000000000000000000000" as Address,
        prompt: "Test prompt",
        model: "zai-org/GLM-4.7-FP8",
        encryptedSecrets: "0x" as const,
        convoHistory: { platform: "", path: "", keyRef: "" },
        output: { platform: "hf", path: "test/output.json", keyRef: "TEST" },
        skills: [] as never[],
        systemPrompt: { platform: "", path: "", keyRef: "" },
        tools: [],
        rpcUrls: ""
      }]
    });
    console.log(`✅ Success: ${tx1}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown";
    console.log(`❌ Failed: ${msg.substring(0, 100)}`);
  }

  // Test 2: With tools array
  console.log("\n🧪 Test 2: With tools array");
  try {
    const tx2 = await walletClient.writeContract({
      address: NEWS_MARKET_AGENT_CONTRACT,
      abi: launchRunAbi,
      functionName: "launchRun",
      args: [{
        executor: "0x0000000000000000000000000000000000000000" as Address,
        prompt: "Test prompt",
        model: "zai-org/GLM-4.7-FP8",
        encryptedSecrets: "0x" as const,
        convoHistory: { platform: "", path: "", keyRef: "" },
        output: { platform: "hf", path: "test/output.json", keyRef: "TEST" },
        skills: [] as never[],
        systemPrompt: { platform: "", path: "", keyRef: "" },
        tools: ["web_search", "fetch"],
        rpcUrls: ""
      }]
    });
    console.log(`✅ Success: ${tx2}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown";
    console.log(`❌ Failed: ${msg.substring(0, 100)}`);
  }

  // Test 3: With rpcUrls
  console.log("\n🧪 Test 3: With rpcUrls");
  try {
    const tx3 = await walletClient.writeContract({
      address: NEWS_MARKET_AGENT_CONTRACT,
      abi: launchRunAbi,
      functionName: "launchRun",
      args: [{
        executor: "0x0000000000000000000000000000000000000000" as Address,
        prompt: "Test prompt",
        model: "zai-org/GLM-4.7-FP8",
        encryptedSecrets: "0x" as const,
        convoHistory: { platform: "", path: "", keyRef: "" },
        output: { platform: "hf", path: "test/output.json", keyRef: "TEST" },
        skills: [] as never[],
        systemPrompt: { platform: "", path: "", keyRef: "" },
        tools: ["web_search"],
        rpcUrls: '{"ritual":"https://rpc.ritualfoundation.org"}'
      }]
    });
    console.log(`✅ Success: ${tx3}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown";
    console.log(`❌ Failed: ${msg.substring(0, 100)}`);
  }
}

testPayloads().catch(console.error);
