import { createPublicClient, defineChain, http } from "viem";

export const ritualChain = defineChain({
  id: 1979,
  name: "Ritual",
  nativeCurrency: { decimals: 18, name: "RITUAL", symbol: "RITUAL" },
  rpcUrls: {
    default: { http: [process.env.RITUAL_RPC_URL ?? "https://rpc.ritualfoundation.org"] }
  }
});

export const publicClient = createPublicClient({
  chain: ritualChain,
  transport: http(process.env.RITUAL_RPC_URL ?? "https://rpc.ritualfoundation.org")
});
