# Quick Reference: Wallet Connection Fix

## What Was Wrong
```
❌ BEFORE: Transactions never mined
  - Using sendTransactionAsync (low-level)
  - No MetaMask popup
  - Nonce unchanged
  - TX not in mempool
```

## What Was Fixed
```
✅ AFTER: Proper wallet integration  
  - Using useWriteContract (high-level)
  - MetaMask popup triggered
  - Proper signer from connected wallet
  - TX properly broadcast and mined
```

## Key Changes

### 1. Import Changes
```diff
- import { useSendTransaction } from "wagmi";
+ import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
```

### 2. Hook Changes
```diff
- const { sendTransactionAsync, isPending } = useSendTransaction();

+ const { writeContract: writeDepositContract, data: depositTxHash, ... } = useWriteContract();
+ const { writeContract: writeLaunchContract, data: launchTxHash, ... } = useWriteContract();
+ const { data: depositReceipt, ... } = useWaitForTransactionReceipt({ hash: depositTxHash });
+ const { data: launchReceipt, ... } = useWaitForTransactionReceipt({ hash: launchTxHash });
```

### 3. Transaction Sending
```diff
- const hash = await sendTransactionAsync({
-   to: contract,
-   data: encodeFunctionData({...}),
-   gas: 3_500_000n
- });

+ writeContract({
+   address: contract,
+   abi: contractAbi,
+   functionName: "launchRun",
+   args: [...],
+   gas: 3_500_000n
+ });
```

### 4. Wallet Connection Check
```diff
- if (!address) {
-   connect({ connector: injected() });
-   return;
- }

+ if (!isConnected) {
+   const injectedConnector = connectors.find(c => c.id === "injected");
+   connect({ connector: injectedConnector });
+   setPhase("waiting-wallet");
+   return;
+ }
```

## Three-Step Test

### Step 1: Start Frontend
```bash
cd ritual-app/frontend
npm run dev
# Opens http://localhost:3001
```

### Step 2: Connect Wallet
1. Click "Connect Wallet" button
2. MetaMask should popup (not just showing in background)
3. Approve connection to Ritual chain
4. Button should change to "Launch Run"

### Step 3: Send Transaction
1. Click "Launch Run"
2. MetaMask popup for transaction
3. Approve transaction
4. Watch console for:
   ```
   ✓ Deposit sent: 0x...
   ✓ Deposit confirmed at block 12345
   ✓ Launch sent: 0x...
   ✓ Launch confirmed at block 12346
   ```
5. Check https://explorer.ritualfoundation.org with TX hash
6. Verify Type = "eip1559"

## Expected Console Logs

### Connection
```
========== LAUNCH AGENT START ==========
Wallet Connected: true
Address: 0x1234...
Chain ID: 1979 (expected: 1979)
✓ Wallet connected: 0x12...34
✓ Chain correct: 1979 (Ritual)
```

### Deposit (if needed)
```
💰 Balance: 0.05 RITUAL
🔒 Lock expired: true
⏳ Initiating deposit...
✓ Deposit write initiated
(User approves in MetaMask)
✓ Deposit sent: 0xabc...
✓ Deposit confirmed at block 12345
```

### Launch
```
🚀 Launching agent run...
✓ Launch write initiated
(User approves in MetaMask)
✓ Launch sent: 0xdef...
✓ Launch confirmed at block 12346
✓ RunSubmitted event: runId=789, jobId=0xghi...
```

## Success Indicators

| Check | Expected |
|-------|----------|
| Button text | "Connect Wallet" → "Launch Run" |
| MetaMask popup | Appears when clicking button |
| Console logs | ✓ messages show at each step |
| TX on explorer | Appears within 30 seconds |
| TX type | "eip1559" (not "legacy") |
| TX status | "Success" (not "Failed") |
| RunSubmitted event | Shows in TX logs |
| UI updates | Status progresses through phases |

## Common Issues

| Issue | Fix |
|-------|-----|
| Button disabled after clicking | Wait for MetaMask popup to finish |
| MetaMask doesn't popup | Make sure MetaMask is not in background, refresh page |
| TX doesn't appear on explorer | Check correct TX hash copied, may take 30s |
| TX shows "Failed" on explorer | Check contract error message, verify executor available |
| Status stuck at SUBMITTING | Check browser console for error logs |

## Documentation Files

- 📖 **[WALLET_FIX_SUMMARY.md](WALLET_FIX_SUMMARY.md)** - Complete technical summary
- 🧪 **[WALLET_FIX_TESTING.md](WALLET_FIX_TESTING.md)** - Detailed testing guide  
- 📝 **[TRANSACTION_FIX.md](TRANSACTION_FIX.md)** - Previous gas/chain fixes
- ✅ **[VERIFICATION_CHECKLIST.md](VERIFICATION_CHECKLIST.md)** - Full verification steps

## Code Files Modified

- **[frontend/app/page.tsx](frontend/app/page.tsx)** - Main component
  - Replaced `useSendTransaction` with `useWriteContract`
  - Added phase tracking
  - Improved wallet connection logic
  - Added transaction monitoring effects
  - Enhanced error handling
  - Updated UI with proper states

## How to Report Issues

If something doesn't work:
1. Check browser console (F12) for error messages
2. Note the TX hash from console
3. Check explorer: https://explorer.ritualfoundation.org
4. Look for "Type" field (should be "eip1559")
5. Check "Status" field (should be "Success")
6. Review [WALLET_FIX_TESTING.md](WALLET_FIX_TESTING.md) troubleshooting section

## Quick Facts

- ✅ **No rebuild needed** - changes already in place
- ✅ **Fully backward compatible** - all existing configs work
- ✅ **Proper error handling** - clear error messages in UI
- ✅ **Better UX** - button states guide user through flow
- ✅ **Full logging** - console shows what's happening at each step
- ✅ **MetaMask integrated** - wallet popup triggers automatically
- ✅ **Transaction tracking** - waits for receipt and parses events
- ✅ **Phase-based state machine** - prevents double submissions

## Next Steps

1. Review [WALLET_FIX_SUMMARY.md](WALLET_FIX_SUMMARY.md) for technical details
2. Follow [WALLET_FIX_TESTING.md](WALLET_FIX_TESTING.md) Step 1-8 to test
3. Verify on [Ritual Explorer](https://explorer.ritualfoundation.org)
4. Check console logs match expected output
5. Deploy to production after verification

---
**Status**: ✅ Ready for testing
**Frontend**: http://localhost:3001 (when running `npm run dev`)
**Chain**: Ritual (1979)
**RPC**: https://rpc.ritualfoundation.org
**Explorer**: https://explorer.ritualfoundation.org
