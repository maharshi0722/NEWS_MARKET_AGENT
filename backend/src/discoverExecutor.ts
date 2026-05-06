import "dotenv/config";
import { createPublicClient, defineChain, type Address } from "viem";
import { http } from "viem";

const ritualChain = defineChain({
  id: 1979,
  name: "Ritual",
  nativeCurrency: { decimals: 18, name: "RITUAL", symbol: "RITUAL" },
  rpcUrls: {
    default: { http: ["https://rpc.ritualfoundation.org"] }
  }
});

const TEE_SERVICE_REGISTRY = "0x9644e8562cE0Fe12b4deeC4163c064A8862Bf47F" as Address;

const teeServiceRegistryAbi = [
  {
    type: "function",
    name: "getServicesByCapability",
    stateMutability: "view",
    inputs: [
      { name: "capability", type: "uint256" },
      { name: "active", type: "bool" }
    ],
    outputs: [
      {
        name: "",
        type: "tuple[]",
        components: [
          {
            name: "node",
            type: "tuple",
            components: [
              { name: "teeAddress", type: "address" },
              { name: "owner", type: "address" },
              { name: "publicKey", type: "bytes" }
            ]
          },
          { name: "isValid", type: "bool" }
        ]
      }
    ]
  }
] as const;

async function discoverExecutor() {
  const publicClient = createPublicClient({
    chain: ritualChain,
    transport: http("https://rpc.ritualfoundation.org")
  });

  console.log("🔍 Discovering executors from TEE Service Registry...");

  const services = await publicClient.readContract({
    address: TEE_SERVICE_REGISTRY,
    abi: teeServiceRegistryAbi,
    functionName: "getServicesByCapability",
    args: [0n, true]
  });

  console.log(`✓ Found ${services.length} active services`);

  if (services.length === 0) {
    console.log("⚠️ No active executors found");
    return null;
  }

  const validExecutor = services.find((service) => service.isValid);
  if (validExecutor) {
    const executor = validExecutor.node.teeAddress;
    console.log(`✓ Valid executor found: ${executor}`);
    return executor;
  } else {
    console.log("⚠️ No valid executor found");
    return null;
  }
}

discoverExecutor().then((executor) => {
  if (executor) {
    console.log(`\n📝 Use this executor in runAgent.ts:`);
    console.log(`const AUTO_ROUTER_EXECUTOR = "${executor}" as Address;`);
  }
}).catch(console.error);
