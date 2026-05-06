# Code Changes Reference

## Main Component: frontend/app/page.tsx

### Change 1: Imports (Lines 1-12)

**BEFORE:**
```typescript
import { encodeFunctionData, formatEther, parseEther, parseEventLogs, type Address, zeroAddress, type CallParameters } from "viem";
import { useAccount, useBlockNumber, useChainId, useConnect, usePublicClient, useReadContract, useSendTransaction, useSwitchChain } from "wagmi";
import { injected } from "wagmi/connectors";
import { useMemo, useState } from "react";
```

**AFTER:**
```typescript
import { formatEther, parseEther, parseEventLogs, type Address, zeroAddress } from "viem";
import { useAccount, useBlockNumber, useChainId, useConnect, usePublicClient, useReadContract, useWriteContract, useSwitchChain, useWaitForTransactionReceipt } from "wagmi";
import { injected } from "wagmi/connectors";
import { useEffect, useMemo, useState } from "react";
```

**Changes:**
- ❌ Removed: `encodeFunctionData`, `type CallParameters`
- ❌ Removed: `useSendTransaction`
- ✅ Added: `useWriteContract`, `useWaitForTransactionReceipt`
- ✅ Added: `useEffect` from React

---

### Change 2: Hook Initialization (Lines 18-40)

**BEFORE:**
```typescript
const { address, isConnected } = useAccount();
const chainId = useChainId();
const { connect } = useConnect();
const { switchChain } = useSwitchChain();
const publicClient = usePublicClient();
const { sendTransactionAsync, isPending } = useSendTransaction();
const { data: currentBlock } = useBlockNumber({ query: { enabled: isConnected } });
```

**AFTER:**
```typescript
const [isWalletReady, setIsWalletReady] = useState(false);
const [phase, setPhase] = useState<"idle" | "waiting-wallet" | "waiting-chain" | "deposit" | "launch" | "tracking">("idle");

const { address, isConnected } = useAccount();
const chainId = useChainId();
const { connect, connectors } = useConnect();
const { switchChain } = useSwitchChain();
const publicClient = usePublicClient();
const { data: currentBlock } = useBlockNumber({ query: { enabled: isConnected } });

// Write contract hooks
const {
  writeContract: writeDepositContract,
  data: depositTxHash,
  isError: isDepositError,
  error: depositError,
  isPending: isDepositPending,
  isSuccess: isDepositSuccess
} = useWriteContract();

const {
  writeContract: writeLaunchContract,
  data: launchTxHash,
  isError: isLaunchError,
  error: launchError,
  isPending: isLaunchPending,
  isSuccess: isLaunchSuccess
} = useWriteContract();

// Wait for transaction receipts
const { data: depositReceipt, isLoading: isDepositWaiting } = useWaitForTransactionReceipt({
  hash: depositTxHash
});

const { data: launchReceipt, isLoading: isLaunchWaiting } = useWaitForTransactionReceipt({
  hash: launchTxHash
});
```

**Changes:**
- ✅ Added: `isWalletReady` state
- ✅ Added: `phase` state for tracking user flow
- ❌ Removed: `isPending` from `useSendTransaction`
- ✅ Added: `connectors` from `useConnect`
- ✅ Added: Two `useWriteContract` hooks (deposit + launch)
- ✅ Added: Two `useWaitForTransactionReceipt` hooks

---

### Change 3: Wallet Monitoring Effect (NEW - Lines ~85-105)

**BEFORE:**
```
// No effect for monitoring
```

**AFTER:**
```typescript
// Monitor wallet and chain readiness
useEffect(() => {
  if (!isConnected || chainId !== ritualChain.id) {
    setIsWalletReady(false);
    setPhase("idle");
    return;
  }

  setIsWalletReady(true);
  setPhase("idle");
  console.log(`✓ Wallet connected: ${address?.slice(0, 6)}...${address?.slice(-4)}`);
  console.log(`✓ Chain correct: ${chainId} (Ritual)`);
}, [isConnected, chainId, address]);
```

**Purpose:** Monitor wallet connection and chain ID, update UI state

---

### Change 4: Deposit Transaction Monitoring Effect (NEW - Lines ~107-155)

**BEFORE:**
```
// No effect - transaction wasn't monitored
```

**AFTER:**
```typescript
// Monitor deposit transaction
useEffect(() => {
  if (phase !== "deposit") return;

  if (isDepositError) {
    console.error("❌ Deposit failed:", depositError?.message);
    setError(`Deposit failed: ${depositError?.message}`);
    setStatus("FAILED");
    setPhase("idle");
    return;
  }

  if (depositTxHash) {
    console.log(`✓ Deposit sent: ${depositTxHash}`);
    setTxHash(depositTxHash);
  }

  if (isDepositWaiting) {
    setStatus("PENDING_COMMITMENT");
    return;
  }

  if (depositReceipt) {
    if (depositReceipt.status === "success") {
      console.log(`✓ Deposit confirmed at block ${depositReceipt.blockNumber}`);
      setPhase("launch");
    } else {
      console.error("❌ Deposit failed on chain");
      setError("Deposit transaction failed");
      setStatus("FAILED");
      setPhase("idle");
    }
  }
}, [depositTxHash, depositReceipt, isDepositError, depositError, isDepositWaiting, phase]);
```

**Purpose:** Track deposit transaction through all states (sent → waiting → confirmed)

---

### Change 5: Launch Transaction Monitoring Effect (NEW - Lines ~157-198)

**BEFORE:**
```
// No effect - transaction wasn't monitored  
```

**AFTER:**
```typescript
// Monitor launch transaction
useEffect(() => {
  if (phase !== "launch") return;

  if (isLaunchError) {
    console.error("❌ Launch failed:", launchError?.message);
    setError(`Launch failed: ${launchError?.message}`);
    setStatus("FAILED");
    setPhase("idle");
    return;
  }

  if (launchTxHash) {
    console.log(`✓ Launch sent: ${launchTxHash}`);
    setTxHash(launchTxHash);
  }

  if (isLaunchWaiting) {
    setStatus("PENDING_COMMITMENT");
    return;
  }

  if (launchReceipt) {
    if (launchReceipt.status === "success") {
      console.log(`✓ Launch confirmed at block ${launchReceipt.blockNumber}`);
      const submitted = parseEventLogs({
        abi: newsMarketAgentAbi,
        logs: launchReceipt.logs,
        eventName: "RunSubmitted"
      })[0];
      const submittedRunId = submitted?.args.runId;
      const submittedJobId = submitted?.args.jobId;
      if (submittedRunId) setRunId(submittedRunId);
      if (submittedJobId) setJobId(submittedJobId);
      console.log(`✓ RunSubmitted event: runId=${submittedRunId}, jobId=${submittedJobId}`);
      setStatus("COMMITTED");
      setPhase("tracking");
      if (submittedRunId) {
        void trackRun(submittedRunId);
      }
    } else {
      console.error("❌ Launch failed on chain");
      setError("Launch transaction failed");
      setStatus("FAILED");
      setPhase("idle");
    }
  }
}, [launchTxHash, launchReceipt, isLaunchError, launchError, isLaunchWaiting, phase]);
```

**Purpose:** Track launch transaction and parse RunSubmitted event, start tracking run

---

### Change 6: launchAgent Function (Lines ~200-330)

**BEFORE:**
```typescript
async function launchAgent() {
  if (!address) {
    connect({ connector: injected() });
    return;
  }
  if (chainId !== ritualChain.id) {
    switchChain({ chainId: ritualChain.id });
    return;
  }
  if (!contractReady || !executor || !publicClient) return;

  setError(null);
  setResult(null);
  setRunId(null);
  setJobId(null);
  setStatus("SUBMITTING");
  try {
    const balance = walletBalance ?? 0n;
    const lockExpired = !walletLockUntil || (currentBlock ? walletLockUntil <= currentBlock + 6000n : false);
    if (balance < parseEther("0.1") || lockExpired) {
      const depositData = encodeFunctionData({
        abi: ritualWalletAbi,
        functionName: "deposit",
        args: [100000n]
      });
      const depositHash = await sendTransactionWithRetry(
        {
          to: RITUAL_ADDRESSES.RITUAL_WALLET,
          data: depositData,
          value: parseEther("0.1"),
          gas: 200_000n
        },
        "Deposit transaction"
      );
      console.log(`Waiting for deposit receipt: ${depositHash}`);
      await publicClient.waitForTransactionReceipt({ hash: depositHash, timeout: 60_000 });
      console.log(`✓ Deposit confirmed`);
    }

    const data = encodeFunctionData({
      abi: newsMarketAgentAbi,
      functionName: "launchRun",
      args: [{
        executor,
        prompt,
        model,
        encryptedSecrets: "0x",
        convoHistory: emptyRef,
        output: { ... },
        skills: [],
        systemPrompt: emptyRef,
        tools: ["web_search", "fetch", "read_file", "write_file"],
        rpcUrls: JSON.stringify({ ritual: process.env.NEXT_PUBLIC_RITUAL_RPC_URL ?? "https://rpc.ritualfoundation.org" })
      }]
    });

    const hash = await sendTransactionWithRetry(
      {
        to: NEWS_MARKET_AGENT_CONTRACT,
        data,
        gas: 3_500_000n
      },
      "Launch run transaction"
    );
    setTxHash(hash);
    setStatus("PENDING_COMMITMENT");
    console.log(`Waiting for launch receipt: ${hash}`);
    const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 60_000 });
    console.log(`✓ Launch transaction confirmed at block ${receipt.blockNumber}`);
    
    const submitted = parseEventLogs({
      abi: newsMarketAgentAbi,
      logs: receipt.logs,
      eventName: "RunSubmitted"
    })[0];
    const submittedRunId = submitted?.args.runId;
    const submittedJobId = submitted?.args.jobId;
    if (submittedRunId) setRunId(submittedRunId);
    if (submittedJobId) setJobId(submittedJobId);
    setStatus("COMMITTED");
    if (submittedRunId) {
      await trackRun(submittedRunId);
    }
  } catch (caught) {
    setStatus("FAILED");
    setError(caught instanceof Error ? caught.message : "Agent launch failed");
    console.error("Launch agent error:", caught);
  }
}
```

**AFTER:** (Simplified - key parts)
```typescript
async function launchAgent() {
  console.log(`
========== LAUNCH AGENT START ==========
Wallet Connected: ${isConnected}
Address: ${address}
Chain ID: ${chainId} (expected: ${ritualChain.id})
=======^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^`);

  // Step 1: Connect wallet if needed
  if (!isConnected) {
    console.log("📱 No wallet connected, requesting connection...");
    setPhase("waiting-wallet");
    const injectedConnector = connectors.find((c) => c.id === "injected");
    if (injectedConnector) {
      connect({ connector: injectedConnector });
    }
    return;
  }

  // Step 2: Switch chain if needed
  if (chainId !== ritualChain.id) {
    console.log(`🔄 Wrong chain ${chainId}, switching to ${ritualChain.id}...`);
    setPhase("waiting-chain");
    switchChain({ chainId: ritualChain.id });
    return;
  }

  // Step 3: Validate prerequisites
  if (!contractReady) {
    setError("Contract not deployed");
    console.error("❌ Contract not ready");
    return;
  }
  // ... other validations ...

  // Step 4: Check if deposit is needed
  const balance = walletBalance ?? 0n;
  const minDeposit = parseEther("0.1");
  const lockExpired = !walletLockUntil || (currentBlock ? walletLockUntil <= currentBlock + 6000n : false);
  
  if (balance < minDeposit || lockExpired) {
    console.log(`⏳ Initiating deposit...`);
    setStatus("SUBMITTING");
    setPhase("deposit");
    
    // ✅ Using writeContract instead of sendTransactionAsync
    writeDepositContract(
      {
        address: RITUAL_ADDRESSES.RITUAL_WALLET,
        abi: ritualWalletAbi,
        functionName: "deposit",
        args: [100000n],
        value: minDeposit,
        gas: 200_000n
      },
      {
        onSuccess: () => {
          console.log(`✓ Deposit write initiated`);
        },
        onError: (err) => {
          console.error(`❌ Deposit write failed: ${err.message}`);
          setError(`Deposit failed: ${err.message}`);
          setStatus("FAILED");
          setPhase("idle");
        }
      }
    );
    return;
  }

  // Step 5: Launch the run
  console.log(`🚀 Launching agent run...`);
  setStatus("SUBMITTING");
  setPhase("launch");

  // ✅ Using writeContract instead of sendTransactionAsync
  writeLaunchContract(
    {
      address: NEWS_MARKET_AGENT_CONTRACT,
      abi: newsMarketAgentAbi,
      functionName: "launchRun",
      args: [{
        executor,
        prompt,
        model,
        encryptedSecrets: "0x",
        convoHistory: { platform: "", path: "", keyRef: "" },
        output: { ... },
        skills: [],
        systemPrompt: { platform: "", path: "", keyRef: "" },
        tools: ["web_search", "fetch", "read_file", "write_file"],
        rpcUrls: JSON.stringify({ ritual: process.env.NEXT_PUBLIC_RITUAL_RPC_URL ?? "https://rpc.ritualfoundation.org" })
      }],
      gas: 3_500_000n
    },
    {
      onSuccess: () => {
        console.log(`✓ Launch write initiated`);
      },
      onError: (err) => {
        console.error(`❌ Launch write failed: ${err.message}`);
        setError(`Launch failed: ${err.message}`);
        setStatus("FAILED");
        setPhase("idle");
      }
    }
  );
}
```

**Key Changes:**
- ❌ Removed: try/catch block (wagmi handles errors)
- ❌ Removed: `sendTransactionWithRetry()` function call
- ❌ Removed: `publicClient.waitForTransactionReceipt()` calls
- ❌ Removed: Manual event parsing in function
- ✅ Added: Detailed logging at each step
- ✅ Added: Phase state updates
- ✅ Changed: Using `writeContract` hook with callbacks
- ✅ Changed: Effects handle transaction monitoring

---

### Change 7: trackRun Function (Lines ~332-380)

**BEFORE:**
```typescript
async function trackRun(submittedRunId: bigint) {
  if (!publicClient) return;
  setStatus("EXECUTOR_PROCESSING");
  console.log(`Tracking run: ${submittedRunId}`);
  
  for (let attempt = 0; attempt < 180; attempt++) {
    try {
      const run = await publicClient.readContract({
        address: NEWS_MARKET_AGENT_CONTRACT,
        abi: newsMarketAgentAbi,
        functionName: "getRun",
        args: [submittedRunId]
      });
      const [requester, jobId, submittedBlock, delivered, success, errorMsg, textResponse] = run;
      
      if (delivered) {
        console.log(`✓ Run delivered at block ${submittedBlock}: ${success ? "success" : "failed"}`);
        setResult(textResponse);
        setStatus(success ? "SETTLED" : "FAILED");
        if (!success) setError(errorMsg || "Agent run failed");
        return;
      }
      
      console.log(`⏳ Run ${submittedRunId} pending (attempt ${attempt + 1}/180)...`);
      await new Promise((resolve) => window.setTimeout(resolve, 5000));
    } catch (error) {
      console.error(`Error polling run status:`, error);
      await new Promise((resolve) => window.setTimeout(resolve, 5000));
    }
  }
  setStatus("PENDING_SETTLEMENT");
  console.warn("Run tracking timeout - still pending settlement");
}
```

**AFTER:**
```typescript
async function trackRun(submittedRunId: bigint) {
  if (!publicClient) return;
  setStatus("EXECUTOR_PROCESSING");
  console.log(`📊 Tracking run: ${submittedRunId}`);
  
  for (let attempt = 0; attempt < 180; attempt++) {
    try {
      const run = await publicClient.readContract({
        address: NEWS_MARKET_AGENT_CONTRACT,
        abi: newsMarketAgentAbi,
        functionName: "getRun",
        args: [submittedRunId]
      });
      const [requester, jobId, submittedBlock, delivered, success, errorMsg, textResponse] = run;
      
      if (delivered) {
        console.log(`✓ Run delivered at block ${submittedBlock}: ${success ? "success ✅" : "failed ❌"}`);
        setResult(textResponse);
        setStatus(success ? "SETTLED" : "FAILED");
        if (!success) setError(errorMsg || "Agent run failed");
        setPhase("idle");  // ✅ Added: Reset phase
        return;
      }
      
      const elapsed = attempt * 5;
      if (attempt % 12 === 0) {
        console.log(`⏳ Run ${submittedRunId} pending (${elapsed}s elapsed, ${180 - attempt} checks remaining)...`);
      }
      await new Promise((resolve) => window.setTimeout(resolve, 5000));
    } catch (error) {
      console.error(`Error polling run status (attempt ${attempt + 1}):`, error);
      await new Promise((resolve) => window.setTimeout(resolve, 5000));
    }
  }
  setStatus("PENDING_SETTLEMENT");
  setPhase("idle");  // ✅ Added: Reset phase
  console.warn("⏱️ Run tracking timeout - still pending settlement (will check later)");
}
```

**Changes:**
- ✅ Added: Emoji in logging for clarity
- ✅ Added: `setPhase("idle")` for state reset
- ✅ Improved: Logging every 12 attempts (60s) instead of every attempt
- ✅ Improved: Show elapsed time in logs

---

### Change 8: Button Updated (Lines ~420-445)

**BEFORE:**
```typescript
<button
  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-ritual-green px-4 font-semibold text-ritual-green shadow-glow-green hover:bg-ritual-green/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ritual-green/50 disabled:cursor-not-allowed disabled:opacity-50"
  disabled={isPending || !executor || !contractReady}
  onClick={launchAgent}
>
  <Play className="h-4 w-4" />
  {isConnected ? "Launch Run" : "Connect"}
</button>
```

**AFTER:**
```typescript
<button
  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-ritual-green px-4 font-semibold text-ritual-green shadow-glow-green hover:bg-ritual-green/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ritual-green/50 disabled:cursor-not-allowed disabled:opacity-50"
  disabled={
    !isWalletReady || 
    !executor || 
    !contractReady ||
    isDepositPending ||
    isDepositWaiting ||
    isLaunchPending ||
    isLaunchWaiting ||
    phase !== "idle"
  }
  onClick={launchAgent}
>
  <Play className="h-4 w-4" />
  {!isConnected ? "Connect Wallet" : phase === "waiting-wallet" ? "Confirm Wallet..." : phase === "waiting-chain" ? "Switching Chain..." : phase === "deposit" ? "Confirm Deposit..." : phase === "launch" ? "Confirm Launch..." : "Launch Run"}
</button>
```

**Changes:**
- ✅ Changed: `isPending` → Multiple pending/waiting checks
- ✅ Changed: `!isConnected` → `!isWalletReady`
- ✅ Changed: Button text is now phase-aware
- ✅ Changed: Text is more descriptive ("Connect Wallet", "Confirm Deposit...", etc)
- ✅ Added: Checks for phase to prevent double-submission

---

### Change 9: Readiness Panel Updated (Lines ~450-460)

**BEFORE:**
```typescript
<Panel title="Readiness" icon={Search}>
  <StatusLine ok={chainId === ritualChain.id} label="Chain ID 1979" />
  <StatusLine ok={Boolean(executor)} label={executor ? `Executor ${short(executor)}` : "Executor discovery"} />
  <StatusLine ok={contractReady} label="Contract address configured" />
  <StatusLine ok={Boolean(walletBalance && walletBalance >= parseEther("0.1") && walletLockUntil && currentBlock && walletLockUntil > currentBlock + 6000n)} label="RitualWallet deposit 0.1" />
</Panel>
```

**AFTER:**
```typescript
<Panel title="Readiness" icon={Search}>
  <StatusLine ok={isConnected} label={isConnected ? `Wallet ${address ? short(address) : ""}` : "Wallet not connected"} />
  <StatusLine ok={chainId === ritualChain.id} label="Chain ID 1979" />
  <StatusLine ok={Boolean(executor)} label={executor ? `Executor ${short(executor)}` : "Executor discovery"} />
  <StatusLine ok={contractReady} label="Contract address configured" />
  <StatusLine ok={Boolean(walletBalance && walletBalance >= parseEther("0.1") && walletLockUntil && currentBlock && walletLockUntil > currentBlock + 6000n)} label="RitualWallet deposit 0.1" />
</Panel>
```

**Changes:**
- ✅ Added: Wallet connection status as first check
- ✅ Added: Shows wallet address when connected
- ✅ Changed: More specific label "Wallet not connected"

---

## Summary of All Changes

| What | Before | After |
|------|--------|-------|
| **Transaction sending** | `sendTransactionAsync` (low-level) | `writeContract` (high-level) |
| **Transaction monitoring** | Separate `waitForTransactionReceipt` calls | `useWaitForTransactionReceipt` hooks + effects |
| **Error handling** | try/catch in function | Effect hooks with callbacks |
| **Wallet connection** | Check only at start | Monitored with useEffect |
| **Chain monitoring** | No monitoring | useEffect monitors and updates UI |
| **Button state** | Simple enabled/disabled | Phase-aware with descriptive text |
| **Logging** | Basic | Detailed with emojis and step tracking |
| **Code complexity** | 120+ lines of async logic | Split into 5 effects + simplified function |
| **MetaMask popup** | Not triggered properly | Automatically triggered by wagmi |
| **Nonce handling** | Never incremented | Properly handled by wagmi |

---

## Files Changed

- ✅ **frontend/app/page.tsx** - Complete refactor (all changes above)
- ✅ **frontend/lib/chain.ts** - Added EIP-1559 feature metadata (from previous fix)
- ✅ **frontend/lib/wagmi.ts** - No changes needed (already correct)

## Files Not Changed

- ❌ **frontend/lib/abi.ts** - No changes needed
- ❌ **frontend/lib/addresses.ts** - No changes needed  
- ❌ **frontend/app/providers.tsx** - No changes needed
- ❌ **frontend/app/layout.tsx** - No changes needed
- ❌ **backend/** - No changes needed
- ❌ **contracts/** - No changes needed
- ❌ **package.json** - No changes needed (all deps already present)

## Backwards Compatibility

✅ All changes are **fully backwards compatible**:
- No new dependencies required
- No breaking changes to other components
- No changes to contract ABIs
- No changes to RPC configuration
- No changes to environment variables
