import "dotenv/config";
import { createPublicClient, createWalletClient, http, defineChain, parseEther, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const ritualChain = defineChain({
  id: 1979,
  name: "Ritual",
  nativeCurrency: { decimals: 18, name: "RITUAL", symbol: "RITUAL" },
  rpcUrls: {
    default: { http: ["https://rpc.ritualfoundation.org"] }
  }
});

const RITUAL_WALLET = "0x532F0dF0896F353d8C3DD8cc134e8129DA2a3948" as Address;

const ritualWalletAbi = [
  {
    type: "function",
    name: "deposit",
    stateMutability: "payable",
    inputs: [{ name: "lockDuration", type: "uint256" }],
    outputs: []
  },
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }]
  },
  {
    type: "function",
    name: "lockUntil",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }]
  }
] as const;

async function checkAndDeposit() {
  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("PRIVATE_KEY not found");
  }

  const account = privateKeyToAccount(privateKey as `0x${string}`);
  console.log(`📍 Account: ${account.address}`);

  const publicClient = createPublicClient({
    chain: ritualChain,
    transport: http("https://rpc.ritualfoundation.org")
  });

  // Check current balance
  const balance = await publicClient.readContract({
    address: RITUAL_WALLET,
    abi: ritualWalletAbi,
    functionName: "balanceOf",
    args: [account.address]
  });

  console.log(`💰 Current RitualWallet balance: ${balance.toString()} wei`);

  // Check lock status
  const lockUntil = await publicClient.readContract({
    address: RITUAL_WALLET,
    abi: ritualWalletAbi,
    functionName: "lockUntil",
    args: [account.address]
  });

  const blockNumber = await publicClient.getBlockNumber();
  const isLocked = lockUntil > blockNumber;
  console.log(`🔒 Lock status: ${isLocked ? "LOCKED until block " + lockUntil.toString() : "UNLOCKED"}`);

  // If balance is low or lock expired, deposit
  const minDeposit = parseEther("0.1");
  if (balance < minDeposit || !isLocked) {
    console.log(`⏳ Depositing 0.1 RITUAL...`);

    const walletClient = createWalletClient({
      account,
      chain: ritualChain,
      transport: http("https://rpc.ritualfoundation.org")
    });

    const txHash = await walletClient.writeContract({
      address: RITUAL_WALLET,
      abi: ritualWalletAbi,
      functionName: "deposit",
      args: [100000n],
      value: parseEther("0.1")
    });

    console.log(`✅ Deposit tx: ${txHash}`);
    console.log(`⏳ Waiting for confirmation...`);
    
    // Wait for confirmation
    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
    console.log(`✓ Deposit confirmed at block ${receipt.blockNumber}`);
  } else {
    console.log(`✓ Account already has sufficient balance and lock`);
  }
}

checkAndDeposit().catch(console.error);
