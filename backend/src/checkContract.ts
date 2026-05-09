import "dotenv/config";
import { createPublicClient, defineChain, http, type Address } from "viem";

const ritualChain = defineChain({
  id: 1979,
  name: "Ritual",
  nativeCurrency: { decimals: 18, name: "RITUAL", symbol: "RITUAL" },
  rpcUrls: {
    default: { http: ["https://rpc.ritualfoundation.org"] }
  }
});

const NEWS_MARKET_AGENT_CONTRACT = "0xfB13e1a2440d6F2fB208db6D0Fc7df9A13f1B0dE" as Address;

const abiWithRead = [
  {
    type: "function",
    name: "latestRunId",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }]
  }
] as const;

async function checkContract() {
  const publicClient = createPublicClient({
    chain: ritualChain,
    transport: http("https://rpc.ritualfoundation.org")
  });

  try {
    const latestRunId = await publicClient.readContract({
      address: NEWS_MARKET_AGENT_CONTRACT,
      abi: abiWithRead,
      functionName: "latestRunId"
    });

    console.log(`✓ Contract is accessible`);
    console.log(`✓ Latest run ID: ${latestRunId}`);
    console.log(`✓ Contract at ${NEWS_MARKET_AGENT_CONTRACT} is working`);
    
    // Now let's try to get contract code to understand what errors it might return
    const code = await publicClient.getBytecode({
      address: NEWS_MARKET_AGENT_CONTRACT
    });
    if (code) {
      console.log(`✓ Contract code length: ${code.length / 2} bytes`);
    } else {
      console.warn(`⚠ Unable to retrieve contract bytecode`);
    }
  } catch (err) {
    console.error(`❌ Error checking contract:`, err instanceof Error ? err.message : err);
  }
}

checkContract().catch(console.error);
