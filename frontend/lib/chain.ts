import { defineChain } from "viem";

export const ritualChain = defineChain({
  id: 1979,
  name: "Ritual",
  nativeCurrency: { decimals: 18, name: "RITUAL", symbol: "RITUAL" },
  rpcUrls: {
    default: {
      http: ["https://rpc.ritualfoundation.org"],
      webSocket: ["wss://rpc.ritualfoundation.org/ws"]
    }
  },
  blockExplorers: {
    default: { name: "Ritual Explorer", url: "https://explorer.ritualfoundation.org" }
  },
  contracts: {
    multicall3: { address: "0x5577Ea679673Ec7508E9524100a188E7600202a3" }
  },
  // Ritual supports EIP-1559 transactions
  // Use maxFeePerGas and maxPriorityFeePerGas instead of gas-only parameters
  features: [
    {
      name: "eip1559",
      enabled: true
    }
  ]
});
