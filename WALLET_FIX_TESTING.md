# Wallet Connection & Transaction Fix - Testing Guide

## Changes Made

### 1. **Wallet Connection Logic** ✅
- Explicitly checks `isConnected` before any transaction
- Requires wallet connection as first step
- Shows "Connect Wallet" button when disconnected
- Automatically switches to Ritual chain if needed

### 2. **Transaction Flow** ✅  
- **Deposit Phase**: Only triggered if balance < 0.1 RITUAL or lock expired
- **Launch Phase**: Submits launchRun after deposit or if already funded
- **Tracking Phase**: Monitors run status every 5 seconds

### 3. **Proper Wagmi Hooks** ✅
- Replaced `useSendTransaction` with `useWriteContract`
- Added `useWaitForTransactionReceipt` for transaction confirmation
- Both deposit and launch use proper contract write hooks
- Triggers wallet UI popup automatically

### 4. **Enhanced Error Handling** ✅
- Detailed console logging at each step
- Clear error messages in UI
- Phase tracking: `idle` → `waiting-wallet` → `waiting-chain` → `deposit` → `launch` → `tracking`
- Transaction status monitoring

### 5. **UI Improvements** ✅
- Button shows wallet connection status
- Button text changes based on phase (connecting, switching chain, confirming, etc.)
- Readiness panel shows wallet address when connected
- Chain ID properly verified before proceeding

## Before vs After

### Before (Broken)
```
User clicks Launch Run
  ❌ sendTransactionAsync with encodeFunctionData
  ❌ Nonce doesn't change
  ❌ TX appears in mempool but never mined
  ❌ No wallet popup
```

### After (Fixed)
```
User clicks Launch Run
  ✅ Wallet connection check
  ✅ Chain switch if needed (MetaMask popup)
  ✅ Deposit if needed (MetaMask popup)
  ✅ Launch (MetaMask popup)
  ✅ Monitor receipt
  ✅ Parse RunSubmitted event
  ✅ Track run execution
```

## Step-by-Step Testing

### Step 1: Start Frontend
```bash
cd ritual-app/frontend
npm run dev
# Should open http://localhost:3000
```

### Step 2: Check Browser Console (F12)
You should see nothing or minimal logs. Once you interact, you should see:
```
========== LAUNCH AGENT START ==========
Wallet Connected: false
Address: undefined
Chain ID: 0
...
```

### Step 3: Click "Connect Wallet"
Button should say "Connect Wallet"

1. Click it
2. MetaMask should popup
3. Select Ritual network (1979) if offered
4. Approve connection

Expected console logs:
```
✓ Wallet connected: 0x...abc
✓ Chain correct: 1979 (Ritual)
```

Button should now say "Launch Run" (or "Confirm Deposit..." if deposit needed)

### Step 4: Check Readiness Panel
Should show:
- ✅ Wallet <address>
- ✅ Chain ID 1979
- ✅ Executor 0x...abc (shows available executors)
- ✅ Contract address configured
- ⏳ RitualWallet deposit (might be pending or ready)

### Step 5: Click "Launch Run"
Expected behavior:

**If deposit needed:**
1. Button changes to "Confirm Deposit..."
2. MetaMask popup appears
3. Approve deposit transaction
4. Console shows: `✓ Deposit sent: 0x...`
5. Wait for confirmation...
6. Console shows: `✓ Deposit confirmed at block 12345`
7. Button automatically proceeds to launch

**Then always:**
1. MetaMask popup appears for launch
2. Approve launch transaction
3. Console shows: `✓ Launch sent: 0x...`
4. Status changes to "PENDING_COMMITMENT"
5. Wait for receipt...
6. Console shows: `✓ Launch confirmed at block 12346`
7. Status changes to "COMMITTED"
8. Begins tracking run

### Step 6: Verify on Explorer
From console, copy the TX hash that says "Launch sent: 0x..."

1. Go to https://explorer.ritualfoundation.org
2. Paste TX hash in search
3. Verify:
   - ✅ Type: "eip1559"
   - ✅ Status: "Success"
   - ✅ From: Your wallet address
   - ✅ To: Contract address (0xfB13e1a...)
   - ✅ Block number visible

### Step 7: Check for RunSubmitted Event
On the same explorer page:

1. Scroll to "Logs" section
2. Look for "RunSubmitted" event
3. Verify it shows:
   - runId: should be a number (> 0)
   - jobId: should be a hash (0x...)

### Step 8: Monitor Run Tracking
Back in app UI:

1. Lifecycle panel should show progression:
   - SUBMITTING → PENDING_COMMITMENT → COMMITTED → EXECUTOR_PROCESSING → SETTLED (or FAILED)

2. Latest panel should show:
   - Latest run: (incremented number)
   - Current run: (your run ID)
   - Job: (first 6...last 4 of job ID)
   - Submitted tx: (first 6...last 4 of tx hash)

3. Console should show:
   ```
   📊 Tracking run: 123
   ⏳ Run 123 pending (0s elapsed, 180 checks remaining)...
   ⏳ Run 123 pending (60s elapsed, 168 checks remaining)...
   ✓ Run delivered at block 12350: success ✅
   ```

4. After ~15 minutes (or sooner if executor is fast):
   - Result panel appears with agent output
   - Status shows "SETTLED"

## Troubleshooting

### "Button says Connect Wallet but it's disabled"
**Cause**: Wallet or network issue
**Fix**: 
1. Check MetaMask is installed
2. Make sure MetaMask is unlocked
3. Try refreshing page

### "Button says Connect Wallet and I click it but nothing happens"
**Cause**: injected connector not working
**Fix**:
1. Check MetaMask is available
2. Check browser console for errors
3. Make sure page is not in iframe

### "Connected but button says 'Confirm Deposit...' and never changes"
**Cause**: Deposit transaction stuck
**Fix**:
1. Check MetaMask for pending transactions
2. Check explorer for TX status
3. Manually confirm or cancel in MetaMask

### "MetaMask popup doesn't appear"
**Cause**: Wallet or site permission issue
**Fix**:
1. Check MetaMask is not in background
2. Check site permissions in MetaMask
3. Try refreshing page and reconnecting

### "TX appears on explorer but status is 'Failed'"
**Cause**: Contract execution failed
**Fix**:
1. Check error message in UI
2. Check contract deployment address is correct
3. Check executor is available
4. Check RPC URL is correct

### "TX hash appears in console but nothing on explorer"
**Cause**: TX not mined yet or wrong RPC
**Fix**:
1. Wait 30 seconds and refresh explorer
2. Verify RPC URL: should be `https://rpc.ritualfoundation.org`
3. Check MetaMask is on correct network

### "Status stuck at EXECUTOR_PROCESSING for hours"
**Cause**: Normal if agent execution takes time
**Fix**:
1. Check backend status (should be indexing blocks)
2. Check run status at `/api/jobs/<jobId>` on backend
3. Maximum wait is 15 minutes before timeout

## Console Log Reference

### Connection Phase
```
========== LAUNCH AGENT START ==========
Wallet Connected: true
Address: 0x1234...
Chain ID: 1979 (expected: 1979)
...
✓ Wallet connected: 0x12...34
✓ Chain correct: 1979 (Ritual)
✓ All prerequisites met
📍 Contract: 0xfB13...dE
🤖 Executor: 0x9876...54
💳 User: 0x1234...56
```

### Deposit Phase (if needed)
```
💰 Balance: 0.05 RITUAL
🔒 Lock expired: true
⏳ Initiating deposit...
✓ Deposit write initiated
(MetaMask popup...)
✓ Deposit sent: 0xabc...123
✓ Deposit confirmed at block 12345
```

### Launch Phase
```
🚀 Launching agent run...
✓ Launch write initiated
(MetaMask popup...)
✓ Launch sent: 0xdef...456
✓ Launch confirmed at block 12346
✓ RunSubmitted event: runId=789, jobId=0xghi...jkl
```

### Tracking Phase
```
📊 Tracking run: 789
⏳ Run 789 pending (0s elapsed, 180 checks remaining)...
⏳ Run 789 pending (60s elapsed, 168 checks remaining)...
✓ Run delivered at block 12350: success ✅
```

## Success Checklist

- [ ] Can connect wallet
- [ ] Button changes from "Connect Wallet" to "Launch Run"
- [ ] Wallet address shows in Readiness panel
- [ ] Can click Launch Run
- [ ] MetaMask popup appears
- [ ] After approval, console shows "✓ Launch sent: 0x..."
- [ ] TX appears on Ritual Explorer
- [ ] TX type is "eip1559"
- [ ] TX status is "Success"
- [ ] RunSubmitted event shows in logs
- [ ] Status progresses: SUBMITTING → PENDING_COMMITMENT → COMMITTED
- [ ] Begins tracking run
- [ ] Console shows periodic tracking logs
- [ ] After execution, Result panel appears or timeout at 15 min

## Key Files Modified

- `frontend/app/page.tsx` - Main component with wallet and transaction logic
- No rebuilds needed - changes are compatible with current setup

## Next Steps After Verification

1. If TX is mined but tracking doesn't complete → Check backend logs
2. If TX never appears on chain → Check RPC configuration
3. If executor not discovered → Check Ritual network status
4. If deposit keeps looping → Check RitualWallet contract

## Support

If issues persist:
1. Check browser console for exact error messages
2. Note the full transaction hash from explorer
3. Check backend `/api/jobs/<jobId>` endpoint
4. Verify contract was deployed correctly
5. Check Ritual network status and RPC availability
